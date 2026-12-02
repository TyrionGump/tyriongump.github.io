import type { CleanupScope } from "#lib/cleanup-scope";
import { findAllElements, findElement } from "#lib/dom-queries";
import { prefersReducedMotion } from "#lib/motion/motion-preference";
import { runWhenVisible } from "#lib/motion/run-when-visible";

const CODE_CASCADE_START_MS = 120;
const CODE_CASCADE_STEP_MS = 40;
const OUTPUT_START_MS = 130;
const OUTPUT_STEP_MS = 150;

/** The height of one code line, used while the viewer is not laid out and reports 0. */
const FALLBACK_LINE_HEIGHT_PX = 21;

/**
 * Shows the code one line at a time, with a highlight that follows, and then the output lines. It waits until the
 * code scrolls into view. `container` is any element that holds one source viewer.
 */
export function revealSourceLines(container: HTMLElement, scope: CleanupScope): void {
  const code = findElement(container, "[data-source-code]");
  const output = findElement(container, "[data-source-output]");
  const lineHighlight = findElement(container, "[data-source-line-highlight]");
  if (!code || !output) return;

  if (prefersReducedMotion()) {
    showAllSourceLines(container);
    return;
  }

  const codeLines = findAllElements(code, "[data-source-line]");
  const outputLines = findAllElements(output, "[data-source-output-line]");

  // Reset here, not in the markup, so the prerendered HTML reads fine without JavaScript.
  for (const line of [...codeLines, ...outputLines]) line.removeAttribute("data-revealed");
  lineHighlight?.removeAttribute("data-active");

  const play = (): void => {
    const lineHeightPx = codeLines[0]?.offsetHeight || FALLBACK_LINE_HEIGHT_PX;

    codeLines.forEach((line, index) => {
      scope.setTimeout(
        () => {
          line.setAttribute("data-revealed", "");

          if (lineHighlight) {
            lineHighlight.setAttribute("data-active", "");
            lineHighlight.style.transform = `translateY(${index * lineHeightPx}px)`;
          }

          if (index !== codeLines.length - 1) return;

          outputLines.forEach((outputLine, outputIndex) => {
            scope.setTimeout(
              () => outputLine.setAttribute("data-revealed", ""),
              OUTPUT_START_MS + outputIndex * OUTPUT_STEP_MS,
            );
          });
        },
        CODE_CASCADE_START_MS + index * CODE_CASCADE_STEP_MS,
      );
    });
  };

  // The code viewer starts below the visible part of the page, so its lines appear one by one only once it
  // scrolls into view. Otherwise the animation would play unseen.
  runWhenVisible(code, { threshold: 0.15, fallbackAfterMs: 1200 }, scope, play);
}

/** Shows the code and its output in their final state at once. */
export function showAllSourceLines(container: HTMLElement): void {
  for (const line of findAllElements(container, "[data-source-line], [data-source-output-line]")) {
    line.setAttribute("data-revealed", "");
  }
}
