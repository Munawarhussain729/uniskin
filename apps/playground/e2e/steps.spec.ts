import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

/** Self-contained browser colour parser/contrast helper for pseudo-elements. */
function pseudoContrast(el: Element, args: { pseudo: string; part: string }) {
  const { pseudo, part } = args;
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
  const pcs = getComputedStyle(el, pseudo);
  if (!backdrop) return null;
  if (part === "text") {
    const bg = parse(pcs.backgroundColor) ?? backdrop;
    const fg = parse(pcs.color, [bg[0], bg[1], bg[2]]);
    return fg ? contrast(fg, bg) : null;
  }
  const line = parse(pcs.backgroundColor, [backdrop[0], backdrop[1], backdrop[2]]);
  return line ? contrast(line, backdrop) : null;
}

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
      });

      test("keeps ordered-list semantics and exactly one current step", async ({ page }) => {
        const steps = page.locator("#steps-basic");
        await expect(steps).not.toHaveAttribute("role", /./);
        expect(await steps.evaluate((el) => el.tagName)).toBe("OL");
        expect(await steps.locator(":scope > li.ui-step").count()).toBe(3);
        await expect(page.locator('#steps-basic [aria-current="step"]')).toHaveCount(1);
        await expect(page.locator("#step-current")).toHaveAttribute("aria-current", "step");

        const info = await steps.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { display: cs.display, listStyle: cs.listStyleType, counter: cs.counterReset };
        });
        expect(info.display).toBe("flex");
        expect(info.listStyle).toBe("none");
        expect(info.counter).toContain("ui-step");
      });

      test("completed check uses empty generated alternative text and current/upcoming markers are distinct", async ({ page }) => {
        const info = await page.evaluate(() => {
          const read = (id: string) => {
            const el = document.querySelector(id)!;
            const before = getComputedStyle(el, "::before");
            return {
              content: before.content,
              bg: before.backgroundColor,
              color: before.color,
              border: before.borderTopColor,
              weight: getComputedStyle(el).fontWeight,
              shadow: before.boxShadow,
            };
          };
          return {
            completed: read("#step-completed"),
            current: read("#step-current"),
            upcoming: read("#step-upcoming"),
          };
        });
        expect(info.completed.content).toBe('"✓" / ""');
        expect(info.current.content).toBe("counter(ui-step)");
        expect(info.upcoming.content).toBe("counter(ui-step)");
        expect(info.completed.bg).not.toBe(info.upcoming.bg);
        expect(info.current.bg).not.toBe(info.upcoming.bg);
        expect(info.current.shadow).not.toBe("none");
        expect(Number(info.current.weight)).toBeGreaterThanOrEqual(600);
      });

      test("horizontal connectors align in LTR and RTL and vertical connectors are vertical", async ({ page }) => {
        const horizontal = await page.locator("#step-completed").evaluate((el) => {
          const after = getComputedStyle(el, "::after");
          return { height: after.height, width: after.width, top: after.top, direction: getComputedStyle(el).direction };
        });
        expect(parseFloat(horizontal.height)).toBe(2);
        expect(parseFloat(horizontal.width)).toBeGreaterThan(20);
        expect(parseFloat(horizontal.top)).toBeGreaterThan(0);

        const rtl = await page.locator("#steps-rtl > li:first-child").evaluate((el) => {
          const after = getComputedStyle(el, "::after");
          return { direction: getComputedStyle(el).direction, height: after.height, width: after.width, content: after.content };
        });
        expect(rtl.direction).toBe("rtl");
        expect(rtl.content).toBe('""');
        expect(parseFloat(rtl.height)).toBe(2);
        expect(parseFloat(rtl.width)).toBeGreaterThan(20);

        const vertical = await page.locator("#step-vertical-current").evaluate((el) => {
          const after = getComputedStyle(el, "::after");
          return { height: after.height, width: after.width, transform: after.transform };
        });
        expect(parseFloat(vertical.width)).toBe(2);
        expect(parseFloat(vertical.height)).toBeGreaterThan(10);
        expect(vertical.transform).toBe("none");
      });

      test("labels, marker text and connectors meet contrast requirements", async ({ page }) => {
        const bad: string[] = [];
        const labels = page.locator("#steps-demo .ui-step");
        for (let i = 0; i < (await labels.count()); i++) {
          const info = await labels.nth(i).evaluate(inspectElement);
          if ((info.textRatio ?? 0) < 4.5)
            bad.push(`label[${i}]: ${info.textRatio?.toFixed(2) ?? "?"}:1 (${info.descriptor})`);
        }

        const stateMarkers = page.locator('#steps-demo .ui-step[data-state="completed"], #steps-demo .ui-step[aria-current="step"], #step-upcoming');
        for (let i = 0; i < (await stateMarkers.count()); i++) {
          const marker = stateMarkers.nth(i);
          const ratio = await marker.evaluate(pseudoContrast, { pseudo: "::before", part: "text" });
          if ((ratio ?? 0) < 4.5)
            bad.push(`marker ${await marker.evaluate((el) => el.textContent?.trim().slice(0, 28) ?? String(i))}: ${ratio?.toFixed(2) ?? "?"}:1`);
        }
        const stateConnectors = page.locator('#steps-demo .ui-step[data-state="completed"], #step-current');
        for (let i = 0; i < (await stateConnectors.count()); i++) {
          const connector = stateConnectors.nth(i);
          const ratio = await connector.evaluate(pseudoContrast, { pseudo: "::after", part: "line" });
          if ((ratio ?? 0) < 3)
            bad.push(`connector ${await connector.evaluate((el) => el.textContent?.trim().slice(0, 28) ?? String(i))}: ${ratio?.toFixed(2) ?? "?"}:1`);
        }
        expect(bad).toEqual([]);
      });

      test("sizes step marker scale and spacing without changing step modifier coverage", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const read = (id: string) => {
            const ol = document.querySelector<HTMLElement>(id)!;
            const before = getComputedStyle(ol.querySelector("li")!, "::before");
            return { marker: parseFloat(before.width), gap: parseFloat(getComputedStyle(ol).columnGap), font: parseFloat(getComputedStyle(ol).fontSize) };
          };
          return { sm: read("#steps-small"), md: read("#steps-basic"), lg: read("#steps-large") };
        });
        expect(sizes.sm.marker).toBeLessThan(sizes.md.marker);
        expect(sizes.lg.marker).toBeGreaterThan(sizes.md.marker);
        expect(sizes.sm.font).toBeLessThan(sizes.md.font);
        expect(sizes.lg.font).toBeGreaterThan(sizes.md.font);
      });

      test("long vertical labels wrap without 360px overflow and steps introduce no motion", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 800 });
        const info = await page.locator("#step-vertical-long").evaluate((el) => {
          const r = el.getBoundingClientRect();
          return {
            right: r.right,
            clientWidth: document.documentElement.clientWidth,
            duration: getComputedStyle(el).transitionDuration,
            animation: getComputedStyle(el).animationName,
            beforeAnimation: getComputedStyle(el, "::before").animationName,
          };
        });
        expect(info.right).toBeLessThanOrEqual(info.clientWidth + 1);
        expect(info.duration).toBe("0s");
        expect(info.animation).toBe("none");
        expect(info.beforeAnimation).toBe("none");
      });
    });
  }
}
