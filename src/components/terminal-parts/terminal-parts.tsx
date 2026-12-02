import type { JSX } from "preact";

import styles from "./terminal-parts.module.css";

/** The glyph before a command. It only decorates the line, so screen readers skip it. */
export function PromptGlyph({ glyph = "❯" }: { glyph?: "❯" | "?" }) {
  return (
    <span class={styles.promptGlyph} aria-hidden="true">
      {glyph}
    </span>
  );
}

/** The block cursor at the end of a command that is being typed. */
export function Caret() {
  return <span class={styles.caret} aria-hidden="true"></span>;
}

/**
 * A line whose prompt glyph sits in the left gutter, so its text starts where the Work graph's text does. It takes one
 * element, because the line is a two-column grid and a second element would start a new row.
 */
export function GutterPromptLine({ children }: { children: JSX.Element }) {
  return (
    <div class={styles.gutterLine}>
      <span class={styles.gutterGlyph}>
        <PromptGlyph />
      </span>
      {children}
    </div>
  );
}
