import { expect, test } from "@playwright/test";

// .seg is a horizontal scroll container: a focus ring drawn outside a
// segment's border box is clipped at the top and bottom. This checks the
// ring geometry and its 3:1 contrast against each segment's background.
// Only the checked segment is keyboard-focusable (roving tabindex), so the
// unchecked state is measured by temporarily flipping aria-checked on the
// focused segment — the rendered CSS state is identical.
for (const width of [360, 768]) {
  test(`seg focus ring is visible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    for (let i = 0; i < 15; i++) {
      const onRadio = await page.evaluate(() =>
        document.activeElement?.matches('.seg [role="radio"]'),
      );
      if (onRadio) break;
      await page.keyboard.press("Tab");
    }
    await expect(page.locator('.seg [role="radio"]:focus')).toHaveCount(1);

    const results = await page.evaluate(() => {
      const seg = document.querySelector(".seg")!;
      const segRect = seg.getBoundingClientRect();
      const padTop = segRect.top + seg.clientTop;
      const padBottom = padTop + seg.clientHeight;
      const radio = document.activeElement as HTMLElement;
      const lum = (rgb: string) => {
        const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).map(Number);
        const lin = (x: number) =>
          x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4;
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      };
      const ratio = (a: string, b: string) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };
      const measure = () => {
        const rect = radio.getBoundingClientRect();
        const style = getComputedStyle(radio);
        const offset = parseFloat(style.outlineOffset);
        const width = parseFloat(style.outlineWidth);
        const ringTop = rect.top - Math.max(offset, -width) - width;
        const ringBottom = rect.bottom + Math.max(offset, -width) + width;
        let bg = style.backgroundColor;
        for (let el = radio.parentElement; bg === "rgba(0, 0, 0, 0)" && el; el = el.parentElement)
          bg = getComputedStyle(el).backgroundColor;
        return {
          checked: radio.getAttribute("aria-checked"),
          style: style.outlineStyle,
          width,
          topClear: padTop - ringTop,
          bottomClear: ringBottom - padBottom,
          contrast: ratio(style.outlineColor, bg),
        };
      };
      const checked = measure();
      radio.setAttribute("aria-checked", "false");
      const unchecked = measure();
      radio.setAttribute("aria-checked", "true");
      return [checked, unchecked];
    });

    for (const r of results) {
      expect(r.style, `checked=${r.checked}`).toBe("solid");
      expect(r.width, `checked=${r.checked}`).toBeGreaterThanOrEqual(2);
      expect(r.topClear, `checked=${r.checked}`).toBeLessThanOrEqual(0.5);
      expect(r.bottomClear, `checked=${r.checked}`).toBeLessThanOrEqual(0.5);
      expect(r.contrast, `checked=${r.checked}`).toBeGreaterThanOrEqual(3);
    }
  });
}

for (const width of [360, 545, 768, 1280]) {
  test(`home fits at ${width}px without horizontal scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.locator(".seg")).toBeVisible();

    const metrics = await page.evaluate(() => {
      const seg = document.querySelector(".seg")?.getBoundingClientRect();
      const gh = document.querySelector(".head-gh")?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        segRight: seg?.right ?? 0,
        ghRight: gh?.right ?? 0,
      };
    });
    expect(metrics.overflow).toBeLessThanOrEqual(0);
    expect(metrics.segRight).toBeLessThanOrEqual(width);
    expect(metrics.ghRight).toBeLessThanOrEqual(width);
  });
}

test("first Tab focuses the skip link and Enter moves focus into main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
