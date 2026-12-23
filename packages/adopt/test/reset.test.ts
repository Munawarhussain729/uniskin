import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import type { Adapter, CssRuleObject } from "uniskin/adapter";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generate } from "../src/generate.js";

/**
 * A ported element must not pick up browser or default-theme styling for
 * anything the app does not set. The oracle is a plain element with Tailwind
 * preflight plus the skin's own base declarations applied inline (standing in
 * for the app's classes); it must compute exactly like the ported `ui-*` one.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "fixtures", "sample-app");
const TIMEOUT = 120_000;
const RESET = new Set(["revert", "revert-layer"]);

let browser: Browser;
let adapter: Adapter;
let sheet: string;

beforeAll(async () => {
  const generated = await generate({ dir: fixture });
  adapter = generated.adapter;

  // The generated skin imports "uniskin", so the file needs it in scope.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-reset-"));
  const require = createRequire(import.meta.url);
  const uniskinDir = path.dirname(path.dirname(require.resolve("uniskin")));
  fs.mkdirSync(path.join(dir, "node_modules"));
  fs.symlinkSync(uniskinDir, path.join(dir, "node_modules", "uniskin"), "junction");
  const skinFile = path.join(dir, "skin.mjs");
  fs.writeFileSync(skinFile, generated.code);

  const plugin = require.resolve("uniskin");
  const input = `@import "tailwindcss";\n@plugin "${plugin}" { adapter: "${skinFile}"; }\n`;
  const compiled = await compile(input, { base: path.resolve(here, ".."), onDependency: () => {} });
  sheet = compiled.build(["ui-button", "ui-input"]);

  browser = await chromium.launch();
}, TIMEOUT);

afterAll(async () => {
  await browser?.close();
});

/** The base declarations the skin sets itself (reset values excluded). */
function ownDeclarations(rule: CssRuleObject | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [prop, value] of Object.entries(rule ?? {})) {
    if (typeof value === "string" && !RESET.has(value)) out[prop] = value;
  }
  return out;
}

const cases = [
  { name: "button", tag: "button", cls: "ui-button", text: "Save" },
  { name: "input", tag: "input", cls: "ui-input", text: "" },
] as const;

describe("generated skin reset", () => {
  for (const c of cases) {
    it(`computes a ${c.name} like preflight plus its own declarations`, async () => {
      const decls = ownDeclarations(adapter.components?.[c.name]?.base);
      // Declared up front in the style attribute: setting them after load would
      // start the skin's own colour transitions in the oracle.
      const style = Object.entries(decls)
        .map(([prop, value]) => `${prop}: ${value}`)
        .join("; ")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;");
      const page = await browser.newPage();
      try {
        await page.setContent(
          `<!doctype html><html><head><style>${sheet}</style></head><body>` +
            `<${c.tag} id="ported" class="${c.cls}">${c.text}</${c.tag}>` +
            `<${c.tag} id="oracle" style="${style}">${c.text}</${c.tag}></body></html>`,
        );
        const computed = await page.evaluate(() => {
          const read = (el: Element) => {
            const s = getComputedStyle(el);
            return Object.fromEntries(Array.from(s, (p) => [p, s.getPropertyValue(p)]));
          };
          return {
            ported: read(document.getElementById("ported")!),
            oracle: read(document.getElementById("oracle")!),
          };
        });
        const mismatches = Object.keys(computed.oracle).filter(
          (p) => computed.ported[p] !== computed.oracle[p],
        );
        expect(mismatches.map((p) => `${p}: ${computed.oracle[p]} != ${computed.ported[p]}`)).toEqual([]);
      } finally {
        await page.close();
      }
    }, TIMEOUT);
  }
});
