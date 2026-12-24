import { writeFileSync } from "node:fs";
import path from "node:path";
import type { ComponentName } from "uniskin/adapter";
import type { Io } from "../cli/main.js";
import { findTailwindConfig, generate } from "../generate.js";
import { appCompatCss } from "../render/styles.js";

export interface GenerateCommandOptions {
  dir: string;
  components?: string[];
  vocabulary?: Record<string, ComponentName>;
  name?: string;
  out?: string;
  css?: string;
}

/** `adopt generate` — compile the scanned class lists into a defineAdapter skin. */
export async function runGenerate(opts: GenerateCommandOptions, io: Io): Promise<number> {
  const { code, report } = await generate({
    dir: opts.dir,
    components: opts.components,
    vocabulary: opts.vocabulary,
    name: opts.name,
    css: opts.css,
  });

  const out = path.resolve(opts.out ?? `uniskin-${report.adapter}.mjs`);

  // A Tailwind 3 app keeps its own styles, as built today, when it moves to
  // Tailwind 4: this file replaces its old entry stylesheet's content.
  const root = path.resolve(opts.dir);
  const config = findTailwindConfig(root);
  let compat: string | null = null;
  try {
    if (config) compat = await appCompatCss(root, config, opts.css);
  } catch (e) {
    io.error(`error: ${(e as Error).message}`);
    return 1;
  }
  writeFileSync(out, code);
  const compatFile = out.replace(/\.mjs$/, "") + ".compat.css";
  if (compat) writeFileSync(compatFile, compat);

  for (const c of report.components) io.log(`  ${c.component} → .ui-${c.slot}`);
  for (const s of report.skippedComponents)
    io.log(`  skipped ${s.name}: ${s.reason}`);
  for (const u of report.uncompiled)
    io.log(`  no rule: ${u.component} ${u.slot} — "${u.className}"`);
  for (const e of report.unmappedExtras)
    io.log(`  unmapped extra in ${e.component} (${e.condition}): ${e.classes.join(" ")}`);
  for (const v of report.varGaps)
    io.log(`  var not carried over: ${v} (resolves from the app's stylesheet)`);
  for (const n of report.notes) io.log(`  note: ${n}`);

  io.log(
    `\n${report.components.length} components · config ${report.configPath} · ` +
      `tw-merge ${report.twMerge}` +
      (report.css
        ? ` · vars ${report.css.file} (${report.css.light} light, ${report.css.dark} dark)`
        : "") +
      (report.keyframes.length ? ` · keyframes ${report.keyframes.join(", ")}` : ""),
  );
  io.log(`wrote ${out}`);
  if (compat) io.log(`wrote ${compatFile} (import it after "tailwindcss", in place of the old stylesheet)`);
  return 0;
}
