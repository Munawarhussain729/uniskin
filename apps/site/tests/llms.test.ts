import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { INTENTS, SIZES, STATES, STYLES, VOCABULARY } from "uniskin/adapter";
import { buildLlmsTxt } from "../src/llms";

const text = buildLlmsTxt(readFileSync(resolve(process.cwd(), "../../docs/vocabulary.md"), "utf8"));

describe("llms.txt", () => {
  it("matches the committed llms.txt at the repo root", () => {
    const committed = readFileSync(resolve(process.cwd(), "../../llms.txt"), "utf8");
    expect(committed, "run `pnpm generate:llms`").toBe(text);
  });

  it("lists every class in the vocabulary", () => {
    const listed = new Set(text.match(/(?<![\w-])ui-[a-z0-9-]+/g));
    const missing = [...VOCABULARY, ...INTENTS, ...STYLES, ...SIZES, ...STATES]
      .map((name) => `ui-${name}`)
      .filter((cls) => !listed.has(cls));
    expect(missing).toEqual([]);
  });
});
