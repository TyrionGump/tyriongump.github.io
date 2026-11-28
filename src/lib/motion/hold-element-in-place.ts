// The hold corrects the scroll every frame, because the layout keeps moving after the first frame.
// It reads the real `scrollY` each frame, because the browser clamps the scroll when the page gets shorter.

import type { CleanupScope } from "#lib/cleanup-scope";
import { prefersReducedMotion } from "./motion-preference";

/** The share of the remaining distance that each frame scrolls. */
const FOLLOW_FACTOR = 0.28;
/** When the remaining distance is below this, jump to the target. Otherwise the steps shrink and never arrive. */
const SNAP_THRESHOLD_PX = 0.4;

export interface ScrollAnchor {
  abort(): void;
}

/**
 * Keeps `element` at `viewportOffsetPx` below the top of the window for `durationMs`, while the content
 * above it changes height. Call `abort()` on the result to stop early.
 */
export function holdElementInPlace(
  element: HTMLElement,
  viewportOffsetPx: number,
  durationMs: number,
  scope: CleanupScope,
): ScrollAnchor {
  let aborted = false;
  let frameHandle: number | null = null;
  const startedAt = performance.now();
  // Reduced motion still needs the hold, but each correction applies in full at once.
  const followFactor = prefersReducedMotion() ? 1 : FOLLOW_FACTOR;

  const release = (): void => {
    if (frameHandle !== null) cancelAnimationFrame(frameHandle);
    frameHandle = null;
    setOverflowAnchor("");
  };

  const step = (): void => {
    if (aborted || scope.isDisposed) {
      release();
      return;
    }

    const actualScrollY = window.scrollY;
    const target = Math.max(
      0,
      Math.min(maximumScrollY(), actualScrollY + element.getBoundingClientRect().top - viewportOffsetPx),
    );

    let next = actualScrollY + (target - actualScrollY) * followFactor;
    if (Math.abs(target - next) < SNAP_THRESHOLD_PX) next = target;
    window.scrollTo(0, next);

    if (performance.now() - startedAt < durationMs) frameHandle = requestAnimationFrame(step);
    else release();
  };

  setOverflowAnchor("none");
  frameHandle = requestAnimationFrame(step);
  scope.onDispose(release);

  return {
    abort() {
      aborted = true;
      release();
    },
  };
}

function setOverflowAnchor(value: string): void {
  // Native scroll anchoring would fight this, holding the node it picked before the change.
  document.documentElement.style.setProperty("overflow-anchor", value);
  document.body.style.setProperty("overflow-anchor", value);
}

function maximumScrollY(): number {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}
