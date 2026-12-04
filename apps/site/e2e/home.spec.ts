import { expect, test } from "@playwright/test";

test("home fits at 360px without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.locator(".seg")).toBeVisible();

  const metrics = await page.evaluate(() => {
    const seg = document.querySelector(".seg")?.getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      segRight: seg?.right ?? 0,
    };
  });
  expect(metrics.overflow).toBeLessThanOrEqual(0);
  expect(metrics.segRight).toBeLessThanOrEqual(360);
});
