import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildStyles } from "../src/render/styles.js";

const fixture = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "fixtures",
  "sample-app",
);

const dirs: string[] = [];
function tmpApp(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-styles-"));
  dirs.push(root);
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

const OPTS = (root: string) => ({
  root,
  configPath: path.join(root, "tailwind.config.js"),
  uiCandidates: [],
});

beforeEach(() => {
  vi.stubEnv("NODE_PATH", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("tailwind entry selection", () => {
  it("picks the stylesheet that holds @tailwind utilities, not the first candidate", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      // Sorts first but is not the Tailwind entry.
      "a/styles.css": `.plain-rule { color: red; }\n`,
      // Only SCSS can hold the directive here.
      "b/globals.scss": `@tailwind base;\n@tailwind utilities;\n`,
      "index.html": `<div class="bg-brand"></div>`,
    });
    const out = await buildStyles(OPTS(root));
    expect(out.tw3).not.toBeNull();
    expect(out.tw3).toContain(".bg-brand");
  }, 120_000);

  it("fails with a --css hint when no stylesheet has @tailwind utilities", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "app/globals.css": `:root { --x: 1; }\n`,
    });
    await expect(buildStyles(OPTS(root))).rejects.toThrow(/--css/);
  });

  it("fails when an explicit --css file has no @tailwind utilities", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "globals.css": `@tailwind utilities;\n`,
      "other.css": `:root { --x: 1; }\n`,
    });
    await expect(buildStyles({ ...OPTS(root), css: "other.css" })).rejects.toThrow(
      /other\.css has no "@tailwind utilities"/,
    );
  });
});

describe("launch-directory independence", () => {
  it("builds the tw3 baseline from the app root and restores the caller's cwd", async () => {
    const launch = fs.mkdtempSync(path.join(os.tmpdir(), "adopt-launch-"));
    dirs.push(launch);
    const before = process.cwd();
    process.chdir(launch);
    try {
      const out = await buildStyles(OPTS(fixture));
      expect(out.tw3).toContain("inline-flex");
      expect(process.cwd()).toBe(fs.realpathSync(launch));
    } finally {
      process.chdir(before);
    }
  }, 180_000);
});

describe("tailwind v4 resolution", () => {
  it("resolves @import \"tailwindcss\" to adopt's Tailwind 4, not the app's installed v3", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "globals.css": `@tailwind utilities;\n@layer base { .app-base-rule { color: blue; } }\n`,
      "index.html": `<div class="bg-brand"></div>`,
      // A fake Tailwind 3 install. Its index.css carries a sentinel rule
      // that must never reach the Tailwind 4 build.
      "node_modules/tailwindcss/package.json": JSON.stringify({
        name: "tailwindcss",
        version: "3.4.17",
        main: "index.js",
        style: "index.css",
      }),
      "node_modules/tailwindcss/index.js": `module.exports = () => ({ postcssPlugin: "fake-tw3", Once() {} });\n`,
      "node_modules/tailwindcss/index.css": `.fake-v3-sentinel { color: red; }\n`,
    });
    const out = await buildStyles(OPTS(root));
    expect(out.tw4).not.toContain("fake-v3-sentinel");
    expect(out.base).not.toContain("fake-v3-sentinel");
    expect(out.tw4).toContain(".bg-brand");
    expect(out.tw4).toMatch(/^\/\*! tailwindcss v4\./);
  }, 120_000);
});

describe("relative stylesheet imports", () => {
  it("inlines them into the reference and the shared base", async () => {
    const root = tmpApp({
      "tailwind.config.js": CONFIG,
      "styles/index.css": `@tailwind base;\n@tailwind utilities;\n@import './icons.css';\n.after { color: blue; }\n`,
      "styles/icons.css": `@import "./deep/more.css";\n.icon { color: red; }\n`,
      "styles/deep/more.css": `.deep { color: green; }\n`,
      "index.html": `<div></div>`,
    });
    const out = await buildStyles({ ...OPTS(root), css: "styles/index.css" });
    for (const sheet of [out.tw3!, out.base]) {
      expect(sheet).toContain(".icon");
      expect(sheet).toContain(".deep");
      expect(sheet).not.toContain("@import");
      // Imported rules come first, as Next's css-loader orders them.
      expect(sheet.indexOf(".icon")).toBeLessThan(sheet.indexOf(".after"));
    }
    expect(out.notes.join("\n")).not.toContain("compile failed");
  }, 120_000);
});
