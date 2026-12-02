import { CleanupScope } from "#lib/cleanup-scope";
import { findAllElements, findElement } from "#lib/dom-queries";
import { animateStyle } from "#lib/motion/animate-style";
import { BRANCH_CURVE_START_Y, graphGeometry as geometry, strokeDurationMs } from "./graph-geometry";

const DELAY_AFTER_HEAD_NODE_MS = 120;
const DELAY_TEXT_AFTER_BRANCH_MS = 140;
const TRUNK_PAUSE_AT_PEEL_MS = 80;

const CURVE_DURATION_MS = Math.round(geometry.curvePathLength / geometry.penSpeedPxPerMs);
const TO_PEEL_DURATION_MS = Math.round(BRANCH_CURVE_START_Y / geometry.penSpeedPxPerMs);

const TRUNK_UNDRAWN = "scaleY(0)";
const TRUNK_DRAWN = "scaleY(1)";

export interface GraphDrawController {
  /** Draws the graph row by row. Does nothing after the first call or after `snapToFinalState()`. */
  play(): void;
  snapToFinalState(): void;
}

export function mountGraph(graphRoot: HTMLElement, parentScope: CleanupScope): GraphDrawController {
  const drawScope = new CleanupScope();
  parentScope.onDispose(() => drawScope.dispose());

  let hasStarted = false;
  let hasSnapped = false;

  const rows = findAllElements(graphRoot, "[data-graph-row]");

  // A trunk path is a dash cut to its row's height, so it must be cut again when the row grows, as when a commit opens.
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) syncRowTrunk(entry.target as HTMLElement);
  });
  for (const row of rows) resizeObserver.observe(row);
  parentScope.onDispose(() => resizeObserver.disconnect());

  const drawTrunk = (trunk: HTMLElement): Promise<void> =>
    animateStyle(trunk, "transform", TRUNK_UNDRAWN, TRUNK_DRAWN, strokeDurationMs(trunk.offsetHeight), drawScope);

  async function drawHeadRow(row: HTMLElement): Promise<void> {
    reveal(row, "[data-graph-node]");
    await drawScope.delay(DELAY_AFTER_HEAD_NODE_MS);

    const trunk = findElement(row, "[data-graph-trunk]");
    if (!trunk) return;

    const trunkDrawn = drawTrunk(trunk);
    reveal(row, "[data-graph-text]");
    await trunkDrawn;
  }

  async function drawCommitRow(row: HTMLElement): Promise<void> {
    const trunkPath = findElement<SVGPathElement>(row, "[data-graph-trunk-path]");
    const curvePath = findElement<SVGPathElement>(row, "[data-graph-curve-path]");
    if (!trunkPath || !curvePath) return;

    const rowHeight = row.offsetHeight || 40;

    await animateStyle(
      trunkPath,
      "strokeDashoffset",
      trunkPathOffset(0),
      trunkPathOffset(BRANCH_CURVE_START_Y),
      TO_PEEL_DURATION_MS,
      drawScope,
    );

    await animateStyle(
      curvePath,
      "strokeDashoffset",
      String(geometry.curvePathLength),
      "0",
      CURVE_DURATION_MS,
      drawScope,
    );
    reveal(row, "[data-graph-node]");
    drawScope.setTimeout(() => reveal(row, "[data-graph-text]"), DELAY_TEXT_AFTER_BRANCH_MS);

    await drawScope.delay(TRUNK_PAUSE_AT_PEEL_MS);
    row.dataset["graphDrawn"] = "";
    await animateStyle(
      trunkPath,
      "strokeDashoffset",
      trunkPathOffset(BRANCH_CURVE_START_Y),
      trunkPathOffset(rowHeight),
      strokeDurationMs(rowHeight - BRANCH_CURVE_START_Y),
      drawScope,
    );
  }

  async function drawRootRow(row: HTMLElement): Promise<void> {
    const trunk = findElement(row, "[data-graph-trunk]");
    if (!trunk) return;

    await drawTrunk(trunk);
    reveal(row, "[data-graph-node]");
    reveal(row, "[data-graph-text]");
  }

  async function drawEveryRow(): Promise<void> {
    // A sum of fixed durations would run ahead of the stroke, or need padding that shows as a pause.
    /* oxlint-disable no-await-in-loop -- each row starts when the stroke above it ends */
    for (const row of rows) {
      const kind = row.dataset["graphRow"];
      if (kind === "head") await drawHeadRow(row);
      else if (kind === "root") await drawRootRow(row);
      else await drawCommitRow(row);
    }
    /* oxlint-enable no-await-in-loop */
  }

  return {
    play() {
      if (hasStarted) return;
      hasStarted = true;
      void drawEveryRow();
    },

    snapToFinalState() {
      if (hasSnapped) return;
      hasSnapped = true;
      hasStarted = true;
      // Stop the chain first, so no pending step lands on the finished state.
      drawScope.dispose();

      for (const row of rows) {
        const trunk = findElement(row, "[data-graph-trunk]");
        if (trunk) trunk.style.transform = TRUNK_DRAWN;

        const curvePath = findElement<SVGPathElement>(row, "[data-graph-curve-path]");
        if (curvePath) curvePath.style.strokeDashoffset = "0";

        finishRowTrunkPath(row);
        reveal(row, "[data-graph-node]");
        reveal(row, "[data-graph-text]");
      }
    },
  };
}

/** Does nothing until the draw starts the last part of the row's trunk. */
function syncRowTrunk(row: HTMLElement): void {
  if (!("graphDrawn" in row.dataset)) return;
  const path = findElement<SVGPathElement>(row, "[data-graph-trunk-path]");
  if (!path) return;
  path.style.strokeDashoffset = trunkPathOffset(row.offsetHeight);
}

function reveal(row: HTMLElement, selector: string): void {
  const element = findElement(row, selector);
  if (element) element.style.opacity = "1";
}

function trunkPathOffset(drawnLengthPx: number): string {
  return String(geometry.trunkPathLength - drawnLengthPx);
}

function finishRowTrunkPath(row: HTMLElement): void {
  row.dataset["graphDrawn"] = "";
  syncRowTrunk(row);
}
