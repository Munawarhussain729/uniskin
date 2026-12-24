import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { resolveAdapter } from "uniskin";
import type { ComponentName } from "uniskin/adapter";
import { enumerateCases, type RenderCase } from "../cases.js";
import type { Io } from "../cli/main.js";
import { findTailwindConfig, generate } from "../generate.js";
import { vocabularyName } from "../plan.js";
import { bundleCases } from "../render/bundle.js";
import { captureRenders } from "../render/capture.js";
import { buildStyles } from "../render/styles.js";
import { scanApp } from "../scan.js";
import { runReport } from "../report.js";

export interface CheckCommandOptions {
  dir: string;
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
  out?: string;
  skin?: string;
  css?: string;
  /** Score only a deterministic sample of this many cases. */
  sample?: number;
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * A deterministic sample of `size` cases. Cases are grouped by component and
 * state; each group is ordered by a hash of the case id, then the groups are
 * taken in turn (round-robin), so every component and state is represented
 * before any one of them gets a second case. Output keeps the input order.
 */
export function sampleCases(cases: RenderCase[], size: number): RenderCase[] {
  if (size >= cases.length) return cases;
  const groups = new Map<string, RenderCase[]>();
  for (const c of cases) {
    const key = `${c.component}\u0000${c.state}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  const ordered = [...groups.keys()].sort().map((key) =>
    groups.get(key)!.sort((a, b) => fnv1a(a.id) - fnv1a(b.id) || a.id.localeCompare(b.id)),
  );
  const chosen = new Set<string>();
  for (let round = 0; chosen.size < size; round++) {
    const picks = ordered.filter((g) => round < g.length).map((g) => g[round]!);
    if (picks.length === 0) break;
    for (const c of picks) {
      if (chosen.size < size) chosen.add(c.id);
    }
  }
  return cases.filter((c) => chosen.has(c.id));
}

function htmlShell(mode: string, extraCss: string[], skinHasBase: boolean): string {
  const links = [
    `<link rel="stylesheet" href="/page.css">`,
    // A skin sheet built from a Tailwind 3 app already carries its styles.
    // Tailwind 3 renders exactly what the app ships: its entry build, then the
    // other stylesheets in the order the app imports them.
    ...(mode === "tw3"
      ? ["tw3", "others"]
      : mode === "skin" && skinHasBase
        ? ["skin"]
        : ["base", mode]
    ).map(
      (name) => `<link rel="stylesheet" href="/${name}.css">`,
    ),
    ...extraCss.map((f) => `<link rel="stylesheet" href="/${path.basename(f)}">`),
  ];
  return `<!doctype html>
<html lang="en" data-mode="${mode}">
<head>
<meta charset="utf-8">
<title>adopt check — ${mode}</title>
${links.join("\n")}
</head>
<body>
<div id="root"></div>
<script type="module" src="/entry.js"></script>
</body>
</html>
`;
}

/**
 * `adopt check` — render every used case with the app's own Tailwind,
 * with Tailwind 4, and with the generated skin. Comparison/report land
 * in the next iteration; this produces the manifests + screenshots.
 */
export async function runCheck(opts: CheckCommandOptions, io: Io): Promise<number> {
  const root = path.resolve(opts.dir);
  const out = path.resolve(opts.out ?? "adopt-check");
  const buildDir = path.join(out, "page");
  const cssDir = path.join(out, "css");
  const skinSrcDir = path.join(out, "skinsrc");
  fs.mkdirSync(skinSrcDir, { recursive: true });

  const scan = scanApp(root, {
    components: opts.components,
    vocabulary: opts.vocabulary,
  });
  const components = scan.components.filter((c) => vocabularyName(c) !== null);
  if (components.length === 0) {
    throw new Error("adopt check: no scannable cva components map to the uniskin vocabulary");
  }

  // The skin file lives in skinsrc/ next to a node_modules symlink so its
  // `import "uniskin"` resolves no matter where the output dir is.
  const uniskinPkg = path.dirname(
    path.dirname(createRequire(import.meta.url).resolve("uniskin")),
  );
  fs.mkdirSync(path.join(skinSrcDir, "node_modules"), { recursive: true });
  fs.rmSync(path.join(skinSrcDir, "node_modules", "uniskin"), { force: true, recursive: true });
  fs.symlinkSync(uniskinPkg, path.join(skinSrcDir, "node_modules", "uniskin"), "dir");
  const skinPath = path.join(skinSrcDir, "skin.mjs");
  if (opts.skin) {
    const src = path.resolve(opts.skin);
    // place it beside uniskin, then validate that it loads as an adapter
    fs.copyFileSync(src, skinPath);
    resolveAdapter(skinPath, { base: skinSrcDir });
  } else {
    const gen = await generate({
      dir: root,
      components: opts.components,
      vocabulary: opts.vocabulary,
      css: opts.css,
      scan,
    });
    fs.writeFileSync(skinPath, gen.code);
    for (const s of gen.report.skippedComponents)
      io.log(`  skipped ${s.name}: ${s.reason}`);
    for (const u of gen.report.uncompiled)
      io.log(`  no rule: ${u.component} ${u.slot} — "${u.className}"`);
    for (const e of gen.report.unmappedExtras)
      io.log(`  unmapped extra in ${e.component} (${e.condition}): ${e.classes.join(" ")}`);
    for (const n of gen.report.notes) io.log(`  note: ${n}`);
  }

  const enumerated = enumerateCases(scan);
  const { skipped, notes } = enumerated;
  for (const s of skipped) {
    io.log(`  skipped case ${s.component} at ${s.file}:${s.line}: ${s.reason}`);
  }
  if (enumerated.cases.length === 0) {
    throw new Error("adopt check: no renderable cases — every usage needs review");
  }
  const cases = opts.sample ? sampleCases(enumerated.cases, opts.sample) : enumerated.cases;
  const sample =
    opts.sample !== undefined && cases.length < enumerated.cases.length
      ? { size: cases.length, of: enumerated.cases.length }
      : undefined;
  if (sample) {
    io.log(
      `SAMPLE: ${sample.size} of ${sample.of} cases (deterministic; rates describe the sample)`,
    );
  }

  const configPath = findTailwindConfig(root);
  if (!configPath)
    throw new Error(`adopt check: no tailwind.config.* found under ${root}`);

  const uiCandidates = [...new Set(cases.flatMap((c) => c.skinClasses))];
  const styles = await buildStyles({
    root,
    configPath,
    css: opts.css,
    skinPath,
    uiCandidates,
  });
  for (const n of [...notes, ...styles.notes]) io.log(`  note: ${n}`);

  fs.mkdirSync(cssDir, { recursive: true });
  fs.writeFileSync(path.join(cssDir, "base.css"), styles.base);
  fs.writeFileSync(path.join(cssDir, "others.css"), styles.others);
  fs.writeFileSync(path.join(cssDir, "tw4.css"), styles.tw4);
  if (styles.skin !== null) fs.writeFileSync(path.join(cssDir, "skin.css"), styles.skin);
  if (styles.tw3 !== null) fs.writeFileSync(path.join(cssDir, "tw3.css"), styles.tw3);

  const bundle = await bundleCases({
    root,
    cases,
    components,
    buildDir,
    themeClass: styles.themeClass,
  });
  for (const s of bundle.stubs) {
    io.log(`  stubbed ${s.specifier} (imported by ${s.importer})`);
  }

  const modes = [
    ...(styles.tw3 !== null ? ["tw3"] : []),
    "tw4",
    ...(styles.skin !== null ? ["skin"] : []),
  ];
  for (const mode of modes) {
    fs.writeFileSync(
      path.join(buildDir, `${mode}.html`),
      htmlShell(mode, bundle.extraCss, styles.skinHasBase),
    );
  }

  const manifest = await captureRenders({
    app: path.basename(root),
    buildDir,
    cssDir,
    outDir: out,
    modes,
    cases,
    stubs: bundle.stubs,
    notes: [...notes, ...styles.notes],
    themeClass: styles.themeClass,
  });

  const perMode = modes
    .map((m) => `${m}: ${Object.keys(manifest.captures[m] ?? {}).length} sections`)
    .join(", ");
  io.log(
    `\n${cases.length} cases · modes ${modes.join("/")} · ${perMode}\n` +
      `wrote ${path.join(out, "manifest.json")} + screenshots`,
  );
  return runReport(
    {
      app: path.basename(root),
      manifest,
      outDir: out,
      skipped,
      needsReview: scan.usages.filter((u) => u.label === "needs review").length,
      sample,
    },
    io,
  );
}
