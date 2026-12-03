import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("is neutral text structure without card chrome or implicit live behaviour", async ({ page }) => {
        const stat = page.locator("#stat-basic");
        await expect(stat).not.toHaveAttribute("role", /./);
        await expect(stat).not.toHaveAttribute("aria-live", /./);
        await expect(stat.locator(".ui-stat-label")).toHaveText("Monthly revenue");
        await expect(stat.locator("strong.ui-stat-value")).toHaveText("$48.2k");
        await expect(stat.locator(".ui-stat-hint")).toHaveText("Up 12% from last month");

        const box = await stat.evaluate((el) => {
          const cs = getComputedStyle(el);
          return {
            display: cs.display,
            direction: cs.flexDirection,
            border: parseFloat(cs.borderTopWidth),
            padding: parseFloat(cs.paddingTop),
            background: cs.backgroundColor,
            textAlign: cs.textAlign,
          };
        });
        expect(box.display).toBe("flex");
        expect(box.direction).toBe("column");
        expect(box.border).toBe(0);
        expect(box.padding).toBe(0);
        expect(box.background).toBe("rgba(0, 0, 0, 0)");
        expect(["start", "left"]).toContain(box.textAlign);
      });

      test("label, value and hint text all reach 4.5:1", async ({ page }) => {
        const bad: string[] = [];
        for (const selector of [".ui-stat-label", ".ui-stat-value", ".ui-stat-hint"]) {
          const parts = page.locator(`#stat-demo ${selector}`);
          for (let i = 0; i < (await parts.count()); i++) {
            const info = await parts.nth(i).evaluate(inspectElement);
            if ((info.textRatio ?? 0) < 4.5)
              bad.push(`${selector}[${i}]: ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
          }
        }
        expect(bad).toEqual([]);
      });

      test("medium, small and large step value scale and stack spacing", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const read = (id: string) => {
            const el = document.querySelector<HTMLElement>(id)!;
            const value = el.querySelector<HTMLElement>(".ui-stat-value")!;
            return {
              font: parseFloat(getComputedStyle(value).fontSize),
              gap: parseFloat(getComputedStyle(el).rowGap),
            };
          };
          return { sm: read("#stat-small"), md: read("#stat-basic"), lg: read("#stat-large") };
        });
        expect(sizes.sm.font).toBeLessThan(sizes.md.font);
        expect(sizes.lg.font).toBeGreaterThan(sizes.md.font);
        expect(sizes.sm.gap).toBeLessThan(sizes.md.gap);
        expect(sizes.lg.gap).toBeGreaterThan(sizes.md.gap);
      });

      test("tabular figures and wrapping keep long values inside a 360px viewport", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const info = await page.locator("#stat-long").evaluate((el) => {
          const value = el.querySelector<HTMLElement>(".ui-stat-value")!;
          const hint = el.querySelector<HTMLElement>(".ui-stat-hint")!;
          return {
            numeric: getComputedStyle(value).fontVariantNumeric,
            wrap: getComputedStyle(value).overflowWrap,
            statRight: el.getBoundingClientRect().right,
            valueRight: value.getBoundingClientRect().right,
            hintRight: hint.getBoundingClientRect().right,
            clientWidth: document.documentElement.clientWidth,
          };
        });
        expect(info.numeric).toContain("lining-nums");
        expect(info.numeric).toContain("tabular-nums");
        expect(info.wrap).toBe("anywhere");
        expect(info.valueRight).toBeLessThanOrEqual(info.statRight + 0.5);
        expect(info.hintRight).toBeLessThanOrEqual(info.statRight + 0.5);
        /* Other playground sections (notably wide tables) may intentionally
           scroll; the stat itself must not contribute to overflow. */
        expect(info.statRight).toBeLessThanOrEqual(info.clientWidth + 1);
      });

      test("RTL uses logical start alignment and the parts introduce no motion", async ({ page }) => {
        const info = await page.locator("#stat-rtl").evaluate((el) => {
          const label = el.querySelector<HTMLElement>(".ui-stat-label")!;
          const value = el.querySelector<HTMLElement>(".ui-stat-value")!;
          const er = el.getBoundingClientRect();
          const lr = label.getBoundingClientRect();
          return {
            direction: getComputedStyle(el).direction,
            labelAlign: getComputedStyle(label).textAlign,
            endDelta: Math.abs(er.right - lr.right),
            duration: getComputedStyle(el).transitionDuration,
            valueAnimation: getComputedStyle(value).animationName,
          };
        });
        expect(info.direction).toBe("rtl");
        expect(["start", "right"]).toContain(info.labelAlign);
        expect(info.endDelta).toBeLessThanOrEqual(1);
        expect(info.duration).toBe("0s");
        expect(info.valueAnimation).toBe("none");
      });
    });
  }
}
