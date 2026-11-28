import { describe, expect, it } from "vitest";

import { BRANCH_CURVE_START_Y, buildBranchCurvePath, graphGeometry, strokeDurationMs } from "./graph-geometry";

describe("strokeDurationMs", () => {
  it("is length divided by the pen speed", () => {
    // The pen moves at 0.46 px/ms. Durations round to whole milliseconds.
    expect(strokeDurationMs(229)).toBe(498);
    expect(strokeDurationMs(42)).toBe(91);
    expect(strokeDurationMs(323)).toBe(702);
  });

  it("holds one constant speed across wildly different lengths", () => {
    const speeds = [60, 120, 240, 480, 700].map((length) => length / strokeDurationMs(length));
    for (const speed of speeds) {
      expect(speed).toBeCloseTo(graphGeometry.penSpeedPxPerMs, 2);
    }
  });

  it("clamps a very short stroke so it still reads as a stroke, not a blink", () => {
    expect(strokeDurationMs(1)).toBe(graphGeometry.minimumStrokeDurationMs);
  });

  it("clamps a very long stroke so a tall row does not stall the sequence", () => {
    expect(strokeDurationMs(100000)).toBe(graphGeometry.maximumStrokeDurationMs);
  });
});

describe("buildBranchCurvePath", () => {
  it("leaves the trunk vertically before bending, so the branch grows out of it", () => {
    const path = buildBranchCurvePath();
    const startX = graphGeometry.trunkX + 1;
    const expectedPrefix = `M ${startX} ${BRANCH_CURVE_START_Y} C ${startX} `;
    expect(path.slice(0, expectedPrefix.length)).toBe(expectedPrefix);
  });

  it("lands the branch exactly on its node", () => {
    const expectedEnding = `${graphGeometry.branchX + 1} ${graphGeometry.branchPeelY}`;
    expect(buildBranchCurvePath().slice(-expectedEnding.length)).toBe(expectedEnding);
  });
});
