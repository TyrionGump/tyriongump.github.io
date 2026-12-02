import type { Project } from "#content/projects";
import { GraphRow } from "../graph/graph";
import { formatMetricValue } from "./commit-formatting";
import styles from "./commit-row.module.css";
import { SourceViewer } from "./source-viewer/source-viewer";

/** One project as a commit in the graph. A click on its summary opens its body: the story, the metrics and the code. */
export function CommitRow({ project }: { project: Project }) {
  const bodyId = `commit-body-${project.id}`;
  return (
    <GraphRow kind="commit" commitId={project.id} class={styles.root} nodeClass={styles.node}>
      <div class={styles.summary} data-commit-summary>
        <div class={styles.meta}>
          <span class={styles.hash}>{project.commit.hash}</span>
          <span class={styles.metaSeparator} aria-hidden="true">
            ·
          </span>
          <span class={styles.ref}>{project.id}</span>
          <span class={styles.year}>{project.year}</span>
        </div>
        <p class={styles.category}>{project.category}</p>
        <h2 class={styles.subject}>{project.name}</h2>
        <p class={styles.oneLiner}>{project.oneLiner}</p>
        <p class={styles.role}>{project.role.join(" · ")}</p>
        <p class={styles.stack}>{project.stack.join(" · ")}</p>
        <p class={styles.cueRow}>
          <button class={styles.cue} data-commit-toggle type="button" aria-expanded="true" aria-controls={bodyId}>
            open file
          </button>
        </p>
      </div>

      <div class={styles.body} data-commit-body id={bodyId}>
        <div class={styles.bodyInner} data-commit-body-inner>
          <div class={styles.story}>
            {project.story.map((section) => (
              <div class={styles.storySection}>
                <div class={styles.storyLabel}>{section.label}</div>
                <p class={styles.storyBody}>{section.body}</p>
              </div>
            ))}
          </div>
          <Metrics project={project} />
          <SourceViewer project={project} />
        </div>
      </div>
    </GraphRow>
  );
}

function Metrics({ project }: { project: Project }) {
  return (
    <div class={styles.metrics}>
      {project.metrics.map((metric) => (
        <div class={styles.metric}>
          <div
            class={styles.metricValue}
            data-commit-metric-value={metric.value}
            data-commit-metric-suffix={metric.suffix}
          >
            {formatMetricValue(metric.value, metric.suffix)}
          </div>
          <div class={styles.metricLabel}>{metric.label}</div>
        </div>
      ))}
    </div>
  );
}
