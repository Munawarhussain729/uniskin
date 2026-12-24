import { describe, expect, it } from "vitest";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";

const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);

describe("field focus ring", () => {
  it.each([".ui-input", ".ui-textarea", ".ui-select"])("%s can switch its ring off", (cls) => {
    const focus = utilities[cls]!["&:focus-visible"] as Record<string, string>;
    expect(focus.outline).toBe("var(--ui-field-focus-ring, 2px solid var(--ui-ring))");
  });
});
