import { describe, expect, it } from "vitest";
import { buildRules } from "../src/emit.js";
import { colorVariant, defineAdapter } from "../src/types.js";

describe("colorVariant", () => {
  it("emits a compound class that sets the colour variables", () => {
    const adapter = defineAdapter({
      name: "brand",
      components: { button: { variants: { brand: colorVariant("#0a7d5a", "#fff") } } },
    });
    const rule = buildRules(adapter, "ui").utilities[".ui-button.ui-brand"]!;
    expect(rule["--ui-c"]).toBe("#0a7d5a");
    expect(rule["--ui-on-c"]).toBe("#fff");
    expect(rule["--ui-c-text"]).toBe("#0a7d5a");
    expect(rule["--ui-c-soft"]).toContain("#0a7d5a 12%");
  });
});
