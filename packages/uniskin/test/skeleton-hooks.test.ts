import { describe, expect, it } from "vitest";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";

const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);

describe("skeleton hooks", () => {
  it.each([".ui-skeleton", ".ui-skeleton-text", ".ui-skeleton-circle"])(
    "%s can switch off its border, highlight and animation",
    (cls) => {
      const rule = utilities[cls]!;
      expect(rule.border).toMatch(/^var\(--ui-skeleton-border, 1px solid/);
      expect(rule["background-image"]).toMatch(/^var\(--ui-skeleton-shine, linear-gradient/);
      expect(rule.animation).toMatch(/^var\(--ui-skeleton-animation, ui-skeleton-shimmer/);
    },
  );
});
