import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) => a.x + a.width - b.x;

function radii(el: Element) {
  const cs = getComputedStyle(el);
  return {
    tl: parseFloat(cs.borderTopLeftRadius),
    tr: parseFloat(cs.borderTopRightRadius),
    br: parseFloat(cs.borderBottomRightRadius),
    bl: parseFloat(cs.borderBottomLeftRadius),
  };
}

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
        await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
      });

      test("keeps semantics, names and state on the control rather than the wrapper", async ({ page }) => {
        await expect(page.locator("#ig-url")).toHaveAccessibleName("Website");
        await expect(page.locator("#ig-url")).toHaveAttribute("aria-describedby", "ig-url-prefix");
        await expect(page.locator("#ig-invalid-input")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#ig-invalid-input")).toHaveAttribute(
          "aria-describedby",
          "ig-invalid-addon ig-invalid-error",
        );
        await expect(page.locator("#ig-search-button")).toHaveAccessibleName("Search");
        await expect(page.locator("#ig-disabled input")).toBeDisabled();
        await expect(page.locator("#ig-disabled button")).toBeDisabled();
        const groupClasses = await page.locator("#ig-prefix").getAttribute("class");
        expect(groupClasses?.split(/\s+/)).toEqual(["ui-input-group"]);
        const addonClasses = await page.locator("#ig-url-prefix").getAttribute("class");
        expect(addonClasses?.split(/\s+/)).toEqual(["ui-input-addon"]);
      });

      test("collapses horizontal seams and keeps only logical outer radii", async ({ page }) => {
        const first = page.locator("#ig-price-currency");
        const middle = page.locator("#ig-price");
        const last = page.locator("#ig-price-precision");
        const a = (await first.boundingBox())!;
        const b = (await middle.boundingBox())!;
        const c = (await last.boundingBox())!;
        expect(Math.abs(overlap(a, b) - 1)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(overlap(b, c) - 1)).toBeLessThanOrEqual(1.5);

        const ra = await first.evaluate(radii);
        const rb = await middle.evaluate(radii);
        const rc = await last.evaluate(radii);
        expect(ra.tl).toBeGreaterThan(0);
        expect(ra.bl).toBeGreaterThan(0);
        expect(ra.tr).toBe(0);
        expect(ra.br).toBe(0);
        for (const r of [rb.tl, rb.tr, rb.br, rb.bl]) expect(r).toBe(0);
        expect(rc.tr).toBeGreaterThan(0);
        expect(rc.br).toBeGreaterThan(0);
        expect(rc.tl).toBe(0);
        expect(rc.bl).toBe(0);

        const input = page.locator("#ig-button input");
        const button = page.locator("#ig-search-button");
        const ib = (await input.boundingBox())!;
        const bb = (await button.boundingBox())!;
        expect(Math.abs(overlap(ib, bb) - 1)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(ib.height - bb.height)).toBeLessThanOrEqual(2);
      });

      test("static addons keep readable text and a visible boundary", async ({ page }) => {
        const bad: string[] = [];
        for (const id of ["ig-url-prefix", "ig-weight-unit", "ig-price-currency", "ig-price-precision", "ig-small-addon", "ig-large-addon"]) {
          const info = await page.locator(`#${id}`).evaluate(inspectElement);
          const border = await page.locator(`#${id}`).evaluate((el) => ({
            width: parseFloat(getComputedStyle(el).borderTopWidth),
            color: getComputedStyle(el).borderTopColor,
          }));
          if ((info.textRatio ?? 0) < 4.5)
            bad.push(`${id} text ${info.textRatio?.toFixed(2) ?? "?"}:1 on ${info.elementBg}`);
          if (!(border.width >= 1) || border.color === "rgba(0, 0, 0, 0)")
            bad.push(`${id} has no visible border (${border.width}px ${border.color})`);
        }
        expect(bad).toEqual([]);
      });

      test("sizes step the control, addon and joined button together", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const read = (group: string) => {
            const g = document.querySelector(group)!;
            const input = g.querySelector(".ui-input")!;
            const addon = g.querySelector(".ui-input-addon")!;
            const button = g.querySelector(".ui-button");
            return {
              input: input.getBoundingClientRect().height,
              addon: addon.getBoundingClientRect().height,
              button: button?.getBoundingClientRect().height ?? 0,
              fs: parseFloat(getComputedStyle(addon).fontSize),
            };
          };
          return { sm: read("#ig-small"), lg: read("#ig-large") };
        });
        expect(sizes.sm.input).toBeLessThan(sizes.lg.input);
        expect(sizes.sm.fs).toBeLessThan(sizes.lg.fs);
        expect(Math.abs(sizes.sm.input - sizes.sm.addon)).toBeLessThanOrEqual(2);
        expect(Math.abs(sizes.sm.input - sizes.sm.button)).toBeLessThanOrEqual(2);
        expect(Math.abs(sizes.lg.input - sizes.lg.addon)).toBeLessThanOrEqual(2);
        expect(Math.abs(sizes.lg.input - sizes.lg.button)).toBeLessThanOrEqual(2);
      });

      test("focus rises above the join with a visible ring; invalid propagates to addons", async ({ page }) => {
        const input = page.locator("#ig-url");
        await input.focus();
        const focused = await input.evaluate((el) => ({
          z: parseInt(getComputedStyle(el).zIndex || "0", 10),
          visible: el.matches(":focus-visible"),
        }));
        expect(focused).toEqual({ z: 2, visible: true });
        const ring = await input.evaluate(inspectElement);
        expect(ring.ring.kind).not.toBe("none");
        expect(ring.ringRatio ?? 0).toBeGreaterThanOrEqual(3);

        const normal = await page.locator("#ig-url-prefix").evaluate((el) => getComputedStyle(el).borderTopColor);
        const invalid = await page.locator("#ig-invalid-addon").evaluate((el) => getComputedStyle(el).borderTopColor);
        expect(invalid).not.toBe(normal);
      });

      test("long addons do not create horizontal overflow at 360px", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const long = page.locator("#ig-long");
        const fit = await long.evaluate((el) => ({
          client: el.clientWidth,
          scroll: el.scrollWidth,
          width: el.getBoundingClientRect().width,
          container: el.parentElement?.clientWidth ?? 0,
        }));
        expect(fit.scroll).toBeLessThanOrEqual(fit.client + 1);
        expect(fit.width).toBeLessThanOrEqual(fit.container + 1);
      });

      test("select chevrons keep inline-end room inside a suffix group", async ({ page }) => {
        const padding = await page.locator("#ig-select select").evaluate((el) => ({
          right: parseFloat(getComputedStyle(el).paddingRight),
          inlineEnd: parseFloat(getComputedStyle(el).paddingInlineEnd),
        }));
        expect(padding.right).toBeGreaterThanOrEqual(28);
        expect(padding.inlineEnd).toBeGreaterThanOrEqual(28);
      });

      test("RTL reverses the visual order and logical outer radii", async ({ page }) => {
        const addon = page.locator("#ig-rtl-addon");
        const input = page.locator("#ig-rtl input");
        const button = page.locator("#ig-rtl-button");
        const a = (await addon.boundingBox())!;
        const i = (await input.boundingBox())!;
        const b = (await button.boundingBox())!;
        expect(a.x).toBeGreaterThan(i.x);
        expect(i.x).toBeGreaterThan(b.x);
        expect(Math.abs(i.x + i.width - a.x - 1)).toBeLessThanOrEqual(1.5);

        const ra = await addon.evaluate(radii);
        const rb = await button.evaluate(radii);
        expect(ra.tr).toBeGreaterThan(0);
        expect(ra.br).toBeGreaterThan(0);
        expect(ra.tl).toBe(0);
        expect(rb.tl).toBeGreaterThan(0);
        expect(rb.bl).toBeGreaterThan(0);
        expect(rb.tr).toBe(0);
      });
    });
  }
}

for (const adapter of ADAPTERS) {
  test(`${adapter}: input groups introduce no motion of their own`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPlayground(page, adapter, "light");
    const motion = await page.locator("#ig-prefix").evaluate((el) => ({
      animation: getComputedStyle(el).animationName,
      duration: getComputedStyle(el).transitionDuration,
      addonAnimation: getComputedStyle(el.querySelector(".ui-input-addon")!).animationName,
      addonDuration: getComputedStyle(el.querySelector(".ui-input-addon")!).transitionDuration,
    }));
    expect(motion.animation).toBe("none");
    expect(motion.duration).toBe("0s");
    expect(motion.addonAnimation).toBe("none");
    expect(motion.addonDuration).toBe("0s");
  });
}
