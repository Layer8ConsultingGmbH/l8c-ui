import { YearMonth } from '@l8c/ui/internal/picker';

export const KINDS = ['year', 'month'] as const;

/** `year`: the value is a year (`2026`); `month`: the value is a month as "YYYY-MM" (`"2026-12"`) */
export type YearMonthPickerKind = (typeof KINDS)[number];
/** A year as number (`2026`) or a month as "YYYY-MM" (`"2026-12"`); a year can also be given as "YYYY" */
export type YearMonthValue = number | string;

export const DEFAULT_LABELS: Record<
  YearMonthPickerKind,
  { choose: string; prev: string; next: string; current: string }
> = {
  year: { choose: 'Choose year', prev: 'Previous year', next: 'Next year', current: 'This year' },
  month: {
    choose: 'Choose month',
    prev: 'Previous month',
    next: 'Next month',
    current: 'This month',
  },
};

export function parseYearMonth(value: unknown): YearMonth | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { y: Math.trunc(value), m: 0 } : null;
  }
  if (typeof value !== 'string') {
    return null;
  }
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const m = match[2] ? Number(match[2]) - 1 : 0;
  return m >= 0 && m <= 11 ? { y: Number(match[1]), m } : null;
}

export function formatYearMonth(value: YearMonth): string {
  return `${value.y}-${String(value.m + 1).padStart(2, '0')}`;
}
