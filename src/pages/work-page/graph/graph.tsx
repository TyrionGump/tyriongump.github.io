import type { ComponentChildren } from "preact";

import { buildBranchCurvePath, buildTrunkPath, graphGeometry as geometry } from "./graph-geometry";
import styles from "./graph.module.css";

const NODE_CENTRE_X_TRUNK = geometry.trunkX + 1;
const NODE_CENTRE_X_BRANCH = geometry.branchX + 1;

/** HEAD is the top row, each commit branches off the trunk, and root is the first commit, at the bottom. */
export type GraphRowKind = "head" | "commit" | "root";

export interface GraphRowProps {
  kind: GraphRowKind;
  /** The project id of a commit row. Script finds the row by it. */
  commitId?: string;
  /** A class for the row element, from the module that renders the row. */
  class?: string | undefined;
  /** A class for the node, so that the row's module can light it, as an open commit does. */
  nodeClass?: string | undefined;
  /** A class for the text column. */
  textClass?: string | undefined;
  children: ComponentChildren;
}

/** One row of the graph: the rail on the left, and the row's text beside it, lined up with the node. */
export function GraphRow({ kind, commitId, class: rowClass, nodeClass, textClass, children }: GraphRowProps) {
  const Row = kind === "commit" ? "article" : "div";
  return (
    <Row class={classes(styles.row, rowClass)} data-graph-row={kind} data-commit={commitId}>
      <div class={styles.rail}>
        <Rail kind={kind} nodeClass={nodeClass} />
      </div>
      <div class={classes(styles.text, textClass)} data-graph-text style={textPadding(kind)}>
        {children}
      </div>
    </Row>
  );
}

function Rail({ kind, nodeClass }: { kind: GraphRowKind; nodeClass: string | undefined }) {
  if (kind === "head") {
    return (
      <>
        <div
          class={styles.trunk}
          data-graph-trunk
          style={`left:${geometry.trunkX}px; width:${geometry.railWidth}px; top:${geometry.headNodeY}px; bottom:0;`}
        ></div>
        <GraphNode
          class={classes(styles.headNode, nodeClass)}
          centreX={NODE_CENTRE_X_TRUNK}
          centreY={geometry.headNodeY}
        />
      </>
    );
  }

  if (kind === "root") {
    return (
      <>
        <div
          class={styles.trunk}
          data-graph-trunk
          style={`left:${geometry.trunkX}px; width:${geometry.railWidth}px; top:0; height:${geometry.rootNodeY}px;`}
        ></div>
        <GraphNode
          class={classes(styles.rootNode, nodeClass)}
          centreX={NODE_CENTRE_X_TRUNK}
          centreY={geometry.rootNodeY}
        />
      </>
    );
  }

  return (
    <>
      <svg class={styles.branch} height="100%" aria-hidden="true" focusable="false">
        {/* One group at one opacity, so nothing brightens where the branch meets the trunk. */}
        <g class={styles.strokes} fill="none" stroke-width={geometry.railWidth} stroke-linecap="butt">
          <path
            class={styles.path}
            data-graph-trunk-path
            d={buildTrunkPath()}
            stroke-dasharray={geometry.trunkPathLength}
            style={`--path-length:${geometry.trunkPathLength};`}
          ></path>
          <path
            class={styles.path}
            data-graph-curve-path
            d={buildBranchCurvePath()}
            stroke-dasharray={geometry.curvePathLength}
            style={`--path-length:${geometry.curvePathLength};`}
          ></path>
        </g>
      </svg>
      <GraphNode class={nodeClass} centreX={NODE_CENTRE_X_BRANCH} centreY={geometry.branchPeelY} />
    </>
  );
}

function GraphNode({
  class: extraClass,
  centreX,
  centreY,
}: {
  class: string | undefined;
  centreX: number;
  centreY: number;
}) {
  const size = geometry.nodeSize;
  return (
    <div
      class={classes(styles.node, extraClass)}
      data-graph-node
      style={`left:${centreX - size / 2}px; top:${centreY - size / 2}px; width:${size}px; height:${size}px;`}
    ></div>
  );
}

/** The top padding puts the text's first line level with the node. */
function textPadding(kind: GraphRowKind): string | undefined {
  if (kind === "commit") {
    return `padding-top:${geometry.branchPeelY - geometry.headNodeY}px; padding-bottom:${geometry.rowBottomPadding}px;`;
  }
  if (kind === "root") return `padding-top:${geometry.rootNodeY - geometry.headNodeY}px;`;
  return undefined;
}

function classes(...names: (string | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}
