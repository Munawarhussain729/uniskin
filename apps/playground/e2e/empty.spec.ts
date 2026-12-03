import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("is centred neutral content without card chrome, alert semantics or live behaviour", async ({ page }) => {
        const empty = page.locator("#empty-basic");
        await expect(empty).not.toHaveAttribute("role", /./);
        await expect(empty).not.toHaveAttribute("aria-live", /./);
        await expect(empty.locator(".ui-empty-title")).toHaveText("No projects yet");
        await expect(empty.locator(".ui-empty-description")).toContainText("Create a project");

        const box = await empty.evaluate((el) => {
          const cs = getComputedStyle(el);
          return {
            display: cs.display,
            direction: cs.flexDirection,
            align: cs.alignItems,
            justify: cs.justifyContent,
            border: parseFloat(cs.borderTopWidth),
            background: cs.backgroundColor,
            textAlign: cs.textAlign,
            padding: parseFloat(cs.paddingTop),
          };
        });
        expect(box.display).toBe("flex");
        expect(box.direction).toBe("column");
        expect(box.align).toBe("center");
        expect(box.justify).toBe("center");
        expect(box.border).toBe(0);
        expect(box.background).toBe("rgba(0, 0, 0, 0)");
        expect(box.textAlign).toBe("center");
        expect(box.padding).toBeGreaterThan(0);
      });

      test("title and description text reach 4.5:1", async ({ page }) => {
        const bad: string[] = [];
        for (const selector of [".ui-empty-title", ".ui-empty-description"]) {
          const parts = page.locator(`#empty-demo ${selector}`);
          for (let i = 0; i < (await parts.count()); i++) {
            const info = await parts.nth(i).evaluate(inspectElement);
            if ((info.textRatio ?? 0) < 4.5)
              bad.push(`${selector}[${i}]: ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
          }
        }
        expect(bad).toEqual([]);
      });

      test("medium, small and large step padding, title scale and spacing", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const read = (id: string) => {
            const el = document.querySelector<HTMLElement>(id)!;
            const title = el.querySelector<HTMLElement>(".ui-empty-title")!;
            const cs = getComputedStyle(el);
            return {
              font: parseFloat(getComputedStyle(title).fontSize),
              gap: parseFloat(cs.rowGap),
              padding: parseFloat(cs.paddingTop),
            };
          };
          return { sm: read("#empty-small"), md: read("#empty-basic"), lg: read("#empty-large") };
        });
        expect(sizes.sm.font).toBeLessThan(sizes.md.font);
        expect(sizes.lg.font).toBeGreaterThan(sizes.md.font);
        expect(sizes.sm.padding).toBeLessThan(sizes.md.padding);
        expect(sizes.lg.padding).toBeGreaterThan(sizes.md.padding);
        expect(sizes.sm.gap).toBeLessThanOrEqual(sizes.md.gap);
        expect(sizes.lg.gap).toBeGreaterThanOrEqual(sizes.md.gap);
      });

      test("long explanatory content wraps inside a 360px viewport without overflow", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const info = await page.locator("#empty-large").evaluate((el) => {
          const desc = el.querySelector<HTMLElement>(".ui-empty-description")!;
          const er = el.getBoundingClientRect();
          const dr = desc.getBoundingClientRect();
          return {
            wrap: getComputedStyle(desc).overflowWrap,
            leftDelta: dr.left - er.left,
            rightDelta: er.right - dr.right,
            emptyRight: er.right,
            clientWidth: document.documentElement.clientWidth,
          };
        });
        expect(info.wrap).toBe("anywhere");
        expect(info.leftDelta).toBeGreaterThanOrEqual(-0.5);
        expect(info.rightDelta).toBeGreaterThanOrEqual(-0.5);
        expect(info.emptyRight).toBeLessThanOrEqual(info.clientWidth + 1);
      });

      test("actions wrap, stay centred and remain native keyboard controls", async ({ page }) => {
        const actions = page.locator("#empty-actions");
        const layout = await actions.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { display: cs.display, wrap: cs.flexWrap, justify: cs.justifyContent };
        });
        expect(layout).toEqual({ display: "flex", wrap: "wrap", justify: "center" });
        await page.locator("#empty-action-link").focus();
        await expect(page.locator("#empty-action-link")).toBeFocused();
        await page.locator("#empty-action-button").focus();
        await expect(page.locator("#empty-action-button")).toBeFocused();
      });

      test("RTL remains centred and the component introduces no motion", async ({ page }) => {
        const info = await page.locator("#empty-rtl").evaluate((el) => {
          const title = el.querySelector<HTMLElement>(".ui-empty-title")!;
          const er = el.getBoundingClientRect();
          const tr = title.getBoundingClientRect();
          return {
            direction: getComputedStyle(el).direction,
            titleAlign: getComputedStyle(title).textAlign,
            centreDelta: Math.abs((er.left + er.right) / 2 - (tr.left + tr.right) / 2),
            duration: getComputedStyle(el).transitionDuration,
            animation: getComputedStyle(title).animationName,
          };
        });
        expect(info.direction).toBe("rtl");
        expect(info.titleAlign).toBe("center");
        expect(info.centreDelta).toBeLessThanOrEqual(1);
        expect(info.duration).toBe("0s");
        expect(info.animation).toBe("none");
      });

      test("composition in ui-card keeps the empty state itself chromeless", async ({ page }) => {
        const info = await page.locator("#empty-composed").evaluate((el) => {
          const card = el.closest(".ui-card")!;
          const ecs = getComputedStyle(el);
          const ccs = getComputedStyle(card);
          return {
            emptyBorder: parseFloat(ecs.borderTopWidth),
            emptyBackground: ecs.backgroundColor,
            cardBorder: parseFloat(ccs.borderTopWidth),
          };
        });
        expect(info.emptyBorder).toBe(0);
        expect(info.emptyBackground).toBe("rgba(0, 0, 0, 0)");
        expect(info.cardBorder).toBeGreaterThan(0);
      });
    });
  }
}
