import { expect, test } from "@playwright/test";

import { consoleOutput, expectToStayOn, openConsole, runCommand } from "./site-helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/personal/");
});

test("the backtick key opens the console, and `help` lists the commands", async ({ page }) => {
  await openConsole(page);
  await runCommand(page, "help");

  await expect(consoleOutput(page)).toContainText("clear");
});

test("`clear` empties the output and `exit` closes the console", async ({ page }) => {
  const input = await openConsole(page);
  await runCommand(page, "whoami");
  await expect(consoleOutput(page)).toContainText("software engineer");

  await runCommand(page, "clear");
  await expect(consoleOutput(page)).toBeEmpty();

  await runCommand(page, "exit");
  await expect(input).toBeHidden();
});

test("a route command goes to that page and closes the console", async ({ page }) => {
  const input = await openConsole(page);
  await runCommand(page, "work");

  await expect(page.locator("[data-work-graph]")).toBeVisible();
  await expect(input).toBeHidden();
});

test("the transcript is still there after a route command", async ({ page }) => {
  await openConsole(page);
  await runCommand(page, "whoami");
  await runCommand(page, "work");
  await page.waitForURL("**/work/");

  await openConsole(page);
  await expect(consoleOutput(page)).toContainText("software engineer");
});

// A page load starts a new console. It shows the earlier commands again from the tab's session storage.
test("after a page load, the transcript comes back without running its commands again", async ({ page }) => {
  await openConsole(page);
  await runCommand(page, "whoami");
  await runCommand(page, "work");
  await page.waitForURL("**/work/");

  await page.goto("/personal/");
  await openConsole(page);
  await expect(consoleOutput(page)).toContainText("software engineer");
  // Running "work" again would leave this page.
  await expectToStayOn(page, "/personal/");
});
