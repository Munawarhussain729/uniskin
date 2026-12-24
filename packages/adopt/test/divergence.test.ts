import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appCompatCss, buildStyles } from "../src/render/styles.js";

/**
 * Invented apps. Each one is a small Tailwind 3 project whose `tailwindcss`
 * is the adopt-bundled Tailwind 3 (the app declares 3.x and has it installed).
 */
const dirs: string[] = [];
const TAILWIND3 = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "node_modules", "tailwind3");

function tmpApp(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-divergence-"));
  dirs.push(root);
  fs.mkdirSync(path.join(root, "node_modules"), { recursive: true });
  fs.symlinkSync(TAILWIND3, path.join(root, "node_modules", "tailwindcss"), "dir");
  fs.writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({ name: "invented-app", private: true, dependencies: { tailwindcss: "3.3.3" } }),
  );
  for (const [rel, body] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, body);
  }
  return root;
}

const CONFIG = `module.exports = {
  content: ["./*.html"],
  theme: { extend: { colors: { brand: "#123456" } } },
  plugins: [],
};
`;

beforeEach(() => {
  vi.stubEnv("NODE_PATH", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("theme variables in the skin page", () => {
  // Cause: the Tailwind 4 theme was imported without a layer, so its :root
  // variables were unlayered and beat the Tailwind 3 palette that the compat
  // sheet declares in `base`. Colours then computed as oklch, not the rgb the
  // app renders today.
  it("imports the Tailwind 4 theme into the theme layer", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "app/globals.css": `@tailwind utilities;\n`,
      "app/styles.css": `.plain-rule { color: var(--color-red-600); }\n`,
      "index.html": `<div class="bg-brand"></div>`,
    });
    const out = await buildStyles({
      root,
      configPath: path.join(root, "tailwind.config.js"),
      uiCandidates: [],
    });
    const layer = out.others.indexOf("@layer theme");
    expect(layer).toBeGreaterThanOrEqual(0);
    expect(out.others.indexOf("--color-red-600")).toBeGreaterThan(layer);
  }, 120_000);
});

describe("utilities that compile differently under Tailwind 4", () => {
  // Cause: `rounded-full` is 9999px in Tailwind 3 and calc(infinity * 1px) in
  // Tailwind 4. Usage-site classes the rewrite keeps were therefore rounded
  // differently in the migrated app. The compat sheet now pins the Tailwind 3
  // rule for each such utility.
  it("pins the Tailwind 3 rule for a utility Tailwind 4 changed", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "index.css": `@tailwind utilities;\n`,
      "index.html": `<button class="rounded-full">x</button>`,
    });
    const compat = await appCompatCss(root, path.join(root, "tailwind.config.js"), "index.css");
    expect(compat).not.toBeNull();
    const pin = /\.rounded-full \{\s*border-radius: 9999px;\s*\}/.exec(compat!);
    expect(pin).not.toBeNull();
    // The pin sits outside the `base` layer, so it beats the migrated utilities.
    expect(pin!.index).toBeGreaterThan(compat!.indexOf("@layer base") + "@layer base".length);
    expect(compat!.slice(pin!.index).includes("@layer")).toBe(false);
  }, 120_000);

  // Utilities that match between the two versions are not pinned, and
  // utilities that need Tailwind's --tw-* reset are never pinned because a
  // pinned rule would not carry that reset.
  it("leaves matching utilities and --tw-dependent utilities alone", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "index.css": `@tailwind utilities;\n`,
      "index.html": `<div class="flex shadow-md"></div>`,
    });
    const compat = await appCompatCss(root, path.join(root, "tailwind.config.js"), "index.css");
    expect(compat).not.toBeNull();
    // The compat sheet carries no utilities, so any `.flex` or `.shadow-md` here is a pin.
    expect(compat).not.toContain(".flex");
    expect(compat).not.toContain(".shadow-md");
  }, 120_000);
});

describe("Tailwind 3 focus borders", () => {
  it("still outrank a plain border colour class, and nothing else", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "styles/index.css": `@tailwind base;\n@tailwind utilities;\ninput:focus, .field:focus { border-color: #2563eb; }\n`,
      "index.html": `<input class="border-brand p-4 focus:border-brand">`,
    });
    const compat = await appCompatCss(root, path.join(root, "tailwind.config.js"), "styles/index.css");
    expect(compat).toContain(":root :where(input:focus):where(.border-brand)");
    expect(compat).not.toContain(":where(.field:focus)");
  }, 120_000);
});
