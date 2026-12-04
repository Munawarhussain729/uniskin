import { expect, test } from "@playwright/test";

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
