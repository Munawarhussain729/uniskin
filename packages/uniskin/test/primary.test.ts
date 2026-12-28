import { describe, expect, it } from "vitest";
import { readableOn } from "../src/color.js";
import { defaultAdapter } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";
import uniskin from "../src/index.js";
import { withPrimary } from "../src/primary.js";
import { defineAdapter } from "../src/types.js";

describe("readableOn", () => {
  it.each([
    ["#7c3aed", "#fff"],
    ["#000", "#fff"],
    ["#fde047", "#000"],
    ["#3b82f6", "#000"],
    ["rgb(124, 58, 237)", "#fff"],
    ["hsl(262 83% 58%)", "#fff"],
    ["hsl(48, 96%, 53%)", "#000"],
    ["hsl(60deg 100% 40%)", "#000"],
    ["hsl(0.1667turn 100% 40%)", "#000"],
    ["hsl(1.0472rad 100% 40%)", "#000"],
    ["hsl(66.6667grad 100% 40%)", "#000"],
    ["hsl(60deg 150% 40%)", "#000"],
    ["hsl(0 0% 150%)", "#000"],
    ["hsl(0 0% -20%)", "#fff"],
    ["oklch(0.55 0.21 267)", "#fff"],
    ["oklch(85% 0.15 90)", "#000"],
    ["oklch(0.85 0.15 0.25turn)", "#000"],
    ["oklch(0.85 0.15 1.5708rad)", "#000"],
    ["oklch(0.85 0.15 100grad)", "#000"],
  ])("%s -> %s", (color, fg) => {
    expect(readableOn(color)).toBe(fg);
  });

  it("treats turn, rad, and grad hues equivalently to deg for hsl() and oklch()", () => {
    expect(readableOn("hsl(0.1667turn 100% 40%)")).toBe(readableOn("hsl(60deg 100% 40%)"));
    expect(readableOn("hsl(1.0472rad 100% 40%)")).toBe(readableOn("hsl(60deg 100% 40%)"));
    expect(readableOn("hsl(66.6667grad 100% 40%)")).toBe(readableOn("hsl(60deg 100% 40%)"));
    expect(readableOn("oklch(0.55 0.21 0.7417turn)")).toBe(readableOn("oklch(0.55 0.21 267deg)"));
    expect(readableOn("oklch(0.55 0.21 4.66rad)")).toBe(readableOn("oklch(0.55 0.21 267deg)"));
    expect(readableOn("oklch(0.55 0.21 296.67grad)")).toBe(readableOn("oklch(0.55 0.21 267deg)"));
  });

  it("gives up on colours it cannot evaluate at build time", () => {
    expect(readableOn("var(--brand)")).toBeUndefined();
    expect(readableOn("rebeccapurple")).toBeUndefined();
  });
});

const pinned = defineAdapter({
  name: "pinned",
  tokens: { "--ui-primary": "blue", "--ui-primary-hover": "navy", "--ui-danger": "red" },
  darkTokens: { "--ui-primary-soft": "black" },
});

describe("withPrimary", () => {
  it("replaces the primary and drops the adapter's primary pins", () => {
    const out = withPrimary(pinned, "#7c3aed");
    for (const tokens of [out.tokens!, out.darkTokens!]) {
      expect(tokens["--ui-primary"]).toBe("#7c3aed");
      expect(tokens["--ui-primary-fg"]).toBe("#fff");
      expect(tokens["--ui-ring"]).toBe("var(--ui-primary)");
      expect(tokens).not.toHaveProperty("--ui-primary-hover");
      expect(tokens).not.toHaveProperty("--ui-primary-soft");
    }
    expect(out.tokens!["--ui-danger"]).toBe("red");
    expect(pinned.tokens["--ui-primary"]).toBe("blue");
  });

  it("takes an explicit foreground, also for colours it cannot evaluate", () => {
    expect(withPrimary(pinned, "var(--brand)", "white").tokens!["--ui-primary-fg"]).toBe("white");
    expect(() => withPrimary(pinned, "var(--brand)")).toThrow(/primary-foreground/);
  });
});

describe("scoped tokens", () => {
  const aliasing = defineAdapter({
    name: "aliasing",
    tokens: { "--ui-danger": "hsl(var(--destructive))", "--ui-radius": "4px" },
    darkTokens: { "--ui-danger": "hsl(0 60% 48%)" },
  });
  const DARK = '.dark, [data-theme="dark"]';

  it("declares var() aliases again on [data-ui-theme], with their dark values", () => {
    const { base } = buildRules(aliasing, "ui");
    expect(base["[data-ui-theme]"]).toEqual({ "--ui-danger": "hsl(var(--destructive))" });
    expect(base[`:is(${DARK}) [data-ui-theme], [data-ui-theme]:is(${DARK})`]).toEqual({
      "--ui-danger": "hsl(0 60% 48%)",
    });
    const media = base["@media (prefers-color-scheme: dark)"] as Record<string, unknown>;
    expect(Object.keys(media)).toHaveLength(2);
  });

  it("follows the prefix and the dark strategy", () => {
    const { base } = buildRules(aliasing, "uk", undefined, false);
    expect(base).toHaveProperty(["[data-uk-theme]"]);
    expect(Object.keys(base).join()).not.toContain(".dark");
  });

  it("scopes only the aliased tokens", () => {
    const { base } = buildRules(defaultAdapter, "ui");
    /* literal tokens stay on :root; only var() aliases re-declare on the
       scope so they re-resolve against locally-set variables */
    const scope = base["[data-ui-theme]"] as Record<string, string>;
    expect(Object.keys(scope)).toEqual(["--ui-chart-muted", "--ui-chart-grid"]);
    for (const value of Object.values(scope)) expect(value).toContain("var(");
  });
});

describe("plugin output", () => {
  function emitted(options: Parameters<typeof uniskin>[0]) {
    const base: Record<string, Record<string, string>> = {};
    let utilities: Record<string, object> = {};
    uniskin(options).handler({
      addBase: (b) => Object.assign(base, b as typeof base),
      addComponents: (u) => (utilities = u as typeof utilities),
    });
    return { base, utilities };
  }

  it("puts every rule in the uniskin sublayer, so Tailwind utilities override it", () => {
    const { utilities } = emitted({});
    for (const rule of Object.values(utilities)) {
      expect(Object.keys(rule)).toEqual(["@layer uniskin"]);
    }
  });

  it("applies primary, and leaves the default adapter alone", () => {
    expect(emitted({ primary: "#7c3aed" }).base[":root"]!["--ui-primary"]).toBe("#7c3aed");
    expect(emitted({}).base[":root"]!["--ui-primary"]).toBe(defaultAdapter.tokens["--ui-primary"]);
  });

  it("rejects a primary it cannot pick a foreground for", () => {
    expect(() => uniskin({ primary: "var(--brand)" })).toThrow(/primary-foreground/);
  });
});
