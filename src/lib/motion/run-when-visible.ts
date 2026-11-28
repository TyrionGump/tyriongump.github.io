import type { CleanupScope } from "#lib/cleanup-scope";

export interface RunWhenVisibleOptions {
  /** How much of the element must be visible before the callback runs, from 0 to 1. */
  readonly threshold: number;
  /**
   * Runs the callback after this long if the element is near the viewport.
   * The observer can miss its first callback while the page is hidden.
   */
  readonly fallbackAfterMs?: number;
  /** For the fallback, the element is near when its top is within this many window heights. Defaults to 1.15. */
  readonly fallbackViewportMultiple?: number;
}

/** Runs `callback` once, when enough of `element` is visible. It never runs after `scope` is disposed. */
export function runWhenVisible(
  element: Element,
  options: RunWhenVisibleOptions,
  scope: CleanupScope,
  callback: () => void,
): void {
  let hasRun = false;

  const runOnce = (): void => {
    if (hasRun || scope.isDisposed) return;
    hasRun = true;
    observer.disconnect();
    callback();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio > options.threshold) runOnce();
      }
    },
    { threshold: [options.threshold] },
  );

  observer.observe(element);
  scope.onDispose(() => observer.disconnect());

  if (options.fallbackAfterMs !== undefined) {
    const viewportMultiple = options.fallbackViewportMultiple ?? 1.15;
    scope.setTimeout(() => {
      if (element.getBoundingClientRect().top < window.innerHeight * viewportMultiple) runOnce();
    }, options.fallbackAfterMs);
  }
}
