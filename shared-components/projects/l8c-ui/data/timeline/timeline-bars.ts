import { MAX_DAYS, addDays, daysBetween } from './timeline-dates';
import { TimelineEntry } from './timeline.model';

export type BarState = 'present' | 'absent' | 'requested';

/** The shown days, widened to the next working day where they start or end on an off day */
export interface BarPeriod {
  from: string;
  to: string;
  /** Days before the first shown day */
  lead: number;
  /** Shown days */
  count: number;
  /** One flag per day from `from` to `to`: weekend or closed day */
  off: boolean[];
}

/** A run of half-days in one state; `start` and `end` count half-days from the first shown day, both inclusive */
export interface BarSpan {
  state: BarState;
  start: number;
  end: number;
}

type HalfDay = 'off' | 'empty' | BarState;

function daysToWorkingDay(edge: string, step: 1 | -1, isOff: (iso: string) => boolean): number {
  if (!isOff(edge)) {
    return 0;
  }
  for (let days = 1; days <= MAX_DAYS; days++) {
    if (!isOff(addDays(edge, step * days))) {
      return days;
    }
  }
  return 0;
}

export function barPeriod(from: string, to: string, isOff: (iso: string) => boolean): BarPeriod {
  const lead = daysToWorkingDay(from, -1, isOff);
  const trail = daysToWorkingDay(to, 1, isOff);
  const count = daysBetween(from, to) + 1;
  const first = addDays(from, -lead);
  return {
    from: first,
    to: addDays(to, trail),
    lead,
    count,
    off: Array.from({ length: lead + count + trail }, (_, day) => isOff(addDays(first, day))),
  };
}

/**
 * The bars of one row. Absent beats requested, requested beats present. A run of off days
 * joins the bar around it when both sides have the same state; present only joins when `fine` is off.
 */
export function barSpans(
  entries: readonly TimelineEntry[],
  period: BarPeriod,
  options: { showPresent: boolean; fine: boolean },
): BarSpan[] {
  const { from, to, lead, count, off } = period;
  const base: HalfDay = options.showPresent ? 'present' : 'empty';

  const rank = new Uint8Array(2 * off.length);
  for (const entry of entries) {
    if (entry.to < from || entry.from > to) {
      continue;
    }
    const afternoonOnly = entry.startsAtNoon && entry.from === entry.to;
    const first =
      entry.from < from ? 0 : 2 * daysBetween(from, entry.from) + (entry.startsAtNoon ? 1 : 0);
    const last =
      entry.to > to
        ? rank.length - 1
        : 2 * daysBetween(from, entry.to) + (entry.endsAtNoon && !afternoonOnly ? 0 : 1);
    const value = entry.state === 'absent' ? 2 : 1;
    for (let half = first; half <= last; half++) {
      rank[half] = Math.max(rank[half], value);
    }
  }
  const halves: HalfDay[] = Array.from(rank, (value, half) =>
    off[half >> 1] ? 'off' : value === 2 ? 'absent' : value === 1 ? 'requested' : base,
  );

  const bridged = halves.slice();
  for (let start = 0; start < halves.length; start++) {
    if (halves[start] !== 'off') {
      continue;
    }
    let end = start;
    while (halves[end + 1] === 'off') {
      end++;
    }
    const before = halves[start - 1];
    if (
      before !== undefined &&
      before === halves[end + 1] &&
      (before !== 'present' || !options.fine)
    ) {
      bridged.fill(before, start, end + 1);
    }
    start = end;
  }

  const shown = bridged.slice(2 * lead, 2 * (lead + count));
  const spans: BarSpan[] = [];
  for (let start = 0; start < shown.length; start++) {
    const state = shown[start];
    let end = start;
    while (shown[end + 1] === state) {
      end++;
    }
    if (state !== 'off' && state !== 'empty') {
      spans.push({ state, start, end });
    }
    start = end;
  }
  return spans;
}
