import { expect, test, type Page } from "@playwright/test";

import { openConsole, runConsoleCommand } from "./site-helpers";

// The config already sets this, but every test here depends on it.
test.use({ reducedMotion: "reduce" });

// How long to watch after an action. An animation starts within a few frames, so this leaves a wide margin.
const WATCH_MS = 500;
// How long to watch a page load or a commit that opens, because these run longer sequences.
// The longest page entrance lasts 0.9 s.
const LONG_WATCH_MS = 1_000;

// A one-time fade or colour change is fine with reduced motion. Animations of these move or resize.
const MOVING_PROPERTIES = ["transform", "translate", "scale", "rotate", "height", "maxHeight"];

test("with reduced motion, nothing moves on Home or in the console", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/");
  await page.waitForTimeout(LONG_WATCH_MS);
  await runInConsoleAndClose(page, "help");

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on Work", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/work/");
  const toggle = page.locator('[data-commit="ledger"]').getByRole("button", { name: /file/ });
  await toggle.click();
  await page.waitForTimeout(LONG_WATCH_MS);
  await toggle.click();
  await page.waitForTimeout(WATCH_MS);

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on Personal or in the skip link", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/personal/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.waitForTimeout(WATCH_MS);
  await scrollToEnd(page);

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on the not-found page", async ({ page }) => {
  const movement = await watchForMovement(page);
  // vite preview answers an unknown path with an empty 404, not this page.
  await page.goto("/404.html");
  await page.waitForTimeout(LONG_WATCH_MS);

  expect([...movement]).toEqual([]);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  // Without this, a broken watcher that never reports anything would let every test above pass.
  test("the watcher sees the console slide in", async ({ page }) => {
    const movement = await watchForMovement(page);
    await page.goto("/personal/");
    await runInConsoleAndClose(page, "help");

    expect([...movement]).toContain("[data-console-overlay] transform");
  });
});

/** Collects each running animation that moves something or repeats forever, checked on every frame. */
async function watchForMovement(page: Page): Promise<Set<string>> {
  const movement = new Set<string>();
  await page.exposeFunction("reportMovement", (description: string) => movement.add(description));
  await page.addInitScript((properties: string[]) => {
    const pageWindow = window as unknown as { reportMovement(description: string): Promise<void> };
    const report = (description: string): void => void pageWindow.reportMovement(description);
    const check = (): void => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (animation.playState !== "running" || !(effect instanceof KeyframeEffect)) continue;
        const target = effect.target;
        if (!target) continue;
        const animated = new Set(effect.getKeyframes().flatMap((keyframe) => Object.keys(keyframe)));
        // CSS Module classes are hashed, so name the element by its first data-* hook, which script also uses.
        const hook = target.getAttributeNames().find((attribute) => attribute.startsWith("data-"));
        const name = hook ? `[${hook}]` : `${target.tagName.toLowerCase()}.${[...target.classList].join(".")}`;
        for (const property of properties) {
          if (animated.has(property)) report(`${name} ${property}`);
        }
        if (effect.getTiming().iterations === Infinity) report(`${name} repeats`);
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }, MOVING_PROPERTIES);
  return movement;
}

async function runInConsoleAndClose(page: Page, command: string): Promise<void> {
  await openConsole(page);
  await runConsoleCommand(page, command);
  await page.waitForTimeout(WATCH_MS);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(WATCH_MS);
}

async function scrollToEnd(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("[data-scroll-ring]")).toHaveAttribute("data-visible");
  await page.waitForTimeout(WATCH_MS);
}
