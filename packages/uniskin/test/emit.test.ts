import { describe, expect, it } from "vitest";
import { defaultAdapter, defaultKeyframes } from "../src/default-theme.js";
import { buildRules } from "../src/emit.js";
import { defineAdapter, type CssRuleObject } from "../src/types.js";

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

/** Every `animation:` value anywhere in a rule tree (nested rules included). */
function animationValues(rule: CssRuleObject): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(rule)) {
    if (key === "animation" && typeof value === "string") out.push(value);
    else if (typeof value === "object" && value !== null) out.push(...animationValues(value));
  }
  return out;
}

/** Every object in the tree that declares a real `animation` (not `none`). */
function animationNodes(rule: CssRuleObject): CssRuleObject[] {
  const out: CssRuleObject[] = [];
  for (const value of Object.values(rule)) {
    if (typeof value === "object" && value !== null) {
      if (typeof value.animation === "string" && value.animation !== "none") out.push(value);
      out.push(...animationNodes(value));
    }
  }
  return out;
}

describe("keyframes prefix", () => {
  it("emits @keyframes under the default ui- prefix", () => {
    const { base } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(base["@keyframes ui-spin"]).toEqual(defaultKeyframes.spin);
    expect(base["@keyframes ui-pulse"]).toEqual(defaultKeyframes.pulse);
    expect(base["@keyframes ui-skeleton-shimmer"]).toEqual(defaultKeyframes["skeleton-shimmer"]);
    expect(base["@keyframes ui-file-loading"]).toEqual(defaultKeyframes["file-loading"]);
  });

  it("emits @keyframes under a custom prefix", () => {
    const { base } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(base["@keyframes uk-spin"]).toEqual(defaultKeyframes.spin);
    expect(base["@keyframes uk-pulse"]).toEqual(defaultKeyframes.pulse);
    expect(base["@keyframes uk-skeleton-shimmer"]).toEqual(defaultKeyframes["skeleton-shimmer"]);
    expect(base["@keyframes uk-file-loading"]).toEqual(defaultKeyframes["file-loading"]);
    for (const key of Object.keys(base)) {
      expect(key).not.toMatch(/^@keyframes ui-/);
    }
  });

  it("re-points every animation: reference to the custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    const values = Object.values(utilities).flatMap(animationValues);
    expect(values.length).toBeGreaterThan(0);
    // the stock keyframes are referenced somewhere
    expect(values.some((v) => v.includes("uk-spin"))).toBe(true);
    expect(values.some((v) => v.includes("uk-pulse"))).toBe(true);
    expect(values.some((v) => v.includes("uk-skeleton-shimmer"))).toBe(true);
    expect(values.some((v) => v.includes("uk-file-loading"))).toBe(true);
    // no reference keeps the default ui- name
    for (const value of values) {
      expect(value).not.toMatch(/(?<![-\w])ui-(spin|pulse|file-loading|skeleton-shimmer)\b/);
    }
  });

  it("keeps ui- references under the default prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const values = Object.values(utilities).flatMap(animationValues);
    expect(values.some((v) => v.includes("ui-spin"))).toBe(true);
    expect(values.some((v) => v.includes("ui-pulse"))).toBe(true);
    expect(values.some((v) => v.includes("ui-skeleton-shimmer"))).toBe(true);
    expect(values.some((v) => v.includes("ui-file-loading"))).toBe(true);
    for (const value of values) {
      expect(value).not.toContain("uk-");
    }
  });

  it("does not rewrite longer identifiers or custom properties", () => {
    const adapter = defineAdapter({
      name: "edge",
      components: {
        button: {
          base: {
            // looks like a keyframe name but is a longer identifier / a var
            animation: "foo-ui-spin 1s, ui-spinner 1s, ui-spin-custom 1s",
            "--ui-spin": "4s",
          },
        },
      },
    });
    const { utilities } = buildRules(adapter, "uk", defaultKeyframes);
    const button = utilities[".uk-button"];
    expect(button.animation).toBe("foo-ui-spin 1s, ui-spinner 1s, ui-spin-custom 1s");
    expect(button["--ui-spin"]).toBe("4s");
  });
});

describe("prefers-reduced-motion", () => {
  it("adds an override next to every animation declaration in the default theme", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const nodes = Object.values(utilities).flatMap(animationNodes);
    expect(nodes.length).toBeGreaterThan(0);
    for (const node of nodes) {
      expect(node[REDUCED_MOTION]).toEqual({ animation: "none" });
    }
  });

  it("covers the nested button ::after spinner", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const loading =
      utilities['.ui-button.ui-loading, .ui-button[aria-busy="true"]'];
    const after = loading["&::after"];
    expect(after.animation).toContain("ui-spin");
    expect(after[REDUCED_MOTION]).toEqual({ animation: "none" });
  });

  it("covers top-level animation declarations (input loading)", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const loading =
      utilities['.ui-input.ui-loading, .ui-input[aria-busy="true"]'];
    expect(loading.animation).toContain("ui-pulse");
    expect(loading[REDUCED_MOTION]).toEqual({ animation: "none" });
  });

  it("overrides survive re-prefixing (uk-)", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    const nodes = Object.values(utilities).flatMap(animationNodes);
    for (const node of nodes) {
      expect(node[REDUCED_MOTION]).toEqual({ animation: "none" });
    }
  });

  it('leaves `animation: "none"` alone — no useless override', () => {
    const adapter = defineAdapter({
      name: "still",
      components: {
        badge: { base: { animation: "none" } },
      },
    });
    const { utilities } = buildRules(adapter, "ui", defaultKeyframes);
    expect(utilities[".ui-badge"][REDUCED_MOTION]).toBeUndefined();
  });

  it("merges animation: none into an existing reduced-motion block instead of overwriting it", () => {
    const adapter = defineAdapter({
      name: "both",
      components: {
        badge: {
          base: {
            animation: "ui-pulse 1s infinite",
            transition: "opacity 0.2s ease",
            [REDUCED_MOTION]: { transition: "none" },
          },
        },
      },
    });
    const { utilities } = buildRules(adapter, "ui", defaultKeyframes);
    expect(utilities[".ui-badge"][REDUCED_MOTION]).toEqual({
      transition: "none",
      animation: "none",
    });
  });
});

describe("ui-button-group", () => {
  it("emits joined horizontal and vertical geometry without modifier slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const base = utilities[".ui-button-group"];
    expect(base).toMatchObject({
      display: "inline-flex",
      "border-radius": "var(--ui-button-group-radius, var(--ui-radius))",
      "box-shadow": "var(--ui-button-group-shadow, none)",
    });
    expect(base?.["& > .ui-button"]).toMatchObject({
      position: "relative",
      "border-radius": "0",
    });
    expect(
      base?.['&:not([data-orientation="vertical"]) > .ui-button + .ui-button'],
    ).toMatchObject({ "margin-inline-start": "-1px" });
    expect(JSON.stringify(base)).toContain("border-inline-start-color");
    expect(JSON.stringify(base)).toContain("--ui-button-group-separator");
    expect(JSON.stringify(base)).toContain("z-index");
    const vertical = base?.['&[data-orientation="vertical"]'] as CssRuleObject;
    expect(vertical["flex-direction"]).toBe("column");
    expect(vertical["& > .ui-button + .ui-button"]).toMatchObject({ "margin-top": "-1px" });

    for (const modifier of ["primary", "outline", "sm", "active"]) {
      expect(utilities[`.ui-button-group.ui-${modifier}`]).toBeUndefined();
    }
  });

  it("re-prefixes nested child button selectors under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    const base = utilities[".uk-button-group"];
    expect(base).toBeDefined();
    expect(base?.["& > .uk-button"]).toBeDefined();
    expect(base?.['&:not([data-orientation="vertical"]) > .uk-button + .uk-button']).toBeDefined();
    expect(JSON.stringify(base)).not.toContain(".ui-button");
    expect(utilities[".ui-button-group"]).toBeUndefined();
  });
});

describe("ui-input-group", () => {
  it("emits joined control geometry, progressive invalid addons and size slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const base = utilities[".ui-input-group"];
    expect(base).toMatchObject({
      display: "flex",
      width: "100%",
      "min-width": "0",
      "flex-wrap": "nowrap",
      "align-items": "stretch",
      "border-radius": "var(--ui-input-group-radius, var(--ui-radius))",
    });
    const child = base?.["& :is(.ui-input, .ui-select, .ui-input-addon, .ui-button)"] as CssRuleObject;
    expect(child).toMatchObject({ position: "relative", "border-radius": "0" });
    expect(
      base?.[
        "& > :not(:first-child):is(.ui-input, .ui-select, .ui-input-addon, .ui-button), & > :not(:first-child):has(:is(.ui-input, .ui-select, .ui-input-addon, .ui-button))"
      ],
    ).toMatchObject({ "margin-inline-start": "-1px" });
    expect(JSON.stringify(base)).toContain("border-start-start-radius");
    expect(JSON.stringify(base)).toContain("border-end-end-radius");
    expect(JSON.stringify(base)).toContain("min-width");
    expect(JSON.stringify(base)).toContain(":has(.ui-input");
    expect(JSON.stringify(base)).toContain("--ui-input-addon-border");

    for (const size of ["sm", "lg"]) {
      const rule = utilities[`.ui-input-group.ui-${size}`];
      expect(rule, size).toBeDefined();
      expect(rule?.["--ui-input-group-fs"]).toBeDefined();
      expect(rule?.["--ui-input-addon-px"]).toBeDefined();
      expect(JSON.stringify(rule)).toContain("padding-inline-end");
    }
    for (const modifier of ["primary", "outline", "disabled", "loading", "active"]) {
      expect(utilities[`.ui-input-group.ui-${modifier}`]).toBeUndefined();
    }
  });

  it("emits the data-inline icon-inside-field rules behind a :has() gate", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const supports = utilities[".ui-input-group"]?.[
      "@supports selector(:has(*))"
    ] as CssRuleObject;
    expect(supports).toBeDefined();
    expect(supports?.["& > .ui-input-addon[data-inline]"]).toMatchObject({
      position: "absolute",
      "pointer-events": "none",
      "background-color": "transparent",
      border: "0",
    });
    const css = JSON.stringify(supports);
    for (const fragment of [
      "padding-inline-start",
      "padding-inline-end",
      "border-start-start-radius",
      "border-end-end-radius",
      ":nth-child(2)",
      ":nth-last-child(2)",
      '"position":"relative"',
    ]) {
      expect(css, fragment).toContain(fragment);
    }
  });

  it("emits the static bordered addon without modifier slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-input-addon"]).toMatchObject({
      display: "inline-flex",
      "align-items": "center",
      "font-size": "var(--ui-input-group-fs, var(--ui-text-md))",
      padding: "0 var(--ui-input-addon-px, 0.75rem)",
      "white-space": "nowrap",
    });
    expect(JSON.stringify(utilities[".ui-input-addon"])).toContain("--ui-input-addon-bg");
    expect(JSON.stringify(utilities[".ui-input-addon"])).toContain("--ui-input-addon-fg");
    expect(JSON.stringify(utilities[".ui-input-addon"])).toContain("--ui-input-addon-border");
    for (const modifier of ["primary", "outline", "sm", "disabled", "loading", "active"]) {
      expect(utilities[`.ui-input-addon.ui-${modifier}`]).toBeUndefined();
    }
  });

  it("re-prefixes nested input, select, addon and button selectors", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    const base = utilities[".uk-input-group"];
    expect(base).toBeDefined();
    expect(base?.["& :is(.uk-input, .uk-select, .uk-input-addon, .uk-button)"]).toBeDefined();
    expect(utilities[".uk-input-group.uk-sm"]?.["& :is(.uk-input, .uk-select)"]).toBeDefined();
    expect(utilities[".uk-input-addon"]).toBeDefined();
    expect(JSON.stringify(base)).not.toContain(".ui-input");
    expect(JSON.stringify(base)).not.toContain(".ui-select");
    expect(JSON.stringify(base)).not.toContain(".ui-button");
    expect(utilities[".ui-input-group"]).toBeUndefined();
  });
});

describe("ui-list", () => {
  it("emits the bordered list, row slots and non-colour current treatment", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const list = utilities[".ui-list"];
    expect(list).toMatchObject({
      display: "flex",
      "flex-direction": "column",
      width: "100%",
      "list-style": "none",
      "background-color": "var(--ui-list-bg)",
      border: "1px solid var(--ui-list-border)",
      "border-radius": "var(--ui-list-radius)",
    });
    expect(JSON.stringify(list)).toContain("border-block-start");
    expect(JSON.stringify(list)).toContain("border-start-start-radius");
    expect(JSON.stringify(list)).toContain("border-end-end-radius");
    expect(utilities[".ui-list.ui-ghost"]).toBeDefined();
    expect(utilities[".ui-list.ui-soft"]).toBeDefined();
    expect(utilities[".ui-list.ui-outline"]).toBeUndefined();
    expect(utilities[".ui-list.ui-sm"]).toBeDefined();
    expect(utilities[".ui-list.ui-lg"]).toBeDefined();

    const item = utilities[".ui-list-item"];
    expect(item).toMatchObject({
      display: "flex",
      width: "100%",
      padding: "var(--ui-list-item-py) var(--ui-list-item-px)",
      color: "var(--ui-c-text)",
      "text-decoration": "none",
    });
    expect(JSON.stringify(item)).toContain("--ui-list-item-hover-bg");
    expect(JSON.stringify(item)).toContain("--ui-list-item-active-bg");
    expect(JSON.stringify(item)).toContain("--ui-list-item-active-fg");
    expect(JSON.stringify(item)).toContain("border-inline-start");
    expect(JSON.stringify(item)).toContain("font-weight");
    expect(JSON.stringify(item)).toContain("&[aria-current]");
    expect(utilities[".ui-list-item.ui-primary"]).toBeDefined();
    expect(utilities[".ui-list-item.ui-sm"]).toBeUndefined();
    expect(
      utilities[
        '.ui-list-item.ui-disabled, .ui-list-item:disabled, .ui-list-item[aria-disabled="true"], .ui-list-item[data-disabled]'
      ],
    ).toBeDefined();
    expect(
      utilities[
        '.ui-list-item.ui-active, .ui-list-item[aria-selected="true"], .ui-list-item[aria-pressed="true"], .ui-list-item[data-state="active"], .ui-list-item[data-state="on"]'
      ],
    ).toBeDefined();
    expect(utilities[".ui-list-item.ui-loading"]).toBeUndefined();
  });

  it("re-prefixes nested row selectors under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-list"]).toBeDefined();
    expect(utilities[".uk-list-item"]).toBeDefined();
    expect(JSON.stringify(utilities[".uk-list"])).toContain(".uk-list-item");
    expect(JSON.stringify(utilities[".uk-list"])).not.toContain(".ui-list-item");
    expect(utilities[".ui-list"]).toBeUndefined();
    expect(utilities[".ui-list-item"]).toBeUndefined();
  });
});


describe("ui-stat", () => {
  it("emits the neutral vertical stack, text parts and size slots only", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const stat = utilities[".ui-stat"];
    expect(stat).toMatchObject({
      display: "flex",
      "flex-direction": "column",
      gap: "var(--ui-stat-gap)",
      "min-width": "0",
      "text-align": "start",
    });
    expect(JSON.stringify(stat)).toContain("--ui-stat-label-color");
    expect(JSON.stringify(stat)).toContain("--ui-stat-value-color");
    expect(JSON.stringify(stat)).toContain("--ui-stat-value-size");
    expect(JSON.stringify(stat)).toContain("--ui-stat-hint-color");
    expect(JSON.stringify(stat)).not.toContain("background-color");
    expect(JSON.stringify(stat)).not.toContain("animation");
    expect(JSON.stringify(stat)).not.toContain("transition");

    expect(utilities[".ui-stat-label"]).toMatchObject({
      color: "var(--ui-stat-label-color)",
      "font-size": "var(--ui-text-sm)",
    });
    expect(utilities[".ui-stat-value"]).toMatchObject({
      color: "var(--ui-stat-value-color)",
      "font-size": "var(--ui-stat-value-size)",
      "font-weight": "600",
      "line-height": "1.2",
      "font-variant-numeric": "lining-nums tabular-nums",
      "overflow-wrap": "anywhere",
    });
    expect(utilities[".ui-stat-hint"]).toMatchObject({
      color: "var(--ui-stat-hint-color)",
      "font-size": "var(--ui-text-sm)",
    });

    expect(utilities[".ui-stat.ui-sm"]).toMatchObject({ "--ui-stat-value-size": "1.5rem" });
    expect(utilities[".ui-stat.ui-lg"]).toMatchObject({ "--ui-stat-value-size": "2.25rem" });
    for (const forbidden of [
      ".ui-stat.ui-primary",
      ".ui-stat.ui-outline",
      ".ui-stat.ui-ghost",
      ".ui-stat.ui-soft",
      ".ui-stat.ui-disabled",
      ".ui-stat.ui-loading",
      ".ui-stat.ui-active",
      ".ui-stat-label.ui-sm",
      ".ui-stat-value.ui-sm",
      ".ui-stat-hint.ui-sm",
    ]) expect(utilities[forbidden], forbidden).toBeUndefined();
  });

  it("compiles the stat and parts under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    for (const name of ["stat", "stat-label", "stat-value", "stat-hint"]) {
      expect(utilities[`.uk-${name}`]).toBeDefined();
      expect(utilities[`.ui-${name}`]).toBeUndefined();
    }
    expect(utilities[".uk-stat.uk-sm"]).toBeDefined();
    expect(utilities[".uk-stat.uk-lg"]).toBeDefined();
  });
});

const FORCED_COLORS = "@media (forced-colors: active)";

describe("forced-colors rules", () => {
  it("lifts !important declarations into the base-channel bucket", () => {
    const { utilities, forced } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(JSON.stringify(forced[".ui-switch"])).toContain("Highlight !important");
    // Under a Tailwind `important` build anything left in utilities would
    // emit `!important !important` and be dropped by lightningcss.
    expect(JSON.stringify(utilities)).not.toContain("!important");
  });

  it("leaves normal declarations in the component layer, where they can win", () => {
    const { utilities, forced } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-rating"]?.[FORCED_COLORS]).toBeDefined();
    expect(forced[".ui-rating"]).toBeUndefined();
  });

  it("splits a block that mixes both", () => {
    const adapter = defineAdapter({
      name: "hc",
      components: {
        badge: {
          base: { [FORCED_COLORS]: { "border-width": "2px", color: "CanvasText !important" } },
        },
      },
    });
    const { utilities, forced } = buildRules(adapter, "ui", defaultKeyframes);
    expect(utilities[".ui-badge"]?.[FORCED_COLORS]).toEqual({ "border-width": "2px" });
    expect(forced[".ui-badge"]?.[FORCED_COLORS]).toEqual({ color: "CanvasText !important" });
  });

  it("keeps forced selectors under a custom prefix", () => {
    const { forced } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(forced[".uk-switch"]?.[FORCED_COLORS]).toBeDefined();
    expect(forced[".ui-switch"]).toBeUndefined();
  });
});

describe("ui-steps", () => {
  it("emits the ordered progress markers, connectors, semantic states and orientation", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const steps = utilities[".ui-steps"];
    expect(steps).toMatchObject({
      display: "flex",
      gap: "var(--ui-steps-gap)",
      "list-style": "none",
      "counter-reset": "ui-step",
    });
    expect(JSON.stringify(steps)).toContain("--ui-step-marker-size");
    expect(JSON.stringify(steps)).toContain("--ui-step-completed-line");
    expect(steps?.['&[data-orientation="vertical"]']).toMatchObject({ "flex-direction": "column" });
    expect(JSON.stringify(steps?.['&[data-orientation="vertical"]'])).toContain("& > .ui-step");

    const step = utilities[".ui-step"];
    expect(step).toMatchObject({
      position: "relative",
      "counter-increment": "ui-step",
      color: "var(--ui-step-label-color)",
    });
    expect(step?.["&::before"]).toMatchObject({
      content: "counter(ui-step)",
      width: "var(--ui-step-marker-size)",
      "border-radius": "9999px",
    });
    expect(step?.["&::after"]).toMatchObject({
      height: "2px",
      "background-color": "var(--ui-step-line)",
    });
    expect(step?.['&[data-state="completed"]::before']).toMatchObject({
      content: '"✓" / ""',
      "background-color": "var(--ui-step-completed-bg)",
      color: "var(--ui-step-completed-fg)",
    });
    expect(step?.['&[data-state="completed"]::after']).toMatchObject({
      "background-color": "var(--ui-step-completed-line)",
    });
    expect(step?.['&[aria-current="step"]']).toMatchObject({ "font-weight": "600" });
    expect(step?.['&[aria-current="step"]::before']).toMatchObject({
      "background-color": "var(--ui-step-current-bg)",
      color: "var(--ui-step-current-fg)",
    });
    expect(JSON.stringify(step)).not.toContain("animation");
    expect(JSON.stringify(step)).not.toContain("transition");

    for (const intent of ["primary", "secondary", "success", "warning", "danger"])
      expect(utilities[`.ui-steps.ui-${intent}`]).toBeDefined();
    expect(utilities[".ui-steps.ui-sm"]).toMatchObject({ "--ui-step-marker-size": "1.5rem" });
    expect(utilities[".ui-steps.ui-lg"]).toMatchObject({ "--ui-step-marker-size": "2.5rem" });
    for (const forbidden of [
      ".ui-steps.ui-outline",
      ".ui-steps.ui-ghost",
      ".ui-steps.ui-soft",
      ".ui-steps.ui-disabled",
      ".ui-steps.ui-loading",
      ".ui-steps.ui-active",
      ".ui-step.ui-sm",
      ".ui-step.ui-primary",
      ".ui-step.ui-active",
    ]) expect(utilities[forbidden], forbidden).toBeUndefined();
  });

  it("compiles steps, step state hooks and nested selectors under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-steps"]).toBeDefined();
    expect(utilities[".uk-step"]).toBeDefined();
    expect(utilities[".ui-steps"]).toBeUndefined();
    expect(utilities[".ui-step"]).toBeUndefined();
    expect(utilities[".uk-steps.uk-primary"]).toBeDefined();
    expect(JSON.stringify(utilities[".uk-steps"])).toContain("& > .uk-step");
    expect(JSON.stringify(utilities[".uk-steps"])).not.toContain("& > .ui-step");
  });
});


describe("ui-navbar", () => {
  it("emits the bar, layout parts, links, current mark and modifier slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const navbar = utilities[".ui-navbar"];
    expect(navbar).toMatchObject({
      width: "100%",
      "background-color": "var(--ui-navbar-bg)",
      "border-bottom": "1px solid var(--ui-navbar-border)",
      "font-family": "var(--ui-font-sans)",
    });
    expect(JSON.stringify(navbar)).toContain("--ui-navbar-h");
    expect(JSON.stringify(navbar)).toContain("--ui-navbar-link-active-line");

    expect(utilities[".ui-navbar-inner"]).toMatchObject({
      display: "flex",
      "flex-wrap": "wrap",
      "max-width": "var(--ui-navbar-max-w)",
      "min-height": "var(--ui-navbar-h)",
      "margin-inline": "auto",
      "padding-inline": "var(--ui-navbar-pad-x)",
    });
    expect(utilities[".ui-navbar-brand"]).toMatchObject({
      color: "var(--ui-navbar-brand-color)",
      "font-size": "var(--ui-navbar-brand-fs)",
      "font-weight": "650",
      "text-decoration": "none",
    });
    expect(utilities[".ui-navbar-nav"]).toMatchObject({
      display: "flex",
      "flex-wrap": "wrap",
      "list-style": "none",
    });
    expect(utilities[".ui-navbar-actions"]).toMatchObject({
      display: "flex",
      "margin-inline-start": "auto",
    });

    const link = utilities[".ui-navbar-link"];
    expect(link).toMatchObject({
      position: "relative",
      display: "inline-flex",
      padding: "var(--ui-navbar-link-py) var(--ui-navbar-link-px)",
      "border-radius": "var(--ui-navbar-link-radius)",
      "text-decoration": "none",
    });
    expect(link?.["&:focus-visible"]).toMatchObject({ outline: "2px solid var(--ui-ring)" });
    expect(link?.["&[aria-current]"]).toMatchObject({ "font-weight": "600" });
    expect(JSON.stringify(link?.["&[aria-current]"])).toContain("--ui-navbar-link-active-line");
    const disabledKey = Object.keys(utilities).find((key) => key.includes(".ui-navbar-link.ui-disabled"));
    const activeKey = Object.keys(utilities).find((key) => key.includes(".ui-navbar-link.ui-active"));
    expect(disabledKey).toBeDefined();
    expect(activeKey).toBeDefined();
    expect(utilities[disabledKey!]).toMatchObject({ opacity: "0.55", "pointer-events": "none" });
    expect(utilities[activeKey!]).toMatchObject({ "font-weight": "600" });

    for (const intent of ["primary", "secondary", "success", "warning", "danger"])
      expect(utilities[`.ui-navbar.ui-${intent}`]).toBeDefined();
    expect(utilities[".ui-navbar.ui-ghost"]).toMatchObject({ "--ui-navbar-bg": "transparent" });
    expect(utilities[".ui-navbar.ui-soft"]).toMatchObject({ "--ui-navbar-bg": "var(--ui-surface-muted)" });
    expect(utilities[".ui-navbar.ui-sm"]).toMatchObject({ "--ui-navbar-h": "2.75rem" });
    expect(utilities[".ui-navbar.ui-lg"]).toMatchObject({ "--ui-navbar-h": "4rem" });

    for (const forbidden of [
      ".ui-navbar.ui-outline",
      ".ui-navbar.ui-disabled",
      ".ui-navbar.ui-loading",
      ".ui-navbar.ui-active",
      ".ui-navbar-link.ui-primary",
      ".ui-navbar-link.ui-sm",
      ".ui-navbar-link.ui-outline",
      ".ui-navbar-link.ui-loading",
      ".ui-navbar-inner.ui-sm",
      ".ui-navbar-brand.ui-primary",
      ".ui-navbar-nav.ui-soft",
      ".ui-navbar-actions.ui-lg",
    ]) expect(utilities[forbidden], forbidden).toBeUndefined();
    expect(JSON.stringify(link)).not.toContain("animation");
    expect(JSON.stringify(link)).not.toContain("transition");
  });

  it("compiles every navbar part and state selector under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    for (const name of ["navbar", "navbar-inner", "navbar-brand", "navbar-nav", "navbar-link", "navbar-actions"]) {
      expect(utilities[`.uk-${name}`]).toBeDefined();
      expect(utilities[`.ui-${name}`]).toBeUndefined();
    }
    expect(utilities[".uk-navbar.uk-primary"]).toBeDefined();
    expect(Object.keys(utilities).some((key) => key.includes(".uk-navbar-link.uk-active"))).toBe(true);
    expect(JSON.stringify(utilities[".uk-navbar-link"])).toContain('&[aria-current]');
  });
});

describe("ui-empty", () => {
  it("emits the centred neutral layout, text parts, actions and size slots only", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const empty = utilities[".ui-empty"];
    expect(empty).toMatchObject({
      display: "flex",
      "flex-direction": "column",
      "align-items": "center",
      "justify-content": "center",
      gap: "var(--ui-empty-gap)",
      "max-width": "var(--ui-empty-max-w)",
      padding: "var(--ui-empty-pad)",
      "text-align": "center",
    });
    expect(JSON.stringify(empty)).toContain("--ui-empty-title-size");
    expect(JSON.stringify(empty)).toContain("--ui-empty-description-color");
    expect(JSON.stringify(empty)).not.toContain("background-color");
    expect(JSON.stringify(empty)).not.toContain("animation");
    expect(JSON.stringify(empty)).not.toContain("transition");

    expect(utilities[".ui-empty-title"]).toMatchObject({
      "font-size": "var(--ui-empty-title-size)",
      "font-weight": "600",
      color: "var(--ui-surface-fg)",
    });
    expect(utilities[".ui-empty-description"]).toMatchObject({
      color: "var(--ui-empty-description-color)",
      "font-size": "var(--ui-text-sm)",
    });
    expect(utilities[".ui-empty-actions"]).toMatchObject({
      display: "flex",
      "flex-wrap": "wrap",
      "justify-content": "center",
    });

    expect(utilities[".ui-empty.ui-sm"]).toMatchObject({ "--ui-empty-title-size": "1.125rem" });
    expect(utilities[".ui-empty.ui-lg"]).toMatchObject({ "--ui-empty-title-size": "1.5rem" });
    for (const forbidden of [
      ".ui-empty.ui-primary",
      ".ui-empty.ui-outline",
      ".ui-empty.ui-ghost",
      ".ui-empty.ui-soft",
      ".ui-empty.ui-disabled",
      ".ui-empty.ui-loading",
      ".ui-empty.ui-active",
      ".ui-empty-title.ui-sm",
      ".ui-empty-description.ui-sm",
      ".ui-empty-actions.ui-sm",
    ]) expect(utilities[forbidden], forbidden).toBeUndefined();
  });

  it("compiles the empty state and parts under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    for (const name of ["empty", "empty-title", "empty-description", "empty-actions"]) {
      expect(utilities[`.uk-${name}`]).toBeDefined();
      expect(utilities[`.ui-${name}`]).toBeUndefined();
    }
    expect(utilities[".uk-empty.uk-sm"]).toBeDefined();
    expect(utilities[".uk-empty.uk-lg"]).toBeDefined();
  });
});

describe("ui-link", () => {
  it("emits the underlined inline link, current hook, sizes and states", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-link"]).toMatchObject({
      color: "var(--ui-link-color, var(--ui-c-text))",
      "text-decoration-line": "underline",
      "text-decoration-color": "var(--ui-link-underline-color, currentColor)",
    });
    expect(JSON.stringify(utilities[".ui-link"])).toContain('&[aria-current]');
    expect(utilities[".ui-link.ui-sm"]).toMatchObject({ "font-size": "0.875em" });
    expect(utilities[".ui-link.ui-lg"]).toMatchObject({ "font-size": "1.125em" });
    expect(
      utilities[
        '.ui-link.ui-disabled, .ui-link:disabled, .ui-link[aria-disabled="true"], .ui-link[data-disabled]'
      ],
    ).toBeDefined();
    expect(
      utilities[
        '.ui-link.ui-active, .ui-link[aria-selected="true"], .ui-link[aria-pressed="true"], .ui-link[data-state="active"], .ui-link[data-state="on"]'
      ],
    ).toBeDefined();
    expect(utilities[".ui-link.ui-loading"]).toBeUndefined();
  });

  it("has an explicit reduced-motion override for its transition", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-link"]?.[REDUCED_MOTION]).toEqual({ transition: "none" });
  });
});

describe("ui-file", () => {
  it("emits the native file control, selector-button hooks and full state coverage", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const base = utilities[".ui-file"];
    expect(base).toMatchObject({
      "min-height": "var(--ui-file-min-h, 2.625rem)",
      cursor: "pointer",
    });
    expect(base?.["&::file-selector-button"]).toMatchObject({
      color: "var(--ui-file-button-fg, var(--ui-on-c))",
      "background-color": "var(--ui-file-button-bg, var(--ui-c))",
      "margin-inline-end": "var(--ui-file-gap, 0.75rem)",
    });
    expect(base?.["&::file-selector-button:hover"]).toBeDefined();
    expect(JSON.stringify(base)).toContain("aria-invalid");
    expect(utilities[".ui-file.ui-sm"]).toMatchObject({ "--ui-file-min-h": "2.25rem" });
    expect(utilities[".ui-file.ui-lg"]).toMatchObject({ "--ui-file-min-h": "3.25rem" });
    expect(utilities['.ui-file.ui-loading, .ui-file[aria-busy="true"]']).toMatchObject({
      animation: "ui-file-loading 1.2s ease-in-out infinite",
    });
    for (const selector of [
      '.ui-file.ui-disabled, .ui-file:disabled, .ui-file[aria-disabled="true"], .ui-file[data-disabled]',
      '.ui-file.ui-loading, .ui-file[aria-busy="true"]',
      '.ui-file.ui-active, .ui-file[aria-selected="true"], .ui-file[aria-pressed="true"], .ui-file[data-state="active"], .ui-file[data-state="on"]',
    ]) expect(utilities[selector], selector).toBeDefined();
  });

  it("turns off control and selector-button transitions under reduced motion", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const reduced = utilities[".ui-file"]?.[REDUCED_MOTION] as CssRuleObject;
    expect(reduced.transition).toBe("none");
    const button = utilities[".ui-file"]?.["&::file-selector-button"] as CssRuleObject;
    expect((button[REDUCED_MOTION] as CssRuleObject).transition).toBe("none");
  });

  it("compiles under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-file"]).toBeDefined();
    expect(utilities['.uk-file.uk-loading, .uk-file[aria-busy="true"]']).toBeDefined();
    expect(utilities[".ui-file"]).toBeUndefined();
  });
});

describe("ui-kbd", () => {
  it("emits the static inline key and its size slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-kbd"]).toMatchObject({
      "font-size": "0.875em",
      "white-space": "nowrap",
      "border-bottom-width": "2px",
    });
    expect(utilities[".ui-kbd.ui-sm"]).toMatchObject({ "font-size": "0.75em" });
    expect(utilities[".ui-kbd.ui-lg"]).toMatchObject({ "font-size": "1em" });
    expect(JSON.stringify(utilities[".ui-kbd"])).not.toContain("animation");
  });
});

describe("overlay and intent tokens", () => {
  const { utilities, base } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  const css = JSON.stringify([utilities, base]);

  it("defines overlay tokens in both colour modes and reads them with a fallback", () => {
    expect(defaultAdapter.tokens!["--ui-overlay"]).toBeDefined();
    expect(defaultAdapter.darkTokens!["--ui-overlay-soft"]).toBeDefined();
    expect(css).toContain("var(--ui-overlay, rgb(0 0 0 / 0.5))");
    expect(css).toContain("var(--ui-overlay-soft, rgb(255 255 255 / 0.6))");
  });

  it("lets each intent pin hover, border and soft-hover with today's look as the fallback", () => {
    const primary = utilities[".ui-button.ui-primary"]!;
    expect(primary["--ui-c-hover"]).toBe(
      "var(--ui-primary-hover, color-mix(in oklab, var(--ui-c) 85%, black))",
    );
    expect(primary["--ui-c-border"]).toBe("var(--ui-primary-border, var(--ui-c))");
    expect(primary["--ui-c-soft-hover"]).toBe("var(--ui-primary-soft-hover, var(--ui-c))");
  });
});

describe("adapter keyframes", () => {
  const shimmer = { from: { opacity: "0.4" }, to: { opacity: "1" } };
  const adapter = defineAdapter({
    name: "shim",
    keyframes: { shimmer },
    components: { badge: { base: { animation: "ui-shimmer 1s linear infinite" } } },
  });

  it("emits adapter keyframes next to the built-in ones", () => {
    const { base } = buildRules(adapter, "ui", defaultKeyframes);
    expect(base["@keyframes ui-shimmer"]).toEqual(shimmer);
    expect(base["@keyframes ui-spin"]).toEqual(defaultKeyframes.spin);
  });

  it("lets an adapter keyframe replace a built-in of the same name", () => {
    const custom = { to: { transform: "rotate(180deg)" } };
    const { base } = buildRules(defineAdapter({ name: "x", keyframes: { spin: custom } }), "ui", defaultKeyframes);
    expect(base["@keyframes ui-spin"]).toEqual(custom);
  });

  it("re-prefixes adapter keyframes and their animation references", () => {
    const { base, utilities } = buildRules(adapter, "uk", defaultKeyframes);
    expect(base["@keyframes uk-shimmer"]).toEqual(shimmer);
    expect(utilities[".uk-badge"]!.animation).toBe("uk-shimmer 1s linear infinite");
  });

  it("switches an adapter animation off under reduced motion", () => {
    const { utilities } = buildRules(adapter, "ui", defaultKeyframes);
    expect(utilities[".ui-badge"]![REDUCED_MOTION]).toEqual({ animation: "none" });
  });
});

describe("darkRootSelector", () => {
  const darkTokens = { "--ui-surface": "black" };

  it("defaults to .dark / [data-theme=dark]", () => {
    const { base } = buildRules(defineAdapter({ name: "x", darkTokens }), "ui", defaultKeyframes);
    expect(base['.dark, [data-theme="dark"]']).toEqual(darkTokens);
  });

  it("emits dark tokens under the adapter's own selector", () => {
    const sel = '.radix-themes[data-appearance="dark"]';
    const { base } = buildRules(
      defineAdapter({ name: "x", darkTokens, darkRootSelector: sel }),
      "ui",
      defaultKeyframes,
      "class",
    );
    expect(base[sel]).toEqual(darkTokens);
    expect(base['.dark, [data-theme="dark"]']).toBeUndefined();
  });
});

/** Rule text with the quotes of attribute selectors left readable. */
const flat = (value: unknown): string => JSON.stringify(value).replace(/\\"/g, '"');

describe("ui-scroll-area", () => {
  it("emits a thin themed scroller with focus ring and webkit fallbacks, and no modifier slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const area = utilities[".ui-scroll-area"];
    expect(area).toMatchObject({
      overflow: "auto",
      "scrollbar-width": "thin",
      "scrollbar-color": "var(--ui-scroll-area-thumb) var(--ui-scroll-area-track)",
    });
    expect(flat(area)).toContain("::-webkit-scrollbar");
    expect(area?.["&:focus-visible"]).toMatchObject({ outline: "2px solid var(--ui-ring)" });
    expect(Object.keys(utilities).filter((key) => key.startsWith(".ui-scroll-area."))).toEqual([]);
  });

  it("switches orientation and hints on data attributes, with logical-safe symmetric hints", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const area = flat(utilities[".ui-scroll-area"]);
    expect(area).toContain('[data-orientation="horizontal"]');
    expect(area).toContain("[data-hints]");
    expect(area).toContain("background-attachment");
    expect(area).toContain("to right");
    expect(area).toContain("to left");
  });

  it("compiles under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-scroll-area"]).toBeDefined();
    expect(utilities[".ui-scroll-area"]).toBeUndefined();
  });
});

describe("ui-aspect-ratio", () => {
  it("holds a ratio from the hook with 16 / 9 as the fallback, and crops children", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const box = utilities[".ui-aspect-ratio"];
    expect(box).toMatchObject({ "aspect-ratio": "var(--ui-aspect-ratio, var(--ui-aspect-w, 16) / var(--ui-aspect-h, 9))", overflow: "hidden" });
    expect(flat(box)).toContain("object-fit");
    expect(flat(box)).toContain('[data-fit="contain"]');
    expect(Object.keys(utilities).filter((key) => key.startsWith(".ui-aspect-ratio."))).toEqual([]);
  });

  it("compiles under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-aspect-ratio"]).toBeDefined();
  });
});

describe("ui-carousel", () => {
  it("is a horizontal scroll-snap track with snapping slides and a peek-aware slide width", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-carousel-track"]).toMatchObject({
      display: "flex",
      "overflow-x": "auto",
      "overflow-y": "hidden",
      "scroll-snap-type": "x mandatory",
      "scroll-behavior": "smooth",
    });
    expect(utilities[".ui-carousel-slide"]).toMatchObject({ "scroll-snap-align": "start" });
    expect(flat(utilities[".ui-carousel-slide"])).toContain("--ui-carousel-peek");
    expect(flat(utilities[".ui-carousel-track"])).toContain("--ui-carousel-gap");
  });

  it("turns off the smooth scroll under reduced motion", () => {
    const track = buildRules(defaultAdapter, "ui", defaultKeyframes).utilities[".ui-carousel-track"];
    expect(track?.[REDUCED_MOTION]).toMatchObject({ "scroll-behavior": "auto" });
  });

  it("places prev and next on logical inline edges, so RTL flips them", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-carousel-prev"]).toMatchObject({ "inset-inline-start": "0.5rem", position: "absolute" });
    expect(utilities[".ui-carousel-next"]).toMatchObject({ "inset-inline-end": "0.5rem", position: "absolute" });
    expect(flat(utilities[".ui-carousel-prev"])).not.toMatch(/\bleft:/);
  });

  it("gives prev, next and dots disabled and current states", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(Object.keys(utilities).some((key) => key.includes(".ui-carousel-prev.ui-disabled"))).toBe(true);
    expect(Object.keys(utilities).some((key) => key.includes(".ui-carousel-next.ui-disabled"))).toBe(true);
    expect(flat(utilities[".ui-carousel-dot"])).toContain('[aria-current="true"]');
    expect(Object.keys(utilities).some((key) => key.includes(".ui-carousel-dot.ui-active"))).toBe(true);
  });

  it("compiles every part under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    for (const name of ["carousel", "carousel-track", "carousel-slide", "carousel-prev", "carousel-next", "carousel-dots", "carousel-dot"]) {
      expect(utilities[`.uk-${name}`]).toBeDefined();
      expect(utilities[`.ui-${name}`]).toBeUndefined();
    }
  });
});

describe("ui-menubar", () => {
  it("emits a horizontal bar with the five intents, ghost and soft styles and size slots", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-menubar"]).toMatchObject({ display: "flex", "flex-wrap": "wrap", "border-radius": "var(--ui-radius)" });
    for (const intent of ["primary", "secondary", "success", "warning", "danger"])
      expect(utilities[`.ui-menubar.ui-${intent}`]).toBeDefined();
    expect(utilities[".ui-menubar.ui-ghost"]).toMatchObject({ "--ui-menubar-bg": "transparent" });
    expect(utilities[".ui-menubar.ui-soft"]).toMatchObject({ "--ui-menubar-bg": "var(--ui-surface-muted)" });
    expect(utilities[".ui-menubar.ui-sm"]).toMatchObject({ "--ui-menubar-fs": "0.8125rem" });
    expect(utilities[".ui-menubar.ui-lg"]).toMatchObject({ "--ui-menubar-fs": "1.0625rem" });
  });

  it("marks the open trigger with aria-expanded, ui-active and a caret that turns over", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const trigger = utilities[".ui-menubar-trigger"];
    expect(trigger).toMatchObject({ "background-color": "transparent", border: "0", cursor: "pointer" });
    expect(flat(trigger)).toContain('[aria-expanded="true"]');
    expect(flat(trigger)).toContain("[aria-haspopup]::after");
    expect(flat(trigger)).toContain("rotate(180deg)");
    expect(Object.keys(utilities).some((key) => key.includes(".ui-menubar-trigger.ui-active"))).toBe(true);
    expect(Object.keys(utilities).some((key) => key.includes(".ui-menubar-trigger.ui-disabled"))).toBe(true);
  });

  it("keeps focus rings and disables the caret and colour fades under reduced motion", () => {
    const trigger = buildRules(defaultAdapter, "ui", defaultKeyframes).utilities[".ui-menubar-trigger"];
    expect(trigger?.["&:focus-visible"]).toMatchObject({ outline: "2px solid var(--ui-ring)" });
    expect(trigger?.[REDUCED_MOTION]).toMatchObject({ transition: "none" });
    expect(flat(trigger?.[REDUCED_MOTION])).toContain("[aria-haspopup]::after");
  });

  it("separators stay horizontal by default and become a vertical rule on aria-orientation", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-menu-separator"]).toMatchObject({ height: "1px" });
    expect(flat(utilities[".ui-menu-separator"])).toContain('[aria-orientation="vertical"]');
  });

  it("compiles under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-menubar"]).toBeDefined();
    expect(utilities[".uk-menubar-trigger"]).toBeDefined();
    expect(Object.keys(utilities).some((key) => key.includes(".uk-menubar-trigger.uk-active"))).toBe(true);
  });
});

describe("ui-navbar flyout trigger", () => {
  it("sheds button chrome on ui-navbar-link so a <button> flyout trigger matches the links", () => {
    const link = buildRules(defaultAdapter, "ui", defaultKeyframes).utilities[".ui-navbar-link"];
    expect(link).toMatchObject({ appearance: "none", border: "0", "background-color": "transparent", cursor: "pointer" });
  });
});

describe("adapter variants", () => {
  const adapter = defineAdapter({
    name: "app",
    components: { button: { variants: { save: { "--ui-c": "#fff" }, primary: { color: "red" }, "Bad Name": { color: "red" } } } },
  });

  it("emits a variant as a compound modifier, under the prefix", () => {
    expect(buildRules(adapter, "ui").utilities[".ui-button.ui-save"]).toEqual({ "--ui-c": "#fff" });
    expect(buildRules(adapter, "uk").utilities[".uk-button.uk-save"]).toEqual({ "--ui-c": "#fff" });
  });

  it("skips names that are built-in modifiers or not class-safe", () => {
    expect(Object.keys(buildRules(adapter, "ui").utilities)).toEqual([".ui-button.ui-save"]);
  });
});

describe("info and dark intents", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);

  it("hovers dark toward the surface, since darkening it would not show", () => {
    expect(utilities[".ui-button.ui-dark"]["--ui-c-hover"]).toContain("var(--ui-surface)");
    expect(utilities[".ui-button.ui-info"]["--ui-c-hover"]).toContain("black");
  });
});

describe("ui-calendar, ui-rating, ui-tree, ui-timeline, ui-dropzone (vocabulary v1.33)", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  /* the rules as plain text, so attribute selectors match without JSON escapes */
  const css = JSON.stringify(utilities).replace(/\\"/g, "\"");

  it("emits a grid surface with day states drawn from attributes", () => {
    expect(utilities[".ui-calendar"]).toMatchObject({ display: "inline-block", "font-family": "var(--ui-font-sans)" });
    expect(utilities[".ui-calendar-grid"]).toMatchObject({ "table-layout": "fixed", "border-collapse": "separate" });
    expect(utilities[".ui-calendar-day"]).toMatchObject({ cursor: "pointer", "font-variant-numeric": "tabular-nums" });
    expect(css).toContain("[aria-pressed=\"true\"]");
    expect(css).toContain("[data-range=\"middle\"]");
    expect(css).toContain("[data-marker]::after");
  });

  it("emits the rating fill as a gradient clipped to the stars, with a forced-colours fallback", () => {
    expect(JSON.stringify(utilities[".ui-rating"])).toContain("--ui-rating-value");
    expect(JSON.stringify(utilities[".ui-rating"])).toContain("forced-colors: active");
    expect(utilities[".ui-rating-star"]).toMatchObject({ position: "relative", cursor: "pointer" });
  });

  it("emits tree indentation, the aria-expanded collapse and connectors", () => {
    expect(utilities[".ui-tree-group"]).toMatchObject({ padding: "0", "list-style": "none" });
    expect(css).toContain("[aria-expanded=\"false\"] + .ui-tree-group");
    expect(css).toContain("[data-connectors] .ui-tree-group");
  });

  it("emits timeline items as a grid with a connector and logical alternate placement", () => {
    expect(utilities[".ui-timeline-item"]).toMatchObject({ display: "grid", position: "relative" });
    expect(utilities[".ui-timeline-marker"]).toMatchObject({ "border-radius": "9999px" });
    expect(css).toContain("[data-layout=\"alternate\"]");
    expect(css).toContain("inset-inline-start");
  });

  it("emits the dropzone input as a full-region overlay with no visible native button", () => {
    expect(utilities[".ui-dropzone-input"]).toMatchObject({ position: "absolute", inset: "0", appearance: "none" });
    expect(css).toContain("::file-selector-button");
    expect(css).toContain("[aria-invalid=\"true\"]");
  });

  it("takes the ui-prefix through every new class, including the nested references", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    const ukCss = JSON.stringify(uk);
    expect(uk[".uk-calendar-day"]).toBeDefined();
    expect(uk[".uk-dropzone-input"]).toBeDefined();
    expect(ukCss).toContain(".uk-tree-group");
    expect(ukCss).not.toMatch(/\.ui-/);
  });
});

describe("ui-resizable", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  const group = utilities[".ui-resizable"];
  const panel = utilities[".ui-resizable-panel"];
  const handle = utilities[".ui-resizable-handle"];

  it("lays panels on the inline axis and flips them to the block axis", () => {
    expect(group).toMatchObject({ display: "flex", "flex-direction": "row", "align-items": "stretch" });
    expect(flat(group)).toContain('[data-orientation="vertical"]');
    expect(group?.['&[data-orientation="vertical"]']).toMatchObject({ "flex-direction": "column" });
    expect(panel).toMatchObject({ "box-sizing": "border-box", "min-block-size": "0", overflow: "auto" });
    expect(flat(panel)).toContain("var(--ui-resizable-min");
    expect(flat(panel)).toContain("var(--ui-resizable-max");
  });

  it("keeps a 1px line inside a hit area that is at least 24px", () => {
    expect(handle).toMatchObject({ position: "relative", "min-inline-size": "1.5rem", "min-block-size": "1.5rem", cursor: "col-resize" });
    expect(flat(handle)).toContain("var(--ui-resizable-line, 1px)");
    expect(flat(handle)).toContain("calc(50% - 0.5px)");
    expect(flat(handle)).toContain('[aria-orientation="horizontal"]');
    const horizontal = handle?.['&[aria-orientation="horizontal"]'];
    expect(horizontal).toMatchObject({ cursor: "row-resize" });
    expect(horizontal?.["&[data-grip]::after"]).toMatchObject({ "background-repeat": "repeat-x" });
  });

  it("styles hover, focus and dragging without shipping resizing behavior", () => {
    expect(flat(handle)).toContain("[data-dragging]::before");
    expect(flat(handle)).toContain("[data-dragging]");
    expect(flat(handle)).toContain("[data-grip]::after");
    expect(handle?.["&:focus-visible"]).toMatchObject({ outline: "2px solid var(--ui-ring)" });
    expect(handle?.[REDUCED_MOTION]).toMatchObject({ transition: "none" });
    expect(group?.styles?.outline ?? utilities[".ui-resizable.ui-outline"]).toBeDefined();
    expect(flat(utilities[".ui-resizable.ui-outline"])).toContain("var(--ui-resizable-border");
    expect(utilities[".ui-resizable.ui-sm"]).toMatchObject({ "--ui-resizable-hit": "1.5rem" });
    expect(utilities[".ui-resizable.ui-lg"]).toMatchObject({ "--ui-resizable-hit": "2rem" });
  });

  it("compiles every part under a custom prefix", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    const ukCss = JSON.stringify(uk);
    for (const name of ["resizable", "resizable-panel", "resizable-handle"])
      expect(uk[`.uk-${name}`]).toBeDefined();
    expect(ukCss).toContain(".uk-resizable-handle");
    expect(ukCss).not.toMatch(/\.ui-/);
  });
});

describe("ui-chart-legend, ui-chart-swatch, ui-chart-tooltip (chart tokens)", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  /* the rules as plain text, so attribute selectors match without JSON escapes */
  const css = JSON.stringify(utilities).replace(/\\"/g, "\"");

  it("emits the categorical palette and grid tokens in light and dark", () => {
    const light = JSON.stringify(defaultAdapter.tokens);
    for (const name of ["--ui-chart-1", "--ui-chart-2", "--ui-chart-3", "--ui-chart-4", "--ui-chart-5", "--ui-chart-6", "--ui-chart-7", "--ui-chart-8", "--ui-chart-muted", "--ui-chart-grid"])
      expect(light).toContain(`"${name}"`);
    const dark = JSON.stringify(defaultAdapter.darkTokens);
    for (const name of ["--ui-chart-1", "--ui-chart-8"]) expect(dark).toContain(`"${name}"`);
  });

  it("cycles the eight series colours across legend children", () => {
    expect(css).toContain(":nth-child(8n + 1)");
    expect(css).toContain(":nth-child(8n)");
    expect(css).toContain("--ui-chart-c");
    expect(utilities[".ui-chart-legend"]).toMatchObject({ display: "flex", "flex-wrap": "wrap" });
  });

  it("emits the swatch as a chip that reads --ui-chart-c with a circle shape", () => {
    const swatch = utilities[".ui-chart-swatch"];
    expect(swatch["background-color"]).toContain("var(--ui-chart-c,");
    expect(css).toContain('[data-shape="circle"]');
  });

  it("emits the tooltip as a positioned surface that honours hidden", () => {
    expect(utilities[".ui-chart-tooltip"]).toMatchObject({ position: "absolute", "z-index": "20" });
    expect(css).toContain("[hidden]");
  });

  it("takes the ui- prefix", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    expect(uk[".uk-chart-legend"]).toBeDefined();
    expect(uk[".uk-chart-swatch"]).toBeDefined();
    expect(uk[".uk-chart-tooltip"]).toBeDefined();
  });
});

describe("ui-table states (vocabulary: sortable, sticky, drag parts)", () => {
  it("draws the sortable-header affordance with carets per aria-sort", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-table-sort"]).toMatchObject({ cursor: "pointer", "user-select": "none" });
    const sort = JSON.stringify(utilities[".ui-table-sort"]);
    expect(sort).toContain('aria-sort');
    expect(sort).toContain('ascending');
    expect(sort).toContain('descending');
  });

  it("pins the first column under data-sticky and frames a dragged row", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const table = JSON.stringify(utilities[".ui-table"]);
    expect(table).toContain('data-sticky');
    expect(table).toContain('td:first-child');
    expect(table).toContain("inset-inline-start");
    expect(table).toContain("tr[data-dragging]");
    expect(table).toContain("tr.ui-drop-indicator");
    expect(table).toContain("[aria-selected='true'] > td:first-child");
    expect(table).toContain("inset 0.25rem 0 0 var(--ui-c-text)");
  });

  it("emits the grip dots and the drop rule", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(JSON.stringify(utilities[".ui-drag-handle"])).toContain("radial-gradient");
    expect(utilities[".ui-drop-indicator"]).toMatchObject({ "block-size": "2px", "border-radius": "9999px" });
  });
});

describe("ui-editor and ui-prose", () => {
  it("emits the frame, toolbar, commands, separator and editable region", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(JSON.stringify(utilities[".ui-editor"])).toContain("&:focus-within");
    expect(JSON.stringify(utilities[".ui-editor"])).toContain("aria-readonly");
    expect(JSON.stringify(utilities[".ui-editor"])).toContain("aria-invalid");
    expect(utilities[".ui-editor-toolbar"]).toMatchObject({ display: "flex", "flex-wrap": "wrap" });
    expect(utilities[".ui-editor-separator"]).toMatchObject({ "inline-size": "1px" });
    expect(JSON.stringify(utilities[".ui-editor-content"])).toContain("data-placeholder");
  });

  it("draws the pressed command with an inset edge, not colour alone", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const button = JSON.stringify(utilities[".ui-editor-button"]);
    expect(button).toContain("aria-pressed");
    const active = Object.entries(utilities).find(([k]) => k.startsWith(".ui-editor-button.ui-active"))![1];
    expect(active).toMatchObject({ "box-shadow": "inset 0 -2px 0 var(--ui-c-text)" });
  });

  it("emits prose typography and caps the measure", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-prose"]).toMatchObject({ "max-inline-size": "var(--ui-prose-w, 75ch)" });
    expect(JSON.stringify(utilities[".ui-prose"])).toContain("& :is(h1, h2, h3, h4, h5, h6)");
    expect(JSON.stringify(utilities[".ui-prose"])).toContain("& blockquote");
  });
});

describe("ui-time-picker", () => {
  it("emits the spinner root with size slots that set the row height and column width", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-time-picker"]).toMatchObject({ display: "inline-flex" });
    expect(utilities[".ui-time-picker.ui-sm"]).toMatchObject({ "--ui-time-picker-opt": "1.75rem" });
    expect(utilities[".ui-time-picker.ui-lg"]).toMatchObject({ "--ui-time-picker-col-w": "5.5rem" });
  });

  it("snaps each column to the centre band with padding that is not a percentage of the width", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const column = utilities[".ui-time-picker-column"];
    expect(column).toMatchObject({ "scroll-snap-type": "y mandatory", "overflow-y": "auto" });
    expect(String(column?.padding)).toContain("var(--ui-time-picker-h)");
  });

  it("gives options selected and disabled states with their native equivalents", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    const active = Object.keys(utilities).find((k) => k.includes(".ui-time-picker-option.ui-active"));
    const disabled = Object.keys(utilities).find((k) => k.includes(".ui-time-picker-option.ui-disabled"));
    expect(active).toBeDefined();
    expect(active).toContain('[aria-selected="true"]');
    expect(disabled).toBeDefined();
    expect(disabled).toContain('[aria-disabled="true"]');
    expect(utilities[".ui-time-picker-option"]).toMatchObject({ "scroll-snap-align": "center" });
  });

  it("re-prefixes the spinner parts under a custom prefix", () => {
    const { utilities } = buildRules(defaultAdapter, "uk", defaultKeyframes);
    expect(utilities[".uk-time-picker-column"]).toBeDefined();
    expect(Object.keys(utilities).some((k) => k.includes(".ui-"))).toBe(false);
  });
});

describe("ui-calendar additions", () => {
  it("adds the week-number column to the grid and the hover preview band to the days", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(JSON.stringify(utilities[".ui-calendar-grid"])).toContain('&[data-week-numbers]');
    expect(JSON.stringify(utilities[".ui-calendar-grid"])).toContain("--ui-calendar-week-w");
    expect(utilities[".ui-calendar-day"]).toHaveProperty(['&[data-range="preview"]']);
  });

  it("emits the header select and the footer row", () => {
    const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
    expect(utilities[".ui-calendar-select"]).toMatchObject({ appearance: "none", "border-radius": "var(--ui-calendar-radius)" });
    expect(utilities[".ui-calendar-footer"]).toMatchObject({ display: "flex", "justify-content": "space-between" });
  });
});

describe("ui-tag and ui-combobox (vocabulary v1.34)", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  const css = JSON.stringify(utilities).replace(/\\"/g, "\"");

  it("emits the chip as a flex row and its remove control with a text-coloured ring", () => {
    expect(utilities[".ui-tag"]).toMatchObject({ display: "inline-flex", "white-space": "nowrap" });
    expect(utilities[".ui-tag-remove"]).toMatchObject({ border: "0", cursor: "pointer" });
    expect(css).toContain("2px solid currentColor");
  });

  it("emits the popup from data-open, ui-active or an expanded input, and hides it with visibility", () => {
    expect(css).toContain("[data-open] > .ui-combobox-list");
    expect(css).toContain("&.ui-active > .ui-combobox-list");
    expect(css).toContain("[aria-expanded=\"true\"]) > .ui-combobox-list");
    expect(utilities[".ui-combobox-list"]).toMatchObject({ position: "absolute", visibility: "hidden" });
  });

  it("emits the option highlight from data-highlighted and the selection from aria-selected", () => {
    expect(css).toContain("[data-highlighted]");
    expect(css).toContain("[aria-selected=\"true\"] > svg");
  });

  it("takes the uk- prefix through the chip and field parts", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    const ukCss = JSON.stringify(uk);
    expect(uk[".uk-tag-remove"]).toBeDefined();
    expect(uk[".uk-combobox-option"]).toBeDefined();
    expect(ukCss).toContain("[data-open] > .uk-combobox-list");
    expect(ukCss).not.toMatch(/\.ui-/);  });
});

describe("ui-input-otp (vocabulary v1.39)", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  const css = JSON.stringify(utilities).replace(/\\"/g, "\"");

  it("joins otp cells like input-group children and rings the focused cell", () => {
    expect(css).toContain(".ui-input-otp-slot + .ui-input-otp-slot");
    expect(css).toContain(".ui-input-otp-slot:has(+ .ui-input-otp-slot)");
    expect(utilities[".ui-input-otp-slot"]).toMatchObject({
      "font-variant-numeric": "tabular-nums",
      "&:focus-visible": { "z-index": "1", "outline-offset": "-1px" },
    });
  });

  it("emits otp intents on the root and the disabled state with its aria equivalent", () => {
    expect(utilities[".ui-input-otp.ui-primary"]).toBeDefined();
    expect(Object.keys(utilities).some((k) => k.includes(".ui-input-otp.ui-disabled") && k.includes('[aria-disabled="true"]'))).toBe(true);
  });

  it("takes the uk- prefix through every new class and nested selector", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    const ukCss = JSON.stringify(uk);
    for (const name of ["input-otp", "input-otp-slot", "input-otp-separator"]) {
      expect(uk[`.uk-${name}`]).toBeDefined();
    }
    expect(ukCss).toContain(".uk-input-otp-slot + .uk-input-otp-slot");
  });
});

describe("ui-sidebar (vocabulary v1.40)", () => {
  const { utilities } = buildRules(defaultAdapter, "ui", defaultKeyframes);
  const css = JSON.stringify(utilities).replace(/\\"/g, "\"");

  it("emits the sidebar docked start by default and flipped by data-placement", () => {
    expect(utilities[".ui-sidebar"]).toMatchObject({ display: "flex", "flex-direction": "column" });
    expect(css).toContain('&[data-placement="end"]');
    expect(utilities[".ui-sidebar.ui-soft"]).toBeDefined();
    expect(utilities[".ui-sidebar-inset"]).toMatchObject({ "min-width": "0" });
  });

  it("takes the uk- prefix through every new class", () => {
    const uk = buildRules(defaultAdapter, "uk", defaultKeyframes).utilities;
    for (const name of ["sidebar", "sidebar-inset", "sidebar-header", "sidebar-footer", "sidebar-group", "sidebar-label"]) {
      expect(uk[`.uk-${name}`]).toBeDefined();
    }
  });
});
