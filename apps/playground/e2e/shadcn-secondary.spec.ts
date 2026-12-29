import { expect, test } from "@playwright/test";
import { inspectElement, MODES, openPlayground } from "./helpers.js";

// shadcn's secondary fill is pale: text must not take its colour
for (const mode of MODES) {
  test(`shadcn ${mode}: secondary item text stays readable`, async ({ page }) => {
    await openPlayground(page, "shadcn", mode);
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<div class="ui-menu ui-soft"><button class="ui-menu-item ui-secondary" id="t-menu">Item</button></div>
         <div class="ui-command"><button class="ui-command-item ui-secondary ui-active" id="t-command">Item</button></div>`,
      );
    });
    for (const id of ["#t-menu", "#t-command"]) {
      const { textRatio } = await page.locator(id).evaluate(inspectElement);
      expect(textRatio, id).toBeGreaterThanOrEqual(4.5);
    }
  });
}
