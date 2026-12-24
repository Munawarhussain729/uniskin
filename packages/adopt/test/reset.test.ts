import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "@playwright/test";
import { compile } from "@tailwindcss/node";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generate } from "../src/generate.js";

/**
 * A ported element must not pick up browser or default-theme styling for
 * anything the app does not set. Each case compares a ported `ui-*` element
 * with the same element built from the app's own classes, computed in Chromium.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "fixtures", "sample-app");
const TIMEOUT = 120_000;

let browser: Browser;
let sheet: string;

beforeAll(async () => {
  const generated = await generate({ dir: fixture });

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

/**
 * Hover states against the app's own classes. The oracle compiles the fixture
 * Button's class strings (cva output merged with tailwind-merge, as `cn` does)
 * with the app's Tailwind config, so the reference is the app's real CSS, not
 * a hand-written copy of it.
 */
const APP_BASE = "inline-flex items-center justify-center rounded-md text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none";
const APP_COLOR = {
  default: "bg-brand text-brand-fg hover:bg-brand/80",
  danger: "bg-danger text-danger-fg hover:bg-danger/80",
};
const APP_VARIANT = {
  outline: "border border-current bg-transparent",
  ghost: "bg-transparent text-current",
};
const APP_SIZE = "h-10 px-4 py-2";

const stateCases = [
  {
    name: "default",
    skin: "ui-button",
    app: [APP_BASE, APP_COLOR.default, APP_SIZE],
  },
  {
    name: "outline",
    skin: "ui-button ui-variant-outline",
    app: [APP_BASE, APP_COLOR.default, APP_VARIANT.outline, APP_SIZE],
  },
  {
    name: "ghost",
    skin: "ui-button ui-variant-ghost",
    app: [APP_BASE, APP_COLOR.default, APP_VARIANT.ghost, APP_SIZE, "text-brand"],
  },
  {
    name: "danger with outline",
    skin: "ui-button ui-color-danger ui-variant-outline",
    app: [
      APP_BASE,
      APP_COLOR.danger,
      APP_VARIANT.outline,
      APP_SIZE,
      "text-danger hover:bg-danger hover:text-danger-fg",
    ],
  },
];

describe("generated skin hover states", () => {
  let appSheet: string;

  beforeAll(async () => {
    const globals = fs
      .readFileSync(path.join(fixture, "app", "globals.css"), "utf8")
      .replace(/@tailwind [a-z]+;/g, "");
    const { twMerge } = await import("tailwind-merge");
    const candidates = [
      ...new Set(stateCases.flatMap((c) => twMerge(...c.app).split(" "))),
    ].filter(Boolean);
    const compiled = await compile(
      `@import "tailwindcss";\n@config "${path.join(fixture, "tailwind.config.js")}";\n`,
      { base: path.resolve(here, ".."), onDependency: () => {} },
    );
    appSheet = globals + compiled.build(candidates);
  }, TIMEOUT);

  for (const c of stateCases) {
    it(`matches the app's classes for ${c.name}, at rest and on hover`, async () => {
      const { twMerge } = await import("tailwind-merge");
      const appClass = twMerge(...c.app);
      const page = await browser.newPage();
      try {
        await page.setContent(
          `<!doctype html><html><head><style>${sheet}</style></head><body>` +
            `<button id="ported" class="${c.skin}" style="display:block;margin:40px">Save</button>` +
            `<button id="app" class="${appClass}" style="display:block;margin:40px">Save</button>` +
            `</body></html>`,
        );
        await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
        await page.addStyleTag({ content: appSheet });
        const read = (id: string) =>
          page.evaluate((sel) => {
            const s = getComputedStyle(document.getElementById(sel)!);
            return Object.fromEntries(Array.from(s, (p) => [p, s.getPropertyValue(p)]));
          }, id);
        const results: Record<string, { ported: Record<string, string>; app: Record<string, string> }> = {};
        for (const state of ["rest", "hover"] as const) {
          if (state === "hover") {
            await page.hover("#ported");
            const ported = await read("ported");
            await page.hover("#app");
            results.hover = { ported, app: await read("app") };
          } else {
            await page.mouse.move(0, 0);
            results.rest = { ported: await read("ported"), app: await read("app") };
          }
        }
        for (const state of ["rest", "hover"] as const) {
          const { ported, app } = results[state]!;
          const mismatches = Object.keys(app).filter((p) => ported[p] !== app[p]);
          expect(
            mismatches.map((p) => `${state} ${p}: app ${app[p]} != ported ${ported[p]}`),
          ).toEqual([]);
        }
      } finally {
        await page.close();
      }
    }, TIMEOUT);
  }
});
