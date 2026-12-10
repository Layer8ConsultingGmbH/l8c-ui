/** A month of a year; `m` runs from 0 (January) to 11 */
export interface YearMonth {
  y: number;
  m: number;
}

/** Months since year 0, so that months of different years compare and add up */
export const monthIndex = (value: YearMonth): number => value.y * 12 + value.m;

export const fromMonthIndex = (index: number): YearMonth => ({
  y: Math.floor(index / 12),
  m: ((index % 12) + 12) % 12,
});
