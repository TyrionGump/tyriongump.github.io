// The build code that writes the prerendered HTML and the browser's count-up both use formatMetricValue, and both
// must end on the same string. This file does not touch the DOM, because it also runs in Node.

import type { ProjectMetric } from "#content/projects";

/** The locale for number formatting, fixed because Node and the browser can default to different locales. */
const NUMBER_LOCALE = "en-US";

export function formatMetricValue(value: number, suffix: ProjectMetric["suffix"]): string {
  if (suffix === "%") return `${value.toFixed(2)}%`;
  const rounded = Math.round(value);
  const formatted = rounded >= 1000 ? rounded.toLocaleString(NUMBER_LOCALE) : String(rounded);
  return formatted + suffix;
}

export function formatLineCount(value: number): string {
  return value.toLocaleString(NUMBER_LOCALE);
}

const STAT_BAR_WIDTH = 22;
const STAT_BAR_CHARACTER = "▊";

export interface StatBars {
  readonly added: string;
  readonly removed: string;
}

/**
 * The added and removed blocks of a commit's stat bar. At least one block is added, so a commit that only
 * removes lines still reads as a ratio.
 */
export function buildStatBars(linesAdded: number, linesRemoved: number): StatBars {
  const total = linesAdded + linesRemoved;
  const addedBlocks = total === 0 ? 1 : Math.max(1, Math.round((STAT_BAR_WIDTH * linesAdded) / total));
  return {
    added: STAT_BAR_CHARACTER.repeat(addedBlocks),
    removed: STAT_BAR_CHARACTER.repeat(STAT_BAR_WIDTH - addedBlocks),
  };
}
