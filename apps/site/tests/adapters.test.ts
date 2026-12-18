import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { VOCABULARY, type Adapter } from "uniskin/adapter";
import { checkAdapter } from "uniskin/conformance";
import bootstrap from "@uniskin/bootstrap";
import daisyui from "@uniskin/daisyui";
import flowbite from "@uniskin/flowbite";
import radix from "@uniskin/radix";
import shadcn from "@uniskin/shadcn";

const siteRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/* Same launch pattern as apps/playground/tests/compile.ts — the .bin shim is
   a .cmd on Windows, so invoke the CLI's JS entry with node. */
const tailwindCli = join(siteRoot, "node_modules", "@tailwindcss", "cli", "dist", "index.mjs");
const uniskinEntry = join(siteRoot, "node_modules", "uniskin", "dist", "index.js");

const ADAPTERS = { bootstrap, daisyui, flowbite, radix, shadcn } as const;
const SLOT_GROUPS = ["intents", "styles", "sizes", "states", "variants"] as const;

/** Every `ui-<comp> ui-<mod>` combination the adapter defines itself. */
function slotCombos(adapter: Adapter): [string, string][] {
  const out: [string, string][] = [];
  for (const [name, def] of Object.entries(adapter.components ?? {})) {
    if (!def) continue;
    for (const group of SLOT_GROUPS) {
      for (const key of Object.keys(def[group] ?? {})) out.push([name, key]);
    }
  }
  return out;
}

/** Compile a temp project using the adapter (loaded by absolute path). */
function compileFor(pkg: string, content: string): string {
  const dir = mkdtempSync(join(tmpdir(), `uniskin-${pkg}-`));
  const adapterEntry = join(siteRoot, "node_modules", "@uniskin", pkg, "dist", "index.js")
    .replaceAll("\\", "/");
  writeFileSync(join(dir, "index.html"), content);
  writeFileSync(
    join(dir, "in.css"),
    `@import "tailwindcss";\n@plugin "${uniskinEntry.replaceAll("\\", "/")}" { adapter: "${adapterEntry}"; };\n`,
  );
  const out = join(dir, "out.css");
  execFileSync(process.execPath, [tailwindCli, "-i", join(dir, "in.css"), "-o", out], {
    cwd: dir,
    stdio: "pipe",
  });
  return readFileSync(out, "utf8");
}

describe.each(Object.entries(ADAPTERS))("published adapter @uniskin/%s", (pkg, adapter) => {
  const report = checkAdapter(adapter);

  it("has the adapter shape", () => {
    expect(adapter.name).toBe(pkg);
    expect(adapter.components).toBeTypeOf("object");
  });

  it("covers every documented combination (checkAdapter complete)", () => {
    expect(report.unknownSlots).toEqual([]);
    expect(report.covered).toBe(report.total);
  });

  it("emits CSS for every combination it covers", () => {
    const classes = [
      ...VOCABULARY.map((n) => `ui-${n}`),
      ...slotCombos(adapter).map(([c, m]) => `ui-${c} ui-${m}`),
    ];
    const css = compileFor(
      pkg,
      classes.map((c) => `<div class="${c}"></div>`).join("\n"),
    );
    for (const name of VOCABULARY) {
      expect(css, `base .ui-${name}`).toContain(`.ui-${name}`);
    }
    for (const [c, m] of slotCombos(adapter)) {
      expect(css, `compound .ui-${c}.ui-${m}`).toContain(`.ui-${c}.ui-${m}`);
    }
  });
});
