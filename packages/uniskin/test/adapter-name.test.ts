import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import uniskin from "../src/index.js";

describe('a custom adapter named "default"', () => {
  it("is still merged", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "uniskin-name-"));
    const file = path.join(dir, "theme.json");
    writeFileSync(file, JSON.stringify({ name: "default", tokens: { "--ui-primary": "#123456" } }));
    const added: unknown[] = [];
    uniskin({ adapter: file }).handler({
      addBase: (rules: unknown) => added.push(rules),
      addComponents: () => {},
    } as never);
    rmSync(dir, { recursive: true, force: true });
    expect(JSON.stringify(added)).toContain("#123456");
  });
});
