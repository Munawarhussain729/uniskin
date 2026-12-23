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

    // base: cva base + default axis values
    expect(button.base?.display).toBe("inline-flex");
    expect(button.base?.height).toBe("calc(var(--spacing) * 10)"); // size default h-10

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
    // Input's default variant (boxed) folds into base
    expect(input.base?.["border-width"]).toBe("1px");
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
    // a state reset takes the component's own base value, so it cannot override it
    expect(button.base?.["&:hover"]?.["background-color"]).toBe("hsl(var(--brand) / 1)");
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
