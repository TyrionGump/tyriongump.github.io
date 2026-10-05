// Runs in Node at build time, so nothing here or in its imports may touch the DOM.

import { html, type HtmlFragment } from "../../lib/html-template";

/** 2π × 16. Change it with the circles' `r` below. */
export const SCROLL_RING_CIRCUMFERENCE = 100.53;

export function renderScrollProgressRing(): HtmlFragment {
  return html`
    <button
      class="scroll-progress-ring"
      data-scroll-ring
      type="button"
      title="Back to top"
      aria-label="Back to top"
    >
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle class="scroll-ring-track" cx="18" cy="18" r="16"></circle>
        <circle
          class="scroll-ring-arc"
          data-scroll-ring-arc
          cx="18"
          cy="18"
          r="16"
          stroke-dasharray="${SCROLL_RING_CIRCUMFERENCE}"
          stroke-dashoffset="${SCROLL_RING_CIRCUMFERENCE}"
        ></circle>
        <circle class="scroll-ring-dot" cx="18" cy="18" r="2.1"></circle>
      </svg>
    </button>
  `;
}
