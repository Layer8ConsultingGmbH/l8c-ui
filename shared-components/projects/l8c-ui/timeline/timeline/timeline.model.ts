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
  entries: TimelineEntry[];
}

/** A non-working day besides Saturday and Sunday, for example a public holiday */
export interface TimelineClosedDay {
  date: string;
  label?: string;
}
