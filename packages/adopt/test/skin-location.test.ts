import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runCheck } from "../src/commands/check.js";
import { runGenerate } from "../src/commands/generate.js";

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "sample-app");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "adopt-skin-"));
const io = () => {
  const lines: string[] = [];
  return { lines, log: (m: string) => lines.push(m), error: (m: string) => lines.push(m) };
};

describe("a generated skin", () => {
  it("can be checked from a directory that has no uniskin installed", async () => {
    const dir = tmp();
    const skin = path.join(dir, "skin.mjs");
    expect(await runGenerate({ dir: fixture, out: skin }, io())).toBe(0);
    expect(await runCheck({ dir: fixture, skin, out: path.join(dir, "report") }, io())).toBe(0);
  }, 180_000);

  it("is not half written when the Tailwind entry cannot be found", async () => {
    const app = tmp();
    fs.cpSync(fixture, app, { recursive: true });
    fs.renameSync(path.join(app, "app", "globals.css"), path.join(app, "app", "index.css"));
    fs.mkdirSync(path.join(app, "node_modules"));
    const tailwind3 = fileURLToPath(new URL("../node_modules/tailwind3", import.meta.url));
    fs.symlinkSync(tailwind3, path.join(app, "node_modules", "tailwindcss"), "dir");
    const out = path.join(tmp(), "skin.mjs");
    const log = io();
    expect(await runGenerate({ dir: app, out }, log)).toBe(1);
    expect(log.lines.join("\n")).toContain("--css");
    expect(fs.existsSync(out)).toBe(false);
  }, 60_000);
});
