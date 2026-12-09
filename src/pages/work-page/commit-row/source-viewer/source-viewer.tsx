import type { Project } from "#content/projects";
import { PromptSymbol } from "#components/terminal-parts/terminal-parts";
import { buildStatBars, formatLineCount } from "../commit-formatting";
import styles from "./source-viewer.module.css";
import { highlightTypeScript } from "./typescript-highlighter";

/** The `git show` line with the commit's diff stat, then the project's source file and its output. */
export function SourceViewer({ project }: { project: Project }) {
  const codeLines = highlightTypeScript(project.sourceCode);
  const stats = buildStatBars(project.commit.linesAdded, project.commit.linesRemoved);
  const filePath = `src/${project.id}.ts`;

  return (
    <div>
      <div class={styles.command}>
        <span class={styles.commandText}>
          <PromptSymbol /> git show {project.commit.hash}:{filePath}
        </span>
        <span class={styles.rule} aria-hidden="true"></span>
        <span class={styles.stat}>
          <span class={styles.bars} aria-hidden="true">
            <span class={styles.added}>{stats.added}</span>
            <span class={styles.removed}>{stats.removed}</span>
          </span>
          <span>
            <span class={styles.added}>+{formatLineCount(project.commit.linesAdded)}</span>{" "}
            <span class={styles.removed}>−{formatLineCount(project.commit.linesRemoved)}</span> ·{" "}
            {project.commit.filesChanged} files
          </span>
        </span>
      </div>

      <div class={styles.viewer}>
        <div class={styles.titleBar}>
          <span class={styles.filename}>
            <span class={styles.dot} aria-hidden="true"></span>
            {filePath}
          </span>
          <span class={styles.language}>typescript</span>
        </div>

        <div class={styles.body}>
          <div class={styles.lineNumbers} aria-hidden="true">
            {codeLines.map((_, index) => (
              <div>{index + 1}</div>
            ))}
          </div>
          <div class={styles.codeColumn}>
            <div class={styles.lineHighlight} data-source-line-highlight aria-hidden="true"></div>
            <div class={styles.code} data-source-code>
              {codeLines.map((code) => (
                <div class={styles.line} data-source-line>
                  {code}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div class={styles.outputPanel}>
          <div class={styles.outputLabel}>output</div>
          <div class={styles.output} data-source-output>
            {project.consoleOutput.map((line) => (
              <div class={`${styles.outputLine} ${outputLineVariant(line)}`} data-source-output-line>
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function outputLineVariant(line: string): string | undefined {
  if (line.startsWith("›")) return styles.outputLineCommand;
  if (line.includes("✓")) return styles.outputLineSuccess;
  return styles.outputLineBody;
}
