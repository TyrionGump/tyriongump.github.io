import type { CleanupScope } from "../cleanup-scope";

export type AnimatedProperty = "transform" | "strokeDashoffset";

/**
 * Sets the final value inline, then animates to it from `from`, with the Web Animations API.
 * A cancelled animation leaves the final value. Like `scope.delay()`, the promise never
 * resolves once the scope is disposed.
 */
export function animateStyle(
  element: HTMLElement | SVGElement,
  property: AnimatedProperty,
  from: string,
  to: string,
  durationMs: number,
  scope: CleanupScope,
): Promise<void> {
  return new Promise<void>((resolve) => {
    if (scope.isDisposed) return;
    element.style[property] = to;
    const animation = element.animate({ [property]: [from, to] }, { duration: durationMs });
    scope.onDispose(() => animation.cancel());
    animation.finished.then(
      () => {
        if (!scope.isDisposed) resolve();
      },
      // Rejects only on cancel, which only a disposed scope does.
      () => {},
    );
  });
}
