import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { resolveAdapter } from "uniskin";
import { enumerateCases } from "../cases.js";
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
  out?: string;
  skin?: string;
  css?: string;
}

function htmlShell(mode: string, withBase: boolean, extraCss: string[]): string {
  const links = [
    `<link rel="stylesheet" href="/page.css">`,
    ...(withBase ? [`<link rel="stylesheet" href="/base.css">`] : []),
    `<link rel="stylesheet" href="/${mode}.css">`,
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

  const scan = scanApp(root, { components: opts.components });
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
    // validate it loads as an adapter, then place it beside uniskin
    resolveAdapter(src, { base: path.dirname(src) });
    fs.copyFileSync(src, skinPath);
  } else {
    const gen = await generate({ dir: root, components: opts.components, css: opts.css, scan });
    fs.writeFileSync(skinPath, gen.code);
    for (const s of gen.report.skippedComponents)
      io.log(`  skipped ${s.name}: ${s.reason}`);
    for (const u of gen.report.uncompiled)
      io.log(`  no rule: ${u.component} ${u.slot} — "${u.className}"`);
    for (const e of gen.report.unmappedExtras)
      io.log(`  unmapped extra in ${e.component} (${e.condition}): ${e.classes.join(" ")}`);
    for (const n of gen.report.notes) io.log(`  note: ${n}`);
  }

  const { cases, skipped, notes } = enumerateCases(scan);
  for (const s of skipped) {
    io.log(`  skipped case ${s.component} at ${s.file}:${s.line}: ${s.reason}`);
  }
  if (cases.length === 0) {
    throw new Error("adopt check: no renderable cases — every usage needs review");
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
      htmlShell(mode, mode !== "tw3", bundle.extraCss),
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
      skipped: skipped.length,
      needsReview: scan.usages.filter((u) => u.label === "needs review").length,
    },
    io,
  );
}
