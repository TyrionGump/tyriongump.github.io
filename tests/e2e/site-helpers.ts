// Actions and lookups that several test files share.

import { expect, type Locator, type Page } from "@playwright/test";

/** A link in the navigation bar, such as "Work". */
export const navigationLink = (page: Page, name: string): Locator =>
  page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name, exact: true });

export const consoleInput = (page: Page): Locator => page.getByRole("textbox", { name: "Console command" });

export const consoleOutput = (page: Page): Locator => page.locator("[data-console-output]");

/** Opens the console with the backtick key and returns its input field. */
export async function openConsole(page: Page): Promise<Locator> {
  await page.keyboard.press("`");
  const input = consoleInput(page);
  await expect(input).toBeFocused();
  return input;
}

/** Types a command into the open console and presses Enter. */
export async function runCommand(page: Page, command: string): Promise<void> {
  const input = consoleInput(page);
  await input.fill(command);
  await input.press("Enter");
}

/**
 * Waits half a second, then checks that the page is still at `path`.
 * Without the wait, the check would run before a wrong page change could start.
 */
export async function expectToStayOn(page: Page, path: string): Promise<void> {
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe(path);
}

/** The accent colour as the browser computes it, such as `rgb(…)`, for comparison with a computed style. */
export function accentColour(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.color = "var(--palette-accent)";
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });
}
