import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

/** Contrast of the generated current-link line against the bar/page behind it. */
function lineContrast(el: Element) {
  const doc = el.ownerDocument;
  const parse = (css: string, over?: [number, number, number]) => {
    const canvas = doc.createElement("canvas");
    canvas.width = canvas.height = 2;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    if (over) {
      ctx.fillStyle = `rgb(${over[0]},${over[1]},${over[2]})`;
      ctx.fillRect(0, 0, 2, 2);
    }
    ctx.fillStyle = "#010203";
    const sentinel = ctx.fillStyle;
    ctx.fillStyle = css;
    if (ctx.fillStyle === sentinel) return null;
    ctx.fillRect(0, 0, 2, 2);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3]] as [number, number, number, number];
  };
  const lum = (rgb: readonly number[]) => {
    const f = (v: number) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const contrast = (a: readonly number[], b: readonly number[]) =>
    (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

  let backdropCss = getComputedStyle(doc.body).backgroundColor;
  for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    const rgba = parse(c);
    if (rgba && rgba[3] > 0) {
      backdropCss = c;
      break;
    }
  }
  const backdrop = parse(backdropCss);
  const lineCss = getComputedStyle(el, "::after").backgroundColor;
  if (!backdrop) return null;
  const line = parse(lineCss, [backdrop[0], backdrop[1], backdrop[2]]);
  return line ? contrast(line, backdrop) : null;
}

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("keeps native navigation semantics and lays out brand, wrapping links and end actions", async ({ page }) => {
        const nav = page.locator("#navbar-basic");
        expect(await nav.evaluate((el) => el.tagName)).toBe("NAV");
        await expect(nav).not.toHaveAttribute("role", /./);
        await expect(nav).toHaveAttribute("aria-label", "Main example");
        await expect(page.locator('#navbar-basic-nav [aria-current="page"]')).toHaveCount(1);

        const layout = await page.locator("#navbar-basic-inner").evaluate((el) => {
          const cs = getComputedStyle(el);
          return { display: cs.display, wrap: cs.flexWrap, maxWidth: parseFloat(cs.maxWidth), marginInline: cs.marginInline };
        });
        expect(layout.display).toBe("flex");
        expect(layout.wrap).toBe("wrap");
        expect(layout.maxWidth).toBeGreaterThan(600);

        const bar = await nav.evaluate((el) => ({
          border: parseFloat(getComputedStyle(el).borderBottomWidth),
          width: el.getBoundingClientRect().width,
          parentWidth: el.parentElement!.getBoundingClientRect().width,
        }));
        expect(bar.border).toBe(1);
        expect(Math.abs(bar.width - bar.parentWidth)).toBeLessThanOrEqual(1);

        const actionMargin = await page.locator("#navbar-actions").evaluate((el) => parseFloat(getComputedStyle(el).marginInlineStart));
        expect(actionMargin).toBeGreaterThan(0);
      });

      test("current and ui-active links use weight plus a visible inset line, not colour alone", async ({ page }) => {
        const read = async (selector: string) =>
          page.locator(selector).evaluate((el) => {
            const after = getComputedStyle(el, "::after");
            return {
              weight: Number(getComputedStyle(el).fontWeight),
              content: after.content,
              height: parseFloat(after.height),
              line: after.backgroundColor,
              color: getComputedStyle(el).color,
            };
          });
        const current = await read("#navbar-aria-current");
        const active = await read("#navbar-ui-active");
        const plain = await read("#navbar-link");
        expect(current.weight).toBeGreaterThanOrEqual(600);
        expect(active.weight).toBeGreaterThanOrEqual(600);
        expect(plain.weight).toBeLessThan(600);
        expect(current.content).not.toBe("none");
        expect(active.content).not.toBe("none");
        expect(current.height).toBe(2);
        expect(active.height).toBe(2);
        expect(current.line).toBe(active.line);
        expect(current.line).not.toBe("rgba(0, 0, 0, 0)");

        const disabled = page.locator("#navbar-state-disabled");
        await expect(disabled).toHaveAttribute("aria-disabled", "true");
        expect(await disabled.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
      });

      test("sizes, ghost and soft styles change density and surface treatment", async ({ page }) => {
        const heights = await page.evaluate(() => {
          const read = (id: string) => parseFloat(getComputedStyle(document.querySelector(id)!).minHeight);
          return {
            sm: read("#navbar-secondary-soft .ui-navbar-inner"),
            md: read("#navbar-basic-inner"),
            lg: read("#navbar-success-ghost .ui-navbar-inner"),
          };
        });
        expect(heights.sm).toBeLessThan(heights.md);
        expect(heights.lg).toBeGreaterThan(heights.md);

        const surfaces = await page.evaluate(() => {
          const read = (id: string) => {
            const cs = getComputedStyle(document.querySelector(id)!);
            return { bg: cs.backgroundColor, border: cs.borderBottomColor };
          };
          return {
            solid: read("#navbar-basic"),
            soft: read("#navbar-secondary-soft"),
            ghost: read("#navbar-success-ghost"),
          };
        });
        expect(surfaces.soft.bg).not.toBe(surfaces.solid.bg);
        expect(surfaces.ghost.bg).toBe("rgba(0, 0, 0, 0)");
        expect(surfaces.ghost.border).toBe("rgba(0, 0, 0, 0)");
      });

      test("brand, links and current-line treatments meet contrast requirements", async ({ page }) => {
        const bad: string[] = [];
        const text = page.locator("#navbar-demo .ui-navbar-brand, #navbar-demo .ui-navbar-link:not(.ui-disabled)");
        for (let i = 0; i < (await text.count()); i++) {
          const info = await text.nth(i).evaluate(inspectElement);
          if ((info.textRatio ?? 0) < 4.5)
            bad.push(`text[${i}]: ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
        }
        const current = page.locator('#navbar-demo .ui-navbar-link[aria-current="page"], #navbar-demo .ui-navbar-link.ui-active');
        for (let i = 0; i < (await current.count()); i++) {
          const ratio = await current.nth(i).evaluate(lineContrast);
          if ((ratio ?? 0) < 3)
            bad.push(`current line[${i}]: ${ratio?.toFixed(2) ?? "?"}:1`);
        }
        expect(bad).toEqual([]);
      });

      test("links wrap at 360px without overflow, RTL actions move to the inline end and no motion is added", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const info = await page.evaluate(() => {
          const rect = (el: Element) => el.getBoundingClientRect();
          const rtlNav = document.querySelector("#navbar-rtl-warning")!;
          const rtlBrand = rtlNav.querySelector(".ui-navbar-brand")!;
          const rtlActions = rtlNav.querySelector(".ui-navbar-actions")!;
          const link = document.querySelector("#navbar-link")!;
          return {
            scrollWidth: document.querySelector("#navbar-basic")!.scrollWidth,
            clientWidth: document.querySelector("#navbar-basic")!.clientWidth,
            wrap: getComputedStyle(document.querySelector("#navbar-basic-nav")!).flexWrap,
            direction: getComputedStyle(rtlNav).direction,
            rtlBrandX: rect(rtlBrand).left + rect(rtlBrand).width / 2,
            rtlActionsX: rect(rtlActions).left + rect(rtlActions).width / 2,
            transitionDuration: getComputedStyle(link).transitionDuration,
            animation: getComputedStyle(link).animationName,
          };
        });
        expect(info.scrollWidth).toBeLessThanOrEqual(info.clientWidth + 1);
        expect(info.wrap).toBe("wrap");
        expect(info.direction).toBe("rtl");
        expect(info.rtlActionsX).toBeLessThan(info.rtlBrandX);
        expect(info.transitionDuration).toBe("0s");
        expect(info.animation).toBe("none");
      });

      test("the disclosure and drawer are truthful consumer compositions of existing components", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        await expect(page.locator("#navbar-basic-nav")).toBeHidden();
        const summary = page.locator("#navbar-disclosure > summary");
        await expect(summary).toBeVisible();
        await summary.click();
        const disclosureNav = page.locator('#navbar-disclosure nav[aria-label="Collapsed navigation"]');
        await expect(disclosureNav).toBeVisible();
        await expect(disclosureNav).not.toHaveAttribute("role", "menu");
        await expect(disclosureNav.locator('[aria-current="page"]')).toHaveCount(1);

        await page.locator("#navbar-drawer-open").click();
        const drawer = page.locator("#navbar-drawer");
        await expect(drawer).toHaveAttribute("open", "");
        await expect(page.locator('#navbar-drawer nav[aria-label="Drawer navigation"]')).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(drawer).not.toHaveAttribute("open", "");
      });
    });
  }
}
