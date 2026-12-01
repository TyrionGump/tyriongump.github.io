import { strictClassNames } from "#lib/strict-class-names";
import classNames from "./console-overlay.module.css";

const styles = strictClassNames(classNames);

export function ConsoleOverlay() {
  // The prompt is a real <input> behind a fake caret, so paste, IME and phone keyboards work.
  // `inert` keeps the off-screen prompt out of the tab order; `role=log` reads replies aloud.
  return (
    <div class={styles.root} data-console-overlay aria-hidden="true" inert>
      <div class={`${styles.body} terminal-selection`} data-console-body>
        <div data-console-output role="log" aria-live="polite"></div>
        <div class={styles.prompt}>
          <span class="terminal-prompt-glyph">❯</span>
          <span class={styles.typed} data-console-typed></span>
          <span class="caret" aria-hidden="true"></span>
          <input
            class={styles.input}
            data-console-input
            type="text"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck={false}
            aria-label="Console command"
          />
        </div>
      </div>

      <div class={styles.statusBar}>
        <div class={styles.chip}>console</div>
        <div class={styles.lastCommand} data-console-last></div>
        <div class={styles.statusCells}>
          <div class={styles.statusCell}>
            <span class={styles.statusLabel}>fps</span>
            <span class={`${styles.statusValue} ${styles.statusValueAccent}`} data-console-fps>
              —
            </span>
          </div>
          <div class={styles.statusCell}>
            <span class={styles.statusLabel}>heap</span>
            <span class={styles.statusValue} data-console-heap>
              —
            </span>
          </div>
          <div class={`${styles.statusCell} ${styles.statusCellUptime}`}>
            <span data-console-uptime>00:00</span>
          </div>
        </div>
      </div>
    </div>
  );
}
