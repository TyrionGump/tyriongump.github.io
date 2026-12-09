import { PromptSymbol } from "#components/terminal-parts/terminal-parts";
import styles from "./command-line.module.css";

interface CommandLineProps {
  phase: "intro" | "follow-up";
  command: string;
}

export function CommandLine({ phase, command }: CommandLineProps) {
  return (
    <div class={styles.root} data-home-terminal-command-line={phase}>
      <PromptSymbol />
      <span style="color: var(--text-display)" data-home-terminal-command-text>
        {command}
      </span>
    </div>
  );
}
