import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { extractSnippets } from "../src/snippets-source.js";
import { SNIPPETS } from "../src/cli/snippets.generated.js";

const doc = readFileSync(resolve(process.cwd(), "../../docs/vocabulary.md"), "utf8");

describe("cli snippets", () => {
  it("snippets.generated.ts is in sync with docs/vocabulary.md (run `pnpm generate:snippets`)", () => {
    const expected = Object.fromEntries(
      extractSnippets(doc).map((s) => [s.id, { classes: s.classes, blurb: s.blurb, markup: s.markup }]),
    );
    expect(SNIPPETS).toEqual(expected);
  });
});
