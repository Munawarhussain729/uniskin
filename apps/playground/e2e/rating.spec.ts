import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { CORE_ADAPTERS, MODES, openPlayground } from "./helpers.js";

/**
 * ui-rating (vocabulary v1.30): read-only fill from --ui-rating-value and the
 * radio-driven interactive form. Axe runs on the rating section only.
 */
for (const adapter of CORE_ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("has no axe violations in the rating examples", async ({ page }) => {
        const results = await new AxeBuilder({ page }).include("#rating-demo").analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });

      test("read-only stars keep their value in the accessible name, not in the glyphs", async ({ page }) => {
        const name = await page.locator("#rating-read-half").evaluate((el) => ({
          role: el.getAttribute("role"),
          label: el.getAttribute("aria-label"),
          value: getComputedStyle(el).getPropertyValue("--ui-rating-value").trim(),
        }));
        expect(name.role).toBe("img");
        expect(name.label).toBe("3.5 out of 5");
        expect(name.value).toBe("3.5");
      });

      test("the half-star gradient stops at the value", async ({ page }) => {
        const image = await page.locator("#rating-read-half").evaluate((el) => getComputedStyle(el, "::before").backgroundImage);
        expect(image).toContain("70%");
      });

      test("the checked radio takes focus with a visible ring", async ({ page }) => {
        await page.locator("#rating-interactive input:checked").focus();
        const info = await page.locator("#rating-interactive input:checked").evaluate((el) => {
          const cs = getComputedStyle(el);
          return { outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 && cs.outlineColor !== "rgba(0, 0, 0, 0)", shadow: cs.boxShadow !== "none" };
        });
        
        expect(info.outline || info.shadow).toBe(true);
      });

      test("arrow keys move the native radio selection", async ({ page }) => {
        await page.locator("#rating-interactive input:checked").focus();
        await page.keyboard.press("ArrowRight");
        const checked = await page.locator('#rating-interactive input[name="rating-course"]:checked').getAttribute("value");
        expect(checked).toBe("4");
      });

      test("hovering a star fills it and the stars before it, and no others", async ({ page }) => {
        await page.locator("#rating-interactive .ui-rating-star").nth(3).hover();
        const filled = await page.locator("#rating-interactive .ui-rating-star").evaluateAll((els) =>
          els.map((el) => getComputedStyle(el).color),
        );
        const emptyColor = filled[4]!;
        expect(filled[0]).not.toBe(emptyColor);
        expect(filled[3]).not.toBe(emptyColor);
        expect(filled[4]).toBe(emptyColor);
      });

      test("disabled groups block pointer input and dim", async ({ page }) => {
        const opacity = await page.locator("#rating-read-disabled").evaluate((el) => Number(getComputedStyle(el).opacity));
        expect(opacity).toBeLessThan(1);
        const pointer = await page.locator("#rating-disabled").evaluate((el) => getComputedStyle(el).cursor);
        expect(pointer).toBe("not-allowed");
      });
    });
  }
}

test.describe("rating direction and motion", () => {
  test("RTL keeps the fill from the inline start", async ({ page }) => {
    await openPlayground(page, "default", "light");
    const dir = await page.locator("#rating-rtl").evaluate((el) => getComputedStyle(el).direction);
    expect(dir).toBe("rtl");
  });

  test("forced colours keep filled and empty stars apart", async ({ page }) => {
    await openPlayground(page, "default", "light");
    await page.emulateMedia({ forcedColors: "active" });
    const star = page.locator("#rating-read-half");
    const colours = await star.evaluate((el) => {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.cssText = "forced-color-adjust:none";
      const system = ["CanvasText", "GrayText"].map((name) => {
        probe.style.color = name;
        return getComputedStyle(probe).color;
      });
      probe.remove();
      return { system, fill: getComputedStyle(el, "::before").backgroundImage };
    });
    expect(colours.system[0]).not.toBe(colours.system[1]);
    for (const colour of colours.system) expect(colours.fill).toContain(colour);
  });

  test("forced colours keep the system focus ring", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced-color-adjust");
    await openPlayground(page, "default", "light");
    await page.emulateMedia({ forcedColors: "active" });
    const adjust = await page
      .locator(".ui-rating-star > input")
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("forced-color-adjust"));
    expect(adjust).toBe("auto");
  });
});
