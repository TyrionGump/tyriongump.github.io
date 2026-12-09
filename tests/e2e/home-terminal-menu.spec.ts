import { expect, test, type Page } from "@playwright/test";

import {
  consoleOutput,
  consoleInput,
  expectToStayOn,
  siteNavigationLink,
  openConsole,
  runConsoleCommand,
} from "./site-helpers";

const menuOption = (page: Page, route: string) => page.locator(`[data-home-terminal-menu-option="${route}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // The first option gains its selection marker when the menu enables its shortcuts.
  await expect(menuOption(page, "work")).toHaveAttribute("data-selected", { timeout: 10_000 });
});

test("with nothing focused, ↓ then Enter follows the menu", async ({ page }) => {
  await page.keyboard.press("ArrowDown");
  await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/personal\/$/);
});

test("with a menu option focused, ↓ moves focus to the next option", async ({ page }) => {
  await menuOption(page, "work").focus();
  await page.keyboard.press("ArrowDown");

  await expect(menuOption(page, "personal")).toBeFocused();
  await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");
});

test("Enter follows the focused terminal link while the pointer is over another option", async ({ page }) => {
  await menuOption(page, "personal").focus();
  await menuOption(page, "work").hover();
  await expect(menuOption(page, "personal")).toHaveAttribute("data-selected");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/personal\/$/);
});

test("Enter in the console runs the command and does not follow the menu", async ({ page }) => {
  await openConsole(page);
  await runConsoleCommand(page, "help");

  await expect(consoleOutput(page)).toContainText("clear");
  await expectToStayOn(page, "/");
});

test("↓ in the console does not move the menu selection", async ({ page }) => {
  const input = await openConsole(page);
  await input.press("ArrowDown");

  await expect(menuOption(page, "work")).toHaveAttribute("data-selected");
  await expect(menuOption(page, "personal")).not.toHaveAttribute("data-selected");
});

test("Enter on the site navigation's console button opens the console", async ({ page }) => {
  await page.getByRole("button", { name: "Open console" }).focus();
  await page.keyboard.press("Enter");

  await expect(consoleInput(page)).toBeFocused();
  await expectToStayOn(page, "/");
});

test("Enter follows a focused site navigation link while the terminal menu is active", async ({ page }) => {
  await siteNavigationLink(page, "Personal").focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/personal\/$/);
});

// The menu's classes are hashed at build time. If the markup and the shipped CSS disagree, nothing styles the menu.
test("the shipped CSS styles the menu's hashed classes", async ({ page }) => {
  await expect(menuOption(page, "work")).toHaveCSS("display", "flex");
});
