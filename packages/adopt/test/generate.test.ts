import { atRulesLast } from "../src/generate.js";
import type { CssRuleObject } from "uniskin/adapter";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRules } from "uniskin";
import { describe, expect, it } from "vitest";
import { generate } from "../src/generate.js";
import type { ComponentModel, ScanResult } from "../src/model.js";
import { ClashError } from "../src/plan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "sample-app",
);

const TIMEOUT = 60_000;

/** Every selector key in a rule tree, outermost first. */
function deepKeys(rule: object): string[] {
  return Object.entries(rule).flatMap(([k, v]) =>
    v && typeof v === "object" ? [k, ...deepKeys(v)] : [],
  );
}

/** The app's own declarations inside a slot rule. */
function ported(rule: CssRuleObject | undefined): CssRuleObject | undefined {
  return rule?.["&:not(#_)"] as CssRuleObject | undefined;
}

/** Assert-defined accessor for nested adapter slots in tests. */
function slot<T>(value: T | undefined | null, what: string): T {
  if (value == null) throw new Error(`expected ${what} to be defined`);
  return value;
}

describe("generate", () => {
  it("maps cva axes onto adapter slots with namespaced variants", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");
    const input = slot(adapter.components?.input, "input");

    expect(adapter.name).toBe("sample-app");

    // base: cva base only; default axis values are gated on the other values
    expect(ported(button.base)?.display).toBe("inline-flex");
    expect(ported(button.base)?.height).toBeUndefined();
    expect(
      ported(button.base)?.["&:where(:not(.ui-size-small):not(.ui-size-tall))"]?.height,
    ).toBe("calc(var(--spacing) * 10)"); // size default h-10

    // every axis value is a zero-specificity rule in base, named by its axis
    const on = (def: typeof button, cls: string) =>
      ported(def.base)?.[`&:where(.${cls})`] as Record<string, unknown> | undefined;
    expect(on(button, "ui-color-danger")?.["background-color"]).toBe("hsl(var(--danger) / 1)");
    expect(on(button, "ui-color-brand")?.["background-color"]).toBe("hsl(var(--brand) / 1)");
    expect(on(button, "ui-color-plain")).toBeTruthy();
    expect(on(button, "ui-variant-outline")?.["background-color"]).toBe("transparent");
    expect(on(button, "ui-size-small")?.height).toBe("calc(var(--spacing) * 8)");
    expect(on(input, "ui-shadow-md")).toBeTruthy();
    expect(on(input, "ui-radius-none")?.["border-radius"]).toBe("0");
    expect(on(input, "ui-variant-flat")).toBeTruthy();
    // no default-theme intent, style or size slot is emitted
    expect(Object.keys(button).sort()).toEqual(["base", "states"]);

    // Input's default variant (boxed) is gated on the other variants
    expect(ported(input.base)?.["border-width"]).toBeUndefined();
    expect(
      ported(input.base)?.["&:where(:not(.ui-variant-flat):not(.ui-variant-line))"]?.["border-width"],
    ).toBe("1px");
  }, TIMEOUT);

  it("routes disabled: classes to the states slot and keeps dark class-scoped", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");

    expect(ported(button.states?.disabled)?.opacity).toBe("50%");
    expect(ported(button.states?.disabled)?.["pointer-events"]).toBe("none");
    // the component's own `props.disabled` classes stay on the component
    expect(ported(button.states?.disabled)?.cursor).toBeUndefined();

    // dark: stays a .dark selector, never a media query
    expect(deepKeys(ported(button.base) ?? {}).some((k) => k.includes("ui-color-plain") && k.includes("is(.dark *)"))).toBe(true);
    expect(JSON.stringify(adapter)).not.toContain("prefers-color-scheme");
  }, TIMEOUT);

  it("emits compound variants after the axes, on their full condition", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");
    const keys = Object.keys(ported(button.base) ?? {});
    const compound = "&:where(.ui-color-danger.ui-variant-outline)";
    expect(keys).toContain(compound);
    expect(keys.indexOf(compound)).toBeGreaterThan(keys.indexOf("&:where(.ui-variant-outline)"));
    // a default condition is the absence of the other values
    expect(keys).toContain(
      "&:where(:not(.ui-color-brand):not(.ui-color-danger):not(.ui-color-plain).ui-variant-ghost)",
    );
  }, TIMEOUT);

  it("does not leak one rule's classes into another that shares a class", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");
    const outline = ported(button.base)?.["&:where(.ui-variant-outline)"] as Record<string, unknown>;
    expect(outline.color).toBeUndefined();
  }, TIMEOUT);

  it("carries the app's CSS variables into tokens and darkTokens", async () => {
    const { adapter, report } = await generate({ dir: fixture });
    expect(adapter.tokens?.["--brand"]).toBe("262 83% 58%");
    expect(adapter.darkTokens?.["--ink"]).toBe("210 40% 98%");
    expect(adapter.darkRootSelector).toBe(".dark");
    expect(report.css?.file).toBe("app/globals.css");
  }, TIMEOUT);

  it("neutralises default-theme leftovers the app never styled", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");
    // uniskin's default button sets gap/border/cursor the fixture does not
    expect(button.base?.gap).toBe("revert-layer");
    expect(button.base?.cursor).toBe("revert-layer");
    expect(button.base?.["--ui-c"]).toBe("revert-layer");
    // but what the app does style stays
    expect(ported(button.base)?.display).toBe("inline-flex");
  }, TIMEOUT);

  it("emits no prefers-color-scheme dark tokens under the class strategy", async () => {
    const { adapter } = await generate({ dir: fixture });
    const emitted = buildRules(adapter, "ui", {}, "class");
    const css = JSON.stringify(emitted);
    expect(css).not.toContain("prefers-color-scheme: dark");
    // dark tokens land under the class selector only
    expect(Object.keys(emitted.base)).toContain(".dark");
  }, TIMEOUT);

  it("is deterministic — two runs produce identical output", async () => {
    const a = await generate({ dir: fixture });
    const b = await generate({ dir: fixture });
    expect(b.code).toBe(a.code);
  }, TIMEOUT);

  it("reports candidates that compile to nothing instead of guessing", async () => {
    const scan: ScanResult = {
      root: fixture,
      usages: [],
      items: [],
      components: [
        {
          name: "Button",
          file: "components/ui/Button.tsx",
          line: 1,
          cvaVar: "v",
          base: ["inline-flex", "totally-not-a-class"],
          axes: [],
          compounds: [],
          defaults: {},
          extras: [],
          label: "automatic",
          notes: [],
          vocab: "button",
        } satisfies ComponentModel,
      ],
    };
    const { report } = await generate({ dir: fixture, scan });
    expect(report.uncompiled).toEqual([
      { component: "Button", slot: "base", className: "totally-not-a-class" },
    ]);
  }, TIMEOUT);

  it("gates a default axis value so it does not leak into other values", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");

    // size default py-2 applies only while neither other size is selected
    expect(ported(button.base)?.["padding-block"]).toBeUndefined();
    const sizeDefault = slot(
      ported(button.base)?.["&:where(:not(.ui-size-small):not(.ui-size-tall))"],
      "gated size default",
    ) as Record<string, unknown>;
    expect(sizeDefault["padding-block"]).toBeTruthy();

    // colour default's hover background is gated too, not a plain base :hover rule
    const colourGate = "&:where(:not(.ui-color-brand):not(.ui-color-danger):not(.ui-color-plain))";
    expect(JSON.stringify(ported(button.base)?.["&:hover"] ?? {})).not.toContain("--brand");
    expect(JSON.stringify(ported(button.base)?.["@media (hover: hover)"])).toContain(`${colourGate}:hover`);
  }, TIMEOUT);

  it("gates default states, dark and media variants on the same condition", async () => {
    const scan: ScanResult = {
      root: fixture,
      usages: [],
      items: [],
      components: [
        {
          name: "Button",
          file: "components/ui/Button.tsx",
          line: 1,
          cvaVar: "v",
          base: [],
          axes: [
            {
              name: "tone",
              values: {
                default: ["opacity-90", "hover:opacity-50", "disabled:opacity-40", "dark:opacity-80", "md:p-4"],
                other: ["opacity-20"],
              },
            },
          ],
          compounds: [],
          defaults: { tone: "default" },
          extras: [],
          label: "automatic",
          notes: [],
          vocab: "button",
        } satisfies ComponentModel,
      ],
    };
    const { adapter, report } = await generate({ dir: fixture, scan });
    const button = slot(adapter.components?.button, "button");
    const gate = "&:where(:not(.ui-tone-other))";
    expect(report.uncompiled).toEqual([]);

    // the disabled default lives in the states slot, gated on the same condition
    expect(
      (ported(button.states?.disabled)?.[gate] as Record<string, unknown> | undefined)?.opacity,
    ).toBe("40%");
    expect(ported(button.states?.disabled)?.opacity).not.toBe("40%");
    // dark, hover and media variants of the default all carry the gate
    const keys = deepKeys(ported(button.base) ?? {});
    const dark = keys.filter((k) => k.includes("is(.dark *)"));
    expect(dark).toHaveLength(1);
    expect(dark[0]).toContain(gate);
    expect(keys).toContain(`${gate}:hover`);
    expect(deepKeys(ported(button.base)?.["@media (width >= 48rem)"] ?? {})).toContain(gate);
    // nothing of the default leaked into the ungated base
    expect(JSON.stringify(ported(button.base) ?? {})).not.toContain("0.9");
  }, TIMEOUT);

  it("scopes a compound whose last condition is the default value", async () => {
    const scan: ScanResult = {
      root: fixture,
      usages: [],
      items: [],
      components: [
        {
          name: "Button",
          file: "components/ui/Button.tsx",
          line: 1,
          cvaVar: "v",
          base: [],
          axes: [
            { name: "color", values: { default: ["opacity-90"], danger: ["opacity-40"] } },
            { name: "size", values: { default: ["h-10"], sm: ["h-8"] } },
          ],
          compounds: [
            // last conditioned value is a styled one: scoped as before
            { when: { color: "danger", size: "sm" }, classes: ["shadow-md"] },
            // last conditioned value is the default: scoped onto the other axis
            { when: { color: "danger", size: "default" }, classes: ["rounded-none"] },
            // every conditioned value is the default: scoped onto base
            { when: { size: "default" }, classes: ["underline"] },
          ],
          defaults: { color: "default", size: "default" },
          extras: [],
          label: "automatic",
          notes: [],
          vocab: "button",
        } satisfies ComponentModel,
      ],
    };
    const { adapter, report } = await generate({ dir: fixture, scan });
    const button = slot(adapter.components?.button, "button");
    expect(report.uncompiled).toEqual([]);

    const at = (key: string) => ported(button.base)?.[key] as Record<string, unknown> | undefined;
    expect(at("&:where(.ui-color-danger.ui-size-sm)")?.["box-shadow"]).toBeTruthy();
    expect(at("&:where(.ui-color-danger:not(.ui-size-sm))")?.["border-radius"]).toBe("0");
    expect(at("&:where(:not(.ui-size-sm))")?.["text-decoration-line"]).toBe("underline");
  }, TIMEOUT);

  it("fails loudly on cross-axis modifier clashes", async () => {
    const scan: ScanResult = {
      root: fixture,
      usages: [],
      items: [],
      components: [
        {
          name: "Button",
          file: "components/ui/Button.tsx",
          line: 1,
          cvaVar: "v",
          base: [],
          axes: [
            { name: "color", values: { "soft-primary": ["bg-brand"] } },
            { name: "color-soft", values: { primary: ["bg-danger"] } },
          ],
          compounds: [],
          defaults: {},
          extras: [],
          label: "automatic",
          notes: [],
          vocab: "button",
        } satisfies ComponentModel,
      ],
    };
    await expect(generate({ dir: fixture, scan })).rejects.toBeInstanceOf(ClashError);
  }, TIMEOUT);
});

describe("atRulesLast", () => {
  it("puts breakpoints after plain rules, narrowest first", () => {
    const out = atRulesLast({
      "@media (min-width: 1024px)": {},
      "@media (min-width: 640px)": {},
      "align-items": "flex-start",
    });
    expect(Object.keys(out)).toEqual([
      "align-items",
      "@media (min-width: 640px)",
      "@media (min-width: 1024px)",
    ]);
  });
});
