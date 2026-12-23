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
    expect(button.base?.display).toBe("inline-flex");
    expect(button.base?.height).toBeUndefined();
    expect(
      button.base?.["&:where(:not(.ui-size-small):not(.ui-size-tall))"]?.height,
    ).toBe("calc(var(--spacing) * 10)"); // size default h-10

    // color axis → intents where canonical, ui-color-* otherwise
    expect(button.intents?.danger?.["background-color"]).toBe("hsl(var(--danger) / 1)");
    expect(button.variants?.["color-brand"]?.["background-color"]).toBe(
      "hsl(var(--brand) / 1)",
    );
    expect(button.variants?.["color-plain"]).toBeTruthy();

    // variant axis → styles where canonical
    expect(button.styles?.outline?.["background-color"]).toBe("transparent");
    expect(button.styles?.ghost).toBeTruthy();

    // extra size values → ui-size-* variants (ui-sm/ui-lg are the size axis only)
    expect(button.variants?.["size-small"]?.height).toBe("calc(var(--spacing) * 8)");
    expect(button.variants?.["size-tall"]).toBeTruthy();

    // shadow/radius axes on Input → namespaced variants
    expect(input.variants?.["shadow-md"]).toBeTruthy();
    expect(input.variants?.["radius-pill"]).toBeTruthy();
    expect(input.variants?.["radius-none"]?.["border-radius"]).toBe("0");
    expect(input.variants?.["size-2xl"]).toBeTruthy();
    expect(input.variants?.["variant-flat"]).toBeTruthy();
    // Input's default variant (boxed) is gated on the other variants
    expect(input.base?.["border-width"]).toBeUndefined();
    expect(
      input.base?.["&:where(:not(.ui-variant-flat):not(.ui-variant-line))"]?.["border-width"],
    ).toBe("1px");
  }, TIMEOUT);

  it("routes disabled: classes to the states slot and keeps dark class-scoped", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");

    expect(button.states?.disabled?.opacity).toBe("50%");
    expect(button.states?.disabled?.["pointer-events"]).toBe("none");
    // the component's own `props.disabled` extra landed in the same slot
    expect(button.states?.disabled?.cursor).toBe("not-allowed");

    // dark: stays a .dark selector, never a media query
    const plain = slot(button.variants?.["color-plain"], "color-plain variant");
    expect(plain["&:is(.dark *)"]).toBeTruthy();
    expect(JSON.stringify(adapter)).not.toContain("prefers-color-scheme");
  }, TIMEOUT);

  it("nests compound variants under the last conditioned axis", async () => {
    const { adapter } = await generate({ dir: fixture });
    const button = slot(adapter.components?.button, "button");
    const input = slot(adapter.components?.input, "input");

    // {variant: outline, color: danger} → inside styles.outline as &.ui-danger
    expect(button.styles?.outline?.["&.ui-danger"]).toBeTruthy();
    // {variant: ghost, color: default} → default value = absence of the other colour classes
    const ghost = slot(button.styles?.ghost, "ghost style");
    const key = Object.keys(ghost).find((k) => k.startsWith("&:not("));
    expect(key).toBe("&:not(.ui-color-brand):not(.ui-danger):not(.ui-color-plain)");

    // Input {variant: flat, color: brand} → inside variants["variant-flat"] as &.ui-color-brand
    expect(input.variants?.["variant-flat"]?.["&.ui-color-brand"]).toBeTruthy();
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
    expect(button.base?.display).toBe("inline-flex");
    // the unused lg size falls back to the component's own base font-size, not the default's
    expect(button.sizes?.lg?.["font-size"]).toBe("var(--text-sm)");
    // a base state reset falls back to the base's own value only, never the gated colour default
    expect(button.base?.["&:hover"]?.["background-color"]).toBe("revert-layer");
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
    expect(button.base?.["padding-block"]).toBeUndefined();
    const sizeDefault = slot(
      button.base?.["&:where(:not(.ui-size-small):not(.ui-size-tall))"],
      "gated size default",
    ) as Record<string, unknown>;
    expect(sizeDefault["padding-block"]).toBeTruthy();

    // colour default's hover background is gated too, not a plain base :hover rule
    const colourGate = "&:where(:not(.ui-color-brand):not(.ui-danger):not(.ui-color-plain))";
    expect(JSON.stringify(button.base?.["&:hover"] ?? {})).not.toContain("--brand");
    expect(JSON.stringify(button.base?.["@media (hover: hover)"])).toContain(`${colourGate}:hover`);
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
        } satisfies ComponentModel,
      ],
    };
    const { adapter, report } = await generate({ dir: fixture, scan });
    const button = slot(adapter.components?.button, "button");
    const gate = "&:where(:not(.ui-tone-other))";
    expect(report.uncompiled).toEqual([]);

    // the disabled default lives in the states slot, gated on the same condition
    expect(
      (button.states?.disabled?.[gate] as Record<string, unknown> | undefined)?.opacity,
    ).toBe("40%");
    expect(button.states?.disabled?.opacity).not.toBe("40%");
    // dark, hover and media variants of the default all carry the gate
    const keys = deepKeys(button.base ?? {});
    const dark = keys.filter((k) => k.includes("is(.dark *)"));
    expect(dark).toHaveLength(1);
    expect(dark[0]).toContain(gate);
    expect(keys).toContain(`${gate}:hover`);
    expect(deepKeys(button.base?.["@media (width >= 48rem)"] ?? {})).toContain(gate);
    // nothing of the default leaked into the ungated base
    expect(JSON.stringify(button.base ?? {})).not.toContain("0.9");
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
        } satisfies ComponentModel,
      ],
    };
    const { adapter, report } = await generate({ dir: fixture, scan });
    const button = slot(adapter.components?.button, "button");
    expect(report.uncompiled).toEqual([]);

    // {color: danger, size: sm}: sizes.sm, qualified by the colour class
    expect(
      (button.sizes?.sm?.["&.ui-danger"] as Record<string, unknown> | undefined)?.["box-shadow"],
    ).toBeTruthy();
    // {color: danger, size: default}: intents.danger, size default as :not(sm)
    expect(
      (button.intents?.danger?.["&:not(.ui-sm)"] as Record<string, unknown> | undefined)?.[
        "border-radius"
      ],
    ).toBe("0");
    // {size: default}: base, qualified by :not(sm) so it only applies at default size
    expect(
      (button.base?.["&:not(.ui-sm)"] as Record<string, unknown> | undefined)?.[
        "text-decoration-line"
      ],
    ).toBe("underline");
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
            { name: "color", values: { primary: ["bg-brand"] } },
            { name: "intent", values: { primary: ["bg-danger"] } },
          ],
          compounds: [],
          defaults: {},
          extras: [],
          label: "automatic",
          notes: [],
        } satisfies ComponentModel,
      ],
    };
    await expect(generate({ dir: fixture, scan })).rejects.toBeInstanceOf(ClashError);
  }, TIMEOUT);
});
