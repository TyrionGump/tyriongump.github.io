import { expect, test, type Page } from "@playwright/test";

import { consoleOutput, consoleInput, expectToStayOn, navigationLink, openConsole, runCommand } from "./site-helpers";

// With motion, the intro appends an animated copy of the menu after the prerendered one, so take the last.
const menuOption = (page: Page, route: string) => page.locator(`[data-home-menu-option="${route}"]`).last();

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // The menu marks its first option once it takes the keyboard. With motion, that is when the intro ends.
  await expect(menuOption(page, "work")).toHaveAttribute("data-selected", { timeout: 10_000 });
});

test("with nothing focused, ↓ then Enter follows the menu", async ({ page }) => {
  await page.keyboard.press("ArrowDown");
  await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/personal\/$/);
});

test("with a menu option focused, ↓ still moves the selection", async ({ page }) => {
  await menuOption(page, "work").focus();
  await page.keyboard.press("ArrowDown");

  await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");
});

test("Enter in the console runs the command and does not follow the menu", async ({ page }) => {
  await openConsole(page);
  await runCommand(page, "help");

  await expect(consoleOutput(page)).toContainText("clear");
  await expectToStayOn(page, "/");
});

test("↓ in the console does not move the menu selection", async ({ page }) => {
  const input = await openConsole(page);
  await input.press("ArrowDown");

  await expect(menuOption(page, "work")).toHaveAttribute("data-selected");
  await expect(menuOption(page, "personal")).not.toHaveAttribute("data-selected");
});

test("Enter on the navigation's console button opens the console", async ({ page }) => {
  await page.getByRole("button", { name: "Open console" }).focus();
  await page.keyboard.press("Enter");

  await expect(consoleInput(page)).toBeFocused();
  await expectToStayOn(page, "/");
});

test("Enter on a navigation link follows that link, not the menu", async ({ page }) => {
  await navigationLink(page, "Personal").focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/personal\/$/);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the intro ends with the menu shown and taking the keyboard", async ({ page }) => {
    await expect(page.locator("[data-home-terminal-menu]").last()).toHaveAttribute("data-revealed");

    await page.keyboard.press("ArrowDown");
    await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");
  });
});

// The menu's classes are hashed at build time. If the markup and the shipped CSS disagree, nothing styles the menu.
test("the shipped CSS styles the menu's hashed classes", async ({ page }) => {
  await expect(menuOption(page, "work")).toHaveCSS("display", "flex");
});
