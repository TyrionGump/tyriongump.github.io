import { CommandLine } from "./command-line/command-line";
import { IntroOutput } from "./intro-output/intro-output";
import { NavigationMenu } from "./navigation-menu/navigation-menu";
import styles from "./home-terminal-panel.module.css";

export function HomeTerminalPanel() {
  return (
    <section class={styles.panel} data-home-terminal-panel aria-label="Introduction">
      <header class={styles.titleBar}>
        <div>
          ~
          <span class={styles.titleSeparator} aria-hidden="true">
            —
          </span>
          <span>zsh</span>
        </div>
        <span style="font-variant-numeric: tabular-nums" data-home-terminal-clock>
          --:--
        </span>
      </header>
      <div class={styles.transcript} data-home-terminal-transcript data-pause-before-typing={styles.pauseBeforeTyping}>
        <CommandLine phase="intro" command="whoami" />
        <IntroOutput />
        <CommandLine phase="follow-up" command="open" />
        <NavigationMenu />
      </div>
    </section>
  );
}
