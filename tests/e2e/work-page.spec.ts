import { expect, test, type JSHandle, type Locator, type Page } from "@playwright/test";

import { accentColour, siteNavigationLink } from "./site-helpers";

const commitToggle = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"]`).getByRole("button", { name: /file/ });

const firstCodeLine = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"] [data-source-line]`).first();
const firstOutputLine = (page: Page, projectId: string) =>
  page.locator(`[data-commit="${projectId}"] [data-source-output-line]`).first();

// The computed transform of a trunk drawn to its full height, which is no scaling.
const FULL_HEIGHT_TRANSFORM = "matrix(1, 0, 0, 1, 0, 0)";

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

  await endScrollHold(page);
  await harbor.click();
  await expect(harbor).toHaveAttribute("aria-expanded", "true");
  await expect(ledger).toHaveAttribute("aria-expanded", "false");

  await harbor.click();
  await expect(harbor).toHaveAttribute("aria-expanded", "false");
});

test("an open commit stays open, with its code shown, after a visit to another page", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();
  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");

  await endScrollHold(page);
  await page.getByRole("link", { name: "Personal →" }).click();
  await page.getByRole("link", { name: "Work →" }).click();

  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Two banks, one transfer")).toBeVisible();
  await expect(firstCodeLine(page, "ledger")).toHaveCSS("opacity", "1");
});

test("an opened commit shows its code and output at once", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();

  await expect(firstCodeLine(page, "ledger")).toHaveCSS("opacity", "1");
  await expect(firstOutputLine(page, "ledger")).toHaveCSS("opacity", "1");
});

test("pointing at a closed commit lights its node", async ({ page }) => {
  await goToWork(page);
  // An open commit lights its node too, so first make sure that this one is closed.
  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "false");
  const ledgerRow = page.locator('[data-commit="ledger"]');
  await ledgerRow.locator("[data-commit-summary]").hover();

  await expect(ledgerRow.locator("[data-graph-node]")).toHaveCSS("border-color", await accentColour(page));
});

test("each line of code is one row tall", async ({ page }) => {
  await goToWork(page);
  await commitToggle(page, "ledger").click();

  // The code's line height is 21px. A taller line has wrapped or has extra space in it.
  await expect(firstCodeLine(page, "ledger")).toHaveCSS("height", "21px");
});

// Each stroke draws by sliding a dash as long as the stroke (stroke-dasharray). A dash that is too short
// leaves part of the stroke undrawn.
test("each branch curve's dash is as long as the curve", async ({ page }) => {
  await goToWork(page);
  const curves = await page.locator("[data-graph-curve-path]").evaluateAll((paths) =>
    paths.map((path) => ({
      length: (path as SVGPathElement).getTotalLength(),
      dash: Number(path.getAttribute("stroke-dasharray")),
    })),
  );

  expect(curves.length).toBeGreaterThan(0);
  for (const { length, dash } of curves) expect(dash).toBeCloseTo(length, 0);
});

test("the trunk's dash is longer than any row, even with a commit open on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await goToWork(page);

  // Only one commit is open at a time, so open each in turn.
  await commitToggle(page, "ledger").click();
  await expect(commitToggle(page, "ledger")).toHaveAttribute("aria-expanded", "true");
  await expectEveryRowShorterThanItsTrunkDash(page);

  await endScrollHold(page);
  await commitToggle(page, "harbor").click();
  await expect(commitToggle(page, "harbor")).toHaveAttribute("aria-expanded", "true");
  await expectEveryRowShorterThanItsTrunkDash(page);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the graph finishes drawing and the commit text appears", async ({ page }) => {
    await goToWork(page);
    await expect(page.locator('[data-commit="harbor"] [data-graph-text]')).toHaveCSS("opacity", "1", {
      timeout: 10_000,
    });
    // Wait past the last stroke, then check the strokes keep their final length.
    await page.waitForTimeout(500);
    expect(await graphIsDrawn(page)).toBe(true);
  });

  test("a click on a commit during the draw shows the whole graph at once", async ({ page }) => {
    await page.goto("/");
    // The page clicks by itself, because on a busy machine a click from the test can arrive after the draw ends.
    // The watch starts before the page change, so it cannot miss the moment.
    const rootTrunkAtClick = page.evaluate(clickLedgerWhenItsTextAppears);
    await siteNavigationLink(page, "Work").click();
    const { before, after } = await rootTrunkAtClick;

    // The root row draws last, so its trunk is full only when the draw has ended.
    expect(before).not.toBe(FULL_HEIGHT_TRANSFORM);
    expect(after).toBe(FULL_HEIGHT_TRANSFORM);
    // The opened commit grows its row, and the trunk follows a frame later.
    await expect.poll(() => graphIsDrawn(page)).toBe(true);
  });

  test("leaving Work during the draw reports no error", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await goToWork(page);
    await expect(page.locator('[data-commit="ledger"] [data-graph-text]')).toHaveCSS("opacity", "1");

    await siteNavigationLink(page, "Personal").click();
    await page.waitForURL("**/personal/");
    // Give a draw step that was not stopped time to run and throw.
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test("a closed commit shrinks over time, and reopens at full height at once", async ({ page }) => {
    await goToWork(page);
    const toggle = commitToggle(page, "ledger");
    const body = page.locator('[data-commit="ledger"] [data-commit-body]');
    const height = () => body.evaluate((element) => element.getBoundingClientRect().height);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const openHeight = await height();

    // The page records the heights itself, because on a busy machine a read from the test can arrive too late.
    const recordedHeights = await recordHeights(body);
    await toggle.click();
    await expect.poll(height).toBe(0);
    const closingHeights = await recordedHeights.jsonValue();
    const isPartlyClosed = (value: number) => value > 0 && value < openHeight;
    expect(closingHeights.some(isPartlyClosed), `Heights during the close: ${closingHeights.join(", ")}`).toBe(true);

    await toggle.click();
    // No wait before this read: a reopen that grew over time would still be near 0 here.
    expect(await height()).toBeGreaterThanOrEqual(openHeight);
  });

  test("an opened commit counts its metrics up to their real values", async ({ page }) => {
    await goToWork(page);
    const metrics = page.locator('[data-commit="ledger"] [data-commit-metric-value]');
    // The page records the texts itself, because on a busy machine a read from the test can arrive after the count.
    const recordedTexts = await recordTexts(metrics.first());
    await commitToggle(page, "ledger").click();

    // The built page already shows the final values. So wait until the count arrives at its end, then look for a
    // lower value on the way.
    await expect.poll(() => recordedTexts.jsonValue(), { timeout: 5_000 }).toContain("12,000");
    const countTexts = await recordedTexts.jsonValue();
    expect(
      countTexts.some((text) => text !== "12,000"),
      `Texts during the count: ${countTexts.join(", ")}`,
    ).toBe(true);
    await expect(metrics).toHaveText(["12,000", "3", "99.99%"]);
  });
});

// Arrive through a link, as most visitors do, so Work starts after an in-place page change.
async function goToWork(page: Page): Promise<void> {
  await page.goto("/");
  await siteNavigationLink(page, "Work").click();
  await expect(page.locator("[data-work-graph]")).toBeVisible();
}

/**
 * A click on a commit holds that commit still for a moment and undoes other scrolls, so a later Playwright click can
 * start on one element and end on another. A visitor's scroll ends the hold, so this turns the wheel first.
 */
async function endScrollHold(page: Page): Promise<void> {
  await page.mouse.wheel(0, 1);
  // The page gets the wheel turn at its next frame.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

/** True when every stroke shows its full length. */
function graphIsDrawn(page: Page): Promise<boolean> {
  return page.evaluate(
    (fullHeightTransform) =>
      [...document.querySelectorAll<HTMLElement>("[data-graph-row]")].every((row) => {
        const trunk = row.querySelector("[data-graph-trunk]");
        const curve = row.querySelector("[data-graph-curve-path]");
        const trunkPath = row.querySelector("[data-graph-trunk-path]");
        // The trunk path's dash is cut to the row's height, so the part past the row stays hidden.
        const trunkDash = Number(trunkPath?.getAttribute("stroke-dasharray"));
        return (
          (!trunk || getComputedStyle(trunk).transform === fullHeightTransform) &&
          (!curve || getComputedStyle(curve).strokeDashoffset === "0px") &&
          (!trunkPath || parseFloat(getComputedStyle(trunkPath).strokeDashoffset) === trunkDash - row.offsetHeight)
        );
      }),
    FULL_HEIGHT_TRANSFORM,
  );
}

async function expectEveryRowShorterThanItsTrunkDash(page: Page): Promise<void> {
  const rows = await page.locator("[data-graph-row]:has([data-graph-trunk-path])").evaluateAll((elements) =>
    elements.map((row) => ({
      height: (row as HTMLElement).offsetHeight,
      dash: Number(row.querySelector("[data-graph-trunk-path]")?.getAttribute("stroke-dasharray")),
    })),
  );
  expect(rows.length).toBeGreaterThan(0);
  for (const { height, dash } of rows) expect(height).toBeLessThan(dash);
}

/**
 * Runs in the page. When the draw shows the ledger commit's text, this clicks that commit in the same moment.
 * Returns the root trunk's transform just before and just after the click.
 */
function clickLedgerWhenItsTextAppears(): Promise<{ before: string; after: string }> {
  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const ledgerText = document.querySelector<HTMLElement>('[data-commit="ledger"] [data-graph-text]');
      if (ledgerText?.style.opacity !== "1") return;
      observer.disconnect();

      const rootTrunk = document.querySelector('[data-graph-row="root"] [data-graph-trunk]');
      const ledgerSummary = document.querySelector<HTMLElement>('[data-commit="ledger"] [data-commit-summary]');
      if (!rootTrunk || !ledgerSummary) {
        reject(new Error("The root trunk or the ledger summary is missing."));
        return;
      }
      const before = getComputedStyle(rootTrunk).transform;
      ledgerSummary.click();
      resolve({ before, after: getComputedStyle(rootTrunk).transform });
    });
    // The Work page is not here yet. Watch the whole body, so the watch continues after the page change.
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["style"] });
  });
}

/** Starts a list in the page that gets the element's height each time it changes. Read it with `jsonValue()`. */
function recordHeights(element: Locator): Promise<JSHandle<number[]>> {
  return element.evaluateHandle((target) => {
    const heights: number[] = [];
    const observer = new ResizeObserver(() => heights.push(target.getBoundingClientRect().height));
    observer.observe(target);
    return heights;
  });
}

/** Starts a list in the page that gets the element's text each time it changes. Read it with `jsonValue()`. */
function recordTexts(element: Locator): Promise<JSHandle<string[]>> {
  return element.evaluateHandle((target) => {
    const texts: string[] = [];
    const observer = new MutationObserver(() => texts.push(target.textContent ?? ""));
    observer.observe(target, { childList: true, characterData: true, subtree: true });
    return texts;
  });
}
