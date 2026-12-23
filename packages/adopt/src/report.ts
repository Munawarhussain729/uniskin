import fs from "node:fs";
import path from "node:path";
import {
  assessReference,
  compareModes,
  mismatchReasons,
  sourcesOf,
  type Comparison,
  type MismatchReason,
  type PseudoCheck,
  type RateStat,
  type ReferenceAssessment,
  type UnitResult,
} from "./compare.js";
import type { CasesResult } from "./cases.js";
import type { CaptureManifest } from "./render/capture.js";

/**
 * Scores the skin against the Tailwind 4 reference (and the upgrade from
 * Tailwind 3), writes a self-contained report.html and returns the exit code.
 */

export interface ReportInput {
  app: string;
  manifest: CaptureManifest;
  /** Output dir holding manifest.json, shots/ and css/. */
  outDir: string;
  /** Usages that produced no cases, with why (from enumerateCases). */
  skipped: CasesResult["skipped"];
  /** Usages the scan labelled "needs review". */
  needsReview: number;
}

export interface ReportIo {
  log: (m: string) => void;
  error: (m: string) => void;
}

export interface ReportResult {
  skin: Comparison;
  upgrade: Comparison | null;
  reference: ReferenceAssessment;
  /** Failing skin cases grouped by reason, most frequent first. */
  reasons: MismatchReason[];
  html: string;
  /** Zero on success, otherwise the reasons the report cannot be trusted. */
  problems: string[];
}

const REFERENCE = "tw4";
const CANDIDATE = "skin";
const UPGRADE = "tw3";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dataUri(outDir: string, shot: string | null, extra?: Buffer | null): string | null {
  if (extra) return `data:image/png;base64,${extra.toString("base64")}`;
  if (!shot) return null;
  const file = path.join(outDir, shot);
  if (!fs.existsSync(file)) return null;
  return `data:image/png;base64,${fs.readFileSync(file).toString("base64")}`;
}

function describeProblem(p: PseudoCheck["problems"][number]): string {
  switch (p.kind) {
    case "style":
      return `<li><code>${esc(p.prop)}</code>: tw4 <code>${esc(p.reference || "—")}</code> → skin <code>${esc(p.candidate || "—")}</code></li>`;
    case "pixel":
      return p.sizeMismatch
        ? `<li>screenshot size differs</li>`
        : `<li>${(p.ratio * 100).toFixed(2)}% of element pixels differ</li>`;
    case "missing":
      return `<li>capture missing on the ${p.side === "reference" ? "tw4 reference" : "compared"} side</li>`;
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

function renderUnit(u: UnitResult, outDir: string, labels: { ref: string; cand: string }): string {
  const r = u.render;
  const sources = sourcesOf(u)
    .map((s) => `<li><code>${esc(s.file)}:${s.line}</code></li>`)
    .join("");
  const where = sources ? `<ul class="sources">${sources}</ul>` : `<p class="meta">unknown source</p>`;
  const tags = r?.partial ? ` <span class="tag">partial className</span>` : "";
  const title = r ? `${esc(r.component)} — ${esc(r.desc)}` : esc(u.caseId);
  const checks = u.checks
    .filter((c) => c.problems.length > 0)
    .map((c) => {
      const figures = [
        ["tw4", dataUri(outDir, c.referenceShot)],
        [labels.cand, dataUri(outDir, c.candidateShot)],
        ["diff", dataUri(outDir, null, c.diffPng)],
      ]
        .filter((f): f is [string, string] => f[1] !== null)
        .map(([name, src]) => `<figure><img alt="${esc(name)} ${esc(c.pseudo)}" src="${src}"><figcaption>${esc(name)}</figcaption></figure>`)
        .join("");
      return `<div class="check"><h4>${esc(c.pseudo)}</h4><ul>${c.problems.map(describeProblem).join("")}</ul><div class="shots">${figures}</div></div>`;
    })
    .join("");
  const absent = u.absent ? `<p class="warn">no capture on either side</p>` : "";
  const captureError =
    u.captureError !== null ? `<p class="warn">capture error: ${esc(u.captureError)}</p>` : "";
  return `<article class="unit"><header><strong>${title}</strong>${tags} <span class="meta">${esc(u.section)}</span>${where}</header>${captureError}${absent}${checks}</article>`;
}

function reasonsSection(reasons: MismatchReason[]): string {
  if (reasons.length === 0) return `<section><h2>Mismatch reasons</h2><p class="ok">No failing cases.</p></section>`;
  const rows = reasons
    .map((r) => `<tr><td><code>${esc(r.reason)}</code></td><td>${r.cases}</td></tr>`)
    .join("");
  return `<section><h2>Top mismatch reasons (skin vs tw4)</h2><p class="intro">Failing cases, counted once per reason.</p><table class="reasons"><thead><tr><th>Reason</th><th>Cases</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function comparisonSection(
  heading: string,
  intro: string,
  cmp: Comparison,
  outDir: string,
  labels: { ref: string; cand: string },
): string {
  const failing = cmp.units.filter((u) => !u.pass);
  const body = failing.length
    ? failing.map((u) => renderUnit(u, outDir, labels)).join("\n")
    : `<p class="ok">No differences.</p>`;
  const passing = cmp.units.filter((u) => u.pass);
  const passList = passing.length
    ? `<details><summary>${passing.length} matching cases</summary><ul>${passing
        .map((u) => `<li>${esc(u.render ? `${u.render.component} — ${u.render.desc}` : u.caseId)} · ${esc(u.section)}</li>`)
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

  const problems: string[] = [];
  if (!manifest.captures[REFERENCE]) problems.push("the tw4 reference was not rendered");
  if (!manifest.captures[CANDIDATE]) problems.push("the skin was not rendered, so there is nothing to score");
  if (reference.unstyled) {
    problems.push(`the tw4 reference looks unstyled: ${reference.reasons.join("; ")}`);
  }
  if (skin.compared === 0) problems.push("nothing was compared: no case has captures on both sides");

  const { summary } = skin;
  const skips = skipCounts(input.skipped);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>adopt report — ${esc(input.app)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style></head>
<body><main>
<h1>adopt report — ${esc(input.app)}</h1>
<p class="intro">Skin scored against the Tailwind 4 render. A case matches when its computed styles are equal (colours within a tiny tolerance) and its element screenshot differs on under 0.5% of pixels, in every pseudo state. Rates count case × section units.</p>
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
${comparisonSection("Skin vs Tailwind 4", "Failing cases. Each shows the computed-style differences and the element screenshots.", skin, outDir, { ref: "tw4", cand: "skin" })}
${upgrade ? comparisonSection("Upgrade: Tailwind 3 vs Tailwind 4", "Differences between the app's own Tailwind 3 render and Tailwind 4. Reported separately; not counted in the skin match rate.", upgrade, outDir, { ref: "tw4", cand: "tw3" }) : ""}
</main></body></html>
`;

  return { skin, upgrade, reference, reasons, html, problems };
}

const TOP_REASONS = 5;

/** Evaluate, write report.html beside the manifest and return the exit code. */
export function runReport(input: ReportInput, io: ReportIo): number {
  const cssFile = path.join(input.outDir, "css", "tw4.css");
  const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, "utf8") : null;
  const tw3File = path.join(input.outDir, "css", "tw3.css");
  const tw3Css = fs.existsSync(tw3File) ? fs.readFileSync(tw3File, "utf8") : null;
  const result = evaluate(input, css, tw3Css);

  const file = path.join(input.outDir, "report.html");
  fs.writeFileSync(file, result.html);
  const { skin, upgrade, reasons } = result;
  const { summary } = skin;
  const skips = skipCounts(input.skipped);
  const lines = [
    "",
    "skin vs tw4 (case × section units)",
    `  complete cases   ${tally(summary.complete)}`,
    `  partial cases    ${tally(summary.partial)}`,
    `  combined         ${tally(summary.combined)}`,
    `  usage-weighted   ${pct(summary.weighted)} (${summary.weighted.matched}/${summary.weighted.total} usages)`,
    `skipped ${skips.total} (wrapper ${skips.wrapper}, unresolved ${skips.unresolved}) · needs review ${input.needsReview}`,
  ];
  if (upgrade) lines.push(`tw3→tw4 unchanged ${upgrade.matched}/${upgrade.total}`);
  if (reasons.length > 0) {
    lines.push("top mismatch reasons:");
    for (const r of reasons.slice(0, TOP_REASONS)) lines.push(`  ${r.reason}: ${r.cases} case(s)`);
  }
  io.log(`\n${lines.join("\n")}`);
  io.log(`wrote ${file}`);

  if (result.problems.length > 0) {
    for (const p of result.problems) io.error(`adopt check: ${p}`);
    return 1;
  }
  return 0;
}
