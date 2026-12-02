import type { ProjectId } from "#content/projects";
import { CleanupScope } from "#lib/cleanup-scope";
import { findAllElements, findElement, requireElement } from "#lib/dom-queries";
import { forceStyleReflow } from "#lib/dom-rendering";
import { countUpNumber } from "#lib/motion/count-up-number";
import { holdElementInPlace, type ScrollAnchor } from "#lib/motion/hold-element-in-place";
import { formatMetricValue } from "./commit-formatting";
import { revealSourceLines, showAllSourceLines } from "./source-viewer/mount-source-viewer";

/** Extra height added to the measured content, so a small later layout change does not cut off its bottom. */
const BODY_HEIGHT_SLACK_PX = 48;
const ANCHOR_DURATION_MS = 1500;
const COUNT_UP_DURATION_MS = 1100;

export interface CommitRowsOptions {
  readonly initialOpenCommitId: ProjectId | null;
  readonly onOpenCommitChange: (id: ProjectId | null) => void;
  /** Ends the graph's draw at once. A row must be at its real height before it is measured. */
  readonly finishGraphDraw: () => void;
}

/** Opens and closes the commit rows in `graphRoot`, one at a time. */
export function mountCommitRows(graphRoot: HTMLElement, scope: CleanupScope, options: CommitRowsOptions): void {
  const rows = findAllElements(graphRoot, "[data-commit]");
  let openCommitId: ProjectId | null = null;
  let scrollAnchor: ScrollAnchor | null = null;
  let openRowScope: CleanupScope | null = null;
  scope.onDispose(() => openRowScope?.dispose());

  /**
   * Sets an open body's `max-height` to fit its content. It changes nothing when the body cannot be measured: a body
   * that is not laid out reports 0, and writing that would collapse an open commit.
   */
  const fitBody = (body: HTMLElement): void => {
    if (!body.offsetParent) return;
    const contentHeight = findElement(body, "[data-commit-body-inner]")?.scrollHeight ?? 0;
    if (contentHeight) body.style.maxHeight = `${contentHeight + BODY_HEIGHT_SLACK_PX}px`;
  };

  const setOpen = (nextId: ProjectId | null, animate: boolean): void => {
    const previousId = openCommitId;
    const isFullClose = nextId === null && previousId !== null;
    openCommitId = nextId;

    openRowScope?.dispose();
    openRowScope = null;

    for (const row of rows) {
      const id = commitIdOf(row);
      const isOpen = id === nextId;
      const body = requireElement(row, "[data-commit-body]");
      const toggle = requireElement<HTMLButtonElement>(row, "[data-commit-toggle]");

      row.toggleAttribute("data-open", isOpen);
      row.toggleAttribute("data-dimmed", nextId !== null && !isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.textContent = isOpen ? "close file" : "open file";

      if (!isOpen) {
        // A full close shrinks over time: dropping the height at once can clamp
        // the scroll position instantly, and that jump cannot be undone.
        collapseBody(body, isFullClose && id === previousId);
        continue;
      }

      openRowScope = new CleanupScope();

      // Stops a collapse that is still running, so the height below applies at once.
      body.removeAttribute("data-collapsing");
      // Claim the full height in one frame, so the page height changes once as the
      // anchor starts. The reveal comes from the inner content rising, not the height.
      fitBody(body);
      if (!animate) {
        showAllSourceLines(row);
        continue;
      }

      const inner = findElement(body, "[data-commit-body-inner]");
      if (inner) {
        inner.setAttribute("data-entering", "");
        forceStyleReflow(inner);
        inner.removeAttribute("data-entering");
      }

      countUpMetrics(row, openRowScope);
      revealSourceLines(row, openRowScope);
    }
  };

  for (const row of rows) {
    const summary = requireElement(row, "[data-commit-summary]");
    const id = commitIdOf(row);

    scope.addEventListener(summary, "click", () => {
      scrollAnchor?.abort();
      options.finishGraphDraw();

      const previousId = openCommitId;
      const nextId = openCommitId === id ? null : id;
      const holdTop = summary.getBoundingClientRect().top;

      setOpen(nextId, true);
      options.onOpenCommitChange(nextId);

      if (previousId !== null && previousId !== id) {
        // Another commit was open. Its body collapsed at once and moved this row. Correct for
        // that now, so the anchor starts from a still target.
        const maximumScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const corrected = window.scrollY + summary.getBoundingClientRect().top - holdTop;
        window.scrollTo(0, Math.max(0, Math.min(maximumScrollY, corrected)));
      }

      scrollAnchor = holdElementInPlace(summary, holdTop, ANCHOR_DURATION_MS, scope);
    });
  }

  // Any scroll input from the visitor stops the anchor.
  for (const eventName of ["wheel", "touchstart", "keydown"]) {
    scope.addEventListener(window, eventName, () => scrollAnchor?.abort(), { passive: true });
  }

  const refitOpenCommit = (): void => {
    if (openCommitId === null) return;
    const row = rows.find((candidate) => commitIdOf(candidate) === openCommitId);
    const body = row ? findElement(row, "[data-commit-body]") : null;
    if (body) fitBody(body);
  };

  scope.addEventListener(window, "resize", refitOpenCommit);

  // The prerendered HTML shows every commit expanded, so it reads without JavaScript. Collapse it now.
  setOpen(options.initialOpenCommitId, false);
}

function commitIdOf(row: HTMLElement): ProjectId {
  return row.dataset["commit"] as ProjectId;
}

function collapseBody(body: HTMLElement, animated: boolean): void {
  if (animated) body.setAttribute("data-collapsing", "");
  body.style.maxHeight = "0px";
}

function countUpMetrics(row: HTMLElement, scope: CleanupScope): void {
  for (const element of findAllElements(row, "[data-commit-metric-value]")) {
    const targetValue = Number(element.dataset["commitMetricValue"]);
    const suffix = element.dataset["commitMetricSuffix"] ?? "";
    if (!Number.isFinite(targetValue)) continue;
    countUpNumber({
      element,
      targetValue,
      durationMs: COUNT_UP_DURATION_MS,
      formatValue: (value) => formatMetricValue(value, suffix),
      scope,
    });
  }
}
