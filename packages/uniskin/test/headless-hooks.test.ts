import { describe, expect, it } from "vitest";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";

const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);

describe("headless hooks", () => {
  it.each(["accordion", "collapsible"])("%s can drop its frame and chevron", (name) => {
    const box = utilities[`.ui-${name}`]!;
    expect(box.border).toContain(`var(--ui-${name}-border-w, 1px)`);
    expect(box.overflow).toBe(`var(--ui-${name}-overflow, hidden)`);
    const after = utilities[`.ui-${name}-trigger`]!["&::after"] as Record<string, string>;
    expect(after.content).toBe(`var(--ui-${name}-chevron, "")`);
  });

  it("lets a library place the toast viewport", () => {
    expect(utilities[".ui-toast-region"]!['&[data-placement="custom"]']).toEqual({ inset: "auto" });
  });
});
