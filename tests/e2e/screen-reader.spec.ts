import { expect, test, type Page } from "@playwright/test";

import { openConsole, runCommand } from "./site-helpers";

for (const path of ["/", "/work/", "/404.html"]) {
  test(`${path} hides its prompt glyphs from screen readers`, async ({ page }) => {
    await page.goto(path);
    await expectNoPromptGlyph(page);
  });
}

// The console's output is a live region, so a screen reader reads each new echo line aloud.
test("the console hides its prompt glyphs from screen readers", async ({ page }) => {
  await page.goto("/personal/");
  await openConsole(page);
  await runCommand(page, "help");
  await expectNoPromptGlyph(page);
});

async function expectNoPromptGlyph(page: Page): Promise<void> {
  const snapshot = await page.locator("body").ariaSnapshot();
  // A screen reader reads only a labelled button's name, so the glyph inside the console button is not read.
  const readAloud = snapshot.replace(/^(\s*- button "[^"]+"[^:\n]*):.*$/gm, "$1");
  expect(readAloud).not.toMatch(/❯|(^|\s)\?(\s|$)/m);
}
