import { describe, expect, it } from "vitest";
import { checkAdapter } from "uniskin/conformance";
import flowbiteAdapter from "@uniskin/flowbite";
import radixAdapter from "@uniskin/radix";
import { compileAdapter, compileWithFiles } from "./compile.js";
import { ADAPTERS, INTENTS, STYLES, SIZES, skin, ruleBlock } from "./skin-helpers.js";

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
    expect(ruleBlock(skin("shadcn"), ".ui-empty")).toContain("--ui-empty-description-color: var(--ui-muted-fg)");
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
      expect(steps).toContain('&[data-orientation="vertical"]');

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
    expect(ruleBlock(skin("shadcn"), ".ui-steps")).toContain("--ui-step-label-color: var(--ui-muted-fg)");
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
    expect(ruleBlock(skin("shadcn"), ".ui-navbar")).toContain("--ui-navbar-link-hover-bg: var(--ui-neutral-soft)");
    expect(ruleBlock(skin("daisyui"), ".ui-navbar")).toContain("--ui-navbar-link-radius: var(--radius-field");
    expect(ruleBlock(skin("bootstrap"), ".ui-navbar")).toContain("--ui-navbar-max-w: 71.25rem");
    expect(ruleBlock(skin("flowbite"), ".ui-navbar-link")).toContain("font-weight: 500");
    expect(ruleBlock(skin("radix"), ".ui-navbar-link")).toContain("font-size: var(--font-size-2, 14px)");
  });
});

describe("ui-scroll-area (decision 005 batch, component 1)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a themed thin scroller with a focus ring, webkit fallbacks and no transitions`, () => {
      const area = ruleBlock(skin(adapter), ".ui-scroll-area");
      expect(area).toContain("scrollbar-width: thin");
      expect(area).toContain("scrollbar-color: var(--ui-scroll-area-thumb)");
      expect(area).toContain("&::-webkit-scrollbar");
      expect(area).toContain("&:focus-visible");
      expect(area).not.toContain("transition");
      expect(area).not.toMatch(/\b(left|right):/);
    });
  }

  it("horizontal and hint variants key off data attributes, not modifier classes", () => {
    const css = skin("default");
    expect(css).toContain('.ui-scroll-area[data-orientation="horizontal"]');
    expect(css).toContain(".ui-scroll-area[data-hints]");
    expect(css).not.toContain(".ui-scroll-area.ui-");
  });

  it('prefix: "uk" renames the scroll area', () => {
    const css = compileWithFiles({ "index.html": '<div class="uk-scroll-area" data-hints></div>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-scroll-area");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-aspect-ratio (decision 005 batch, component 2)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: holds the hook ratio, crops media children and contains on data-fit`, () => {
      const css = skin(adapter);
      expect(ruleBlock(css, ".ui-aspect-ratio")).toContain("aspect-ratio: var(--ui-aspect-ratio, var(--ui-aspect-w, 16) / var(--ui-aspect-h, 9))");
      expect(ruleBlock(css, ".ui-aspect-ratio")).toContain("object-fit: cover");
      expect(css).toContain('.ui-aspect-ratio[data-fit="contain"]');
    });
  }

  it("default ratio is 16 / 9 and adapters do not set the ratio hook", () => {
    expect(ruleBlock(skin("default"), ".ui-aspect-ratio")).toContain("var(--ui-aspect-w, 16) / var(--ui-aspect-h, 9)");
    for (const adapter of ADAPTERS.slice(1)) expect(ruleBlock(skin(adapter), ".ui-aspect-ratio")).not.toContain("--ui-aspect-ratio:");
  });

  it('prefix: "uk" renames the box and its media selectors', () => {
    const css = compileWithFiles({ "index.html": '<div class="uk-aspect-ratio"><img src="a.png" alt=""></div>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-aspect-ratio > img");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-carousel (decision 005 batch, component 3)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a horizontal snap track with logical controls, dots and reduced motion`, () => {
      const css = skin(adapter);
      expect(ruleBlock(css, ".ui-carousel-track")).toContain("scroll-snap-type: x mandatory");
      expect(ruleBlock(css, ".ui-carousel-track")).toContain("scroll-behavior: smooth");
      expect(ruleBlock(css, ".ui-carousel-track")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*scroll-behavior: auto/);
      expect(ruleBlock(css, ".ui-carousel-slide")).toContain("scroll-snap-align: start");
      expect(ruleBlock(css, ".ui-carousel-prev")).toContain("inset-inline-start: 0.5rem");
      expect(ruleBlock(css, ".ui-carousel-next")).toContain("inset-inline-end: 0.5rem");
      expect(ruleBlock(css, ".ui-carousel-dot")).toContain('&[aria-current="true"]');
      expect(css).toContain(".ui-carousel-dot.ui-active");
      expect(css).toContain(".ui-carousel-prev:disabled");
    });
  }

  it("peek and gap are consumer hooks read with fallbacks, so no adapter sets them", () => {
    const slide = ruleBlock(skin("default"), ".ui-carousel-slide");
    expect(slide).toContain("var(--ui-carousel-peek, 0px)");
    expect(slide).toContain("var(--ui-carousel-gap, 0px)");
    for (const adapter of ADAPTERS.slice(1)) {
      expect(ruleBlock(skin(adapter), ".ui-carousel")).not.toContain("--ui-carousel-peek:");
      expect(ruleBlock(skin(adapter), ".ui-carousel")).not.toContain("--ui-carousel-gap:");
    }
  });

  it('prefix: "uk" renames every part and the nested aria selectors', () => {
    const css = compileWithFiles(
      { "index.html": '<section class="uk-carousel"><div class="uk-carousel-track"><div class="uk-carousel-slide"></div></div><button class="uk-carousel-prev"></button><button class="uk-carousel-next"></button><div class="uk-carousel-dots"><button class="uk-carousel-dot"></button></div></section>' },
      'prefix: "uk";',
    );
    for (const c of [".uk-carousel", ".uk-carousel-track", ".uk-carousel-slide", ".uk-carousel-prev", ".uk-carousel-next", ".uk-carousel-dots", ".uk-carousel-dot"])
      expect(css).toContain(c);
    expect(css).not.toMatch(/\.ui-carousel/);
  });
});

describe("ui-menubar (decision 005 batch, component 4)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a horizontal bar whose triggers show open state by aria-expanded, with a focus ring`, () => {
      const css = skin(adapter);
      expect(ruleBlock(css, ".ui-menubar")).toContain("display: flex");
      const trigger = ruleBlock(css, ".ui-menubar-trigger");
      expect(trigger).toContain('&[aria-expanded="true"]');
      expect(trigger).toContain("&[aria-haspopup]::after");
      expect(trigger).toContain("&:focus-visible");
      expect(trigger).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
      expect(trigger).not.toMatch(/\b(left|right):/);
      for (const intent of ["primary", "secondary", "success", "warning", "danger"]) expect(css).toContain(`.ui-menubar.ui-${intent}`);
    });
  }

  it("the separator is horizontal in a menu and a vertical rule on aria-orientation", () => {
    expect(ruleBlock(skin("default"), ".ui-menu-separator")).toContain('&[aria-orientation="vertical"]');
  });

  it("adapters reuse the dropdown panels instead of styling their own", () => {
    expect(skin("shadcn")).toContain(".ui-menubar-trigger");
    expect(ruleBlock(skin("shadcn"), ".ui-menubar")).toContain("--ui-menubar-open-bg: var(--ui-neutral-soft)");
  });

  it('prefix: "uk" renames the bar, trigger and the caret selectors', () => {
    const css = compileWithFiles(
      { "index.html": '<div class="uk-menubar" role="menubar"><button class="uk-menubar-trigger" aria-expanded="true">a</button></div>' },
      'prefix: "uk";',
    );
    expect(css).toContain(".uk-menubar");
    expect(css).toContain(".uk-menubar-trigger");
    expect(css).not.toMatch(/\.ui-menubar/);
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
    expect(css).toContain("--ui-secondary-soft: var(--ui-secondary)");
    expect(css).toContain("--ui-secondary-soft-fg: var(--ui-secondary-fg)");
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
    const css = ruleBlock(skin("default"), ".ui-input");
    expect(css).toMatch(/&:focus-visible \{\s*outline: var\(--ui-field-focus-ring, 2px solid var\(--ui-ring\)\);\s*outline-offset: 1px;/);
  });

  it("daisyui pins readable text colours for its bright intents", () => {
    const css = skin("daisyui");
    for (const i of ["secondary", "success", "danger"])
      expect(css).toContain(`--ui-${i}-text: color-mix(`);
  });

  it("shadcn pressed outline buttons keep their focus ring", () => {
    const css = ruleBlock(skin("shadcn"), ".ui-button.ui-active");
    expect(css).toMatch(/&:focus-visible \{\s*box-shadow: inset 0 2px 4px[^;]*0 0 0 4px/);
  });

  it("the default light palette's success and danger fills are dark enough for light text", () => {
    const css = skin("default");
    expect(css).toContain("--ui-success: oklch(0.5 0.14 163)");
    expect(css).toContain("--ui-danger: oklch(0.56 0.2 27)");
  });
});

describe("ui-calendar (vocabulary v1.29)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a month grid with its surface, parts and size-only modifiers`, () => {
      const css = skin(adapter);
      const cal = ruleBlock(css, ".ui-calendar");
      expect(cal).toContain("display: inline-block");
      expect(cal).toContain("--ui-calendar-cell");
      expect(cal).toContain("--ui-calendar-range-bg");
      expect(cal).toContain("--ui-calendar-today-ring");
      expect(cal).not.toContain("transition");
      expect(ruleBlock(css, ".ui-calendar-grid")).toContain("table-layout: fixed");
      expect(ruleBlock(css, ".ui-calendar-header")).toContain("justify-content: space-between");
      expect(ruleBlock(css, ".ui-calendar-title")).toContain("text-align: center");
      expect(ruleBlock(css, ".ui-calendar-nav")).toContain("cursor: pointer");
      for (const size of ["sm", "lg"] as const)
        expect(ruleBlock(css, `.ui-calendar.ui-${size}`)).toContain("--ui-calendar-cell");
      for (const forbidden of ["outline", "ghost", "soft", "disabled", "loading", "active"]) {
        expect(css).not.toContain(`.ui-calendar.ui-${forbidden}`);
        expect(css).not.toContain(`.ui-calendar-day.ui-${forbidden}`);
      }
    });
  }

  it("day states come from attributes: selected, today, range, outside, marker and disabled", () => {
    const day = ruleBlock(skin("default"), ".ui-calendar-day");
    expect(day).toContain('&[aria-pressed="true"]');
    expect(day).toContain('&[aria-current="date"]');
    expect(day).toContain('&[data-range="middle"]');
    expect(day).toContain('&[data-range="start"]');
    expect(day).toContain('&[data-range="end"]');
    expect(day).toContain("&[data-outside]");
    expect(day).toContain("&[data-marker]::after");
    expect(day).toContain("&:disabled");
    expect(day).toContain("&:focus-visible");
  });

  it("sits inside a popover without a second frame, and draws RTL chevrons from one variable", () => {
    const css = skin("default");
    expect(css).toContain(".ui-popover .ui-calendar");
    expect(ruleBlock(css, ".ui-calendar-nav")).toContain("--ui-calendar-nav-rot");
    expect(ruleBlock(css, ".ui-calendar-nav")).toContain("rotate(var(--ui-calendar-nav-rot, 45deg))");
  });

  it("the transition is disabled under prefers-reduced-motion", () => {
    expect(ruleBlock(skin("default"), ".ui-calendar-day")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
    expect(ruleBlock(skin("default"), ".ui-calendar-nav")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames the calendar parts and the popover nesting', () => {
    const css = compileWithFiles({ "index.html": '<div class="uk-calendar uk-sm"><button class="uk-calendar-day" aria-pressed="true">1</button></div>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-calendar");
    expect(css).toContain(".uk-calendar-day");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-rating (vocabulary v1.30)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: read-only stars use a value gradient, and the interactive form is radio-driven`, () => {
      const css = skin(adapter);
      const root = ruleBlock(css, ".ui-rating");
      expect(root).toContain("--ui-rating-size");
      expect(root).toContain("--ui-rating-fill");
      expect(root).toContain("--ui-rating-empty");
      expect(root).toContain("--ui-rating-value");
      expect(root).toContain("linear-gradient");
      expect(root).toContain("background-clip: text");
      expect(root).toContain("forced-colors: active");
      expect(root).toContain(":has(input:checked)");
      expect(ruleBlock(css, ".ui-rating-star")).toContain("&:hover");
      expect(ruleBlock(css, ".ui-rating-star")).toContain("appearance: none");
      expect(ruleBlock(css, ".ui-rating-star")).toContain("& > input:focus-visible");
      expect(ruleBlock(css, ".ui-rating.ui-sm")).toContain("--ui-rating-size");
      expect(ruleBlock(css, ".ui-rating.ui-lg")).toContain("--ui-rating-size");
    });
  }

  it("disabled dims the group and stops pointer input", () => {
    const block = ruleBlock(skin("default"), ".ui-rating");
    expect(block).toContain(":disabled");
    expect(ruleBlock(skin("default"), ".ui-rating.ui-disabled")).toContain("pointer-events: none");
  });

  it("reads its hooks with fallbacks in the default theme", () => {
    expect(ruleBlock(skin("default"), ".ui-rating")).toContain("var(--ui-rating-value, 0)");
  });

  it('prefix: "uk" renames the rating and its star part', () => {
    const css = compileWithFiles({ "index.html": '<span class="uk-rating" role="img" style="--ui-rating-value:3.5"></span><label class="uk-rating-star"><input type="radio"></label>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-rating");
    expect(css).toContain(".uk-rating-star");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-tree (vocabulary v1.31)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: indents by nesting, hides a collapsed group and points the chevron`, () => {
      const css = skin(adapter);
      const group = ruleBlock(css, ".ui-tree-group");
      expect(group).toContain("margin-inline: var(--ui-tree-indent) 0");
      expect(css).toContain('.ui-tree-item[aria-expanded="false"] + .ui-tree-group');
      expect(css).toContain("details[open] > .ui-tree-item::before");
      expect(ruleBlock(css, ".ui-tree-item")).toContain("&:focus-visible");
      expect(ruleBlock(css, ".ui-tree-item")).toContain("border-inline-start: 2px solid transparent");
      expect(ruleBlock(css, ".ui-tree")).toContain("--ui-tree-indent");
      for (const size of ["sm", "lg"] as const) expect(ruleBlock(css, `.ui-tree.ui-${size}`)).toContain("--ui-tree-item-py");
    });
  }

  it("connectors are an option on the root and draw a line down each group", () => {
    const css = skin("default");
    expect(css).toContain(".ui-tree[data-connectors] .ui-tree-group");
    expect(ruleBlock(css, ".ui-tree")).toContain("--ui-tree-line");
  });

  it("the selected item uses weight plus a bar, not colour alone", () => {
    const active = ruleBlock(skin("default"), ".ui-tree-item");
    expect(active).toContain("font-weight: 600");
    expect(active).toContain("border-inline-start-color: var(--ui-c-text)");
  });

  it("RTL flips the closed chevron through one variable", () => {
    expect(ruleBlock(skin("default"), ".ui-tree-item")).toContain("--ui-tree-chevron: 135deg");
  });

  it('prefix: "uk" renames the tree parts and the aria-expanded selector', () => {
    const css = compileWithFiles({ "index.html": '<ul class="uk-tree"><li><button class="uk-tree-item" aria-expanded="false">a</button><ul class="uk-tree-group"></ul></li></ul>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-tree-item");
    expect(css).toContain('.uk-tree-item[aria-expanded="false"] + .uk-tree-group');
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-timeline (vocabulary v1.32)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a grid item with a connector and sized, marker-coloured parts`, () => {
      const css = skin(adapter);
      expect(ruleBlock(css, ".ui-timeline-item")).toContain("grid-template-columns: var(--ui-timeline-marker-size) minmax(0, 1fr)");
      expect(ruleBlock(css, ".ui-timeline-item::before")).toContain("inset-block-end: 0");
      expect(css).toContain(".ui-timeline-item:last-child::before");
      expect(ruleBlock(css, ".ui-timeline-marker")).toContain("border-radius: 9999px");
      expect(ruleBlock(css, ".ui-timeline-marker")).toContain("--ui-timeline-marker-bg");
      expect(ruleBlock(css, ".ui-timeline")).toContain("--ui-timeline-gap");
      for (const size of ["sm", "lg"] as const) expect(ruleBlock(css, `.ui-timeline.ui-${size}`)).toContain("--ui-timeline-marker-size");
    });
  }

  it("alternate and horizontal layouts use logical placement only", () => {
    const css = skin("default");
    expect(css).toContain('.ui-timeline[data-layout="alternate"] > .ui-timeline-item > .ui-timeline-content');
    expect(css).toContain('.ui-timeline[data-orientation="horizontal"] > .ui-timeline-item::before');
    const alt = ruleBlock(css, '.ui-timeline[data-layout="alternate"] > .ui-timeline-item:nth-child(odd) > .ui-timeline-content');
    expect(alt).toContain("grid-column: 1");
    expect(alt).toContain("text-align: end");
    expect(ruleBlock(css, ".ui-timeline-item::before")).toContain("inset-inline-start");
  });

  it("markers take the intent colour, and no transition needs a reduced-motion override", () => {
    const marker = ruleBlock(skin("default"), ".ui-timeline-marker.ui-danger");
    expect(marker).toContain("--ui-c");
    expect(ruleBlock(skin("default"), ".ui-timeline-marker")).not.toContain("transition");
  });

  it('prefix: "uk" renames the timeline parts', () => {
    const css = compileWithFiles({ "index.html": '<ol class="uk-timeline" data-layout="alternate"><li class="uk-timeline-item"><span class="uk-timeline-marker"></span><div class="uk-timeline-content"><p class="uk-timeline-title">a</p></div></li></ol>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-timeline-marker");
    expect(css).toContain(".uk-timeline-item::before");
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("ui-dropzone (vocabulary v1.33)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: a dashed region whose native input fills it, with drag and invalid states`, () => {
      const css = skin(adapter);
      const zone = ruleBlock(css, ".ui-dropzone");
      expect(zone).toContain("border: 2px dashed var(--ui-dropzone-border)");
      expect(zone).toContain("&[data-dragging]");
      expect(zone).toContain('.ui-dropzone-input[aria-invalid="true"]');
      expect(zone).toContain(".ui-dropzone-input:disabled");
      const input = ruleBlock(css, ".ui-dropzone-input");
      expect(input).toContain("position: absolute");
      expect(input).toContain("inset: 0");
      expect(input).toContain("&:focus-visible");
      expect(ruleBlock(css, ".ui-dropzone-file")).toContain("display: flex");
      for (const size of ["sm", "lg"] as const) expect(ruleBlock(css, `.ui-dropzone.ui-${size}`)).toContain("--ui-dropzone-pad");
      expect(css).toContain(".ui-dropzone.ui-soft");
      expect(css).toContain(".ui-dropzone.ui-ghost");
    });
  }

  it("the drag-over state is data-dragging or ui-active, and disabled stops input", () => {
    const css = skin("default");
    expect(ruleBlock(css, ".ui-dropzone")).toContain("background-color: var(--ui-dropzone-drag-bg)");
    expect(css).toContain(".ui-dropzone.ui-active");
    expect(ruleBlock(css, ".ui-dropzone.ui-disabled")).toContain("pointer-events: none");
  });

  it("the drag highlight stops under prefers-reduced-motion", () => {
    expect(ruleBlock(skin("default"), ".ui-dropzone")).toMatch(/prefers-reduced-motion: reduce\)\s*\{[^}]*transition: none/);
  });

  it('prefix: "uk" renames the dropzone parts and the invalid selector', () => {
    const css = compileWithFiles({ "index.html": '<div class="uk-dropzone"><input class="uk-dropzone-input" type="file" aria-invalid="true"></div>' }, 'prefix: "uk";');
    expect(css).toContain(".uk-dropzone-input");
    expect(css).toContain('.uk-dropzone-input[aria-invalid="true"]');
    expect(css).not.toMatch(/\.ui-/);
  });
});

describe("headless data-state bridges (vocabulary v1.41)", () => {
  for (const adapter of ADAPTERS) {
    describe(adapter, () => {
      it("accordion mirrors every [open] selector with data-state, trigger nested or direct", () => {
        const css = skin(adapter);
        for (const sel of [
          '.ui-accordion-item[data-state="open"]',
          '.ui-accordion-item[data-state="open"] .ui-accordion-trigger',
          '.ui-accordion-item[data-state="open"] .ui-accordion-trigger::after',
          '.ui-accordion-item[data-state="open"] .ui-accordion-panel',
        ])
          expect(css, sel).toContain(sel);
        // the native mechanism is untouched
        expect(css).toContain(".ui-accordion-item[open] > .ui-accordion-trigger");
        expect(css).toContain(".ui-accordion-item[open] > .ui-accordion-panel");
      });

      it("collapsible mirrors [open] and aria-expanded with data-state", () => {
        const css = skin(adapter);
        expect(css).toContain('.ui-collapsible[data-state="open"]');
        expect(css).toContain('.ui-collapsible-trigger[data-state="open"]');
        expect(css).toContain(".ui-collapsible[open]");
        expect(css).toContain('.ui-collapsible-trigger[aria-expanded="true"]');
      });

      it("dropdown opens its menu from data-state on the content too", () => {
        const css = skin(adapter);
        expect(css).toContain('.ui-menu[data-state="open"]');
        expect(css).toContain("[open] > .ui-menu");
      });

      it("popover and tooltip treat data-state like their native open hooks", () => {
        const css = skin(adapter);
        expect(css).toContain('.ui-popover[data-state="open"]');
        expect(css).toContain(".ui-popover:popover-open");
        expect(css).toContain('.ui-tooltip[data-state="open"]');
        expect(css).toContain('.ui-tooltip[data-state="delayed-open"]');
      });
    });
  }

  it("component rules sit in the uniskin sublayer inside the utilities layer", () => {
    const css = skin("default");
    expect(css).toContain("@layer uniskin");
    expect(css).toMatch(/@layer utilities\s*\{[\s\S]*@layer uniskin/);
  });

  it("menu items draw a check for aria-checked unless the hook opts out", () => {
    const item = ruleBlock(skin("default"), ".ui-menu-item");
    expect(item).toContain('[aria-checked="true"]');
    expect(item).toContain("--ui-menu-item-check");
  });
});

describe("ui-progressbar / ui-progressbar-indicator (vocabulary v1.41)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: track holds the value var and the indicator fills from it`, () => {
      const css = skin(adapter);
      const track = ruleBlock(css, ".ui-progressbar");
      expect(track).toContain("var(--ui-progress-h");
      expect(track).toContain("var(--ui-progress-track");
      const bar = ruleBlock(css, ".ui-progressbar-indicator");
      expect(bar).toContain("height: 100%");
      expect(bar).toContain("calc(var(--ui-progress-value, 0) * 1%)");
    });
  }

  it("indeterminate gets the sliding bar and motion honours reduced-motion", () => {
    const css = skin("default");
    expect(css).toContain('data-state="indeterminate"');
    expect(ruleBlock(css, ".ui-progressbar")).toMatch(
      /prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/,
    );
  });
});

describe("surface parts (vocabulary v1.41)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: surfaces carry the skin without the positioning machinery`, () => {
      const tip = ruleBlock(skin(adapter), ".ui-tooltip-surface");
      expect(tip).toContain("border-radius");
      expect(tip).not.toContain("position: absolute");
      expect(tip).not.toContain("visibility: hidden");
      const pop = ruleBlock(skin(adapter), ".ui-popover-surface");
      expect(pop).toContain("border-radius");
      expect(pop).not.toContain("opacity: 0");
      expect(pop).not.toContain("position-area");
    });
  }
});

describe("ui-navigation-menu parts (vocabulary v1.41)", () => {
  for (const adapter of ADAPTERS) {
    it(`${adapter}: the bar, flyout, viewport and indicator all emit`, () => {
      const css = skin(adapter);
      const list = ruleBlock(css, ".ui-navigation-list");
      expect(list).toContain("list-style: none");
      const trigger = ruleBlock(css, ".ui-navigation-trigger");
      expect(trigger).toContain("[data-highlighted]");
      expect(trigger).toContain('&[data-state="open"]');
      const link = ruleBlock(css, ".ui-navigation-link");
      expect(link).toContain("[aria-current]");
      expect(ruleBlock(css, ".ui-navigation-content")).toContain("border-radius");
      expect(ruleBlock(css, ".ui-navigation-viewport")).toContain("position: absolute");
      expect(ruleBlock(css, ".ui-navigation-indicator")).toContain("rotate(45deg)");
    });
  }
});
