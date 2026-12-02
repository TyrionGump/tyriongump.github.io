import { projects, workGraphProjectIds } from "#content/projects";
import { workCommandText, workHeadlineLines, workIntro } from "#content/work-page-content";
import { SiteFooter } from "#components/site-footer/site-footer";
import { Caret, GutterPromptLine } from "#components/terminal-parts/terminal-parts";
import { CommitRow } from "./commit-row/commit-row";
import { GraphRow } from "./graph/graph";
import styles from "./work-page.module.css";

export function WorkPage() {
  return (
    <div class={`${styles.root} site-column site-viewport-fill`}>
      <div class={styles.command}>
        <GutterPromptLine>
          <div>
            <span class={styles.commandText} data-work-command>
              {workCommandText}
            </span>
            <Caret />
          </div>
        </GutterPromptLine>
      </div>

      <div data-work-graph>
        <HeadRow />
        {workGraphProjectIds.map((id) => (
          <CommitRow project={projects[id]} />
        ))}
        <RootRow />
      </div>

      <div class={styles.footer}>
        <SiteFooter destination="personal" />
      </div>
    </div>
  );
}

function HeadRow() {
  return (
    <GraphRow kind="head" textClass={styles.headText}>
      <p class={styles.headRef}>HEAD → main</p>
      <h1 class={styles.headline}>
        {workHeadlineLines.map((line, index) =>
          index === 0 ? (
            line
          ) : (
            <>
              <br />
              {line}
            </>
          ),
        )}
      </h1>
      <p class={styles.intro}>{workIntro}</p>
    </GraphRow>
  );
}

function RootRow() {
  return (
    <GraphRow kind="root" textClass={styles.rootCommitText}>
      <span>0f21a8c</span>
      <span class={styles.rootCommitSeparator}>·</span>
      <span class={styles.rootCommitSubject}>hello world</span>
      <span class={styles.rootCommitSeparator}>·</span>
      <span>Jan 2025</span>
    </GraphRow>
  );
}
