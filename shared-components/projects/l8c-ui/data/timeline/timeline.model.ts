export const TIMELINE_LEVELS = ['days', 'weeks', 'months'] as const;

/** Detail level: header rows and the narrowest day column */
export type TimelineLevel = (typeof TIMELINE_LEVELS)[number];

export const TIMELINE_STATES = ['absent', 'requested'] as const;

export type TimelineState = (typeof TIMELINE_STATES)[number];

/** A period of one state, both days inclusive as ISO dates (`YYYY-MM-DD`) */
export interface TimelineEntry {
  from: string;
  to: string;
  state: TimelineState;
  /** The first day counts from noon (afternoon only) */
  startsAtNoon?: boolean;
  /** The last day counts until noon (morning only) */
  endsAtNoon?: boolean;
}

/** One row per person; `suffix` is muted text after the name, for example "(you)" */
export interface TimelineRow {
  id: string;
  name: string;
  suffix?: string;
  /** Stays above the rows sorted by name, for example the own row */
  pinned?: boolean;
  entries: TimelineEntry[];
}

export const TIMELINE_SORTS = ['asc', 'desc'] as const;

/** Order of the names: `asc` A to Z, `desc` Z to A */
export type TimelineSort = (typeof TIMELINE_SORTS)[number];

/** A non-working day besides Saturday and Sunday, for example a public holiday */
export interface TimelineClosedDay {
  /** ISO date (`YYYY-MM-DD`) */
  date: string;
  /** Tooltip of the day, for example the name of the holiday */
  label?: string;
}
