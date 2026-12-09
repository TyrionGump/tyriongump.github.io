import { expect, test, type Page } from "@playwright/test";

import { freezeHomeTypingPause, siteNavigationLink } from "./site-helpers";

const expectOnHome = (page: Page) => expect(page.locator("[data-home-terminal-panel]")).toBeVisible();
const expectOnWork = (page: Page) => expect(page.locator("[data-work-graph]")).toBeVisible();
const expectOnPersonal = (page: Page) =>
  expect(page.getByRole("heading", { name: "I’d rather delete code than add it." })).toBeVisible();

test("the navigation links reach every page", async ({ page }) => {
  await page.goto("/");
  await expectOnHome(page);

  await siteNavigationLink(page, "Work").click();
  await expectOnWork(page);

  await siteNavigationLink(page, "Personal").click();
  await expectOnPersonal(page);

  await siteNavigationLink(page, "andrew").click();
  await expectOnHome(page);
});

test("each footer hands off to the next page", async ({ page }) => {
  await page.goto("/");
  await siteNavigationLink(page, "Work").click();

  await page.getByRole("link", { name: "Personal →" }).click();
  await expectOnPersonal(page);

  await page.getByRole("link", { name: "Work →" }).click();
  await expectOnWork(page);
});

test("the pages are readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hi, I'm Andrew." })).toBeVisible();

  await page.locator("[data-home-terminal-menu]").getByRole("link", { name: /work/ }).click();
  await expect(page.getByText("Moves money between banks without ever losing a cent.")).toBeVisible();
  // Without JavaScript, the prerendered HTML shows every commit expanded.
  await expect(page.getByText("Two banks, one transfer").first()).toBeVisible();

  await context.close();
});

test("the 404 page links back to Home", async ({ page }) => {
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { name: "zsh: no such page" })).toBeVisible();

  await page.getByRole("link", { name: "Home →" }).click();
  await expectOnHome(page);
});

test("the skip link moves focus past the navigation", async ({ page }) => {
  await page.goto("/personal/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("Home never becomes scrollable during terminal playback", async ({ page }) => {
    await freezeHomeTypingPause(page);
    await recordLargestOverflow(page);
    await page.goto("/");
    await expect(page.locator("[data-home-terminal-menu]")).toHaveAttribute("data-revealed", {
      timeout: 10_000,
    });
    await waitForNextFrame(page);

    expect(await largestOverflow(page)).toBe(0);
  });

  test("the 404 page never becomes scrollable while its entrance plays", async ({ page }) => {
    await recordLargestOverflow(page);
    await page.goto("/404.html");
    // The entrance lasts 0.6 s.
    await page.waitForTimeout(1_000);

    expect(await largestOverflow(page)).toBe(0);
  });
});

/** Records, on every frame from before the first paint, how far the page could scroll. */
async function recordLargestOverflow(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pageWindow = window as unknown as { largestOverflow?: number };
    const record = () => {
      const root = document.documentElement;
      const overflow = root.scrollHeight - root.clientHeight;
      pageWindow.largestOverflow = Math.max(pageWindow.largestOverflow ?? 0, overflow);
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
}

function largestOverflow(page: Page): Promise<number | undefined> {
  return page.evaluate(() => (window as unknown as { largestOverflow?: number }).largestOverflow);
}

/** Lets the recorder see the page as it is now. */
function waitForNextFrame(page: Page): Promise<void> {
  return page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}
