import { describe, expect, it } from "vitest";

import { buildStatBars, formatLineCount, formatMetricValue } from "./commit-formatting";

// The number of blocks in a full stat bar. It matches STAT_BAR_WIDTH in commit-formatting.ts.
const FULL_BAR_WIDTH = 22;

describe("formatMetricValue", () => {
  it("gives percentages two decimals", () => {
    expect(formatMetricValue(99.99, "%")).toBe("99.99%");
    expect(formatMetricValue(99.9, "%")).toBe("99.90%");
  });

  it("groups thousands", () => {
    expect(formatMetricValue(12000, "")).toBe("12,000");
  });

  it("leaves values under a thousand ungrouped", () => {
    expect(formatMetricValue(999, "")).toBe("999");
    expect(formatMetricValue(840, "ms")).toBe("840ms");
  });

  it("renders zero, which is a real metric here", () => {
    expect(formatMetricValue(0, "")).toBe("0");
  });

  it("rounds intermediate count-up values so digits never flicker mid-animation", () => {
    expect(formatMetricValue(11999.6, "")).toBe("12,000");
  });
});

describe("formatLineCount", () => {
  it("groups thousands", () => {
    expect(formatLineCount(12400)).toBe("12,400");
    expect(formatLineCount(940)).toBe("940");
  });
});

describe("buildStatBars", () => {
  it("splits the full bar in proportion to the lines added and removed", () => {
    // 12,400 of 15,580 changed lines is about 80%, so 18 of the 22 blocks.
    const bars = buildStatBars(12400, 3180);
    expect(bars.added.length).toBe(18);
    expect(bars.removed.length).toBe(4);
  });

  it("always shows at least one added block, so a deletion still reads as a ratio", () => {
    const bars = buildStatBars(1, 100000);
    expect(bars.added.length).toBe(1);
    expect(bars.removed.length).toBe(FULL_BAR_WIDTH - 1);
  });

  it("survives a commit that changed nothing rather than dividing by zero", () => {
    const bars = buildStatBars(0, 0);
    expect(bars.added.length + bars.removed.length).toBe(FULL_BAR_WIDTH);
    expect(bars.added.length).toBe(1);
  });
});
