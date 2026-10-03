import { expect, test, type Page } from "@playwright/test";

const commitToggle = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"]`).getByRole("button", { name: /file/ });

const goToWork = async (page: Page) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Work", exact: true })
    .click();
  await expect(page.locator("[data-work-graph]")).toBeVisible();
};

test("commits start closed, and open one at a time", async ({ page }) => {
  await goToWork(page);
  const ledger = commitToggle(page, "ledger");
  const harbor = commitToggle(page, "harbor");
  await expect(ledger).toHaveAttribute("aria-expanded", "false");
  await expect(harbor).toHaveAttribute("aria-expanded", "false");

  await ledger.click();
  await expect(ledger).toHaveAttribute("aria-expanded", "true");
  await expect(ledger).toHaveText("close file");
  await expect(page.getByText("Two banks, one transfer")).toBeVisible();

  await harbor.click();
  await expect(harbor).toHaveAttribute("aria-expanded", "true");
  await expect(ledger).toHaveAttribute("aria-expanded", "false");

  await harbor.click();
  await expect(harbor).toHaveAttribute("aria-expanded", "false");
});

test("an open commit stays open after a visit to another page", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();
  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");

  await page.getByRole("link", { name: "Personal →" }).click();
  await page.getByRole("link", { name: "Work →" }).click();

  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Two banks, one transfer")).toBeVisible();
});

/** True when every stroke shows its full length. */
const graphIsDrawn = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-graph-row]")].every((row) => {
      const trunk = row.querySelector("[data-graph-trunk]");
      const curve = row.querySelector("[data-graph-curve-path]");
      const trunkPath = row.querySelector("[data-graph-trunk-path]");
      return (
        (!trunk || getComputedStyle(trunk).transform === "matrix(1, 0, 0, 1, 0, 0)") &&
        (!curve || getComputedStyle(curve).strokeDashoffset === "0px") &&
        (!trunkPath ||
          parseFloat(getComputedStyle(trunkPath).strokeDashoffset) === 4000 - row.offsetHeight)
      );
    }),
  );

const firstCodeLine = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"] [data-source-line]`).first();
const firstConsoleLine = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"] [data-commit-console-line]`).first();

test("with reduced motion, an opened commit shows its code and output at once", async ({
  page,
}) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();

  await expect(firstCodeLine(page, "ledger")).toHaveCSS("opacity", "1");
  await expect(firstConsoleLine(page, "ledger")).toHaveCSS("opacity", "1");
});

test("a commit that is still open on a return visit shows its code", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();
  await page.getByRole("link", { name: "Personal →" }).click();
  await page.getByRole("link", { name: "Work →" }).click();

  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");
  await expect(firstCodeLine(page, "ledger")).toHaveCSS("opacity", "1");
});

test("each line of code is one row tall", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();

  await expect(firstCodeLine(page, "ledger")).toHaveCSS("height", "21px");
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the graph finishes drawing and the commit text appears", async ({ page }) => {
    await goToWork(page);
    await expect(page.locator('[data-commit="harbor"] [data-graph-text]')).toHaveCSS(
      "opacity",
      "1",
      {
        timeout: 10_000,
      },
    );
    // Wait past the last stroke, then check the strokes keep their final length.
    await page.waitForTimeout(500);
    expect(await graphIsDrawn(page)).toBe(true);
  });

  test("a click on a commit during the draw shows the whole graph at once", async ({ page }) => {
    await goToWork(page);
    await expect(page.locator('[data-commit="ledger"] [data-graph-text]')).toHaveCSS(
      "opacity",
      "1",
    );
    expect(await graphIsDrawn(page)).toBe(false);

    await commitToggle(page, "ledger").click();
    // The root row draws last, so its trunk is full now only if the click finished the draw.
    const rootTrunk = page.locator('[data-graph-row="root"] [data-graph-trunk]');
    expect(await rootTrunk.evaluate((trunk) => getComputedStyle(trunk).transform)).toBe(
      "matrix(1, 0, 0, 1, 0, 0)",
    );
    // The opened commit grows its row, and the trunk follows a frame later.
    await expect.poll(() => graphIsDrawn(page)).toBe(true);
  });

  test("leaving Work during the draw reports no error", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await goToWork(page);
    await expect(page.locator('[data-commit="ledger"] [data-graph-text]')).toHaveCSS(
      "opacity",
      "1",
    );

    await page.getByRole("link", { name: "Personal", exact: true }).click();
    await page.waitForURL("**/personal/");
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test("a closed commit shrinks over time, and reopens at full height at once", async ({
    page,
  }) => {
    await goToWork(page);
    const toggle = commitToggle(page, "ledger");
    const body = page.locator('[data-commit="ledger"] [data-commit-body]');
    const height = () => body.evaluate((element) => element.getBoundingClientRect().height);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const openHeight = await height();

    await toggle.click();
    await page.waitForTimeout(100);
    const closingHeight = await height();
    expect(closingHeight).toBeGreaterThan(0);
    expect(closingHeight).toBeLessThan(openHeight);

    await toggle.click();
    expect(await height()).toBeGreaterThanOrEqual(openHeight);
  });

  test("an opened commit counts its metrics up to their real values", async ({ page }) => {
    await goToWork(page);
    await commitToggle(page, "ledger").click();

    const metrics = page.locator('[data-commit="ledger"] [data-commit-metric-value]');
    // The built page already shows the final values, so first see the count start.
    await expect(metrics.first()).not.toHaveText("12,000");
    await expect(metrics).toHaveText(["12,000", "3", "99.99%"], { timeout: 5_000 });
  });

  test("the Home intro finishes and the menu takes the keyboard", async ({ page }) => {
    await page.goto("/");
    // The animated copy is appended after the baked one, so it is the last menu.
    const menu = page.locator("[data-home-terminal-menu]").last();
    await expect(menu).toHaveClass(/is-revealed/, { timeout: 10_000 });

    await page.keyboard.press("ArrowDown");
    const personal = menu.locator('[data-home-menu-option="personal"]');
    await expect(personal).toHaveClass(/is-selected/);
  });
});
