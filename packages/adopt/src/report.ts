import fs from "node:fs";
import path from "node:path";
import {
  assessReference,
  compareModes,
  mismatchReasons,
  reasonsOfUnit,
  sourcesOf,
  type Comparison,
  type MatchSummary,
  type MismatchReason,
  type PseudoCheck,
  type RateStat,
  type ReferenceAssessment,
  type UnitResult,
} from "./compare.js";
import type { CasesResult } from "./cases.js";
import type { SourceRef } from "./model.js";
import { diffPng } from "./pixels.js";
import type { CaptureManifest } from "./render/capture.js";

/**
 * Scores the skin against the Tailwind 4 reference (and the upgrade from
 * Tailwind 3), writes a self-contained report.html plus summary.json and
 * returns the exit code.
 *
 * The HTML embeds screenshots only for a few failing examples per mismatch
 * reason, so its size does not grow with the number of cases. Diff images
 * are computed only for those examples.
 */

/** Failing units shown with screenshots, per mismatch reason. */
export const EXAMPLES_PER_REASON = 3;
/** Hard cap on failing units with embedded screenshots, per comparison. */
export const MAX_EMBEDDED_UNITS = 150;

export interface ReportInput {
  app: string;
  manifest: CaptureManifest;
  /** Output dir holding manifest.json, shots/ and css/. */
  outDir: string;
  /** Where report.html and summary.json are written. Defaults to outDir. */
  reportDir?: string;
  /** Usages that produced no cases, with why (from enumerateCases). */
  skipped: CasesResult["skipped"];
  /** Usages the scan labelled "needs review". */
  needsReview: number;
  /** Set when the run scored a deterministic sample of the cases. */
  sample?: { size: number; of: number };
}

export interface ReportIo {
  log: (m: string) => void;
  error: (m: string) => void;
}

export interface FailingUnit {
  caseId: string;
  section: string;
  component: string | null;
  reasons: string[];
  sources: SourceRef[];
}

export interface ReportJson {
  app: string;
  sample: { size: number; of: number } | null;
  skin: { total: number; matched: number; compared: number; summary: MatchSummary };
  upgrade: { total: number; matched: number; compared: number; summary: MatchSummary; reasons: MismatchReason[] } | null;
  reference: ReferenceAssessment;
  /** Failing skin cases grouped by reason, most frequent first. */
  reasons: MismatchReason[];
  skipped: { total: number; wrapper: number; unresolved: number };
  needsReview: number;
  problems: string[];
  failing: FailingUnit[];
}

export interface ReportResult {
  skin: Comparison;
  upgrade: Comparison | null;
  reference: ReferenceAssessment;
  /** Failing skin cases grouped by reason, most frequent first. */
  reasons: MismatchReason[];
  html: string;
  json: ReportJson;
  /** Zero on success, otherwise the reasons the report cannot be trusted. */
  problems: string[];
}

const CANDIDATE = "skin";

/** The app as it looks today (tw3) when rendered, else its Tailwind 4 build. */
function referenceMode(manifest: ReportInput["manifest"]): "tw3" | "tw4" {
  return manifest.captures.tw3 ? "tw3" : "tw4";
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pngUri(buf: Buffer | null): string | null {
  return buf ? `data:image/png;base64,${buf.toString("base64")}` : null;
}

function readShotBuf(outDir: string, shot: string | null): Buffer | null {
  if (!shot) return null;
  const file = path.join(outDir, shot);
  return fs.existsSync(file) ? fs.readFileSync(file) : null;
}

function describeProblem(p: PseudoCheck["problems"][number], ref = "reference"): string {
  switch (p.kind) {
    case "style":
      return `<li><code>${esc(p.prop)}</code>: ${ref} <code>${esc(p.reference || "—")}</code> → skin <code>${esc(p.candidate || "—")}</code></li>`;
    case "pixel":
      return p.sizeMismatch
        ? `<li>screenshot size differs</li>`
        : `<li>${(p.ratio * 100).toFixed(2)}% of element pixels differ</li>`;
    case "missing":
      return `<li>capture missing on the ${p.side === "reference" ? "reference" : "compared"} side</li>`;
  }
}

function pct(s: RateStat): string {
  return s.total === 0 ? "n/a" : `${(s.rate * 100).toFixed(1)}%`;
}

function tally(s: RateStat): string {
  return `${pct(s)} (${s.matched}/${s.total})`;
}

function skipCounts(skipped: CasesResult["skipped"]): { total: number; wrapper: number; unresolved: number } {
  const wrapper = skipped.filter((s) => s.kind === "wrapper").length;
  const unresolved = skipped.filter((s) => s.kind === "unresolved").length;
  return { total: skipped.length, wrapper, unresolved };
}

function titleOf(u: UnitResult): string {
  const r = u.render;
  return r ? `${r.component} — ${r.desc}` : u.caseId;
}

/** Budget for embedded screenshots: a few examples per reason, bounded overall. */
interface ExampleBudget {
  units: number;
  perReason: Map<string, number>;
}

function claimExample(u: UnitResult, budget: ExampleBudget): boolean {
  if (budget.units >= MAX_EMBEDDED_UNITS) return false;
  const reasons = reasonsOfUnit(u);
  if (reasons.every((r) => (budget.perReason.get(r) ?? 0) >= EXAMPLES_PER_REASON)) return false;
  for (const r of reasons) budget.perReason.set(r, (budget.perReason.get(r) ?? 0) + 1);
  budget.units++;
  return true;
}

function sourceList(u: UnitResult): string {
  const sources = sourcesOf(u)
    .map((s) => `<li><code>${esc(s.file)}:${s.line}</code></li>`)
    .join("");
  return sources ? `<ul class="sources">${sources}</ul>` : `<p class="meta">unknown source</p>`;
}

function renderCompact(u: UnitResult): string {
  const reasons = reasonsOfUnit(u).map(esc).join(", ");
  return `<li>${esc(titleOf(u))} · <span class="meta">${esc(u.section)}</span> · ${sourceList(u)} <span class="meta">${reasons}</span></li>`;
}

function renderUnit(u: UnitResult, outDir: string, labels: { cand: string }): string {
  const r = u.render;
  const tags = r?.partial ? ` <span class="tag">partial className</span>` : "";
  const checks = u.checks
    .filter((c) => c.problems.length > 0)
    .map((c) => {
      const ref = readShotBuf(outDir, c.referenceShot);
      const cand = readShotBuf(outDir, c.candidateShot);
      const diff =
        ref && cand && c.problems.some((p) => p.kind === "pixel" && !p.sizeMismatch)
          ? diffPng(ref, cand, true).diffPng
          : null;
      const figures = [
        ["reference", pngUri(ref)],
        [labels.cand, pngUri(cand)],
        ["diff", pngUri(diff)],
      ]
        .filter((f): f is [string, string] => f[1] !== null)
        .map(([name, src]) => `<figure><img alt="${esc(name)} ${esc(c.pseudo)}" src="${src}"><figcaption>${esc(name)}</figcaption></figure>`)
        .join("");
      return `<div class="check"><h4>${esc(c.pseudo)}</h4><ul>${c.problems.map((p) => describeProblem(p)).join("")}</ul><div class="shots">${figures}</div></div>`;
    })
    .join("");
  const absent = u.absent ? `<p class="warn">no capture on either side</p>` : "";
  const captureError =
    u.captureError !== null ? `<p class="warn">capture error: ${esc(u.captureError)}</p>` : "";
  return `<article class="unit"><header><strong>${esc(titleOf(u))}</strong>${tags} <span class="meta">${esc(u.section)}</span>${sourceList(u)}</header>${captureError}${absent}${checks}</article>`;
}

function reasonsSection(reasons: MismatchReason[]): string {
  if (reasons.length === 0) return `<section><h2>Mismatch reasons</h2><p class="ok">No failing cases.</p></section>`;
  const rows = reasons
    .map((r) => `<tr><td><code>${esc(r.reason)}</code></td><td>${r.cases}</td></tr>`)
    .join("");
  return `<section><h2>Top mismatch reasons</h2><p class="intro">Failing cases, counted once per reason.</p><table class="reasons"><thead><tr><th>Reason</th><th>Cases</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function comparisonSection(
  heading: string,
  intro: string,
  cmp: Comparison,
  outDir: string,
  labels: { cand: string },
): string {
  const budget: ExampleBudget = { units: 0, perReason: new Map() };
  const failing = cmp.units.filter((u) => !u.pass);
  const shown = failing.map((u) => (claimExample(u, budget) ? renderUnit(u, outDir, labels) : null));
  const compact = failing.filter((_, i) => shown[i] === null);
  const body = failing.length
    ? [
        ...shown.filter((h): h is string => h !== null),
        compact.length
          ? `<details open><summary>${compact.length} more failing cases (no screenshots)</summary><ul>${compact.map(renderCompact).join("")}</ul></details>`
          : "",
      ].join("\n")
    : `<p class="ok">No differences.</p>`;
  const passing = cmp.units.filter((u) => u.pass);
  const passList = passing.length
    ? `<details><summary>${passing.length} matching cases</summary><ul>${passing
        .map((u) => `<li>${esc(titleOf(u))} · ${esc(u.section)}</li>`)
        .join("")}</ul></details>`
    : "";
  return `<section><h2>${esc(heading)}</h2><p class="intro">${esc(intro)}</p>${body}${passList}</section>`;
}

const CSS = `
body{font:15px/1.5 system-ui,-apple-system,sans-serif;margin:0;color:#1d1d1f;background:#f6f6f4}
main{max-width:1100px;margin:0 auto;padding:32px 24px 64px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 8px}h4{margin:12px 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#6b6b68}
.summary{display:flex;gap:16px;flex-wrap:wrap;margin:20px 0}
.stat{background:#fff;border:1px solid #e2e2dd;border-radius:10px;padding:14px 18px;min-width:150px}
.stat b{display:block;font-size:26px;font-variant-numeric:tabular-nums}.stat span{color:#6b6b68;font-size:13px}
.warn{color:#8a4b00;background:#fff4e0;border-radius:6px;padding:8px 12px}.ok{color:#1d6b3a}
.intro{color:#6b6b68;margin:0 0 12px}
.unit{background:#fff;border:1px solid #e2e2dd;border-radius:10px;padding:14px 16px;margin:12px 0}
.unit header{margin-bottom:6px}.meta{color:#6b6b68;font-size:13px}
ul{margin:4px 0 0;padding-left:20px}code{font:13px ui-monospace,monospace}
.shots{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}
figure{margin:0}figure img{max-width:320px;image-rendering:pixelated;border:1px solid #e2e2dd;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/12px 12px;display:block}
figcaption{font-size:12px;color:#6b6b68;margin-top:2px}
details{margin-top:12px;color:#6b6b68}
.sources{list-style:none;padding:0;margin:4px 0 0;display:flex;gap:4px 12px;flex-wrap:wrap}
.tag{font-size:12px;color:#5a3d8a;background:#f0eaf9;border-radius:4px;padding:1px 6px}
table.reasons{border-collapse:collapse;background:#fff;border:1px solid #e2e2dd;border-radius:10px;min-width:320px}
table.reasons th,table.reasons td{text-align:left;padding:6px 12px;border-bottom:1px solid #eeeeea}
table.reasons td:last-child,table.reasons th:last-child{text-align:right;font-variant-numeric:tabular-nums}
`;

export function evaluate(
  input: ReportInput,
  referenceCss: string | null,
  tw3Css: string | null = null,
): ReportResult {
  const { manifest, outDir } = input;
  const REFERENCE = referenceMode(manifest);
  const UPGRADE = REFERENCE === "tw3" ? "tw4" : "tw3";
  const skin = compareModes({
    manifest,
    outDir,
    reference: REFERENCE,
    candidate: CANDIDATE,
  });
  const upgrade = manifest.captures[UPGRADE]
    ? compareModes({ manifest, outDir, reference: REFERENCE, candidate: UPGRADE })
    : null;
  const reference = assessReference(manifest, REFERENCE, referenceCss, tw3Css);
  const reasons = mismatchReasons(skin.units);
  const upgradeReasons = upgrade ? mismatchReasons(upgrade.units) : [];

  const problems: string[] = [];
  if (!manifest.captures[REFERENCE]) problems.push(`the ${REFERENCE} reference was not rendered`);
  if (!manifest.captures[CANDIDATE]) problems.push("the skin was not rendered, so there is nothing to score");
  if (reference.unstyled) {
    problems.push(`the ${REFERENCE} reference looks unstyled: ${reference.reasons.join("; ")}`);
  }
  if (skin.compared === 0) problems.push("nothing was compared: no case has captures on both sides");

  const { summary } = skin;
  const skips = skipCounts(input.skipped);
  const sample = input.sample ?? null;
  const sampleNote = sample
    ? `<p class="warn">Sample: ${sample.size} of ${sample.of} cases, chosen deterministically across components and states. The rates describe this sample, not the whole app.</p>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>adopt report — ${esc(input.app)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style></head>
<body><main>
<h1>adopt report — ${esc(input.app)}${sample ? " (sample)" : ""}</h1>
<p class="intro">Skin scored against the ${REFERENCE === "tw3" ? "app as it is today (Tailwind 3)" : "Tailwind 4 render"}. A case matches when its computed styles are equal (colours within a tiny tolerance) and its element screenshot differs on under 0.5% of pixels, in every pseudo state. Rates count case × section units.</p>
${sampleNote}
<div class="summary">
<div class="stat"><b>${pct(summary.complete)}</b><span>complete cases (${summary.complete.matched} of ${summary.complete.total})</span></div>
<div class="stat"><b>${pct(summary.partial)}</b><span>partial cases (${summary.partial.matched} of ${summary.partial.total})</span></div>
<div class="stat"><b>${pct(summary.combined)}</b><span>combined (${summary.combined.matched} of ${summary.combined.total})</span></div>
<div class="stat"><b>${pct(summary.weighted)}</b><span>usage-weighted (${summary.weighted.matched} of ${summary.weighted.total} usages)</span></div>
<div class="stat"><b>${skips.total}</b><span>skipped usages (${skips.wrapper} wrapper · ${skips.unresolved} unresolved)</span></div>
<div class="stat"><b>${input.needsReview}</b><span>usages needing review</span></div>
<div class="stat"><b>${upgrade ? upgrade.matched : "—"}</b><span>tw3 → tw4 cases unchanged${upgrade ? ` (of ${upgrade.total})` : ""}</span></div>
</div>
${problems.length ? `<p class="warn">${problems.map(esc).join("<br>")}</p>` : ""}
${reasonsSection(reasons)}
${comparisonSection(REFERENCE === "tw3" ? "Skin vs the app today" : "Skin vs Tailwind 4", "Failing cases. Up to a few examples per reason show the computed-style differences and the element screenshots; the rest are listed by name.", skin, outDir, { cand: "skin" })}
${upgrade ? comparisonSection("Upgrade: Tailwind 3 vs Tailwind 4", "Differences between the app's own Tailwind 3 render and a plain Tailwind 4 build. Reported separately; not counted in the skin match rate.", upgrade, outDir, { cand: UPGRADE }) : ""}
</main></body></html>
`;

  const failing: FailingUnit[] = skin.units
    .filter((u) => !u.pass)
    .map((u) => ({
      caseId: u.caseId,
      section: u.section,
      component: u.render?.component ?? null,
      reasons: reasonsOfUnit(u),
      sources: sourcesOf(u),
    }));
  const json: ReportJson = {
    app: input.app,
    sample,
    skin: { total: skin.total, matched: skin.matched, compared: skin.compared, summary },
    upgrade: upgrade
      ? { total: upgrade.total, matched: upgrade.matched, compared: upgrade.compared, summary: upgrade.summary, reasons: upgradeReasons }
      : null,
    reference,
    reasons,
    skipped: skips,
    needsReview: input.needsReview,
    problems,
    failing,
  };

  return { skin, upgrade, reference, reasons, html, json, problems };
}

const TOP_REASONS = 5;

/** Evaluate, write report.html and summary.json and return the exit code. */
export function runReport(input: ReportInput, io: ReportIo): number {
  const cssFile = path.join(input.outDir, "css", `${referenceMode(input.manifest)}.css`);
  const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, "utf8") : null;
  const tw3File = path.join(input.outDir, "css", "tw3.css");
  const tw3Css = fs.existsSync(tw3File) ? fs.readFileSync(tw3File, "utf8") : null;
  const result = evaluate(input, css, tw3Css);

  const dir = input.reportDir ?? input.outDir;
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "report.html");
  fs.writeFileSync(file, result.html);
  const jsonFile = path.join(dir, "summary.json");
  fs.writeFileSync(jsonFile, JSON.stringify(result.json, null, 2));
  const { skin, upgrade, reasons } = result;
  const { summary } = skin;
  const skips = skipCounts(input.skipped);
  const lines = [
    "",
    input.sample
      ? `SAMPLE: ${input.sample.size} of ${input.sample.of} cases (deterministic; rates describe the sample)`
      : "",
    `skin vs ${referenceMode(input.manifest)} (case × section units)`,
    `  complete cases   ${tally(summary.complete)}`,
    `  partial cases    ${tally(summary.partial)}`,
    `  combined         ${tally(summary.combined)}`,
    `  usage-weighted   ${pct(summary.weighted)} (${summary.weighted.matched}/${summary.weighted.total} usages)`,
    `skipped ${skips.total} (wrapper ${skips.wrapper}, unresolved ${skips.unresolved}) · needs review ${input.needsReview}`,
  ].filter((l) => l !== "");
  if (upgrade) lines.push(`tw3→tw4 unchanged ${upgrade.matched}/${upgrade.total}`);
  if (reasons.length > 0) {
    lines.push("top mismatch reasons:");
    for (const r of reasons.slice(0, TOP_REASONS)) lines.push(`  ${r.reason}: ${r.cases} case(s)`);
  }
  io.log(`\n${lines.join("\n")}`);
  io.log(`wrote ${file}`);
  io.log(`wrote ${jsonFile}`);

  if (result.problems.length > 0) {
    for (const p of result.problems) io.error(`adopt check: ${p}`);
    return 1;
  }
  return 0;
}
