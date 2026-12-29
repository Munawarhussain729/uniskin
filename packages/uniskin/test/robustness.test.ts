import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main } from "../src/cli/main.js";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";
import { mergeAdapter } from "../src/merge.js";

let dir: string;
let out: string[];
const io = { log: (m: string) => out.push(m), error: (m: string) => out.push(m), confirm: async () => true, run: () => 0 };
const run = (...argv: string[]) => main(argv, io as never, dir);
const write = (name: string, text: string) => writeFileSync(path.join(dir, name), text);

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "uniskin-robust-"));
  out = [];
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("adapter input", () => {
  it("keeps the default when a token value is undefined", () => {
    const merged = mergeAdapter(defaultAdapter, {
      name: "x",
      tokens: { "--ui-primary": undefined as unknown as string },
    });
    expect(merged.tokens!["--ui-primary"]).toBe(defaultAdapter.tokens!["--ui-primary"]);
    expect(() => buildRules(merged, "ui", defaultKeyframes)).not.toThrow();
  });

  it("treats keyframe names literally when re-prefixing", () => {
    const merged = mergeAdapter(defaultAdapter, {
      name: "x",
      keyframes: { "fade(in": { from: { opacity: "0" } } },
    });
    expect(() => buildRules(merged, "uk", defaultKeyframes)).not.toThrow();
  });
});

describe("uniskin check", () => {
  it("fails when there is no file to check", async () => {
    write("page.txt", '<div class="ui-nonsense"></div>');
    expect(await run("check")).toBe(1);
    expect(out.join("\n")).toContain("No files to check");
  });

  it.each(["uk", "uk-"])("reads --prefix %s like the plugin does", async (prefix) => {
    write("page.html", '<div class="uk-nonsense"></div>');
    expect(await run("check", "--prefix", prefix)).toBe(1);
    expect(out.join("\n")).toContain('unknown class "uk-nonsense"');
  });

  it.each(["page.php", "page.twig", "page.erb"])("reads %s", async (file) => {
    write(file, '<div class="ui-nonsense"></div>');
    expect(await run("check")).toBe(1);
    expect(out.join("\n")).toContain('unknown class "ui-nonsense"');
  });

  it("ignores class names built by a template expression", async () => {
    write("page.php", '<a class="ui-button ui-<?= $intent ?>">x</a>');
    expect(await run("check")).toBe(0);
  });

  it("ignores data-class but still reads :class", async () => {
    write("a.html", '<i data-class="ui-nonsense"></i>');
    expect(await run("check")).toBe(0);
    write("b.vue", `<i :class="'ui-nonsense'"></i><i :class="ui-bogus"></i>`);
    expect(await run("check")).toBe(1);
  });
});

describe("cli", () => {
  it("prints its version", async () => {
    expect(await run("--version")).toBe(0);
    expect(out.join("")).toMatch(/^\d+\.\d+\.\d+/);
  });

  it.each(["constructor", "__proto__"])("rejects `add %s`", async (name) => {
    expect(await run("add", name)).toBe(1);
  });
});

describe("adapter declaration values", () => {
  const card = (base: Record<string, unknown>) =>
    mergeAdapter(defaultAdapter, { name: "x", components: { card: { base: base as never } } });

  it.each(["ui", "uk"])("keeps numbers and fallback arrays with prefix %s", (prefix) => {
    const merged = card({ "z-index": 40, display: ["-webkit-box", "flex"] });
    const { utilities } = buildRules(merged, prefix, defaultKeyframes);
    expect(utilities[`.${prefix}-card`]).toMatchObject({
      "z-index": 40,
      display: ["-webkit-box", "flex"],
    });
  });

  it("accepts a number inside a forced-colors block", () => {
    const merged = card({ "@media (forced-colors: active)": { opacity: 1 } });
    expect(() => buildRules(merged, "ui", defaultKeyframes)).not.toThrow();
  });
});
