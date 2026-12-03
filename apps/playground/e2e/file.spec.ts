import { expect, test } from "@playwright/test";
import { ADAPTERS, MODES, inspectElement, openPlayground } from "./helpers.js";

const INTENT_FILES = [
  ["neutral", "#file-neutral"],
  ["primary", "#file-primary"],
  ["secondary", "#file-secondary"],
  ["success", "#file-success"],
  ["warning", "#file-warning"],
  ["danger", "#file-danger"],
] as const;

/** Runs in the browser: text and non-text contrast for the native selector button. */
function inspectFile(input: Element) {
  const doc = input.ownerDocument;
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

  let controlBg: number[] = [255, 255, 255, 255];
  for (let n: Element | null = input; n; n = n.parentElement) {
    const c = rgba(getComputedStyle(n).backgroundColor);
    if (c && c[3] > 0) {
      controlBg = over(c, [255, 255, 255, 255])!;
      break;
    }
  }
  const cs = getComputedStyle(input);
  const ps = getComputedStyle(input, "::file-selector-button");
  const buttonBg = over(rgba(ps.backgroundColor), controlBg) ?? controlBg;
  const border = over(rgba(ps.borderTopColor), controlBg);
  return {
    buttonText: ratio(rgba(ps.color), buttonBg),
    boundary: Math.max(ratio(buttonBg, controlBg), ratio(border, controlBg)),
    filenameText: ratio(rgba(cs.color), controlBg),
    gap: parseFloat(ps.marginInlineEnd),
    radius: parseFloat(ps.borderTopLeftRadius),
    bg: ps.backgroundColor,
    fg: ps.color,
    borderColor: ps.borderTopColor,
    transition: ps.transitionProperty,
  };
}

for (const adapter of ADAPTERS) {
  for (const mode of MODES) {
    test.describe(`${adapter}/${mode}`, () => {
      test.beforeEach(async ({ page }) => {
        await openPlayground(page, adapter, mode);
        await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
      });

      test("uses native labelled file inputs with constraints in text", async ({ page }) => {
        const primary = page.locator("#file-primary");
        await expect(primary).toHaveAttribute("type", "file");
        await expect(primary).toHaveAttribute("accept", "image/*");
        await expect(primary).toHaveAttribute("aria-describedby", "file-primary-hint");
        await expect(primary).toHaveAccessibleName("Primary avatar");
        await expect(page.locator('label[for="file-primary"]')).toBeVisible();
        await expect(page.locator("#file-secondary")).toHaveAttribute("multiple", "");
        await expect(page.locator("#file-invalid")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#file-invalid")).toHaveAttribute("aria-describedby", "file-invalid-error");
      });

      test("selector-button text and boundary and filename text meet contrast", async ({ page }) => {
        const bad: string[] = [];
        for (const [name, selector] of INTENT_FILES) {
          const r = await page.locator(selector).evaluate(inspectFile);
          if (r.buttonText < 4.5) bad.push(`${name} button text ${r.buttonText.toFixed(2)}:1 (${r.fg} on ${r.bg})`);
          if (r.boundary < 3) bad.push(`${name} button boundary ${r.boundary.toFixed(2)}:1 (border ${r.borderColor})`);
          if (r.filenameText < 4.5) bad.push(`${name} filename text ${r.filenameText.toFixed(2)}:1`);
        }
        expect(bad).toEqual([]);
      });

      test("selector button uses logical gap and a visible hover change", async ({ page }) => {
        const input = page.locator("#file-primary");
        const before = await input.evaluate(inspectFile);
        expect(before.gap).toBeGreaterThanOrEqual(8);
        expect(before.radius).toBeGreaterThan(0);

        await input.scrollIntoViewIfNeeded();
        const box = (await input.boundingBox())!;
        await page.mouse.move(box.x + 18, box.y + box.height / 2);
        await page.waitForTimeout(180);
        const after = await input.evaluate(inspectFile);
        expect(after.bg, `hover did not reach ::file-selector-button (${before.bg})`).not.toBe(before.bg);
      });

      test("sizes step the control and selector button without clipping", async ({ page }) => {
        const sizes = await page.evaluate(() => {
          const read = (selector: string) => {
            const el = document.querySelector(selector)!;
            const ps = getComputedStyle(el, "::file-selector-button");
            return {
              h: el.getBoundingClientRect().height,
              fs: parseFloat(ps.fontSize),
              px: parseFloat(ps.paddingInlineStart),
            };
          };
          return {
            sm: read("#file-small"),
            md: read("#file-primary"),
            lg: read("#file-large"),
          };
        });
        expect(sizes.sm.h).toBeLessThan(sizes.md.h);
        expect(sizes.lg.h).toBeGreaterThan(sizes.md.h);
        expect(sizes.sm.fs).toBeLessThan(sizes.md.fs);
        expect(sizes.lg.fs).toBeGreaterThan(sizes.md.fs);
      });

      test("invalid, active, loading and disabled states stay distinct and announced", async ({ page }) => {
        const invalid = await page.locator("#file-invalid").evaluate((el) => getComputedStyle(el).borderColor);
        const neutral = await page.locator("#file-neutral").evaluate((el) => getComputedStyle(el).borderColor);
        expect(invalid).not.toBe(neutral);

        const active = await page.locator("#file-active").evaluate(inspectElement);
        expect(active.ring.kind).not.toBe("none");

        const loading = page.locator("#file-loading");
        await expect(loading).toHaveAttribute("aria-busy", "true");
        const busy = await loading.evaluate((el) => ({
          cursor: getComputedStyle(el).cursor,
          animation: getComputedStyle(el).animationName,
          opacity: parseFloat(getComputedStyle(el).opacity),
          backgroundImage: getComputedStyle(el).backgroundImage,
        }));
        expect(busy.cursor).toBe("progress");
        expect(busy.animation).toContain("file-loading");
        expect(busy.opacity).toBe(1);
        expect(busy.backgroundImage).toBe("none");

        // The fill animation peaks halfway through. Even there the filename
        // keeps normal-text contrast; opacity must never be the loading cue.
        await page.addStyleTag({
          content: "#file-loading{animation-delay:-.6s!important;animation-play-state:paused!important}",
        });
        await page.waitForTimeout(50);
        const peak = await loading.evaluate(inspectFile);
        expect(peak.filenameText).toBeGreaterThanOrEqual(4.5);

        const disabled = page.locator("#file-disabled");
        await expect(disabled).toBeDisabled();
        const off = await disabled.evaluate((el) => ({
          opacity: parseFloat(getComputedStyle(el).opacity),
          cursor: getComputedStyle(el).cursor,
          pseudoCursor: getComputedStyle(el, "::file-selector-button").cursor,
        }));
        expect(off.opacity).toBeLessThan(0.7);
        expect(off.cursor).toBe("not-allowed");
        expect(off.pseudoCursor).toBe("not-allowed");
      });

      test("RTL reverses the logical gap and native file selection still works", async ({ page }) => {
        const rtl = page.locator("#file-rtl");
        const before = await rtl.evaluate((el) => {
          const ps = getComputedStyle(el, "::file-selector-button");
          return {
            direction: getComputedStyle(el).direction,
            inlineEnd: parseFloat(ps.marginInlineEnd),
            left: parseFloat(ps.marginLeft),
            right: parseFloat(ps.marginRight),
          };
        });
        expect(before.direction).toBe("rtl");
        expect(before.inlineEnd).toBeGreaterThanOrEqual(8);
        expect(before.left).toBeGreaterThanOrEqual(8);

        const primary = page.locator("#file-primary");
        await primary.setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: Buffer.from("png") });
        const count = await primary.evaluate((el) => (el as HTMLInputElement).files?.length ?? 0);
        expect(count).toBe(1);
      });
    });
  }
}
