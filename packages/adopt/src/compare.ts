import fs from "node:fs";
import path from "node:path";
import type { RenderCase } from "./cases.js";
import type { SourceRef } from "./model.js";
import { diffPng } from "./pixels.js";
import { PSEUDO_STATES, type CaptureManifest, type CaseCapture, type PseudoState, type StateCapture } from "./render/capture.js";

/**
 * Scores one render mode (the candidate, e.g. the skin) against another
 * (the reference, e.g. Tailwind 4) capture by capture.
 *
 * A unit is one case (component + props + className) in one section
 * (theme × direction). Its pseudo states (rest / hover / focus-visible) are
 * checks inside the unit. A unit matches only when every check passes:
 * computed styles equal (colours within a tiny tolerance) and the element
 * screenshot differs on fewer than PIXEL_LIMIT of its pixels. A capture
 * missing on either side is a failure, never a match.
 */

/** Share of differing pixels a unit may have and still match. */
export const PIXEL_LIMIT = 0.005;
/** Per-channel colour tolerance (0-255 scale) for computed colours. */
const COLOUR_CHANNEL_TOLERANCE = 2;
/** Alpha tolerance for computed colours (0..1 scale). */
const COLOUR_ALPHA_TOLERANCE = 0.01;
/** Below this share of styled reference captures the reference is "unstyled". */
const MIN_STYLED_SHARE = 0.5;

export type Side = "reference" | "candidate";

export type Problem =
  | { kind: "style"; prop: string; reference: string; candidate: string }
  | { kind: "pixel"; ratio: number; sizeMismatch: boolean }
  | { kind: "missing"; side: Side };

export interface PseudoCheck {
  pseudo: PseudoState;
  problems: Problem[];
  referenceShot: string | null;
  candidateShot: string | null;
}

export interface UnitResult {
  caseId: string;
  section: string;
  /** Null when the case is not in the manifest (should not happen). */
  render: RenderCase | null;
  checks: PseudoCheck[];
  /** True when neither side captured anything for this unit. */
  absent: boolean;
  /** The recorded render error for this unit, if any. */
  captureError: string | null;
  pass: boolean;
}

export interface RateStat {
  matched: number;
  total: number;
  /** matched / total, 0 when total is 0. */
  rate: number;
}

export interface MatchSummary {
  /** Units whose case has no partial className. */
  complete: RateStat;
  /** Units whose case has a dynamic className (statically known part only). */
  partial: RateStat;
  /** Every unit. */
  combined: RateStat;
  /** Every unit weighted by how many usages render to its case. */
  weighted: RateStat;
}

export interface Comparison {
  reference: string;
  candidate: string;
  units: UnitResult[];
  total: number;
  matched: number;
  /** Units where both sides captured at least one state. */
  compared: number;
  /** matched / total, 0 when there are no units. */
  rate: number;
  summary: MatchSummary;
}

export interface ReferenceAssessment {
  unstyled: boolean;
  reasons: string[];
  /** Share of reference rest captures with visible styling. */
  styledShare: number | null;
  restCaptures: number;
}

const COLOUR_PROP = /color/;

/** Parse rgb()/rgba() into channel + alpha numbers. */
function parseRgb(value: string): number[] | null {
  const m = /^rgba?\((.+)\)$/.exec(value.trim());
  if (!m) return null;
  const parts = m[1]!.split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
  return parts.length === 3 ? [...parts, 1] : parts.slice(0, 4);
}

/** A shadow list without the layers that paint nothing, which Tailwind 4 adds. */
function paintedShadows(value: string): string {
  const layers = value
    .split(/,(?![^(]*\))/)
    .map((layer) => layer.trim())
    .filter((layer) => layer !== "rgba(0, 0, 0, 0) 0px 0px 0px 0px");
  return layers.join(", ") || "none";
}

/** Equal, or two rgb colours within the tiny tolerance. */
export function sameStyle(prop: string, reference: string, candidate: string): boolean {
  if (reference === candidate) return true;
  if (prop === "box-shadow") return paintedShadows(reference) === paintedShadows(candidate);
  if (!COLOUR_PROP.test(prop)) return false;
  const a = parseRgb(reference);
  const b = parseRgb(candidate);
  if (!a || !b) return false;
  return (
    a.slice(0, 3).every((v, i) => Math.abs(v - b[i]!) <= COLOUR_CHANNEL_TOLERANCE) &&
    Math.abs(a[3]! - b[3]!) <= COLOUR_ALPHA_TOLERANCE
  );
}

/** Style properties whose computed values differ between two captures. */
export function styleProblems(
  reference: Record<string, string>,
  candidate: Record<string, string>,
): Problem[] {
  const props = [...new Set([...Object.keys(reference), ...Object.keys(candidate)])].sort();
  const out: Problem[] = [];
  for (const prop of props) {
    const r = reference[prop] ?? "";
    const c = candidate[prop] ?? "";
    if (!sameStyle(prop, r, c)) out.push({ kind: "style", prop, reference: r, candidate: c });
  }
  return out;
}

function shotExists(outDir: string, shot: string): boolean {
  return fs.existsSync(path.join(outDir, shot));
}

function readShot(outDir: string, shot: string): Buffer {
  return fs.readFileSync(path.join(outDir, shot));
}

function checkPseudo(
  pseudo: PseudoState,
  ref: StateCapture | undefined,
  cand: StateCapture | undefined,
  outDir: string,
): PseudoCheck {
  const problems: Problem[] = [];
  if (!ref) problems.push({ kind: "missing", side: "reference" });
  if (!cand) problems.push({ kind: "missing", side: "candidate" });
  if (ref && cand) {
    problems.push(...styleProblems(ref.styles, cand.styles));
    if (!shotExists(outDir, ref.shot)) problems.push({ kind: "missing", side: "reference" });
    if (!shotExists(outDir, cand.shot)) problems.push({ kind: "missing", side: "candidate" });
    // A check with a style difference already fails, so its pixels are not
    // decoded: the match result is the same and the report stays fast.
    if (problems.length === 0) {
      const px = diffPng(readShot(outDir, ref.shot), readShot(outDir, cand.shot), false);
      if (px.sizeMismatch || px.ratio >= PIXEL_LIMIT) {
        problems.push({ kind: "pixel", ratio: px.ratio, sizeMismatch: px.sizeMismatch });
      }
    }
  }
  return {
    pseudo,
    problems,
    referenceShot: ref?.shot ?? null,
    candidateShot: cand?.shot ?? null,
  };
}

export interface CompareOptions {
  manifest: CaptureManifest;
  outDir: string;
  reference: string;
  candidate: string;
}

function captureErrorOf(unit: CaseCapture | undefined, side: Side): string | null {
  return unit?.error === undefined ? null : `${side}: ${unit.error}`;
}

/** Score `candidate` against `reference` for every case × section. */
export function compareModes(opts: CompareOptions): Comparison {
  const { manifest, outDir, reference, candidate } = opts;
  const refModes = manifest.captures[reference] ?? {};
  const candModes = manifest.captures[candidate] ?? {};
  const byId = new Map(manifest.cases.map((c) => [c.id, c]));

  const keys = new Set<string>();
  for (const section of manifest.sections) {
    for (const c of manifest.cases) keys.add(`${c.id}\u0000${section}`);
    for (const modes of [refModes, candModes]) {
      for (const id of Object.keys(modes[section] ?? {})) keys.add(`${id}\u0000${section}`);
    }
  }

  const units: UnitResult[] = [];
  for (const key of [...keys].sort()) {
    const [caseId, section] = key.split("\u0000") as [string, string];
    const refUnit = refModes[section]?.[caseId];
    const candUnit = candModes[section]?.[caseId];
    const checks: PseudoCheck[] = [];
    for (const pseudo of PSEUDO_STATES) {
      const ref = refUnit?.[pseudo];
      const cand = candUnit?.[pseudo];
      if (!ref && !cand) continue;
      checks.push(checkPseudo(pseudo, ref, cand, outDir));
    }
    const absent = checks.length === 0;
    // A case that errored on either side carries no states and always fails.
    const captureError = captureErrorOf(refUnit, "reference") ?? captureErrorOf(candUnit, "candidate");
    units.push({
      caseId,
      section,
      render: byId.get(caseId) ?? null,
      checks,
      absent,
      captureError,
      pass: !absent && captureError === null && checks.every((c) => c.problems.length === 0),
    });
  }

  const matched = units.filter((u) => u.pass).length;
  const compared = units.filter((u) => u.checks.some((c) => c.problems.every((p) => p.kind !== "missing"))).length;
  return {
    reference,
    candidate,
    units,
    total: units.length,
    matched,
    compared,
    rate: units.length === 0 ? 0 : matched / units.length,
    summary: summarizeMatch(units),
  };
}

export function isPartial(u: UnitResult): boolean {
  return u.render?.partial === true;
}

function usageWeight(u: UnitResult): number {
  return u.render?.usageCount ?? 1;
}

function rateOf(units: UnitResult[], weight: (u: UnitResult) => number = () => 1): RateStat {
  let matched = 0;
  let total = 0;
  for (const u of units) {
    const w = weight(u);
    total += w;
    if (u.pass) matched += w;
  }
  return { matched, total, rate: total === 0 ? 0 : matched / total };
}

/** Match rates for complete, partial and all units, plus the usage-weighted rate. */
export function summarizeMatch(units: UnitResult[]): MatchSummary {
  return {
    complete: rateOf(units.filter((u) => !isPartial(u))),
    partial: rateOf(units.filter(isPartial)),
    combined: rateOf(units),
    weighted: rateOf(units, usageWeight),
  };
}

export interface MismatchReason {
  /** A style property, or "pixels differ", "screenshot size", "capture missing (…)", "capture error", "no capture on either side". */
  reason: string;
  /** Distinct cases with at least one failing unit for this reason. */
  cases: number;
}

function reasonOf(p: Problem): string {
  switch (p.kind) {
    case "style":
      return p.prop;
    case "pixel":
      return p.sizeMismatch ? "screenshot size" : "pixels differ";
    case "missing":
      return `capture missing (${p.side})`;
  }
}

/** The distinct mismatch reasons of one failing unit, in check order. */
export function reasonsOfUnit(u: UnitResult): string[] {
  const reasons = new Set<string>();
  if (u.captureError !== null) reasons.add("capture error");
  if (u.absent && u.captureError === null) reasons.add("no capture on either side");
  for (const c of u.checks) for (const p of c.problems) reasons.add(reasonOf(p));
  return [...reasons];
}

/** Failing cases grouped by reason, most frequent first. */
export function mismatchReasons(units: UnitResult[]): MismatchReason[] {
  const byReason = new Map<string, Set<string>>();
  for (const u of units) {
    if (u.pass) continue;
    for (const r of reasonsOfUnit(u)) {
      const ids = byReason.get(r) ?? new Set<string>();
      ids.add(u.caseId);
      byReason.set(r, ids);
    }
  }
  return [...byReason]
    .map(([reason, ids]) => ({ reason, cases: ids.size }))
    .sort((a, b) => b.cases - a.cases || a.reason.localeCompare(b.reason));
}

/** Every usage source of a unit's case; falls back to the first source. */
export function sourcesOf(u: UnitResult): SourceRef[] {
  if (!u.render) return [];
  return u.render.sources.length > 0 ? u.render.sources : [{ file: u.render.file, line: u.render.line }];
}

/** Class tokens on the reference captures' elements (rest state), minus our own markers. */
export function classesUsed(manifest: CaptureManifest, mode: string): string[] {
  const found = new Set<string>();
  for (const section of manifest.sections) {
    for (const unit of Object.values(manifest.captures[mode]?.[section] ?? {})) {
      const html = unit.rest?.outerHTML ?? "";
      const m = /class="([^"]*)"/.exec(html);
      if (!m) continue;
      for (const cls of m[1]!.split(/\s+/)) {
        if (!cls || cls === "adopt-target" || cls.startsWith("ui-")) continue;
        found.add(cls);
      }
    }
  }
  return [...found].sort();
}

/** CSS-escape a class name the way a stylesheet selector would spell it. */
export function cssEscape(cls: string): string {
  let out = "";
  for (let i = 0; i < cls.length; i++) {
    const ch = cls[i]!;
    if (/[A-Za-z0-9_-]/.test(ch) || ch.charCodeAt(0) > 127) {
      out += i === 0 && /[0-9]/.test(ch) ? `\\3${ch} ` : ch;
    } else {
      out += `\\${ch}`;
    }
  }
  return out;
}

/** Does the stylesheet contain a rule whose selector includes `.cls`? */
export function cssDefines(css: string, cls: string): boolean {
  const escaped = cssEscape(cls).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\.${escaped}(?![\\w-])`).test(css);
}

function isStyled(styles: Record<string, string>): boolean {
  const bg = styles["background-color"] ?? "";
  if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") return true;
  if ((styles["box-shadow"] ?? "none") !== "none") return true;
  const borderVisible =
    (styles["border-top-width"] ?? "0px") !== "0px" &&
    (styles["border-top-style"] ?? "none") !== "none";
  if (borderVisible) return true;
  return ["padding-top", "padding-right", "padding-bottom", "padding-left"].some(
    (p) => (styles[p] ?? "0px") !== "0px",
  );
}

/**
 * Does the reference look unstyled? Two signals: the reference stylesheet
 * has no rules at all, or most rest captures show no visible styling.
 */
export function assessReference(
  manifest: CaptureManifest,
  reference: string,
  referenceCss: string | null,
  tw3Css: string | null = null,
): ReferenceAssessment {
  const reasons: string[] = [];
  if (referenceCss === null || referenceCss.trim() === "") {
    reasons.push("the reference stylesheet is empty");
  } else if (!/\{[^}]*\}/.test(referenceCss)) {
    reasons.push("the reference stylesheet has no CSS rules");
  } else {
    const used = classesUsed(manifest, reference);
    if (used.length > 0) {
      const defined = used.filter((c) => cssDefines(referenceCss, c));
      const expected = tw3Css === null ? [] : used.filter((c) => cssDefines(tw3Css, c));
      if (expected.length > 0) {
        const share = defined.filter((c) => expected.includes(c)).length / expected.length;
        if (share < MIN_STYLED_SHARE) {
          reasons.push(
            `the reference stylesheet defines ${defined.length} of the ${used.length} utility classes the cases use, ` +
              `and misses most of the ${expected.length} that tw3 defines`,
          );
        }
      } else if (defined.length === 0) {
        reasons.push(`the reference stylesheet defines none of the ${used.length} utility classes the cases use`);
      }
    }
  }

  const modes = manifest.captures[reference] ?? {};
  const rest: StateCapture[] = [];
  for (const section of manifest.sections) {
    for (const unit of Object.values(modes[section] ?? {})) {
      if (unit.rest) rest.push(unit.rest);
    }
  }
  const styledShare = rest.length === 0 ? null : rest.filter((c) => isStyled(c.styles)).length / rest.length;
  if (styledShare !== null && styledShare < MIN_STYLED_SHARE) {
    reasons.push(
      `only ${Math.round(styledShare * 100)}% of ${rest.length} reference captures show any styling`,
    );
  }
  return { unstyled: reasons.length > 0, reasons, styledShare, restCaptures: rest.length };
}
