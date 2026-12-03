import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

function rowMetrics(el: Element) {
  const cs = getComputedStyle(el);
  return {
    display: cs.display,
    width: el.getBoundingClientRect().width,
    height: el.getBoundingClientRect().height,
    fs: parseFloat(cs.fontSize),
    weight: parseFloat(cs.fontWeight),
    bg: cs.backgroundColor,
    overflowX: cs.overflowX,
    overflowY: cs.overflowY,
    blw: parseFloat(cs.borderLeftWidth),
    brw: parseFloat(cs.borderRightWidth),
    bisw: parseFloat(cs.borderInlineStartWidth),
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

      test("keeps native list, link and button semantics without menu or listbox behaviour", async ({ page }) => {
        await expect(page.locator("#list-basic")).toHaveJSProperty("tagName", "UL");
        await expect(page.locator("#list-intents")).toHaveJSProperty("tagName", "OL");
        await expect(page.locator("#list-static")).toHaveJSProperty("tagName", "LI");
        await expect(page.locator("#list-link")).toHaveAccessibleName("Settings");
        await expect(page.locator("#list-action")).toHaveAccessibleName("Rebuild index");
        await expect(page.locator("#list-current")).toHaveAttribute("aria-current", "page");
        await expect(page.locator("#list-active")).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("#list-disabled-link")).toHaveAttribute("aria-disabled", "true");
        await expect(page.locator("#list-disabled-link")).not.toHaveAttribute("href", /./);

        const roles = await page.locator("#list-demo").evaluate((root) => ({
          listbox: root.querySelectorAll('[role="listbox"], [role="option"], [role="menu"], [role="menuitem"]').length,
          tabIndexedRows: root.querySelectorAll('.ui-list-item[tabindex]').length,
        }));
        expect(roles).toEqual({ listbox: 0, tabIndexedRows: 0 });
      });

      test("rows fill the list, separators are single logical borders, and focus is not clipped", async ({ page }) => {
        const first = await page
          .locator("#list-basic > li:first-child .ui-list-item, #list-basic > li.ui-list-item:first-child")
          .evaluate(rowMetrics);
        const last = await page
          .locator("#list-basic > li:last-child .ui-list-item, #list-basic > li.ui-list-item:last-child")
          .evaluate(rowMetrics);
        const geometry = await page.evaluate(() => {
          const list = document.querySelector<HTMLElement>("#list-basic")!;
          const li = list.querySelectorAll<HTMLElement>(":scope > li")[1]!;
          const row = li.querySelector<HTMLElement>(".ui-list-item")!;
          const sep = getComputedStyle(list.querySelectorAll<HTMLElement>(":scope > li")[1]!);
          const cs = getComputedStyle(list);
          return {
            listWidth: list.getBoundingClientRect().width,
            liWidth: li.getBoundingClientRect().width,
            rowWidth: row.getBoundingClientRect().width,
            liX: li.getBoundingClientRect().x,
            rowX: row.getBoundingClientRect().x,
            liPad: [sep.paddingTop, sep.paddingRight, sep.paddingBottom, sep.paddingLeft].map(parseFloat),
            sepWidth: parseFloat(sep.borderBlockStartWidth),
            sepColor: sep.borderBlockStartColor,
            overflowX: cs.overflowX,
            overflowY: cs.overflowY,
          };
        });
        expect(Math.abs(geometry.liWidth - geometry.rowWidth)).toBeLessThanOrEqual(1);
        expect(Math.abs(geometry.liX - geometry.rowX)).toBeLessThanOrEqual(1);
        expect(Math.max(...geometry.liPad)).toBe(0);
        expect(geometry.sepWidth).toBe(1);
        expect(geometry.sepColor).not.toBe("rgba(0, 0, 0, 0)");
        expect(geometry.overflowX).toBe("visible");
        expect(geometry.overflowY).toBe("visible");
        expect(first.tl).toBeGreaterThan(0);
        expect(first.tr).toBeGreaterThan(0);
        expect(last.bl).toBeGreaterThan(0);
        expect(last.br).toBeGreaterThan(0);
      });

      test("interactive rows keep readable text, a tinted hover and a visible focus ring", async ({ page }) => {
        const row = page.locator("#list-link");
        const before = await row.evaluate((el) => getComputedStyle(el).backgroundColor);
        await row.hover();
        const hovered = await row.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(hovered).not.toBe(before);
        const hoverInfo = await row.evaluate(inspectElement);
        expect(hoverInfo.textRatio ?? 0).toBeGreaterThanOrEqual(4.5);

        await row.focus();
        await expect(row).toBeFocused();
        const focusInfo = await row.evaluate(inspectElement);
        expect(focusInfo.ring.kind).not.toBe("none");
        expect(focusInfo.ringRatio ?? 0).toBeGreaterThanOrEqual(3);

        const bad: string[] = [];
        for (const id of ["list-static", "list-action", "list-primary", "list-secondary", "list-success", "list-warning", "list-danger-soft", "list-danger"]) {
          const info = await page.locator(`#${id}`).evaluate(inspectElement);
          if ((info.textRatio ?? 0) < 4.5)
            bad.push(`${id} ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
        }
        expect(bad).toEqual([]);

        const softRow = page.locator("#list-primary");
        const softListBg = await page.locator("#list-intents").evaluate((el) => getComputedStyle(el).backgroundColor);
        await softRow.hover();
        const softHover = await softRow.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(softHover).not.toBe(softListBg);
        const softHoverInfo = await softRow.evaluate(inspectElement);
        expect(softHoverInfo.textRatio ?? 0).toBeGreaterThanOrEqual(4.5);
      });

      test("active and aria-current rows use weight and a logical inset marker, not colour alone", async ({ page }) => {
        const rows = {
          normal: await page.locator("#list-action").evaluate(rowMetrics),
          active: await page.locator("#list-active").evaluate(rowMetrics),
          current: await page.locator("#list-current").evaluate(rowMetrics),
        };
        for (const key of ["active", "current"] as const) {
          expect(rows[key].bisw, key).toBeGreaterThanOrEqual(2);
          expect(rows[key].weight, key).toBeGreaterThan(rows.normal.weight);
          expect(rows[key].bg, key).not.toBe(rows.normal.bg);
        }
        expect(rows.current.blw).toBeGreaterThanOrEqual(2);
        expect(rows.current.brw).toBe(0);

        const intentActive = page.locator("#list-primary");
        await intentActive.evaluate((el) => el.classList.add("ui-active"));
        const intentInfo = await intentActive.evaluate(inspectElement);
        expect(intentInfo.textRatio ?? 0).toBeGreaterThanOrEqual(4.5);
      });

      test("list sizes step row density and medium rows remain comfortable hit targets", async ({ page }) => {
        const sizes = {
          medium: await page.locator("#list-action").evaluate(rowMetrics),
          small: await page.locator("#list-small .ui-list-item").first().evaluate(rowMetrics),
          large: await page.locator("#list-large .ui-list-item").first().evaluate(rowMetrics),
        };
        expect(sizes.small.fs).toBeLessThan(sizes.medium.fs);
        expect(sizes.large.fs).toBeGreaterThan(sizes.medium.fs);
        expect(sizes.small.height).toBeLessThan(sizes.medium.height);
        expect(sizes.large.height).toBeGreaterThan(sizes.medium.height);
        expect(sizes.medium.height).toBeGreaterThanOrEqual(32);
      });

      test("long rows wrap inside a 360px viewport without horizontal overflow", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const fit = await page.locator("#list-demo").evaluate((el) => ({
          client: el.clientWidth,
          scroll: el.scrollWidth,
          width: el.getBoundingClientRect().width,
          viewport: document.documentElement.clientWidth,
        }));
        expect(fit.width).toBeLessThanOrEqual(fit.viewport + 1);
        expect(fit.scroll).toBeLessThanOrEqual(fit.client + 1);
      });

      test("RTL puts the current-row marker on the inline-start side", async ({ page }) => {
        const rtl = await page.locator("#list-rtl-current").evaluate((el) => ({
          direction: getComputedStyle(el).direction,
          left: parseFloat(getComputedStyle(el).borderLeftWidth),
          right: parseFloat(getComputedStyle(el).borderRightWidth),
          inlineStart: parseFloat(getComputedStyle(el).borderInlineStartWidth),
        }));
        expect(rtl.direction).toBe("rtl");
        expect(rtl.inlineStart).toBeGreaterThanOrEqual(2);
        expect(rtl.right).toBeGreaterThanOrEqual(2);
        expect(rtl.left).toBe(0);
      });
    });
  }
}

for (const adapter of ADAPTERS) {
  test(`${adapter}: list rows introduce no motion under reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPlayground(page, adapter, "light");
    const motion = await page.locator("#list-action").evaluate((el) => ({
      animation: getComputedStyle(el).animationName,
      duration: getComputedStyle(el).transitionDuration,
    }));
    expect(motion.animation).toBe("none");
    expect(motion.duration).toBe("0s");
  });
}
