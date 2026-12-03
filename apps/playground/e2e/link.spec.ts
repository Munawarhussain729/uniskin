import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

const INTENT_LINKS = [
  ["neutral", "#link-prose .ui-link:not(.ui-primary):not(.ui-secondary):not(.ui-success):not(.ui-warning):not(.ui-danger)"],
  ["primary", "#link-prose .ui-link.ui-primary"],
  ["secondary", "#link-prose .ui-link.ui-secondary"],
  ["success", "#link-prose .ui-link.ui-success"],
  ["warning", "#link-prose .ui-link.ui-warning"],
  ["danger", "#link-prose .ui-link.ui-danger"],
] as const;

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("links keep a visible underline at rest and on hover", async ({ page }) => {
        const first = page.locator("#link-prose .ui-link").first();
        const rest = await first.evaluate((el) => ({
          line: getComputedStyle(el).textDecorationLine,
          thickness: getComputedStyle(el).textDecorationThickness,
          offset: getComputedStyle(el).textUnderlineOffset,
        }));
        expect(rest.line).toContain("underline");
        expect(parseFloat(rest.thickness)).toBeGreaterThan(0);
        expect(parseFloat(rest.offset)).toBeGreaterThan(0);

        await first.hover();
        const hover = await first.evaluate((el) => ({
          line: getComputedStyle(el).textDecorationLine,
          thickness: parseFloat(getComputedStyle(el).textDecorationThickness),
        }));
        expect(hover.line).toContain("underline");
        expect(hover.thickness).toBeGreaterThanOrEqual(parseFloat(rest.thickness));
      });

      test("link text reaches 4.5:1 in prose", async ({ page }) => {
        const bad: string[] = [];
        for (const [name, selector] of INTENT_LINKS) {
          const info = await page.locator(selector).first().evaluate(inspectElement);
          if ((info.textRatio ?? 0) < 4.5)
            bad.push(`${name}: ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
        }
        expect(bad).toEqual([]);
      });

      test("medium inherits prose size while sm and lg step away from it", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const prose = document.querySelector<HTMLElement>("#link-demo > p:nth-of-type(2)")!;
          const medium = document.querySelector<HTMLElement>("#link-inherit")!;
          const at = (cls: string) =>
            parseFloat(getComputedStyle(document.querySelector<HTMLElement>(`.ui-link.${cls}`)!).fontSize);
          return {
            prose: parseFloat(getComputedStyle(prose).fontSize),
            medium: parseFloat(getComputedStyle(medium).fontSize),
            sm: at("ui-sm"),
            lg: at("ui-lg"),
          };
        });
        expect(sizes.medium).toBeCloseTo(sizes.prose, 1);
        expect(sizes.sm).toBeLessThan(sizes.medium);
        expect(sizes.lg).toBeGreaterThan(sizes.medium);
      });

      test("current and active links use weight and underline thickness, not colour alone", async ({ page }) => {
        const rows = await page.evaluate(() => {
          const plain = document.querySelector<HTMLElement>("#link-prose .ui-link.ui-primary")!;
          const read = (el: HTMLElement) => ({
            weight: parseFloat(getComputedStyle(el).fontWeight),
            thickness: parseFloat(getComputedStyle(el).textDecorationThickness),
          });
          return {
            plain: read(plain),
            active: read(document.querySelector<HTMLElement>(".ui-link.ui-active")!),
            current: read(document.querySelector<HTMLElement>('.ui-link[aria-current="page"]')!),
          };
        });
        for (const key of ["active", "current"] as const) {
          expect(rows[key].weight, key).toBeGreaterThan(rows.plain.weight);
          expect(rows[key].thickness, key).toBeGreaterThan(rows.plain.thickness);
        }
      });

      test("the disabled link is inert and announced, and RTL keeps the underline", async ({ page }) => {
        const disabled = page.locator(".ui-link.ui-disabled");
        await expect(disabled).toHaveAttribute("aria-disabled", "true");
        await expect(disabled).not.toHaveAttribute("href", /./);
        await expect(disabled).not.toBeFocused();

        const rtl = await page.locator('[dir="rtl"] .ui-link').evaluate((el) => ({
          direction: getComputedStyle(el).direction,
          line: getComputedStyle(el).textDecorationLine,
        }));
        expect(rtl.direction).toBe("rtl");
        expect(rtl.line).toContain("underline");
      });

      test("forced colours keep the underline affordance", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        const line = await page.locator("#link-prose .ui-link").first().evaluate(
          (el) => getComputedStyle(el).textDecorationLine,
        );
        expect(line).toContain("underline");
      });
    });
  }
}
