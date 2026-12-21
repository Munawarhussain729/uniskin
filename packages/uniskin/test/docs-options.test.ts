import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(process.cwd(), "../..");

function read(rel: string): string {
  return readFileSync(resolve(ROOT, rel), "utf8");
}

function uniskinOptionKeys(): Set<string> {
  const src = read("packages/uniskin/src/index.ts");
  const match = src.match(/export interface UniskinOptions\s*\{([\s\S]*?)\n\}/);
  if (!match) throw new Error("UniskinOptions interface not found");
  const keys = new Set<string>();
  for (const line of match[1]!.split("\n")) {
    const m = line.match(/^\s+"?([a-zA-Z][a-zA-Z0-9-]*)"?\??\s*:/);
    if (m) keys.add(m[1]!);
  }
  return keys;
}

function pluginOptionNames(text: string): string[] {
  const names: string[] = [];
  for (const block of text.matchAll(/@plugin\s+"uniskin"\s*\{([^}]*)\}/g)) {
    for (const opt of block[1]!.matchAll(/([a-zA-Z][a-zA-Z0-9-]*)\s*:/g)) {
      names.push(opt[1]!);
    }
  }
  return names;
}

/** Option names in backticks in the `**Plugin options**` row of stability.md. */
function stabilityOptionNames(): string[] {
  const line = read("docs/stability.md")
    .split("\n")
    .find((l) => l.includes("**Plugin options**"));
  if (!line) throw new Error("Plugin options row not found in docs/stability.md");
  const names: string[] = [];
  // `dark` (`"media"`, `"class"`, `false`) — the lookahead after the closing
  // backtick keeps the quoted values and the `false` literal out.
  for (const m of line.matchAll(/`([a-z][a-z0-9-]*)`(?=[, ])/g)) names.push(m[1]!);
  return names;
}

describe("documented @plugin options", () => {
  it("uses only real UniskinOptions keys", () => {
    const valid = uniskinOptionKeys();
    expect([...valid].sort()).toEqual(["adapter", "dark", "debug", "prefix", "primary", "primary-foreground"]);
    expect(stabilityOptionNames().sort()).toEqual([...valid].sort());

    const docs = [
      "README.md",
      "docs/stability.md",
      "packages/react/README.md",
      "packages/react/mui-theme.css",
      "packages/uniskin/README.md",
    ];

    const offenders: string[] = [];
    for (const rel of docs) {
      const abs = resolve(ROOT, rel);
      if (!existsSync(abs)) continue;
      for (const name of pluginOptionNames(read(rel))) {
        if (!valid.has(name)) offenders.push(`${rel}: ${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
