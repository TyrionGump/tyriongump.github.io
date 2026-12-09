import type { JSX } from "preact";

import styles from "./terminal-parts.module.css";

/** Screen readers skip this decorative symbol before a command or question. */
export function PromptSymbol({ symbol = "❯" }: { symbol?: "❯" | "?" }) {
  return (
    <span class={styles.promptSymbol} aria-hidden="true">
      {symbol}
    </span>
  );
}

/** The block cursor at the end of a command that is being typed. */
export function Caret() {
  return <span class={styles.caret} aria-hidden="true"></span>;
}

/**
 * A line whose prompt symbol sits in the left gutter, so its text starts where the Work graph's text does. It takes one
 * element, because the line is a two-column grid and a second element would start a new row.
 */
export function GutterPromptLine({ children }: { children: JSX.Element }) {
  return (
    <div class={styles.gutterLine}>
      <span class={styles.gutterSymbol}>
        <PromptSymbol />
      </span>
      {children}
    </div>
  );
}
