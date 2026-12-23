import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compileUtilityClasses } from "../src/twcompile.js";

/**
 * An invented app that still has Tailwind 3 installed. Its `tailwindcss`
 * package has no `theme.css` (that file only exists in Tailwind 4), so any
 * `tailwindcss/theme.css` lookup from the app root must not be used.
 */
describe("compileUtilityClasses on an app with Tailwind 3 installed", () => {
  let app: string;

  beforeEach(() => {
    // Vitest exports NODE_PATH with a hoisted Tailwind 4, which would hide the
    // bug. A real CLI run has no NODE_PATH, so clear it for this test.
    vi.stubEnv("NODE_PATH", "");
    app = mkdtempSync(path.join(tmpdir(), "adopt-tw3-app-"));
    const v3 = path.join(app, "node_modules", "tailwindcss");
    mkdirSync(v3, { recursive: true });
    writeFileSync(
      path.join(v3, "package.json"),
      JSON.stringify({ name: "tailwindcss", version: "3.4.17", main: "index.js" }),
    );
    writeFileSync(path.join(v3, "index.js"), "module.exports = {};\n");
    writeFileSync(
      path.join(app, "package.json"),
      JSON.stringify({ name: "invented-app", private: true, version: "0.0.0" }),
    );
    writeFileSync(
      path.join(app, "tailwind.config.js"),
      "module.exports = { content: [], theme: { extend: { colors: { brand: '#123456' } } } };\n",
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(app, { recursive: true, force: true });
  });

  it("compiles v4 utilities without resolving the app's Tailwind 3 install", async () => {
    const out = await compileUtilityClasses({
      base: app,
      configPath: path.join(app, "tailwind.config.js"),
      candidates: ["bg-brand"],
    });

    const rules = out.rules.get("bg-brand");
    expect(rules?.length ?? 0).toBeGreaterThan(0);
    expect(JSON.stringify(rules)).toContain("#123456");
  }, 60_000);
});
