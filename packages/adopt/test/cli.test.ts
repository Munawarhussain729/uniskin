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

  it.each(["scan", "generate", "check"])("%s reports it is not implemented", async (command) => {
    const h = harness();
    expect(await main([command], h.io)).toBe(1);
    expect(h.err.join("\n")).toContain("not implemented");
  });

  it("unknown command fails with the help text", async () => {
    const h = harness();
    expect(await main(["frobnicate"], h.io)).toBe(1);
    expect(h.err.join("\n")).toContain('Unknown command "frobnicate"');
  });
});
