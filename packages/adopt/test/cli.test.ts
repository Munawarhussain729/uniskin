import { describe, expect, it } from "vitest";
import { main } from "../src/cli/main.js";

function harness() {
  const out: string[] = [];
  const err: string[] = [];
  const io = {
    log: (m: string) => out.push(m),
    error: (m: string) => err.push(m),
  };
  return { io, out, err };
}

describe("adopt cli", () => {
  it("--help lists scan, generate and check", async () => {
    const h = harness();
    expect(await main(["--help"], h.io)).toBe(0);
    const help = h.out.join("\n");
    for (const command of ["scan", "generate", "check"]) {
      expect(help).toContain(`adopt ${command}`);
    }
  });

  it("no command prints help and fails", async () => {
    const h = harness();
    expect(await main([], h.io)).toBe(1);
    expect(h.out.join("\n")).toContain("adopt scan");
  });

  it("check reports it is not implemented", async () => {
    const h = harness();
    expect(await main(["check"], h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("not implemented");
  });

  it("generate writes a defineAdapter file", async () => {
    const h = harness();
    const fixture = new URL("../test/fixtures/sample-app", import.meta.url).pathname;
    const out = new URL("../test/fixtures/out-skin.mjs", import.meta.url).pathname;
    expect(await main(["generate", fixture, "--out", out], h.io)).toBe(0);
    const { readFileSync, rmSync } = await import("node:fs");
    const code = readFileSync(out, "utf8");
    expect(code).toContain('import { defineAdapter } from "uniskin"');
    expect(code).toContain("name: \"sample-app\"");
    expect(code).toContain("button:");
    rmSync(out);
  });

  it("scan prints labelled items with file and line", async () => {
    const h = harness();
    const fixture = new URL("../test/fixtures/sample-app", import.meta.url).pathname;
    expect(await main(["scan", fixture], h.io)).toBe(0);
    const out = h.out.join("\n");
    expect(out).toMatch(/components\/ui\/Button\.tsx:\d+\s+automatic/);
    expect(out).toMatch(/app\/page\.tsx:\d+\s+needs review/);
    expect(out).toMatch(/components\/Widget\.tsx:\d+\s+unsupported/);
    expect(out).toMatch(/2 components, \d+ usages — \d+ automatic, \d+ needs review, \d+ unsupported/);
  });

  it("unknown command fails with the help text", async () => {
    const h = harness();
    expect(await main(["frobnicate"], h.io)).toBe(1);
    expect(h.err.join("\n")).toContain('Unknown command "frobnicate"');
  });
});
