import { expect, test } from "@playwright/test";
import { inspectElement, MODES, openPlayground } from "./helpers.js";

// daisyUI's primary fill is dark, so the selected date needs the light content colour
for (const mode of MODES) {
  test(`daisyui ${mode}: the selected primary day stays readable`, async ({ page }) => {
    await openPlayground(page, "daisyui", mode);
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<div class="ui-calendar ui-primary"><button type="button" class="ui-calendar-day" id="t-day" aria-pressed="true">15</button></div>`,
      );
    });
    const { textRatio } = await page.locator("#t-day").evaluate(inspectElement);
    expect(textRatio).toBeGreaterThanOrEqual(4.5);
  });
}
