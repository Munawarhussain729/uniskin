import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { scanApp } from "../src/scan.js";

const fixture = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "sample-app",
);

const result = scanApp(fixture);

describe("scan", () => {
  it("finds the cva components with axes, compounds and defaults", () => {
    expect(result.components.map((c) => c.name).sort()).toEqual(["Button", "Input"]);

    const btn = result.components.find((c) => c.name === "Button")!;
    expect(btn.label).toBe("automatic");
    expect(btn.axes.map((a) => a.name)).toEqual(["color", "variant", "size"]);
    expect(Object.keys(btn.axes[0]!.values)).toEqual(["default", "brand", "danger", "plain"]);
    expect(btn.compounds).toHaveLength(2);
    expect(btn.defaults).toEqual({ color: "default", size: "default" });
    expect(btn.base).toContain("inline-flex");
    expect(
      btn.extras.some(
        (e) => e.condition === "props.disabled" && e.classes.includes("cursor-not-allowed"),
      ),
    ).toBe(true);

    const input = result.components.find((c) => c.name === "Input")!;
    expect(input.axes.map((a) => a.name)).toEqual([
      "color",
      "variant",
      "shadow",
      "radius",
      "size",
    ]);
    expect(Object.keys(input.axes[4]!.values)).toContain("2xl");
    expect(input.defaults).toEqual({ color: "default", size: "medium", variant: "boxed" });
  });

  it("labels usages automatic or needs review", () => {
    const auto = result.usages.filter((u) => u.label === "automatic");
    const review = result.usages.filter((u) => u.label === "needs review");

    // two literal Buttons, const-resolved Button, two literal Inputs
    expect(auto).toHaveLength(5);
    expect(auto[0]).toMatchObject({
      component: "Button",
      file: "app/page.tsx",
      props: { color: ["brand"], size: ["tall"] },
      className: ["mt-4"],
    });
    // `const chosenColor = "danger"` resolves to its literal
    const viaConst = result.usages.find((u) => u.line === 14);
    expect(viaConst).toMatchObject({ props: { color: ["danger"] }, label: "automatic" });

    // ternary literal, dynamic identifier, spread, ternary className
    expect(review).toHaveLength(4);
    const ternary = result.usages.find((u) => u.line === 11)!;
    expect(ternary.props.color).toEqual(["brand", "danger"]);
    expect(ternary.notes[0]).toContain("literal options");
    const dynamic = result.usages.find((u) => u.line === 12)!;
    expect(dynamic.notes).toContain('prop "color" is dynamic');
    const spread = result.usages.find((u) => u.line === 13)!;
    expect(spread.notes).toContain("spread attributes");
    const cnTernary = result.usages.find((u) => u.line === 16)!;
    expect(cnTernary.className).toEqual(["mt-1", "mt-2"]);
  });

  it("reports unsupported styling systems with file and line", () => {
    const unsupported = result.items.filter((i) => i.label === "unsupported");
    expect(unsupported).toHaveLength(3);
    const reasons = unsupported.map((u) => `${u.file}:${u.summary}`);
    expect(reasons.some((r) => r.includes("components/Widget.tsx") && r.includes("MUI"))).toBe(
      true,
    );
    expect(
      reasons.some((r) => r.includes("components/Legacy.tsx") && r.includes("CSS module")),
    ).toBe(true);
    expect(
      reasons.some((r) => r.includes("components/Styled.tsx") && r.includes("styled-components")),
    ).toBe(true);
    expect(unsupported.every((u) => u.line > 0)).toBe(true);
  });

  it("labels every item and sorts by file and line", () => {
    expect(result.items.length).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(["automatic", "needs review", "unsupported"]).toContain(item.label);
      expect(item.file).toBeTruthy();
      expect(item.line).toBeGreaterThan(0);
      expect(item.summary).toBeTruthy();
    }
    const keys = result.items.map((i) => `${i.file}#${i.line}`);
    const sorted = [...keys].sort((a, b) => {
      const [fa, la] = a.split("#") as [string, string];
      const [fb, lb] = b.split("#") as [string, string];
      return fa.localeCompare(fb) || Number(la) - Number(lb);
    });
    expect(keys).toEqual(sorted);
  });

  it("honours the components filter", () => {
    const filtered = scanApp(fixture, { components: ["Button"] });
    expect(filtered.components.map((c) => c.name)).toEqual(["Button"]);
    expect(filtered.usages.every((u) => u.component === "Button")).toBe(true);
    expect(filtered.usages.length).toBeGreaterThan(0);
  });
});
