import { expect, test, type Page } from "@playwright/test";

import { freezeHomeTypingPause, siteNavigationLink } from "./site-helpers";

test.use({ reducedMotion: "no-preference" });

const panel = (page: Page) => page.locator("[data-home-terminal-panel]");
const menu = (page: Page) => panel(page).locator("[data-home-terminal-menu]");

async function holdBrowserScript(page: Page) {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*.js", async (route) => {
    await ready;
    await route.continue();
  });
  return release;
}

function waitForFrozenPause(page: Page) {
  return page.waitForFunction(() => {
    const transcript = document.querySelector<HTMLElement>("[data-home-terminal-transcript]");
    return transcript
      ?.getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === transcript.dataset["pauseBeforeTyping"] &&
          animation.playState === "paused",
      );
  });
}

async function startPlaybackAt(page: Page, elapsedMs: number): Promise<void> {
  await freezeHomeTypingPause(page);
  const release = await holdBrowserScript(page);
  await page.goto("/", { waitUntil: "commit" });
  try {
    const pauseAnimation = await waitForFrozenPause(page);
    // Keep the browser clock running until the pause before typing is captured. The player uses the fake clock.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1_000);
    await pauseAnimation.evaluate((animation, elapsed) => {
      animation!.currentTime = elapsed;
    }, elapsedMs);
  } finally {
    release();
  }
  await expect(menu(page)).toHaveAttribute("inert");
}

test("the first prompt gives way to usable links even if the browser script fails", async ({ page }) => {
  await freezeHomeTypingPause(page);
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  const pauseAnimation = await waitForFrozenPause(page);
  expect(await pauseAnimation.evaluate((animation) => animation!.effect?.getComputedTiming().endTime)).toBe(420);
  const transcript = panel(page).locator("[data-home-terminal-transcript]");
  const personal = menu(page).locator('[href="/personal/"]');
  await expect(transcript).toHaveCSS("visibility", "hidden");
  await expect(transcript.getByText("❯", { exact: true }).first()).toBeVisible();
  await expect(transcript.locator("[data-home-terminal-command-text]").first()).toBeHidden();
  await expect(panel(page).getByRole("heading", { includeHidden: true })).toBeHidden();
  await personal.evaluate((link) => link.focus());
  await expect(personal).not.toBeFocused();

  await pauseAnimation.evaluate((animation) => animation!.play());
  await expect(personal).toBeVisible();
  await expect(panel(page).getByRole("heading")).toBeVisible();
  await personal.click();
  await expect(page).toHaveURL(/\/personal\/$/);
});

test("enabling reduced motion ends the opening pause without the browser script", async ({ page }) => {
  await freezeHomeTypingPause(page);
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await waitForFrozenPause(page);
  const transcript = panel(page).locator("[data-home-terminal-transcript]");
  await expect(transcript).toHaveCSS("visibility", "hidden");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(transcript).toHaveCSS("visibility", "visible");
});

test("reduced motion skips the pause and leaves links usable without the browser script", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(panel(page).locator("[data-home-terminal-transcript]")).toHaveCSS("animation-name", "none");
  const personal = menu(page).getByRole("link", { name: /personal/ });
  await personal.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/personal\/$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the finished transcript and native links are available with motion allowed", async ({ page }) => {
    await page.goto("/");
    await expect(panel(page).locator("[data-home-terminal-transcript]")).toHaveCSS("animation-name", "none");
    await expect(panel(page).getByRole("heading")).toBeVisible();
    const personal = menu(page).getByRole("link", { name: /personal/ });
    await personal.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/personal\/$/);
  });
});

test("playback uses the remaining pause and reveals the menu without resizing the panel", async ({ page }) => {
  await startPlaybackAt(page, 300);
  const commands = panel(page).locator("[data-home-terminal-command-text]");
  const greeting = panel(page).locator("h1");
  await expect(menu(page)).toHaveCount(1);
  await expect(menu(page)).toHaveAttribute("inert");
  await expect(greeting).toBeHidden();
  const initialPanelHeight = await panel(page).evaluate((element) => element.clientHeight);
  const initialGreeting = await greeting.elementHandle();

  await page.clock.runFor(119);
  await expect(commands.first()).toHaveText("");
  await page.clock.runFor(1);
  await expect(commands.first()).toHaveText("w");

  const firstLink = menu(page).locator("a").first();
  await expect(menu(page)).toHaveAttribute("inert");
  await expect(menu(page)).toHaveCSS("opacity", "0");
  await firstLink.evaluate((link) => link.focus());
  await expect(firstLink).not.toBeFocused();

  await page.clock.resume();
  await expect(menu(page)).toHaveAttribute("data-shortcuts-enabled");
  await expect(commands).toHaveText(["whoami", "open"]);
  await expect(greeting.locator("..")).toHaveCSS("animation-name", "fade-in");
  await expect(commands.nth(1).locator("..")).toHaveCSS("animation-name", "fade-in");
  await expect(menu(page)).toHaveCSS("transition-property", "opacity");
  await expect(menu(page)).not.toHaveCSS("transition-duration", "0s");
  await firstLink.focus();
  await expect(firstLink).toBeFocused();
  await expect(menu(page).locator("[data-selected]")).toHaveText(/work/);
  expect(await greeting.evaluate((element, initial) => element === initial, initialGreeting)).toBe(true);
  expect(await panel(page).evaluate((element) => element.clientHeight)).toBe(initialPanelHeight);
  await page.keyboard.press("ArrowDown");
  await expect(menu(page).locator("[data-selected]")).toHaveText(/personal/);
});

for (const interaction of ["none", "hover", "focus"] as const) {
  test(`late script preserves the finished transcript and menu interaction: ${interaction}`, async ({ page }) => {
    const release = await holdBrowserScript(page);
    await page.goto("/", { waitUntil: "commit" });
    const personal = menu(page).getByRole("link", { name: /personal/ });
    const work = menu(page).getByRole("link", { name: /work/ });
    const hint = menu(page).getByText("↑↓ · enter");
    const greeting = panel(page).getByRole("heading");
    try {
      await expect(hint).toHaveCSS("visibility", "hidden");
      await expect(greeting).toBeVisible();
      if (interaction === "hover") {
        await personal.hover();
        await expect(personal).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      } else if (interaction === "focus") {
        await work.hover();
        await personal.focus();
      }
    } finally {
      release();
    }
    await expect(hint).toBeVisible();
    await expect(greeting).toBeVisible();
    await expect(menu(page)).not.toHaveAttribute("data-revealed");
    await expect(interaction === "none" ? work : personal).toHaveAttribute("data-selected");
    if (interaction === "focus") await expect(personal).toBeFocused();
    if (interaction === "hover") {
      await page.keyboard.press("ArrowUp");
      await expect(work).toHaveAttribute("data-selected");
      await expect(personal).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    }
    if (interaction === "focus") {
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/personal\/$/);
    }
  });
}

test("returning Home replays the transcript and leaves the previous command text unchanged", async ({ page }) => {
  await freezeHomeTypingPause(page);
  await page.goto("/");
  await expect(menu(page)).toHaveAttribute("inert");
  const firstCommand = await panel(page).locator("[data-home-terminal-command-text]").first().elementHandle();
  await siteNavigationLink(page, "Work").click();
  await expect(page).toHaveTitle("Work — Andrew");
  const textOnExit = await firstCommand.textContent();

  await siteNavigationLink(page, "andrew").click();
  await expect(menu(page)).toHaveAttribute("inert");
  await expect(menu(page).locator("[data-selected]")).toHaveText(/work/);
  expect(await firstCommand.textContent()).toBe(textOnExit);
});
