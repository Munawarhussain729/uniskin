import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, openPlayground } from "./helpers.js";

function inspectButton(el: Element) {
  const doc = el.ownerDocument;
  const ctx = doc.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const rgba = (css: string): number[] | null => {
    ctx.clearRect(0, 0, 2, 2);
    ctx.fillStyle = "#010203";
    const sentinel = ctx.fillStyle;
    ctx.fillStyle = css;
    if (ctx.fillStyle === sentinel) return null;
    ctx.fillRect(0, 0, 2, 2);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3]];
  };
  const over = (top: number[] | null, bottom: number[]): number[] | null => {
    if (!top) return null;
    const a = top[3] / 255;
    return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(255);
  };
  const lum = (c: number[]): number => {
    const f = (v: number): number => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a: number[] | null, b: number[] | null): number =>
    a && b ? (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05) : 0;

  let backdrop = [255, 255, 255, 255];
  for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
    const c = rgba(getComputedStyle(n).backgroundColor);
    if (c && c[3] > 0) {
      backdrop = over(c, [255, 255, 255, 255])!;
      break;
    }
  }
  const cs = getComputedStyle(el);
  const own = rgba(cs.backgroundColor);
  const bg = own && own[3] > 0 ? over(own, backdrop)! : backdrop;
  const vertical = el.parentElement?.getAttribute("data-orientation") === "vertical";
  const seamCss = vertical ? cs.borderTopColor : cs.borderInlineStartColor;
  const seamRaw = rgba(seamCss);
  const seam = over(seamRaw, bg);
  const seamDiff = seam ? Math.max(...[0, 1, 2].map((i) => Math.abs(seam[i] - bg[i]))) / 255 : 0;
  return {
    text: ratio(over(rgba(cs.color), bg), bg),
    seamDiff,
    seamAlpha: seamRaw ? seamRaw[3] / 255 : 0,
    seamColor: seamCss,
    tl: parseFloat(cs.borderTopLeftRadius),
    tr: parseFloat(cs.borderTopRightRadius),
    br: parseFloat(cs.borderBottomRightRadius),
    bl: parseFloat(cs.borderBottomLeftRadius),
    z: parseInt(cs.zIndex || "0", 10),
  };
}

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box, vertical = false) =>
  vertical ? a.y + a.height - b.y : a.x + a.width - b.x;

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
        await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
      });

      test("uses named groups and supports button, link and submit-input children", async ({ page }) => {
        await expect(page.locator("#bg-outline")).toHaveAccessibleName("Outline text alignment");
        await expect(page.locator("#bg-vertical")).toHaveAccessibleName("Vertical export actions");
        await expect(page.locator("#bg-mixed-button")).toBeVisible();
        await expect(page.locator("#bg-mixed-link")).toHaveAttribute("href", "#button-group-demo");
        await expect(page.locator("#bg-mixed-submit")).toHaveAttribute("type", "submit");
        await expect(page.locator("#bg-ghost-download")).toBeVisible();
        await expect(page.locator("#bg-loading-busy")).toHaveAttribute("aria-busy", "true");
        const groupClasses = await page.locator("#bg-outline").getAttribute("class");
        expect(groupClasses?.split(/\s+/)).toEqual(["ui-button-group"]);
      });

      test("horizontal children collapse seams and keep only outer logical radii", async ({ page }) => {
        const first = page.locator("#bg-solid-start");
        const middle = page.locator("#bg-solid-center");
        const last = page.locator("#bg-solid-end");
        const a = (await first.boundingBox())!;
        const b = (await middle.boundingBox())!;
        const c = (await last.boundingBox())!;
        expect(Math.abs(overlap(a, b) - 1)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(overlap(b, c) - 1)).toBeLessThanOrEqual(1.5);

        const ra = await first.evaluate(inspectButton);
        const rb = await middle.evaluate(inspectButton);
        const rc = await last.evaluate(inspectButton);
        expect(ra.tl).toBeGreaterThan(0);
        expect(ra.tr).toBe(0);
        expect(rb.tl).toBe(0);
        expect(rb.tr).toBe(0);
        expect(rc.tl).toBe(0);
        expect(rc.tr).toBeGreaterThan(0);

        const single = await page.locator("#bg-single-button").evaluate(inspectButton);
        for (const r of [single.tl, single.tr, single.br, single.bl]) expect(r).toBeGreaterThan(0);
      });

      test("seams remain visible and grouped labels keep normal-text contrast", async ({ page }) => {
        const bad: string[] = [];
        for (const id of [
          "bg-solid-center",
          "bg-solid-end",
          "bg-outline-center",
          "bg-soft-pdf",
          "bg-soft-delete",
          "bg-ghost-download",
          "bg-loading-busy",
          "bg-vertical-pdf",
          "bg-vertical-print",
          "bg-mixed-submit",
          "bg-rtl-second",
        ]) {
          const r = await page.locator(`#${id}`).evaluate(inspectButton);
          if (r.seamAlpha <= 0 || r.seamDiff < 0.06)
            bad.push(`${id} seam diff ${r.seamDiff.toFixed(3)} alpha ${r.seamAlpha.toFixed(2)} (${r.seamColor})`);
          if (r.text < 4.5) bad.push(`${id} text ${r.text.toFixed(2)}:1`);
        }
        expect(bad).toEqual([]);
      });

      test("vertical orientation stacks children, collapses block seams and keeps end radii", async ({ page }) => {
        const group = page.locator("#bg-vertical");
        await expect(group).toHaveCSS("flex-direction", "column");
        const first = page.locator("#bg-vertical-csv");
        const middle = page.locator("#bg-vertical-pdf");
        const last = page.locator("#bg-vertical-print");
        const a = (await first.boundingBox())!;
        const b = (await middle.boundingBox())!;
        const c = (await last.boundingBox())!;
        expect(Math.abs(overlap(a, b, true) - 1)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(overlap(b, c, true) - 1)).toBeLessThanOrEqual(1.5);

        const ra = await first.evaluate(inspectButton);
        const rb = await middle.evaluate(inspectButton);
        const rc = await last.evaluate(inspectButton);
        expect(ra.tl).toBeGreaterThan(0);
        expect(ra.tr).toBeGreaterThan(0);
        expect(ra.bl).toBe(0);
        expect(rb.tl).toBe(0);
        expect(rb.bl).toBe(0);
        expect(rc.tl).toBe(0);
        expect(rc.bl).toBeGreaterThan(0);
        expect(rc.br).toBeGreaterThan(0);
      });

      test("hover, pressed, disabled and focused children rise above neighbours", async ({ page }) => {
        const center = page.locator("#bg-outline-center");
        expect(await center.evaluate(inspectButton)).toMatchObject({ z: 1 });
        expect(await page.locator("#bg-disabled-middle").evaluate(inspectButton)).toMatchObject({ z: 1 });

        const first = page.locator("#bg-outline-start");
        await first.scrollIntoViewIfNeeded();
        const box = (await first.boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(30);
        expect((await first.evaluate(inspectButton)).z).toBeGreaterThanOrEqual(1);

        await first.focus();
        const focused = await first.evaluate((el) => ({
          z: parseInt(getComputedStyle(el).zIndex || "0", 10),
          visible: el.matches(":focus-visible"),
        }));
        expect(focused.visible).toBe(true);
        expect(focused.z).toBe(2);
      });

      test("RTL reverses the visual order and logical outer radii", async ({ page }) => {
        const first = page.locator("#bg-rtl-first");
        const second = page.locator("#bg-rtl-second");
        const last = page.locator("#bg-rtl-third");
        const a = (await first.boundingBox())!;
        const b = (await second.boundingBox())!;
        const c = (await last.boundingBox())!;
        expect(a.x).toBeGreaterThan(b.x);
        expect(b.x).toBeGreaterThan(c.x);
        expect(Math.abs(b.x + b.width - a.x - 1)).toBeLessThanOrEqual(1.5);

        const ra = await first.evaluate(inspectButton);
        const rc = await last.evaluate(inspectButton);
        expect(ra.tr).toBeGreaterThan(0);
        expect(ra.tl).toBe(0);
        expect(rc.tl).toBeGreaterThan(0);
        expect(rc.tr).toBe(0);
      });
    });
  }
}

for (const adapter of ADAPTERS) {
  test(`${adapter}: button groups introduce no motion of their own`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPlayground(page, adapter, "light");
    const motion = await page.locator("#bg-solid").evaluate((el) => ({
      animation: getComputedStyle(el).animationName,
      duration: getComputedStyle(el).transitionDuration,
    }));
    expect(motion.animation).toBe("none");
    expect(motion.duration).toBe("0s");
  });
}
