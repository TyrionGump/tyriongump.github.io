import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./scroll-progress-ring.module.css";

const styles = strictClassNames(classNames);

/** 2π × 16. Change it with the circles' `r` below. */
export const SCROLL_RING_CIRCUMFERENCE = 100.53;

export function ScrollProgressRing() {
  return (
    <button class={styles.root} data-scroll-ring type="button" title="Back to top" aria-label="Back to top">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle class={styles.track} cx="18" cy="18" r="16"></circle>
        <circle
          class={styles.arc}
          data-scroll-ring-arc
          cx="18"
          cy="18"
          r="16"
          stroke-dasharray={SCROLL_RING_CIRCUMFERENCE}
          stroke-dashoffset={SCROLL_RING_CIRCUMFERENCE}
        ></circle>
        <circle class={styles.dot} cx="18" cy="18" r="2.1"></circle>
      </svg>
    </button>
  );
}
