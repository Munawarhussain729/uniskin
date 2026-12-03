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
            animation: "foo-ui-spin 1s, ui-spinner 1s",
            "--ui-spin": "4s",
          },
        },
      },
    });
    const { utilities } = buildRules(adapter, "uk", defaultKeyframes);
    const button = utilities[".uk-button"];
    expect(button.animation).toBe("foo-ui-spin 1s, ui-spinner 1s");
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
    const child = base?.["& > :is(.ui-input, .ui-select, .ui-input-addon, .ui-button)"] as CssRuleObject;
    expect(child).toMatchObject({ position: "relative", "border-radius": "0" });
    expect(
      base?.["& > :is(.ui-input, .ui-select, .ui-input-addon, .ui-button):not(:first-child)"],
    ).toMatchObject({ "margin-inline-start": "-1px" });
    expect(JSON.stringify(base)).toContain("border-start-start-radius");
    expect(JSON.stringify(base)).toContain("border-end-end-radius");
    expect(JSON.stringify(base)).toContain("min-width");
    expect(JSON.stringify(base)).toContain(":has(> .ui-input");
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
    expect(base?.["& > :is(.uk-input, .uk-select, .uk-input-addon, .uk-button)"]).toBeDefined();
    expect(utilities[".uk-input-group.uk-sm"]?.["& > :is(.uk-input, .uk-select)"]).toBeDefined();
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
    expect(utilities['.ui-list-item.ui-disabled, .ui-list-item:disabled, .ui-list-item[aria-disabled="true"]']).toBeDefined();
    expect(utilities['.ui-list-item.ui-active, .ui-list-item[aria-selected="true"], .ui-list-item[aria-pressed="true"]']).toBeDefined();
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
    expect(utilities['.ui-link.ui-disabled, .ui-link:disabled, .ui-link[aria-disabled="true"]']).toBeDefined();
    expect(utilities['.ui-link.ui-active, .ui-link[aria-selected="true"], .ui-link[aria-pressed="true"]']).toBeDefined();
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
      '.ui-file.ui-disabled, .ui-file:disabled, .ui-file[aria-disabled="true"]',
      '.ui-file.ui-loading, .ui-file[aria-busy="true"]',
      '.ui-file.ui-active, .ui-file[aria-selected="true"], .ui-file[aria-pressed="true"]',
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
