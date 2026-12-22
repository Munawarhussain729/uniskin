import { describe, expect, it } from "vitest";
import { compileAdapterStderr, compileWithFiles } from "./compile.js";
import { ADAPTERS, INTENTS, STYLES, SIZES, STATES, type State, COMPONENTS, skin, ruleBlock, baseRule } from "./skin-helpers.js";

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
            // not a bare toContain: a base rule may use the state itself
            // (`.ui-dropdown.ui-active > .ui-menu`)
            else expect(css, sel).not.toMatch(new RegExp(`${sel.replaceAll(".", "\\.")}\\s*[,{]`));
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
      expect(block).toContain("& :is(.ui-input, .ui-select, .ui-input-addon, .ui-button)");
      expect(block).toContain("border-radius: 0");
      expect(block).toContain("margin-inline-start: -1px");
      expect(block).toContain("border-start-start-radius");
      expect(block).toContain("border-end-end-radius");
      expect(block).toContain("min-width: 0");
      expect(block).toContain("z-index: 2");
      expect(block).toContain("&:has(");
      expect(block).toContain(".ui-input[aria-invalid=");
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
        expect(block).toContain("& :is(.ui-input, .ui-select)");
        expect(block).toContain("& .ui-select");
        expect(block).toContain("padding-inline-end");
        expect(block).toContain("& .ui-button");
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
    expect(outline).toContain("color: var(--ui-page-fg)");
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
    /* the minimal fixture adapter defines only a button base */
    const css = skin("minimal");
    const modal = ruleBlock(css, ".ui-modal");
    expect(modal).toContain("position: fixed");
    expect(modal).toContain("z-index: 1000");
    expect(ruleBlock(css, ".ui-modal-box")).toContain(
      "width: min(var(--ui-modal-w, 32rem), 100%)",
    );
    expect(ruleBlock(css, ".ui-tabs")).toContain(
      "border-bottom: 1px solid var(--ui-border)",
    );
  });

  it("slots an adapter omits fall back per component", () => {
    /* the minimal adapter defines button's base only — every other slot is
       the default look */
    const minimal = skin("minimal");
    expect(minimal).toContain(".ui-input.ui-outline");
    expect(minimal).toContain(".ui-input.ui-disabled");
    expect(ruleBlock(minimal, ".ui-input")).toContain('&[aria-busy="true"]');
    expect(minimal).toContain(".ui-button.ui-loading");
    expect(ruleBlock(minimal, ".ui-button")).toContain("&:disabled");
  });
});

describe("adapter coverage warnings", () => {
  it("is quiet for built-in adapters by default", () => {
    expect(compileAdapterStderr("shadcn")).not.toContain("[uniskin]");
  });

  it("summarises fallback slots for third-party adapters, listing them with UNISKIN_DEBUG=1", () => {
    expect(compileAdapterStderr("minimal")).toContain(
      '[uniskin] adapter "minimal"',
    );
    expect(compileAdapterStderr("minimal", { UNISKIN_DEBUG: "1" })).toContain(
      '[uniskin] adapter "minimal" does not define:',
    );
  });

  it("does not print the warning in production builds", () => {
    expect(compileAdapterStderr("minimal", { NODE_ENV: "production" })).not.toContain(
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
