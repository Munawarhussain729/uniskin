import { describe, expect, it } from "vitest";
import { checkAdapter } from "uniskin/conformance";
import bootstrapAdapter from "@uniskin/bootstrap";
import flowbiteAdapter from "@uniskin/flowbite";
import radixAdapter from "@uniskin/radix";
import { compileAdapter, compileAdapterStderr, compileWithFiles } from "./compile.js";

const ADAPTERS = ["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"] as const;

const INTENTS = ["primary", "secondary", "success", "warning", "danger"] as const;
const STYLES = ["outline", "ghost", "soft"] as const;
const SIZES = ["sm", "lg"] as const;
/** Native equivalents emitted alongside each `.ui-<state>` class. */
const STATES = {
  disabled: [":disabled", '[aria-disabled="true"]'],
  loading: ['[aria-busy="true"]'],
  active: ['[aria-selected="true"]', '[aria-pressed="true"]'],
} as const;
type State = keyof typeof STATES;

interface Slots {
  intents?: boolean;
  styles?: readonly string[];
  sizes?: boolean;
  states?: readonly State[];
}

const FULL: Slots = {
  intents: true,
  styles: STYLES,
  sizes: true,
  states: ["disabled", "loading", "active"],
};

/**
 * The selector matrix every adapter emits — the default theme's slots.
 * Adapters only change what the rules look like, never which exist.
 */
const COMPONENTS: Record<string, Slots> = {
  button: FULL,
  "button-group": {},
  link: { intents: true, sizes: true, states: ["disabled", "active"] },
  file: FULL,
  input: FULL,
  textarea: FULL,
  select: FULL,
  "input-group": { sizes: true },
  "input-addon": {},
  checkbox: FULL,
  radio: FULL,
  switch: FULL,
  field: {},
  "field-label": {},
  "field-hint": {},
  "field-error": {},
  card: FULL,
  "card-header": {},
  "card-body": {},
  "card-footer": {},
  badge: FULL,
  alert: FULL,
  modal: { styles: ["ghost", "soft"], sizes: true, states: ["active"] },
  "modal-box": { intents: true, sizes: true },
  tabs: { intents: true, styles: STYLES, sizes: true },
  tab: { intents: true, sizes: true, states: ["disabled", "loading", "active"] },
  /* tr-level selected/disabled live in nested base selectors (decision
     003 §4), so the emitted states slot only covers table-level loading */
  table: { intents: true, styles: STYLES, sizes: true, states: ["loading"] },
  "table-wrap": {},
  /* parts take no modifiers; native <details> has no disabled/loading state */
  accordion: { intents: true, styles: STYLES, sizes: true },
  "accordion-item": {},
  "accordion-trigger": {},
  "accordion-panel": {},
  /* native <progress>: no states (indeterminate is the :indeterminate pseudo-class) */
  progress: { intents: true, styles: ["outline", "ghost"], sizes: true },
  tooltip: { intents: true, styles: ["outline", "soft"], sizes: true, states: ["active"] },
  "tooltip-anchor": {},
  toast: { intents: true, styles: ["outline", "soft"], sizes: true, states: ["loading"] },
  "toast-region": {},
  dropdown: {},
  menu: { styles: ["ghost", "soft"], sizes: true },
  "menu-item": { intents: true, sizes: true, states: ["disabled", "active"] },
  "menu-label": {},
  "menu-separator": {},
  list: { styles: ["ghost", "soft"], sizes: true },
  "list-item": { intents: true, states: ["disabled", "active"] },
  stat: { sizes: true },
  "stat-label": {},
  "stat-value": {},
  "stat-hint": {},
  navbar: { intents: true, styles: ["ghost", "soft"], sizes: true },
  "navbar-inner": {},
  "navbar-brand": {},
  "navbar-nav": {},
  "navbar-link": { states: ["disabled", "active"] },
  "navbar-actions": {},
  avatar: { intents: true, styles: ["outline", "soft"], sizes: true },
  skeleton: { sizes: true },
  "skeleton-text": { sizes: true },
  "skeleton-circle": { sizes: true },
  spinner: { intents: true, sizes: true },
  popover: { sizes: true },
  kbd: { sizes: true },
  separator: {},
  breadcrumb: { sizes: true },
  pagination: { intents: true, sizes: true },
  "pagination-item": { states: ["disabled", "active"] },
  slider: { intents: true, sizes: true, states: ["disabled"] },
};

const cssCache = new Map<string, string>();
function skin(adapter: string): string {
  let css = cssCache.get(adapter);
  if (css === undefined) cssCache.set(adapter, (css = compileAdapter(adapter)));
  return css;
}

/** Extract a rule block (`selector { … }`) via balanced-brace matching. */
function ruleBlock(css: string, selector: string): string {
  // a rule that starts its line: a nested `& .ui-x {` inside another rule
  // would otherwise match `.ui-x {` as a substring
  const m = new RegExp(`^[ \\t]*${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{`, "m").exec(css);
  if (!m) throw new Error(`${selector} rule not found`);
  const start = m.index + m[0].indexOf(selector);
  let depth = 0;
  for (let i = start; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error(`unbalanced braces in ${selector}`);
}

/**
 * A rule's own content only — Tailwind appends the injected `&.ui-*`
 * modifier rules inside the base block; the snapshot stops before them.
 */
function baseRule(css: string, selector: string): string {
  const lines = ruleBlock(css, selector).split("\n");
  const cut = lines.findIndex((l) => l.includes("&.ui-"));
  return [...lines.slice(0, cut < 0 ? lines.length : cut), "  }"].join("\n");
}

describe("compiled skins", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      for (const [component, slots] of Object.entries(COMPONENTS)) {
        it(`${component}: emits exactly its defined selectors`, () => {
          const css = skin(adapter);
          const base = `.ui-${component}`;
          const block = ruleBlock(css, base);

          for (const intent of INTENTS) {
            const sel = `${base}.ui-${intent}`;
            if (slots.intents) expect(css, sel).toContain(sel);
            else expect(css, sel).not.toContain(sel);
          }
          for (const style of STYLES) {
            const sel = `${base}.ui-${style}`;
            if (slots.styles?.includes(style)) expect(css, sel).toContain(sel);
            else expect(css, sel).not.toContain(sel);
          }
          for (const size of SIZES) {
            const sel = `${base}.ui-${size}`;
            if (slots.sizes) expect(css, sel).toContain(sel);
            else expect(css, sel).not.toContain(sel);
          }
          for (const state of Object.keys(STATES) as State[]) {
            const sel = `${base}.ui-${state}`;
            if (slots.states?.includes(state)) expect(css, sel).toContain(sel);
            else expect(css, sel).not.toContain(sel);
            /* native equivalents are emitted nested inside the base block */
            if (slots.states?.includes(state))
              for (const native of STATES[state]) expect(block).toContain(`&${native}`);
          }
        });
      }

      it("modifiers never emit as standalone global classes", () => {
        const css = skin(adapter);
        for (const mod of [...INTENTS, ...STYLES, ...SIZES, ...Object.keys(STATES)])
          expect(css).not.toMatch(new RegExp(`^\\s*\\.ui-${mod}\\s*[,{]`, "m"));
      });

      it(".ui-button base rule matches snapshot", () => {
        expect(baseRule(skin(adapter), ".ui-button")).toMatchSnapshot();
      });
    });
  }
});

describe("ui-button-group geometry", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: joins children logically in horizontal and vertical orientations`, () => {
      const block = ruleBlock(skin(adapter), ".ui-button-group");
      expect(block).toContain("display: inline-flex");
      expect(block).toContain("& > .ui-button");
      expect(block).toContain("border-radius: 0");
      expect(block).toContain('&:not([data-orientation="vertical"]) > .ui-button + .ui-button');
      expect(block).toContain("margin-inline-start: -1px");
      expect(block).toContain("border-inline-start-color");
      expect(block).toContain('&[data-orientation="vertical"]');
      expect(block).toContain("flex-direction: column");
      expect(block).toContain("margin-top: -1px");
      expect(block).toContain("& > .ui-button:focus-visible");
      expect(block).toContain("z-index: 2");
      expect(block).toContain("--ui-button-group-radius");
      expect(block).toContain("--ui-button-group-separator");
      expect(block).toContain("--ui-button-group-shadow");
    });
  }

  it("shadcn uses one shared shadow and keeps grouped focus/pressed shadows", () => {
    const block = ruleBlock(skin("shadcn"), ".ui-button-group");
    expect(block).toContain("--ui-button-group-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)");
    expect(block).toContain("box-shadow: none");
    expect(block).toContain("& > .ui-button.ui-active:focus-visible");
  });

  it("bootstrap and radix forward child size radii", () => {
    expect(ruleBlock(skin("bootstrap"), ".ui-button-group")).toContain(
      "& > .ui-button.ui-sm",
    );
    expect(ruleBlock(skin("radix"), ".ui-button-group")).toContain(
      "& > .ui-button.ui-lg",
    );
  });
});

describe("ui-input-group geometry", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: joins one control with addons or buttons logically`, () => {
      const block = ruleBlock(skin(adapter), ".ui-input-group");
      expect(block).toContain("display: flex");
      expect(block).toContain("flex-wrap: nowrap");
      expect(block).toContain("min-width: 0");
      expect(block).toContain("align-items: stretch");
      expect(block).toContain("& > :is(.ui-input, .ui-select, .ui-input-addon, .ui-button)");
      expect(block).toContain("border-radius: 0");
      expect(block).toContain("margin-inline-start: -1px");
      expect(block).toContain("border-start-start-radius");
      expect(block).toContain("border-end-end-radius");
      expect(block).toContain("min-width: 0");
      expect(block).toContain("z-index: 2");
      expect(block).toContain("&:has(");
      expect(block).toContain("> .ui-input[aria-invalid=");
      expect(block).toContain("--ui-input-group-radius");
      expect(block).toContain("--ui-input-group-fs");
    });

    it(`${adapter}: emits a bordered static addon and group sizes only`, () => {
      const css = skin(adapter);
      const addon = ruleBlock(css, ".ui-input-addon");
      expect(addon).toContain("display: inline-flex");
      expect(addon).toContain("white-space: nowrap");
      expect(addon).toContain("--ui-input-addon-bg");
      expect(addon).toContain("--ui-input-addon-fg");
      expect(addon).toContain("--ui-input-addon-border");
      expect(addon).toContain("--ui-input-addon-px");
      for (const modifier of ["primary", "outline", "ghost", "soft", "disabled", "loading", "active"]) {
        expect(css).not.toContain(`.ui-input-group.ui-${modifier}`);
        expect(css).not.toContain(`.ui-input-addon.ui-${modifier}`);
      }
    });

    it(`${adapter}: group sizes size controls, addon and joined buttons together`, () => {
      for (const size of ["sm", "lg"] as const) {
        const block = ruleBlock(skin(adapter), `.ui-input-group.ui-${size}`);
        expect(block).toContain("--ui-input-group-fs");
        expect(block).toContain("--ui-input-addon-px");
        expect(block).toContain("& > :is(.ui-input, .ui-select)");
        expect(block).toContain("& > .ui-select");
        expect(block).toContain("padding-inline-end");
        expect(block).toContain("& > .ui-button");
      }
    });
  }

  it("bootstrap and radix forward their small and large control radii", () => {
    expect(ruleBlock(skin("bootstrap"), ".ui-input-group.ui-sm")).toContain(
      "--ui-input-group-radius: var(--bs-border-radius-sm",
    );
    expect(ruleBlock(skin("radix"), ".ui-input-group.ui-lg")).toContain(
      "--ui-input-group-radius: var(--radius-3",
    );
  });

  it("shadcn removes button shadows inside the group but preserves focus rings", () => {
    const block = ruleBlock(skin("shadcn"), ".ui-input-group");
    expect(block).toContain("& > .ui-button");
    expect(block).toContain("box-shadow: none");
    expect(block).toContain("& > .ui-button:focus-visible");
  });
});

describe("ui-list geometry", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: emits bordered separated rows with logical outer radii`, () => {
      const block = ruleBlock(skin(adapter), ".ui-list");
      expect(block).toContain("list-style: none");
      expect(block).toContain("border: 1px solid var(--ui-list-border)");
      expect(block).toContain("border-radius: var(--ui-list-radius)");
      expect(block).toContain("& > li + li");
      expect(block).toContain("border-block-start: 1px solid var(--ui-list-separator)");
      expect(block).toContain("border-start-start-radius");
      expect(block).toContain("border-end-end-radius");
      expect(block).toContain("--ui-list-bg");
      expect(block).not.toContain("overflow: hidden");
      expect(block).not.toContain("overflow: clip");
    });

    it(`${adapter}: emits native full-width rows, non-colour active treatment and no forbidden slots`, () => {
      const css = skin(adapter);
      const item = ruleBlock(css, ".ui-list-item");
      expect(item).toContain("display: flex");
      expect(item).toContain("width: 100%");
      expect(item).toContain("text-decoration: none");
      expect(item).toContain("--ui-list-item-py");
      expect(item).toContain("--ui-list-item-px");
      expect(item).toContain("--ui-list-item-hover-bg");
      expect(item).toContain("--ui-list-item-active-bg");
      expect(item).toContain("font-weight: 600");
      expect(item).toContain("border-inline-start");
      expect(item).toContain("&[aria-current]");
      expect(item).toContain("prefers-reduced-motion");
      for (const modifier of ["outline", "loading"]) {
        expect(css).not.toContain(`.ui-list.ui-${modifier}`);
        expect(css).not.toContain(`.ui-list-item.ui-${modifier}`);
      }
    });

    it(`${adapter}: group sizes drive row density`, () => {
      for (const size of ["sm", "lg"] as const) {
        const block = ruleBlock(skin(adapter), `.ui-list.ui-${size}`);
        expect(block).toContain("--ui-list-item-fs");
        expect(block).toContain("--ui-list-item-py");
        expect(block).toContain("--ui-list-item-px");
        expect(skin(adapter)).not.toContain(`.ui-list-item.ui-${size}`);
      }
    });
  }

  it("bootstrap uses list-group spacing and radix uses menu-like row treatment", () => {
    expect(ruleBlock(skin("bootstrap"), ".ui-list")).toContain("--ui-list-item-py: 0.75rem");
    expect(ruleBlock(skin("radix"), ".ui-list-item")).toContain("--ui-list-item-hover-bg: var(--ui-primary)");
  });
});


describe("ui-stat typography", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: emits the neutral stack, parts, hooks and size-only modifiers`, () => {
      const css = skin(adapter);
      const stat = ruleBlock(css, ".ui-stat");
      expect(stat).toContain("display: flex");
      expect(stat).toContain("flex-direction: column");
      expect(stat).toContain("gap: var(--ui-stat-gap)");
      expect(stat).toContain("min-width: 0");
      expect(stat).toContain("text-align: start");
      expect(stat).toContain("--ui-stat-label-color");
      expect(stat).toContain("--ui-stat-value-color");
      expect(stat).toContain("--ui-stat-value-size");
      expect(stat).toContain("--ui-stat-hint-color");
      expect(stat).not.toContain("background-color");
      expect(stat).not.toContain("border:");
      expect(stat).not.toContain("transition");

      expect(ruleBlock(css, ".ui-stat-label")).toContain("color: var(--ui-stat-label-color)");
      const value = ruleBlock(css, ".ui-stat-value");
      expect(value).toContain("font-size: var(--ui-stat-value-size)");
      expect(value).toContain("line-height: 1.2");
      expect(value).toContain("font-variant-numeric: lining-nums tabular-nums");
      expect(value).toContain("overflow-wrap: anywhere");
      expect(ruleBlock(css, ".ui-stat-hint")).toContain("color: var(--ui-stat-hint-color)");

      for (const size of ["sm", "lg"] as const) {
        expect(ruleBlock(css, `.ui-stat.ui-${size}`)).toContain("--ui-stat-value-size");
        for (const part of ["label", "value", "hint"])
          expect(css).not.toContain(`.ui-stat-${part}.ui-${size}`);
      }
      for (const forbidden of ["primary", "outline", "ghost", "soft", "disabled", "loading", "active"]) {
        expect(css).not.toContain(`.ui-stat.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-stat-label.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-stat-value.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-stat-hint.ui-${forbidden}`);
      }
    });
  }

  it("adapter identities use their own typography voices", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-stat-value")).toContain("font-weight: 700");
    expect(ruleBlock(skin("daisyui"), ".ui-stat-label")).toContain("font-size: 0.75rem");
    expect(ruleBlock(skin("daisyui"), ".ui-stat-value")).toContain("font-weight: 800");
    expect(ruleBlock(skin("flowbite"), ".ui-stat-value")).toContain("font-weight: 800");
    expect(ruleBlock(skin("radix"), ".ui-stat")).toContain("--ui-stat-value-size: 1.75rem");
  });
});

describe("key declarations", () => {
  it("default: neutral button driven by --ui-* tokens", () => {
    const block = ruleBlock(skin("default"), ".ui-button");
    expect(block).toContain("font-weight: 500");
    expect(block).toContain("border-radius: var(--ui-radius)");
    expect(block).toContain("background-color: var(--ui-c)");
    expect(block).toContain("color: var(--ui-on-c)");
  });

  it("shadcn: h-9 button, neutral outline, shadcn :root tokens", () => {
    const css = skin("shadcn");
    const block = ruleBlock(css, ".ui-button");
    expect(block).toContain("height: 2.25rem");
    expect(block).toContain("font-size: 0.875rem");
    expect(css).toContain("--radius: 0.5rem");
    /* shadcn outline stays neutral — intent colors intentionally don't tint it */
    const outline = ruleBlock(css, ".ui-button.ui-outline");
    expect(outline).toContain("color: hsl(var(--foreground))");
    expect(outline).not.toContain("var(--ui-c)");
  });

  it("daisyui: semibold button sized by daisyUI field tokens", () => {
    const css = skin("daisyui");
    const block = ruleBlock(css, ".ui-button");
    expect(block).toContain("font-weight: 600");
    expect(block).toContain("height: calc(var(--size-field, 0.25rem) * 10)");
    expect(block).toContain("transform: scale(0.97)");
    expect(css).toContain("--ui-radius: var(--radius-field, 0.25rem)");
    expect(ruleBlock(css, ".ui-card")).toContain("border-radius: var(--radius-box, 1rem)");
  });
});

describe("fallback to the default theme", () => {
  it("components an adapter omits entirely still emit the default rules", () => {
    /* neither adapter defines modal or modal-box */
    for (const adapter of ["shadcn", "daisyui"] as const) {
      const modal = ruleBlock(skin(adapter), ".ui-modal");
      expect(modal).toContain("position: fixed");
      expect(modal).toContain("z-index: 1000");
      expect(ruleBlock(skin(adapter), ".ui-modal-box")).toContain(
        "width: min(var(--ui-modal-w, 32rem), 100%)",
      );
    }
    /* daisyui also omits tabs/tab entirely */
    expect(ruleBlock(skin("daisyui"), ".ui-tabs")).toContain(
      "border-bottom: 1px solid var(--ui-border)",
    );
  });

  it("slots an adapter omits fall back per component", () => {
    /* shadcn input defines base/sizes only — states and styles are default */
    const shadcn = skin("shadcn");
    expect(shadcn).toContain(".ui-input.ui-outline");
    expect(shadcn).toContain(".ui-input.ui-disabled");
    expect(ruleBlock(shadcn, ".ui-input")).toContain('&[aria-busy="true"]');
    /* daisyui button defines no states — loading is the default spinner+pulse */
    const daisyui = skin("daisyui");
    expect(daisyui).toContain(".ui-button.ui-loading");
    expect(ruleBlock(daisyui, ".ui-button")).toContain("&:disabled");
  });
});

describe("adapter coverage warnings", () => {
  it("is quiet for built-in adapters by default", () => {
    expect(compileAdapterStderr("shadcn")).not.toContain("[uniskin]");
  });

  it("lists undefined slots for built-in adapters with UNISKIN_DEBUG=1", () => {
    expect(compileAdapterStderr("shadcn", { UNISKIN_DEBUG: "1" })).toContain(
      '[uniskin] adapter "shadcn" does not define:',
    );
  });

  it("does not print the warning in production builds", () => {
    expect(compileAdapterStderr("shadcn", { NODE_ENV: "production" })).not.toContain(
      "[uniskin]",
    );
  });
});

describe("content scanning", () => {
  const markup = [
    "ui-button-group",
    "ui-input-group ui-sm ui-input-addon",
    "ui-link ui-primary ui-active",
    "ui-input ui-danger ui-soft ui-sm",
    "ui-textarea ui-lg",
    "ui-select ui-outline",
    "ui-checkbox ui-success ui-soft",
    "ui-radio ui-primary ui-outline",
    "ui-switch ui-success ui-soft",
    "ui-field ui-field-label ui-field-hint ui-field-error",
    "ui-card ui-primary ui-outline ui-lg",
    "ui-card-header ui-card-body ui-card-footer",
    "ui-badge ui-warning ui-ghost",
    "ui-alert ui-danger ui-soft",
    "ui-modal ui-soft",
    "ui-modal-box ui-danger",
    "ui-tabs ui-primary ui-outline",
    "ui-tab",
  ];

  it("emits only the components that are used", () => {
    const css = compileWithFiles({
      "page.html": `<div class="${markup.join(" ")}"></div>`,
    });
    expect(css).toContain(".ui-checkbox.ui-success");
    expect(css).toContain(".ui-modal-box.ui-danger");
    // shared modifiers (ui-danger, ui-soft…) pull in compound rules of every
    // component, but a component's base rule is only emitted when it's used
    expect(css).not.toMatch(/^\s*\.ui-button\s*\{/m);
  });

  it("picks up classes used only in .php files", () => {
    const css = compileWithFiles({
      "page.php": '<?php ?>\n<button class="ui-button ui-warning ui-outline">x</button>\n',
    });
    expect(css).toContain(".ui-button");
    expect(css).toContain(".ui-button.ui-warning");
    expect(css).toContain(".ui-button.ui-outline");
  });

  it("picks up classes used only in .vue files", () => {
    const css = compileWithFiles({
      "Widget.vue": '<template><button class="ui-button ui-success ui-soft">x</button></template>',
    });
    expect(css).toContain(".ui-button.ui-success");
    expect(css).toContain(".ui-button.ui-soft");
  });

  it("does not emit unused component css", () => {
    const css = compileWithFiles({ "index.html": '<div class="p-4">x</div>' });
    expect(css).not.toContain(".ui-button");
  });
});

describe("radio and checkbox/select gap fixes (decision 003, wave 1)", () => {
  for (const adapter of ["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"]) {
    describe(adapter, () => {
      const css = () => skin(adapter);

      it("ui-radio styles native :checked and headless [aria-checked]", () => {
        const block = ruleBlock(css(), ".ui-radio");
        expect(block).toContain("&:checked");
        expect(block).toContain('&[aria-checked="true"]');
        expect(block).toContain("border-radius: 50%");
      });

      it("ui-radio is not scoped to a wrapper and adds no global token", () => {
        expect(css()).not.toMatch(/--ui-shadow\b/);
        expect(css()).not.toMatch(/label\.ui-radio/);
      });

      it("ui-checkbox also keys off [aria-checked] true and mixed", () => {
        const block = ruleBlock(css(), ".ui-checkbox");
        expect(block).toContain('&[aria-checked="true"]');
        expect(block).toContain('&[aria-checked="mixed"]');
        expect(block).toContain(":indeterminate");
      });

      it("ui-select drops the chevron on [multiple] and [size]", () => {
        const block = ruleBlock(css(), ".ui-select");
        expect(block).toContain('&[multiple], &[size]:not([size="1"])');
        expect(block).toContain("background-image: none");
      });
    });
  }

  it("radio hooks: shadcn and daisyUI set size, default reads it with a fallback", () => {
    expect(ruleBlock(skin("default"), ".ui-radio")).toContain("var(--ui-radio-size, 1.125rem)");
    expect(ruleBlock(skin("default"), ".ui-radio")).toContain("var(--ui-radio-dot-size, 0.5em)");
    expect(ruleBlock(skin("shadcn"), ".ui-radio")).toContain("--ui-radio-size: 1rem");
    expect(ruleBlock(skin("daisyui"), ".ui-radio")).toContain("--size-selector");
  });

  it("radio transitions are disabled under prefers-reduced-motion", () => {
    const block = ruleBlock(skin("default"), ".ui-radio");
    expect(block).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames radio classes and keyframes', () => {
    const css = compileWithFiles(
      { "index.html": '<input type="radio" class="uk-radio uk-primary uk-loading" />' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-radio");
    expect(css).toContain(".uk-radio.uk-primary");
    expect(css).toContain(".uk-radio.uk-loading");
    expect(css).toContain("uk-pulse 1.2s ease-in-out infinite");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-switch (decision 003, component 3)", () => {
  for (const adapter of ["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"]) {
    describe(adapter, () => {
      const css = () => skin(adapter);

      it("styles native :checked and headless [aria-checked]", () => {
        const block = ruleBlock(css(), ".ui-switch");
        expect(block).toContain("&:checked");
        expect(block).toContain('&[aria-checked="true"]');
        expect(block).toContain("border-radius: 9999px");
      });

      it("uses logical properties for the thumb and adds no global token", () => {
        const block = ruleBlock(css(), ".ui-switch");
        expect(block).toContain("margin-inline-start");
        expect(block).not.toMatch(/translateX|margin-left|margin-right/);
        expect(css()).not.toMatch(/--ui-shadow\b/);
        expect(css()).not.toMatch(/label\.ui-switch/);
      });

      it("keeps forced-colors working with system colours", () => {
        const block = ruleBlock(css(), ".ui-switch");
        expect(block).toContain("forced-colors: active");
        expect(block).toContain("Highlight");
      });
    });
  }

  it("hooks are read with fallbacks in the default theme", () => {
    const block = ruleBlock(skin("default"), ".ui-switch");
    expect(block).toContain("var(--ui-switch-size, 1.25rem)");
    expect(block).toContain("var(--ui-switch-track,");
    expect(block).toContain("var(--ui-switch-thumb,");
    expect(block).toContain("var(--ui-switch-pad, 2px)");
    expect(ruleBlock(skin("shadcn"), ".ui-switch")).toContain("--ui-switch-size: 1.25rem");
    expect(ruleBlock(skin("daisyui"), ".ui-switch")).toContain("--size-selector");
  });

  it("transitions are disabled under prefers-reduced-motion", () => {
    const block = ruleBlock(skin("default"), ".ui-switch");
    expect(block).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames switch classes and the loading keyframes', () => {
    const css = compileWithFiles(
      { "index.html": '<input type="checkbox" role="switch" class="uk-switch uk-primary uk-loading" />' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-switch");
    expect(css).toContain(".uk-switch.uk-primary");
    expect(css).toContain(".uk-switch.uk-loading");
    expect(css).toContain("uk-pulse 1.2s ease-in-out infinite");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-field (decision 003, component 4)", () => {
  for (const adapter of ["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"]) {
    describe(adapter, () => {
      const css = () => skin(adapter);

      it("emits the four parts, with no modifier selectors and no global token", () => {
        for (const part of ["field", "field-label", "field-hint", "field-error"]) {
          expect(css()).toContain(`.ui-${part} {`);
          expect(css()).not.toContain(`.ui-${part}.ui-`);
        }
        expect(css()).not.toMatch(/--ui-shadow\b/);
      });

      it("uses logical properties only", () => {
        for (const part of ["field", "field-label", "field-hint", "field-error"]) {
          expect(ruleBlock(css(), `.ui-${part}`)).not.toMatch(
            /margin-left|margin-right|padding-left|padding-right|text-align:\s*(left|right)|\bleft:|\bright:/,
          );
        }
      });

      for (const component of ["input", "textarea", "select"]) {
        it(`${component} styles [aria-invalid="true"] as danger`, () => {
          const block = ruleBlock(css(), `.ui-${component}`);
          expect(block).toContain('[aria-invalid="true"]');
          expect(block).toContain("--ui-field-c: var(--ui-danger-text, var(--ui-danger))");
        });
      }
    });
  }

  it("hooks are read with fallbacks in the default theme", () => {
    expect(ruleBlock(skin("default"), ".ui-field")).toContain("var(--ui-field-gap, 0.375rem)");
    expect(ruleBlock(skin("default"), ".ui-field-label")).toContain("var(--ui-field-label,");
    expect(ruleBlock(skin("default"), ".ui-field-hint")).toContain("var(--ui-field-hint,");
    expect(ruleBlock(skin("default"), ".ui-field-error")).toContain(
      "var(--ui-field-error, var(--ui-danger-text, var(--ui-danger)))",
    );
  });

  it("adapters set their own gap", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-field")).toContain("--ui-field-gap: 0.5rem");
    expect(ruleBlock(skin("daisyui"), ".ui-field")).toContain("--ui-field-gap: 0.25rem");
  });

  it('prefix: "uk" renames field classes and the invalid selector', () => {
    const css = compileWithFiles(
      {
        "index.html":
          '<div class="uk-field"><label class="uk-field-label"></label><input class="uk-input" aria-invalid="true" /><p class="uk-field-hint"></p><p class="uk-field-error"></p></div>',
      },
      'prefix: "uk";',
    );
    for (const part of ["field", "field-label", "field-hint", "field-error"]) {
      expect(css).toContain(`.uk-${part}`);
    }
    expect(css).toContain('[aria-invalid="true"]');
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-table (decision 003, component 5)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("styles th/td/tr/caption through nested selectors", () => {
        const block = ruleBlock(skin(adapter), ".ui-table");
        expect(block).toContain("& th, & td");
        expect(block).toContain("& thead th");
        expect(block).toContain("& tbody tr");
        expect(block).toContain("& caption");
        expect(block).toContain("position: sticky");
      });

      it("draws a CSS sort arrow on [aria-sort]", () => {
        const block = ruleBlock(skin(adapter), ".ui-table");
        expect(block).toContain('[aria-sort="ascending"]::after');
        expect(block).toContain('[aria-sort="descending"]::after');
      });

      it("supports tr-level selected and disabled states", () => {
        const block = ruleBlock(skin(adapter), ".ui-table");
        expect(block).toContain("tr[aria-selected='true']");
        expect(block).toContain("tr[aria-disabled='true']");
        expect(block).toContain("tr.ui-active");
        expect(block).toContain("tr.ui-disabled");
      });

      it("wrap is a scroll container with a focus ring", () => {
        const block = ruleBlock(skin(adapter), ".ui-table-wrap");
        expect(block).toContain("overflow-x: auto");
        expect(block).toContain(":focus-visible");
      });
    });
  }

  it("maps soft to zebra, outline to grid and ghost to no lines", () => {
    const css = skin("default");
    /* styles whose rules target descendants flatten to compound selectors;
       simple declarations nest as `&.ui-*` inside the `.ui-table` block */
    expect(css).toContain(".ui-table.ui-soft tbody tr:nth-of-type(even)");
    expect(css).toContain(".ui-table.ui-outline th");
    expect(css).toContain(".ui-table.ui-ghost tbody tr");
  });

  it("loading pulses the tbody under ui-loading and aria-busy", () => {
    const css = skin("default");
    expect(css).toContain(".ui-table.ui-loading tbody");
    expect(ruleBlock(css, ".ui-table.ui-loading tbody")).toContain("ui-pulse");
    expect(ruleBlock(css, ".ui-table")).toContain('[aria-busy="true"]');
  });

  it("hooks are read with fallbacks in the default theme", () => {
    const block = ruleBlock(skin("default"), ".ui-table");
    for (const hook of [
      "--ui-table-pad-x",
      "--ui-table-pad-y",
      "--ui-table-head-bg",
      "--ui-table-head-fg",
      "--ui-table-stripe",
      "--ui-table-row-hover",
      "--ui-table-border",
    ])
      expect(block).toContain(`var(${hook},`);
    expect(ruleBlock(skin("shadcn"), ".ui-table")).toContain("--ui-table-head-fg");
    expect(ruleBlock(skin("daisyui"), ".ui-table")).toContain("--ui-table-stripe");
  });

  it("row hover transition is disabled under prefers-reduced-motion", () => {
    const block = ruleBlock(skin("default"), ".ui-table");
    expect(block).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames table classes and the loading keyframes', () => {
    const css = compileWithFiles(
      {
        "index.html":
          '<div class="uk-table-wrap"><table class="uk-table uk-soft uk-loading"><tbody><tr><td></td></tr></tbody></table></div>',
      },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-table");
    expect(css).toContain(".uk-table-wrap");
    expect(css).toContain(".uk-table.uk-soft");
    expect(css).toContain(".uk-table.uk-loading");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("alert intents do not compete with styles", () => {
  /* An intent and a style are same-specificity single-class modifiers; the
     adapters' intent paints are guarded so the emitted order of the two
     cannot change the look (it did, when unrelated rules were added). */
  for (const adapter of ["shadcn", "daisyui"] as const) {
    it(`${adapter}: intent paints exclude the style classes`, () => {
      const block = ruleBlock(skin(adapter), ".ui-alert.ui-success");
      expect(block).toContain(":not(.ui-soft)");
      expect(block).toContain(":not(.ui-ghost)");
      // no unguarded paint declared directly in the intent block
      const direct = block.split("\n").filter((l) => /^ {4}(background-color|border-color|color):/.test(l));
      expect(direct, "direct paint declarations in the intent rule").toEqual([]);
    });
  }

  it('prefix: "uk" keeps the guard on the renamed style classes', () => {
    const css = compileWithFiles(
      { "index.html": '<div class="uk-alert uk-success uk-soft" role="alert">x</div>' },
      'prefix: "uk"; adapter: "daisyui";',
    );
    expect(css).toContain(":not(.uk-soft)");
    expect(css).not.toContain(":not(.ui-soft)");
  });
});

describe("ui-accordion (roadmap 0.5.0)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("hides the native marker and draws a CSS chevron", () => {
        const block = ruleBlock(skin(adapter), ".ui-accordion-trigger");
        expect(block).toContain("::-webkit-details-marker");
        expect(block).toContain("list-style: none");
        expect(block).toContain("&::after");
      });

      it("keys the open state off [open] on the item", () => {
        const block = ruleBlock(skin(adapter), ".ui-accordion-item");
        expect(block).toContain("&[open] > .ui-accordion-trigger");
        expect(block).toContain("rotate(-135deg)");
        expect(block).toContain("ui-accordion-reveal");
      });

      it("trigger keeps a focus-visible ring", () => {
        expect(ruleBlock(skin(adapter), ".ui-accordion-trigger")).toContain(":focus-visible");
      });
    });
  }

  it("maps outline to separate items, ghost to no lines and soft to a filled list", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-accordion.ui-outline")).toContain("& .ui-accordion-item");
    expect(ruleBlock(css, ".ui-accordion.ui-ghost")).toContain("& .ui-accordion-item + .ui-accordion-item");
    expect(ruleBlock(css, ".ui-accordion.ui-soft")).toContain(
      "& .ui-accordion-item[open] > .ui-accordion-trigger",
    );
  });

  it("hooks are read with fallbacks in the default theme", () => {
    const css = skin("default");
    for (const hook of ["--ui-accordion-pad-x", "--ui-accordion-pad-y"])
      expect(ruleBlock(css, ".ui-accordion-trigger")).toContain(`var(${hook},`);
    expect(ruleBlock(css, ".ui-accordion")).toContain("var(--ui-accordion-border,");
    expect(ruleBlock(css, ".ui-accordion-trigger")).toContain("var(--ui-accordion-hover,");
  });

  it("reveal animation and trigger transitions are disabled under reduced motion", () => {
    const css = skin("default");
    expect(css).toMatch(/@keyframes ui-accordion-reveal/);
    expect(ruleBlock(css, ".ui-accordion-item")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*animation: none/,
    );
    expect(ruleBlock(css, ".ui-accordion-trigger")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/,
    );
  });

  it('prefix: "uk" renames the classes, nested references and the reveal keyframes', () => {
    const css = compileWithFiles(
      {
        "index.html":
          '<div class="uk-accordion uk-soft"><details class="uk-accordion-item" open><summary class="uk-accordion-trigger">a</summary><div class="uk-accordion-panel">b</div></details></div>',
      },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-accordion");
    expect(css).toContain(".uk-accordion-item[open] > .uk-accordion-trigger");
    expect(css).toContain("@keyframes uk-accordion-reveal");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("intent border pin (--ui-c-border)", () => {
  it("badge, alert and the outline card read it, with the accent as the fallback", () => {
    const css = skin("default");
    const pin = "var(--ui-c-border, var(--ui-c))";
    expect(ruleBlock(css, ".ui-badge")).toContain(`border: 1px solid ${pin}`);
    expect(ruleBlock(css, ".ui-alert")).toContain(`border: 1px solid ${pin}`);
    expect(ruleBlock(css, ".ui-card")).toContain(`border-color: ${pin}`);
  });

  it("an intent defines the pin from --ui-<intent>-border", () => {
    expect(skin("default")).toContain("--ui-c-border: var(--ui-primary-border, var(--ui-c))");
  });
});

describe("ui-progress (roadmap 0.5.0)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("styles the native progress pseudo-elements", () => {
        const block = ruleBlock(skin(adapter), ".ui-progress");
        expect(block).toContain("appearance: none");
        expect(block).toContain("&::-webkit-progress-bar");
        expect(block).toContain("&::-webkit-progress-value");
        expect(block).toContain("&::-moz-progress-bar");
      });

      it("slides a bar for :indeterminate", () => {
        const block = ruleBlock(skin(adapter), ".ui-progress");
        expect(block).toContain("&:indeterminate");
        expect(block).toContain("ui-progress-slide");
      });
    });
  }

  it("reads its hooks with fallbacks and stays visible with no intent", () => {
    const block = ruleBlock(skin("default"), ".ui-progress");
    expect(block).toContain("var(--ui-progress-h,");
    expect(block).toContain("var(--ui-progress-track,");
    expect(block).toContain("var(--ui-progress-bar, var(--ui-c-text))");
  });

  it("the shadcn and daisyUI tracks follow the intent colour", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-progress")).toContain("--ui-progress-track");
    expect(ruleBlock(skin("daisyui"), ".ui-progress")).toContain("--ui-progress-track");
  });

  it("indeterminate motion is replaced under reduced motion", () => {
    const css = skin("default");
    expect(css).toMatch(/@keyframes ui-progress-slide/);
    const block = ruleBlock(css, ".ui-progress");
    expect(block).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
    expect(block).toMatch(/animation: none/);
  });

  it('prefix: "uk" renames the class and the slide keyframes', () => {
    const css = compileWithFiles(
      { "index.html": '<progress class="uk-progress uk-primary" aria-label="x"></progress>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-progress");
    expect(css).toContain("@keyframes uk-progress-slide");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-tooltip (roadmap 0.6.0)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("is hidden until the anchor is hovered or focused", () => {
        const bubble = ruleBlock(skin(adapter), ".ui-tooltip");
        expect(bubble).toContain("visibility: hidden");
        expect(bubble).toContain("opacity: 0");
        const anchor = ruleBlock(skin(adapter), ".ui-tooltip-anchor");
        expect(anchor).toContain("&:hover > .ui-tooltip");
        expect(anchor).toContain("&:focus-within > .ui-tooltip");
      });

      it("places by data-placement, with logical properties for start and end", () => {
        const bubble = ruleBlock(skin(adapter), ".ui-tooltip");
        for (const p of ["bottom", "start", "end"]) expect(bubble).toContain(`[data-placement="${p}"]`);
        expect(bubble).toContain("inset-inline-end");
        expect(bubble).toContain("inset-inline-start");
      });
    });
  }

  it("reads its hooks with fallbacks", () => {
    const bubble = ruleBlock(skin("default"), ".ui-tooltip");
    for (const hook of ["--ui-tooltip-gap", "--ui-tooltip-arrow", "--ui-tooltip-max-w"])
      expect(bubble).toContain(`var(${hook},`);
    expect(bubble).toContain("var(--ui-tooltip-bg, var(--ui-c))");
    expect(bubble).toContain("var(--ui-tooltip-fg, var(--ui-on-c))");
  });

  it("ui-active forces the bubble visible and [hidden] hides it", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-tooltip")).toContain("&.ui-active");
    expect(ruleBlock(css, ".ui-tooltip")).toContain("&[hidden]");
  });

  it("the fade is disabled under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-tooltip")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/,
    );
  });

  it('prefix: "uk" renames the anchor, bubble and the nested anchor selectors', () => {
    const css = compileWithFiles(
      { "index.html": '<span class="uk-tooltip-anchor"><button>x</button><span class="uk-tooltip uk-soft" role="tooltip">t</span></span>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-tooltip-anchor");
    expect(css).toContain("&:hover > .uk-tooltip");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-toast (roadmap 0.6.0)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("the region is fixed, stacks, and never blocks the page", () => {
        const region = ruleBlock(skin(adapter), ".ui-toast-region");
        expect(region).toContain("position: fixed");
        expect(region).toContain("pointer-events: none");
        expect(region).toContain("env(safe-area-inset-bottom");
        for (const p of ['^="top"', '$="start"', '$="center"'])
          expect(region).toContain(`[data-placement${p}]`);
      });

      it("the toast takes the pointer and enters with @starting-style", () => {
        const toast = ruleBlock(skin(adapter), ".ui-toast");
        expect(toast).toContain("pointer-events: auto");
        expect(toast).toContain("@starting-style");
        expect(toast).toContain("transition: opacity");
      });

      it("intents set variables only, so they cannot compete with the styles", () => {
        const block = ruleBlock(skin(adapter), ".ui-toast.ui-success");
        const paints = block.split("\n").filter((l) => /^ {4}(background-color|border-color|color):/.test(l));
        expect(paints, "paint declarations in the intent rule").toEqual([]);
        expect(block).toContain("--ui-toast-edge");
      });
    });
  }

  it("reads its hooks with fallbacks", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-toast-region")).toContain("var(--ui-toast-gap,");
    expect(ruleBlock(css, ".ui-toast-region")).toContain("var(--ui-toast-offset,");
    expect(ruleBlock(css, ".ui-toast")).toContain("var(--ui-toast-shadow,");
  });

  it("the neutral toast has an edge, because a shadow vanishes on dark surfaces", () => {
    expect(ruleBlock(skin("default"), ".ui-toast")).toContain("border: 1px solid var(--ui-toast-edge)");
  });

  it("has no ghost style, and [hidden] removes a toast", () => {
    const css = skin("default");
    expect(css).not.toContain(".ui-toast.ui-ghost");
    expect(ruleBlock(css, ".ui-toast")).toContain("&[hidden]");
  });

  it("the enter transition is disabled under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-toast")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/,
    );
  });

  it('prefix: "uk" renames the toast, the region and the pulse keyframes', () => {
    const css = compileWithFiles(
      { "index.html": '<div class="uk-toast-region"><div class="uk-toast uk-loading">x</div></div>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-toast-region");
    expect(css).toContain(".uk-toast");
    expect(css).toContain("uk-pulse");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-dropdown / ui-menu (roadmap 0.7.0)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("the panel is hidden by default and opens on each documented mechanism", () => {
        const css = skin(adapter);
        const rest = ruleBlock(css, ".ui-dropdown");
        expect(rest).toContain("visibility: hidden");
        for (const open of ["&[open] > .ui-menu", "&.ui-active > .ui-menu", '[aria-expanded="true"]', ":popover-open"])
          expect(rest, open).toContain(open);
      });

      it("opening shows at once, so a script can focus the first item in the same tick", () => {
        const rest = ruleBlock(skin(adapter), ".ui-dropdown");
        expect(rest).toMatch(/transition: opacity 0\.12s ease, visibility 0s;/);
        expect(rest).toMatch(/transition: opacity 0\.12s ease, visibility 0s linear 0\.12s;/);
      });

      it("a menu is a plain list when not inside a dropdown", () => {
        const menu = ruleBlock(skin(adapter), ".ui-menu");
        expect(menu).not.toContain("position: absolute");
        expect(menu).toContain("border: 1px solid");
      });
    });
  }

  it("items honour :hover, :focus-visible and data-highlighted, with a ring", () => {
    const item = ruleBlock(skin("default"), ".ui-menu-item");
    expect(item).toContain("&:hover, &:focus-visible, &[data-highlighted]");
    expect(item).toContain("outline: 2px solid var(--ui-ring)");
  });

  it("the check mark has empty alt text and the transition respects reduced motion", () => {
    const item = ruleBlock(skin("default"), ".ui-menu-item");
    expect(item).toContain('/ ""');
    expect(item).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it("the panel's open and close transitions are disabled under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-dropdown")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*\.ui-menu[^}]*transition: none/,
    );
  });

  it("has no outline style on the menu or its items", () => {
    const css = skin("default");
    expect(css).not.toContain(".ui-menu.ui-outline");
    expect(css).not.toContain(".ui-menu-item.ui-outline");
  });

  it('prefix: "uk" renames the dropdown, the menu and its parts', () => {
    const css = compileWithFiles(
      { "index.html": '<div class="uk-dropdown"><div class="uk-menu"><button class="uk-menu-item">a</button><div class="uk-menu-label">b</div><hr class="uk-menu-separator"></div></div>' },
      'prefix: "uk";',
    );
    for (const c of [".uk-dropdown", ".uk-menu", ".uk-menu-item", ".uk-menu-label", ".uk-menu-separator"])
      expect(css).toContain(c);
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-avatar / ui-skeleton / ui-separator (roadmap 0.8.0)", () => {
  it("the avatar is a circle sized by --ui-avatar-size, and sizes only set the variable", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-avatar")).toContain("border-radius: 9999px");
    expect(ruleBlock(css, ".ui-avatar.ui-lg")).toContain("--ui-avatar-size");
    expect(ruleBlock(css, ".ui-avatar.ui-lg")).not.toContain("width:");
  });

  it("the skeleton shimmers with a gradient, and sizes only set variables", () => {
    const css = skin("default");
    const sk = ruleBlock(css, ".ui-skeleton");
    expect(sk).toContain("ui-skeleton-shimmer");
    expect(sk).toContain("background-image");
    expect(sk).toContain("--ui-skeleton-radius");
    expect(ruleBlock(css, ".ui-skeleton.ui-lg")).toContain("--ui-skeleton-h");
    expect(ruleBlock(css, ".ui-skeleton.ui-lg")).not.toMatch(/(^|\s)(width|height):/);
  });

  it("the text and circle shapes have their own geometry and sizes", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-skeleton-text")).toContain("height: var(--ui-skeleton-h, 1em)");
    expect(ruleBlock(css, ".ui-skeleton-text.ui-lg")).toContain("--ui-skeleton-h");
    const circle = ruleBlock(css, ".ui-skeleton-circle");
    expect(circle).toContain("width: var(--ui-skeleton-w, 2.5rem)");
    expect(circle).toContain("height: var(--ui-skeleton-h, var(--ui-skeleton-w, 2.5rem))");
    expect(circle).toContain("border-radius: var(--ui-skeleton-radius, 9999px)");
    expect(ruleBlock(css, ".ui-skeleton-circle.ui-lg")).toContain("--ui-skeleton-w");
  });

  it("the skeleton shimmer stops under reduced motion", () => {
    for (const cls of [".ui-skeleton", ".ui-skeleton-text", ".ui-skeleton-circle"])
      expect(ruleBlock(skin("default"), cls)).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*animation: none/);
  });

  it("the separator has a vertical form on aria-orientation and data-orientation", () => {
    const sep = ruleBlock(skin("default"), ".ui-separator");
    expect(sep).toContain('[aria-orientation="vertical"]');
    expect(sep).toContain('[data-orientation="vertical"]');
  });

  it('prefix: "uk" renames the avatar, skeleton shapes, separator and shimmer keyframes', () => {
    const css = compileWithFiles(
      { "index.html": '<span class="uk-avatar">A</span><i class="uk-skeleton"></i><i class="uk-skeleton-text"></i><i class="uk-skeleton-circle"></i><hr class="uk-separator">' },
      'prefix: "uk";',
    );
    for (const c of [".uk-avatar", ".uk-skeleton", ".uk-skeleton-text", ".uk-skeleton-circle", ".uk-separator", "uk-skeleton-shimmer"])
      expect(css).toContain(c);
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-spinner (roadmap 1.2.0)", () => {
  it("rotates, takes its arc colour from the intent, and sizes only set variables", () => {
    const css = skin("default");
    const sp = ruleBlock(css, ".ui-spinner");
    expect(sp).toContain("ui-spin");
    expect(sp).toContain("border-top-color");
    expect(ruleBlock(css, ".ui-spinner.ui-lg")).toContain("--ui-spinner-size");
    expect(ruleBlock(css, ".ui-spinner.ui-lg")).not.toMatch(/(^|\s)(width|height):/);
  });

  it("stops rotating under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-spinner")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*animation: none/);
  });

  it('prefix: "uk" renames the class and the spin keyframes', () => {
    const css = compileWithFiles({ "index.html": '<span class="uk-spinner uk-primary"></span>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-spinner");
    expect(css).toContain("uk-spin");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-popover (roadmap 1.2.0)", () => {
  it("is a bordered surface that fades, anchors with data-placement, and sizes only set variables", () => {
    const css = skin("default");
    const p = ruleBlock(css, ".ui-popover");
    expect(p).toContain("border: 1px solid");
    expect(p).toContain("allow-discrete");
    expect(p).toContain("position-area");
    expect(p).toContain("position-try-fallbacks");
    expect(ruleBlock(css, ".ui-popover.ui-lg")).toContain("--ui-popover-pad");
    expect(ruleBlock(css, ".ui-popover.ui-lg")).not.toMatch(/(^|\s)(width|padding):/);
  });

  it("drops the fade under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-popover")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames the class', () => {
    const css = compileWithFiles({ "index.html": '<div class="uk-popover uk-lg" popover></div>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-popover");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-kbd (roadmap 1.4.0)", () => {
  it("is an inline monospace key with a raised bottom edge, and sizes only scale it", () => {
    const css = skin("default");
    const k = ruleBlock(css, ".ui-kbd");
    expect(k).toContain("font-family: ui-monospace");
    expect(k).toContain("white-space: nowrap");
    expect(k).toContain("border-bottom-width: 2px");
    expect(k).toContain("background-color: var(--ui-kbd-bg, var(--ui-surface-muted))");
    expect(k).toContain("border-radius: var(--ui-kbd-radius, calc(var(--ui-radius) * 0.5))");
    expect(k).not.toContain("animation:");
    expect(ruleBlock(css, ".ui-kbd.ui-lg")).toContain("font-size");
    expect(ruleBlock(css, ".ui-kbd.ui-lg")).toContain("padding");
  });

  it('prefix: "uk" renames the class', () => {
    const css = compileWithFiles({ "index.html": '<kbd class="uk-kbd uk-lg">K</kbd>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-kbd");
    expect(css).toContain(".uk-kbd.uk-lg");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-breadcrumb / ui-pagination (roadmap 0.8.0)", () => {
  it("breadcrumb separators are decorative: empty alt text, between items only", () => {
    const bc = ruleBlock(skin("default"), ".ui-breadcrumb");
    expect(bc).toContain("& > li + li::before");
    expect(bc).toContain('content: "/" / ""');
    expect(bc).toContain('[aria-current="page"]');
  });

  it("the current page is filled from the pagination's colour variables", () => {
    const item = ruleBlock(skin("default"), ".ui-pagination-item");
    expect(item).toContain('&[aria-current="page"]');
    expect(item).toContain("background-color: var(--ui-c)");
    expect(item).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it("intents on the list set variables only", () => {
    const block = ruleBlock(skin("default"), ".ui-pagination.ui-success");
    expect(block.split("\n").filter((l) => /^ {4}(background-color|border-color|color):/.test(l))).toEqual([]);
  });

  it('prefix: "uk" renames them', () => {
    const css = compileWithFiles(
      { "index.html": '<ol class="uk-breadcrumb"></ol><ul class="uk-pagination"><li class="uk-pagination-item"></li></ul>' },
      'prefix: "uk";',
    );
    for (const c of [".uk-breadcrumb", ".uk-pagination", ".uk-pagination-item"]) expect(css).toContain(c);
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-modal as a drawer (roadmap 0.8.0)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: data-placement docks the box to each edge and slides it in`, () => {
      const modal = ruleBlock(skin(adapter), ".ui-modal");
      for (const side of ["start", "end", "top", "bottom"]) expect(modal, side).toContain(`[data-placement="${side}"]`);
      expect(modal).toContain("translateX(-100%)");
      expect(modal).toContain("translateY(100%)");
      expect(modal).toContain("[data-placement][open] > .ui-modal-box");
    });
  }

  it("right-to-left flips the start and end slide", () => {
    expect(ruleBlock(skin("default"), ".ui-modal")).toContain(":dir(rtl)");
  });

  it("the slide transition is disabled under reduced motion", () => {
    expect(ruleBlock(skin("default"), ".ui-modal")).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none[^}]*\[data-placement\] > \.ui-modal-box[^}]*transition: none/s,
    );
  });
});

describe("ui-slider (roadmap 0.8.0)", () => {
  it("styles the track and the thumb for both WebKit/Blink and Firefox", () => {
    const sl = ruleBlock(skin("default"), ".ui-slider");
    for (const part of ["-webkit-slider-runnable-track", "-moz-range-track", "-webkit-slider-thumb", "-moz-range-thumb"])
      expect(sl, part).toContain(`::${part}`);
  });

  it("paints the fill from --ui-slider-fill, defaulting to empty", () => {
    expect(ruleBlock(skin("default"), ".ui-slider")).toContain("var(--ui-slider-fill, 0%)");
  });

  it("keeps a keyboard focus ring", () => {
    expect(ruleBlock(skin("default"), ".ui-slider")).toContain("&:focus-visible");
  });

  it('prefix: "uk" renames it', () => {
    const css = compileWithFiles({ "index.html": '<input class="uk-slider uk-primary" type="range">' }, 'prefix: "uk";');
    expect(css).toContain(".uk-slider");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("@uniskin/bootstrap", () => {
  it("defines every component and modifier: checkAdapter is complete", () => {
    const report = checkAdapter(bootstrapAdapter);
    expect(report.missing).toEqual([]);
    expect(report.unknownSlots).toEqual([]);
    expect(report.covered).toBe(report.total);
  });

  it("reads Bootstrap's variables with Bootstrap's own values as fallbacks", () => {
    const tokens = bootstrapAdapter.tokens as Record<string, string>;
    expect(tokens["--ui-primary"]).toBe("var(--bs-primary, #0d6efd)");
    expect(tokens["--ui-radius"]).toContain("var(--bs-border-radius, 0.375rem)");
    expect(tokens["--ui-surface"]).toContain("var(--bs-body-bg, #fff)");
  });

  it("follows Bootstrap's dark switch as well as Uniskin's", () => {
    const css = compileAdapter("bootstrap");
    expect(css).toContain('[data-bs-theme="dark"]');
    expect(css).toContain('[data-theme="dark"]');
  });

  it("the focus ring is solid, not Bootstrap's translucent glow, and controls have a 3:1 border", () => {
    const css = skin("bootstrap");
    expect(ruleBlock(css, ".ui-button")).toContain("0 0 0 0.125rem var(--ui-surface)");
    expect(ruleBlock(css, ".ui-input")).toContain("color-mix(in oklab, var(--ui-surface-fg) 55%");
  });

  it("is listed by the CLI and resolves from its shorthand", () => {
    expect(skin("bootstrap")).toContain(".ui-button");
  });
});

describe("@uniskin/flowbite", () => {
  it("defines every component and modifier: checkAdapter is complete", () => {
    const report = checkAdapter(flowbiteAdapter);
    expect(report.missing).toEqual([]);
    expect(report.unknownSlots).toEqual([]);
    expect(report.covered).toBe(report.total);
  });

  it("reads Tailwind's theme variables with the palette as the fallback", () => {
    const tokens = flowbiteAdapter.tokens as Record<string, string>;
    expect(tokens["--ui-primary"]).toMatch(/^var\(--color-blue-700, #[0-9a-f]{6}\)$/);
    expect(tokens["--ui-surface-fg"]).toMatch(/^var\(--color-gray-900, /);
  });

  it("dark mode is Flowbite's .dark class, with its own dark surface", () => {
    const dark = flowbiteAdapter.darkTokens as Record<string, string>;
    expect(dark["--ui-surface"]).toMatch(/^var\(--color-gray-800, /);
    expect(compileAdapter("flowbite")).toContain(".dark");
  });

  it("the focus ring is solid and controls have a 3:1 border", () => {
    const css = skin("flowbite");
    expect(ruleBlock(css, ".ui-button")).toContain("0 0 0 2px var(--ui-surface)");
    expect(ruleBlock(css, ".ui-input")).toContain("color-mix(in oklab, var(--ui-surface-fg) 55%");
  });
});

describe("@uniskin/radix", () => {
  it("defines every component and modifier: checkAdapter is complete", () => {
    const report = checkAdapter(radixAdapter);
    expect(report.missing).toEqual([]);
    expect(report.unknownSlots).toEqual([]);
    expect(report.covered).toBe(report.total);
  });

  it("reads the Radix 12-step scales with the Radix value as the fallback", () => {
    const tokens = radixAdapter.tokens as Record<string, string>;
    expect(tokens["--ui-primary"]).toBe("var(--blue-9, #3e63dd)");
    expect(tokens["--ui-primary-soft"]).toBe("var(--blue-3, #edf2fe)");
    expect(tokens["--ui-surface-fg"]).toBe("var(--gray-12, #202020)");
  });

  it("dark mode is Radix's .dark and .dark-theme", () => {
    const css = compileAdapter("radix");
    expect(css).toContain(".dark-theme");
    expect(css).toContain('[data-theme="dark"]');
  });

  it("secondary text follows the mode instead of a fixed grey", () => {
    expect(JSON.stringify(radixAdapter.components)).not.toContain("--gray-11");
  });
});

describe("ui-link (vocabulary v1.20)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      const css = () => skin(adapter);

      it("is always underlined and styles current links with more than colour", () => {
        const block = ruleBlock(css(), ".ui-link");
        expect(block).toContain("text-decoration-line: underline");
        expect(block).toContain("text-decoration-thickness: var(--ui-link-underline-thickness");
        expect(block).toContain("&[aria-current]");
        expect(block).toContain("font-weight: 650");
      });

      it("emits intents and sizes but no style or loading modifiers", () => {
        for (const intent of INTENTS) expect(css()).toContain(`.ui-link.ui-${intent}`);
        for (const size of SIZES) expect(css()).toContain(`.ui-link.ui-${size}`);
        for (const style of STYLES) expect(css()).not.toContain(`.ui-link.ui-${style}`);
        expect(css()).not.toContain(".ui-link.ui-loading");
      });

      it("keeps the reduced-motion override on its inline transition", () => {
        const block = ruleBlock(css(), ".ui-link");
        expect(block).toContain("prefers-reduced-motion: reduce");
        expect(block).toContain("transition: none");
      });
    });
  }

  it("reads every documented hook with a fallback", () => {
    const block = ruleBlock(skin("default"), ".ui-link");
    for (const hook of [
      "--ui-link-color",
      "--ui-link-hover-color",
      "--ui-link-underline-color",
      "--ui-link-underline-offset",
      "--ui-link-underline-thickness",
    ]) {
      expect(block).toContain(`var(${hook},`);
    }
  });

  it('prefix: "uk" renames link classes', () => {
    const css = compileWithFiles(
      { "index.html": '<a class="uk-link uk-primary uk-sm uk-active" href="#">x</a>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-link");
    expect(css).toContain(".uk-link.uk-primary");
    expect(css).toContain(".uk-link.uk-sm");
    expect(css).toContain(".uk-link.uk-active");
    expect(css).not.toMatch(/\.ui-link/);
  });
});

describe("custom prefix", () => {
  it('prefix: "uk" namespaces classes, keyframes and animation references', () => {
    const css = compileWithFiles(
      { "index.html": '<button class="uk-button uk-loading">x</button>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-button");
    expect(css).toContain(".uk-button.uk-loading");
    expect(css).toContain("@keyframes uk-spin");
    expect(css).toContain("@keyframes uk-pulse");
    expect(css).toContain("uk-pulse 1.2s ease-in-out infinite");
    expect(css).toContain("uk-spin 0.6s linear infinite");
    expect(css).not.toContain("ui-spin");
    expect(css).not.toContain("ui-pulse");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-empty layout", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: emits the centred neutral layout, parts, hooks and size-only modifiers`, () => {
      const css = skin(adapter);
      const empty = ruleBlock(css, ".ui-empty");
      expect(empty).toContain("display: flex");
      expect(empty).toContain("flex-direction: column");
      expect(empty).toContain("align-items: center");
      expect(empty).toContain("justify-content: center");
      expect(empty).toContain("gap: var(--ui-empty-gap)");
      expect(empty).toContain("max-width: var(--ui-empty-max-w)");
      expect(empty).toContain("padding: var(--ui-empty-pad)");
      expect(empty).toContain("text-align: center");
      expect(empty).toContain("--ui-empty-title-size");
      expect(empty).toContain("--ui-empty-description-color");
      expect(empty).not.toContain("background-color");
      expect(empty).not.toContain("border:");
      expect(empty).not.toContain("transition");

      expect(ruleBlock(css, ".ui-empty-title")).toContain("font-size: var(--ui-empty-title-size)");
      expect(ruleBlock(css, ".ui-empty-description")).toContain("color: var(--ui-empty-description-color)");
      const actions = ruleBlock(css, ".ui-empty-actions");
      expect(actions).toContain("display: flex");
      expect(actions).toContain("flex-wrap: wrap");
      expect(actions).toContain("justify-content: center");

      for (const size of ["sm", "lg"] as const) {
        expect(ruleBlock(css, `.ui-empty.ui-${size}`)).toContain("--ui-empty-pad");
        for (const part of ["title", "description", "actions"])
          expect(css).not.toContain(`.ui-empty-${part}.ui-${size}`);
      }
      for (const forbidden of ["primary", "outline", "ghost", "soft", "disabled", "loading", "active"]) {
        expect(css).not.toContain(`.ui-empty.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-empty-title.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-empty-description.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-empty-actions.ui-${forbidden}`);
      }
    });
  }

  it("adapter identities use their own empty-state typography voices", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-empty")).toContain("--ui-empty-description-color: hsl(var(--muted-foreground))");
    expect(ruleBlock(skin("daisyui"), ".ui-empty")).toContain("--ui-empty-title-size: 1.875rem");
    expect(ruleBlock(skin("daisyui"), ".ui-empty-title")).toContain("font-weight: 700");
    expect(ruleBlock(skin("bootstrap"), ".ui-empty-title")).toContain("font-weight: 500");
    expect(ruleBlock(skin("radix"), ".ui-empty")).toContain("--ui-empty-pad: var(--space-7, 48px) var(--space-4, 16px)");
  });
});

describe("ui-steps progress", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: emits ordered markers, connectors, semantic states and size/intent slots`, () => {
      const css = skin(adapter);
      const steps = ruleBlock(css, ".ui-steps");
      expect(steps).toContain("display: flex");
      expect(steps).toContain("gap: var(--ui-steps-gap)");
      expect(steps).toContain("list-style: none");
      expect(steps).toContain("counter-reset: ui-step");
      expect(steps).toContain("--ui-step-marker-size");
      expect(steps).toContain("--ui-step-line");
      expect(css).toContain('&[data-orientation="vertical"]');

      const step = ruleBlock(css, ".ui-step");
      expect(step).toContain("counter-increment: ui-step");
      expect(step).toContain("content: counter(ui-step)");
      expect(step).toContain("width: var(--ui-step-marker-size)");
      expect(step).toContain('content: "✓" / ""');
      expect(step).toContain('background-color: var(--ui-step-completed-bg)');
      expect(step).toContain('background-color: var(--ui-step-current-bg)');
      expect(step).toContain('background-color: var(--ui-step-line)');
      expect(step).not.toContain("animation");
      expect(step).not.toContain("transition");

      for (const intent of ["primary", "secondary", "success", "warning", "danger"])
        expect(css).toContain(`.ui-steps.ui-${intent}`);
      for (const size of ["sm", "lg"] as const)
        expect(ruleBlock(css, `.ui-steps.ui-${size}`)).toContain("--ui-step-marker-size");
      for (const forbidden of ["outline", "ghost", "soft", "disabled", "loading", "active"])
        expect(css).not.toContain(`.ui-steps.ui-${forbidden}`);
      for (const forbidden of ["primary", "outline", "ghost", "soft", "disabled", "loading", "active", "sm", "lg"])
        expect(css).not.toContain(`.ui-step.ui-${forbidden}`);
    });
  }

  it("adapter identities use their own stepper voices", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-steps")).toContain("--ui-step-label-color: hsl(var(--muted-foreground))");
    expect(ruleBlock(skin("daisyui"), ".ui-steps")).toContain("--ui-steps-gap: 0.5rem");
    expect(ruleBlock(skin("bootstrap"), ".ui-step")).toContain("gap: 0.5rem");
    expect(ruleBlock(skin("radix"), ".ui-step")).toContain("gap: var(--space-2, 8px)");
  });
});


describe("ui-navbar navigation", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: emits the bar, parts, semantic states and limited modifier slots`, () => {
      const css = skin(adapter);
      const navbar = ruleBlock(css, ".ui-navbar");
      expect(navbar).toContain("background-color: var(--ui-navbar-bg)");
      expect(navbar).toContain("border-bottom: 1px solid var(--ui-navbar-border)");
      expect(navbar).toContain("--ui-navbar-h");
      expect(navbar).toContain("--ui-navbar-link-active-line");

      expect(ruleBlock(css, ".ui-navbar-inner")).toContain("margin-inline: auto");
      expect(ruleBlock(css, ".ui-navbar-inner")).toContain("padding-inline: var(--ui-navbar-pad-x)");
      expect(ruleBlock(css, ".ui-navbar-brand")).toContain("font-weight");
      expect(ruleBlock(css, ".ui-navbar-nav")).toContain("list-style: none");
      expect(ruleBlock(css, ".ui-navbar-actions")).toContain("margin-inline-start: auto");

      const link = ruleBlock(css, ".ui-navbar-link");
      expect(link).toContain("padding: var(--ui-navbar-link-py) var(--ui-navbar-link-px)");
      expect(link).toContain("&[aria-current]");
      expect(link).toContain("background-color: var(--ui-navbar-link-active-line");
      expect(link).not.toContain("animation");
      expect(link).not.toContain("transition");

      for (const intent of ["primary", "secondary", "success", "warning", "danger"])
        expect(css).toContain(`.ui-navbar.ui-${intent}`);
      for (const style of ["ghost", "soft"] as const)
        expect(ruleBlock(css, `.ui-navbar.ui-${style}`)).toContain("--ui-navbar-bg");
      for (const size of ["sm", "lg"] as const)
        expect(ruleBlock(css, `.ui-navbar.ui-${size}`)).toContain("--ui-navbar-h");
      for (const state of ["disabled", "active"] as const)
        expect(css).toContain(`.ui-navbar-link.ui-${state}`);

      for (const forbidden of ["outline", "disabled", "loading", "active"])
        expect(css).not.toContain(`.ui-navbar.ui-${forbidden}`);
      for (const forbidden of ["primary", "outline", "ghost", "soft", "sm", "lg", "loading"])
        expect(css).not.toContain(`.ui-navbar-link.ui-${forbidden}`);
    });
  }

  it("adapter identities use their own navigation voices", () => {
    expect(ruleBlock(skin("shadcn"), ".ui-navbar")).toContain("--ui-navbar-link-hover-bg: hsl(var(--accent))");
    expect(ruleBlock(skin("daisyui"), ".ui-navbar")).toContain("--ui-navbar-link-radius: var(--radius-field");
    expect(ruleBlock(skin("bootstrap"), ".ui-navbar")).toContain("--ui-navbar-max-w: 71.25rem");
    expect(ruleBlock(skin("flowbite"), ".ui-navbar-link")).toContain("font-weight: 500");
    expect(ruleBlock(skin("radix"), ".ui-navbar-link")).toContain("font-size: var(--font-size-2, 14px)");
  });
});

describe("dark mode", () => {
  const darkBlock = (css: string) => css.match(/\.dark, \[data-theme="dark"\] \{[\s\S]*?\n {2}\}/)?.[0] ?? "";

  it("default skin emits dark tokens for .dark, [data-theme=dark] and prefers-color-scheme", () => {
    const css = compileAdapter("default");
    expect(darkBlock(css)).toContain("--ui-surface:");
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toMatch(/:root:not\(\.light\):not\(\[data-theme="light"\]\)/);
  });

  it("shadcn dark scope re-declares the --ui-* aliases and the shadcn palette", () => {
    const block = darkBlock(compileAdapter("shadcn"));
    expect(block).toContain("--card: 222.2 84% 4.9%");
    expect(block).toContain("--ui-surface: hsl(var(--card))");
    expect(block).toContain("--ui-secondary-soft:");
  });

  it("daisyui does not override its theme: no dark tokens, aliases follow [data-theme]", () => {
    const css = compileAdapter("daisyui");
    expect(darkBlock(css)).toBe("");
    // (daisyUI itself emits prefers-color-scheme rules; ours use :root:not(.light))
    expect(css).not.toMatch(/:root:not\(\.light\)/);
    expect(css).toMatch(/:root,\s*\[data-theme\]\s*\{/);
  });

  it('dark: "class" drops the media query, dark: false drops everything', () => {
    const cls = compileWithFiles({ "a.html": '<b class="ui-button"></b>' }, 'dark: "class";');
    expect(cls).toContain('[data-theme="dark"]');
    expect(cls).not.toContain("prefers-color-scheme");
    const off = compileWithFiles({ "a.html": '<b class="ui-button"></b>' }, "dark: false;");
    expect(off).not.toContain('[data-theme="dark"]');
    expect(off).not.toContain("prefers-color-scheme");
  });
});

describe("contrast and dark-theme legibility", () => {
  for (const adapter of ["default", "shadcn", "daisyui", "bootstrap", "flowbite", "radix"]) {
    it(`${adapter}: soft tints derive from the surface, not hard-coded white/black`, () => {
      const css = compileAdapter(adapter);
      expect(css).toMatch(/--ui-c-soft:\s*var\(--ui-\w+-soft, color-mix\([^;]*var\(--ui-surface\)\)\)/);
      expect(css).toMatch(/--ui-c-soft-fg:\s*var\(--ui-\w+-soft-fg, color-mix\([^;]*var\(--ui-surface-fg\)\)\)/);
      expect(css).not.toMatch(/--ui-c-soft:[^;]*\bwhite\b/);
    });

    it(`${adapter}: ghost/outline text uses --ui-c-text so neutral never vanishes`, () => {
      const css = compileAdapter(adapter);
      expect(css).toContain("--ui-c-text: var(--ui-surface-fg)");
      expect(css).toContain("--ui-c-text: var(--ui-primary-text, var(--ui-primary))");
      expect(css).toMatch(/--ui-c-text: var\(--ui-warning-text, color-mix\(in oklab, var\(--ui-warning\) 55%, var\(--ui-surface-fg\)\)\)/);
    });
  }

  it("shadcn pins secondary soft to its own secondary / secondary-foreground", () => {
    const css = compileAdapter("shadcn");
    expect(css).toContain("--ui-secondary-soft: hsl(var(--secondary))");
    expect(css).toContain("--ui-secondary-soft-fg: hsl(var(--secondary-foreground))");
  });
});

describe("accessibility fixes", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: every animation has a prefers-reduced-motion override`, () => {
      const css = skin(adapter);
      expect(css).toContain("@media (prefers-reduced-motion: reduce)");
      // the spinner and the pulse each stop
      expect(css).toMatch(/ui-spin 0\.6s linear infinite[\s\S]{0,600}prefers-reduced-motion: reduce[\s\S]{0,80}animation: none/);
    });
  }

  it("default: text fields focus with a solid 2px ring-colour outline (not a faint shadow)", () => {
    const css = skin("default");
    expect(css).toMatch(/&:focus-visible \{\s*outline: 2px solid var\(--ui-ring\);\s*outline-offset: 1px;/);
  });

  it("daisyui pins readable text colours for its bright intents", () => {
    const css = skin("daisyui");
    for (const i of ["secondary", "success", "danger"])
      expect(css).toContain(`--ui-${i}-text: color-mix(`);
  });

  it("shadcn pressed outline buttons keep their focus ring", () => {
    const css = skin("shadcn");
    expect(css).toMatch(/\.ui-button\.ui-active \{[\s\S]{0,200}&:focus-visible \{\s*box-shadow: inset 0 2px 4px[^;]*0 0 0 4px/);
  });

  it("the default light palette's success and danger fills are dark enough for light text", () => {
    const css = skin("default");
    expect(css).toContain("--ui-success: oklch(0.5 0.14 163)");
    expect(css).toContain("--ui-danger: oklch(0.56 0.2 27)");
  });
});
