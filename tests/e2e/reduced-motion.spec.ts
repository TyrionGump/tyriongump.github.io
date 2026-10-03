import { expect, test, type Page } from "@playwright/test";

// A one-time fade or colour change is fine with reduced motion. Animations of these move or resize.
const MOVING_PROPERTIES = ["transform", "translate", "scale", "rotate", "height", "maxHeight"];

/** Collects each running animation that moves something or repeats forever, checked on every frame. */
const watchForMovement = async (page: Page): Promise<Set<string>> => {
  const movement = new Set<string>();
  await page.exposeFunction("reportMovement", (description: string) => movement.add(description));
  await page.addInitScript((properties: string[]) => {
    const report = (description: string): void =>
      void (window as unknown as { reportMovement(d: string): Promise<void> }).reportMovement(
        description,
      );
    const check = (): void => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (animation.playState !== "running" || !(effect instanceof KeyframeEffect)) continue;
        const target = effect.target;
        if (!target) continue;
        const animated = new Set(
          effect.getKeyframes().flatMap((keyframe) => Object.keys(keyframe)),
        );
        const name = `.${[...target.classList].join(".")}`;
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
};

const runInConsole = async (page: Page, command: string) => {
  await page.keyboard.press("`");
  const prompt = page.getByRole("textbox", { name: "Console command" });
  await expect(prompt).toBeFocused();
  await prompt.fill(command);
  await prompt.press("Enter");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
};

const scrollToEnd = async (page: Page) => {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("[data-scroll-ring]")).toHaveClass(/is-visible/);
  await page.waitForTimeout(500);
};

test("with reduced motion, nothing moves on Home or in the console", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/");
  await page.waitForTimeout(1000);
  await runInConsole(page, "help");

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on Work", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/work/");
  const toggle = page.locator('[data-commit="ledger"]').getByRole("button", { name: /file/ });
  await toggle.click();
  await page.waitForTimeout(1000);
  await toggle.click();
  await page.waitForTimeout(500);

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on Personal or in the skip link", async ({ page }) => {
  const movement = await watchForMovement(page);
  await page.goto("/personal/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.waitForTimeout(500);
  await scrollToEnd(page);

  expect([...movement]).toEqual([]);
});

test("with reduced motion, nothing moves on the not-found page", async ({ page }) => {
  const movement = await watchForMovement(page);
  // vite preview answers an unknown path with an empty 404, not this page.
  await page.goto("/404.html");
  await page.waitForTimeout(1000);

  expect([...movement]).toEqual([]);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  // Without this, a watcher that sees nothing would pass every test above.
  test("the watcher sees the console slide in", async ({ page }) => {
    const movement = await watchForMovement(page);
    await page.goto("/personal/");
    await runInConsole(page, "help");

    expect([...movement]).toContain(".console-overlay transform");
  });
});
