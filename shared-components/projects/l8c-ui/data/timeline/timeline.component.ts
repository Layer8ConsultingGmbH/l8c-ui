import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cIconComponent } from '@l8c/ui/data/icon';
import { L8cTooltipDirective } from '@l8c/ui/feedback/tooltip';
import {
  BooleanInput,
  StringInput,
  arrayInput,
  booleanInput,
  isoDateInput,
  oneOf,
  stringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';
import {
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  TIMELINE_LANGS,
  TimelineLang,
  WEEKDAY_NAMES,
  addDays,
  daysBetween,
  formatDay,
  isIsoDate,
  isoOf,
  isoWeek,
  localToday,
  monthEnd,
  monthStart,
  utcDate,
} from './timeline-dates';
import {
  TIMELINE_LEVELS,
  TIMELINE_SORTS,
  TIMELINE_STATES,
  TimelineClosedDay,
  TimelineEntry,
  TimelineLevel,
  TimelineRow,
  TimelineSort,
} from './timeline.model';

const SELECTOR = 'l8c-timeline';
const NAME_WIDTH = 176;
const DAYS_INSET = 4;
const FALLBACK_WIDTH = 850;
const MAX_DAYS = 366;
const MIN_DAY_WIDTH: Record<TimelineLevel, number> = { days: 26, weeks: 8, months: 2 };
const FINE_DAY_WIDTH = 6;
const BAR_LABEL_WIDTH = 76;

type HalfDay = 'off' | 'empty' | 'present' | 'absent' | 'requested';

interface HeaderText {
  label: string;
  title: string;
}

interface DayCell {
  col: string;
  weekday: string;
  day: string;
  closed: boolean;
  today: boolean;
  title: string | null;
}

interface OffDay {
  col: string;
  title: string | null;
}

interface Bar {
  start: number;
  state: 'present' | 'absent' | 'requested';
  col: string;
  label: string;
  tip: string;
}

const rowsArray = arrayInput<TimelineRow>(SELECTOR, 'rows');
const closedDaysArray = arrayInput<TimelineClosedDay>(SELECTOR, 'closedDays');

function isEntry(entry: TimelineEntry | null | undefined): boolean {
  return (
    !!entry &&
    isIsoDate(entry.from) &&
    isIsoDate(entry.to) &&
    entry.from <= entry.to &&
    (TIMELINE_STATES as readonly string[]).includes(entry.state)
  );
}

function readRows(value: readonly TimelineRow[] | null | undefined): TimelineRow[] {
  const notObjects: unknown[] = [];
  const notArrays: unknown[] = [];
  const invalidEntries: unknown[] = [];
  const rows: TimelineRow[] = [];
  for (const row of rowsArray(value)) {
    if (typeof row !== 'object' || Array.isArray(row)) {
      notObjects.push(row);
      continue;
    }
    const given: unknown = row.entries;
    const entries: TimelineEntry[] = Array.isArray(given) ? given : [];
    if (!Array.isArray(given) && given !== null && given !== undefined) {
      notArrays.push(given);
    }
    const valid = entries.filter(isEntry);
    invalidEntries.push(...entries.filter((entry) => !isEntry(entry)));
    rows.push(
      entries === given && valid.length === entries.length ? row : { ...row, entries: valid },
    );
  }
  if (notObjects.length) {
    warnInvalidInput(SELECTOR, 'rows', notObjects, 'ignored rows that are not objects');
  }
  if (notArrays.length) {
    warnInvalidInput(SELECTOR, 'rows', notArrays, 'entries is not an array, using []');
  }
  if (invalidEntries.length) {
    warnInvalidInput(
      SELECTOR,
      'rows',
      invalidEntries,
      'ignored entries without a valid from, to and state',
    );
  }
  return rows;
}

function readClosedDays(
  value: readonly TimelineClosedDay[] | null | undefined,
): TimelineClosedDay[] {
  const days = closedDaysArray(value);
  const valid = days.filter((day) => isIsoDate(day?.date));
  if (valid.length !== days.length) {
    warnInvalidInput(SELECTOR, 'closedDays', value, 'ignored days without an ISO date');
  }
  return valid;
}

function readLang(value: string | null | undefined): TimelineLang {
  if (value === null || value === undefined || value === '') {
    return 'en';
  }
  const language = typeof value === 'string' ? value.trim().toLowerCase().split(/[-_]/)[0] : '';
  if ((TIMELINE_LANGS as readonly string[]).includes(language)) {
    return language as TimelineLang;
  }
  warnInvalidInput(SELECTOR, 'lang', value, 'expected "en" or "de", using "en"');
  return 'en';
}

function span(start: number, days: number): string {
  return `${2 + 2 * start} / span ${2 * days}`;
}

function isWeekend(date: Date): boolean {
  const weekday = date.getUTCDay();
  return weekday === 0 || weekday === 6;
}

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

/**
 * Availability of a team over a period, one row per person: present, absent
 * and requested as bars on half-day columns, weekends and closed days hatched,
 * today as a line, thin lines at the columns of the detail level. The detail
 * level sets the header rows; a long period scrolls sideways under the sticky
 * names, which a switch above them sorts A to Z or Z to A. The page owns the
 * other controls.
 */
@Component({
  selector: 'l8c-timeline',
  imports: [NgTemplateOutlet, L8cIconComponent, L8cTooltipDirective],
  templateUrl: './timeline.component.html',
  styleUrls: ['./timeline.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.aria-label]': 'ariaLabel()',
  },
})
export class L8cTimelineComponent {
  /** One row per person; sorted by name unless `sortable` is off, rows with `pinned` first */
  readonly rows = input<TimelineRow[], readonly TimelineRow[] | null | undefined>([], {
    transform: readRows,
  });
  /** First day shown (ISO date); default the first day of the month of `today` */
  readonly from = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'from'),
  });
  /** Last day shown, inclusive; default the last day of the month of `today`, at most 366 days */
  readonly to = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'to'),
  });
  /** Detail level: header rows and the narrowest day; default `days` */
  readonly level = input<TimelineLevel, TimelineLevel | null | undefined>('days', {
    transform: oneOf(SELECTOR, 'level', TIMELINE_LEVELS, 'days'),
  });
  /** The day marked as today (ISO date); default the local current date, read once on creation */
  readonly today = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'today'),
  });
  /** Non-working days besides Saturday and Sunday, for example public holidays */
  readonly closedDays = input<TimelineClosedDay[], readonly TimelineClosedDay[] | null | undefined>(
    [],
    { transform: readClosedDays },
  );
  /** Draws present on every working half-day without an entry */
  readonly showPresent = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'showPresent', true),
  });
  readonly showLegend = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'showLegend', true),
  });
  /** Language of the month and weekday names: `en` (default) or `de` */
  readonly lang = input<TimelineLang, string | null | undefined>('en', { transform: readLang });
  /** Accessible name of the whole timeline */
  readonly ariaLabel = input<string, StringInput>('Availability', {
    transform: stringInput(SELECTOR, 'ariaLabel', 'Availability'),
  });
  readonly presentLabel = input<string, StringInput>('Present', {
    transform: stringInput(SELECTOR, 'presentLabel', 'Present'),
  });
  readonly absentLabel = input<string, StringInput>('Absent', {
    transform: stringInput(SELECTOR, 'absentLabel', 'Absent'),
  });
  readonly requestedLabel = input<string, StringInput>('Requested', {
    transform: stringInput(SELECTOR, 'requestedLabel', 'Requested'),
  });
  readonly halfDayLabel = input<string, StringInput>('Half day', {
    transform: stringInput(SELECTOR, 'halfDayLabel', 'Half day'),
  });
  /** Legend entry of the hatched days */
  readonly closedLabel = input<string, StringInput>('Weekend or public holiday', {
    transform: stringInput(SELECTOR, 'closedLabel', 'Weekend or public holiday'),
  });
  readonly todayLabel = input<string, StringInput>('Today', {
    transform: stringInput(SELECTOR, 'todayLabel', 'Today'),
  });
  /** Long week header, "Week 50" */
  readonly weekLabel = input<string, StringInput>('Week', {
    transform: stringInput(SELECTOR, 'weekLabel', 'Week'),
  });
  /** Short week header, "W50"; "KW" in German */
  readonly weekShortLabel = input<string, StringInput>('W', {
    transform: stringInput(SELECTOR, 'weekShortLabel', 'W'),
  });
  /** Tooltip note on a first day that starts at noon */
  readonly fromNoonLabel = input<string, StringInput>('from noon', {
    transform: stringInput(SELECTOR, 'fromNoonLabel', 'from noon'),
  });
  /** Tooltip note on a last day that ends at noon */
  readonly untilNoonLabel = input<string, StringInput>('until noon', {
    transform: stringInput(SELECTOR, 'untilNoonLabel', 'until noon'),
  });
  /** Between the first and the last day in a tooltip */
  readonly rangeSeparator = input<string, StringInput>('to', {
    transform: stringInput(SELECTOR, 'rangeSeparator', 'to'),
  });
  /** Shown when `rows` is empty */
  readonly emptyLabel = input<string, StringInput>('No entries', {
    transform: stringInput(SELECTOR, 'emptyLabel', 'No entries'),
  });
  /** Sorts the rows by name with a switch above the names; off keeps the given order */
  readonly sortable = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'sortable', true),
  });
  /** Order of the names, `asc` (default) or `desc`; the switch changes it, `[(sort)]` follows it */
  readonly sort = model<TimelineSort>('asc');
  /** Accessible name of the sort switch, followed by the current order: "Sort names: A–Z" */
  readonly sortLabel = input<string, StringInput>('Sort names', {
    transform: stringInput(SELECTOR, 'sortLabel', 'Sort names'),
  });
  readonly sortAscLabel = input<string, StringInput>('A–Z', {
    transform: stringInput(SELECTOR, 'sortAscLabel', 'A–Z'),
  });
  readonly sortDescLabel = input<string, StringInput>('Z–A', {
    transform: stringInput(SELECTOR, 'sortDescLabel', 'Z–A'),
  });

  private readonly width = signal(0);
  private cutRange = '';
  private invalidSort: unknown = 'asc';

  private readonly createdDay = localToday();
  private readonly currentDay = computed(() => this.today() ?? this.createdDay);

  private readonly range = computed(() => {
    const today = this.currentDay();
    const from = this.from() ?? monthStart(today);
    const wanted = this.to() ?? monthEnd(today);
    const last = addDays(from, MAX_DAYS - 1);
    let to = wanted < from ? from : wanted;
    if (to > last) {
      if (this.cutRange !== `${from}/${to}`) {
        this.cutRange = `${from}/${to}`;
        warnInvalidInput(SELECTOR, 'to', wanted, `longer than ${MAX_DAYS} days, ending on ${last}`);
      }
      to = last;
    }
    return { from, to, count: daysBetween(from, to) + 1 };
  });

  protected readonly layout = computed(() => {
    const { from, to, count } = this.range();
    const level = this.level();
    const lang = this.lang();
    const today = this.currentDay();
    const closed = new Map(this.closedDays().map((day) => [day.date, day.label ?? '']));
    const minDay = MIN_DAY_WIDTH[level];
    const available =
      this.width() > 0 ? this.width() - NAME_WIDTH - 2 * DAYS_INSET : FALLBACK_WIDTH;
    const dayWidth = Math.max(minDay, available / count);
    const fine = dayWidth >= FINE_DAY_WIDTH;

    const isos: string[] = [];
    const off: boolean[] = [];
    const days: DayCell[] = [];
    const offDays: OffDay[] = [];
    const yearStarts: number[] = [];
    const monthStarts: number[] = [];
    const weekStarts: number[] = [];
    const date = utcDate(from);
    for (let i = 0; i < count; i++, date.setUTCDate(date.getUTCDate() + 1)) {
      const iso = isoOf(date);
      const weekday = date.getUTCDay();
      const closedLabel = closed.get(iso);
      const isOff = isWeekend(date) || closedLabel !== undefined;
      isos.push(iso);
      off.push(isOff);
      if (i === 0 || (date.getUTCMonth() === 0 && date.getUTCDate() === 1)) {
        yearStarts.push(i);
      }
      if (i === 0 || date.getUTCDate() === 1) {
        monthStarts.push(i);
      }
      if (i === 0 || weekday === 1) {
        weekStarts.push(i);
      }
      if (isOff && fine) {
        offDays.push({ col: span(i, 1), title: closedLabel || null });
      }
      if (level === 'days') {
        days.push({
          col: span(i, 1),
          weekday: WEEKDAY_NAMES[lang][weekday].slice(0, 2),
          day: String(date.getUTCDate()),
          closed: isOff,
          today: iso === today,
          title: closedLabel || null,
        });
      }
    }

    const cells = (starts: number[], describe: (iso: string, px: number) => HeaderText) =>
      starts.map((start, k) => {
        const length = (starts[k + 1] ?? count) - start;
        return { col: span(start, length), ...describe(isos[start], length * dayWidth) };
      });

    const years =
      level === 'months'
        ? cells(yearStarts, (iso, px) => {
            const year = iso.slice(0, 4);
            return { label: px >= 52 ? year : '', title: year };
          })
        : [];
    const months = cells(monthStarts, (iso, px) => {
      const year = iso.slice(0, 4);
      const month = utcDate(iso).getUTCMonth();
      const short = MONTH_SHORT_NAMES[lang][month];
      const full = `${MONTH_NAMES[lang][month]} ${year}`;
      if (level === 'months') {
        return { label: px >= 40 ? short : px >= 18 ? short.charAt(0) : '', title: full };
      }
      const label = px >= 130 ? full : px >= 84 ? `${short} ${year}` : px >= 44 ? short : '';
      return { label, title: full };
    });
    const weekLabel = this.weekLabel();
    const weekShortLabel = this.weekShortLabel();
    const weekLongMin = 64 + 9 * Math.max(0, weekLabel.length - 'Week'.length);
    const weekShortMin = 34 + 9 * Math.max(0, weekShortLabel.length - 'W'.length);
    const weeks =
      level === 'months'
        ? []
        : cells(weekStarts, (iso, px) => {
            const week = isoWeek(utcDate(iso));
            const long = `${weekLabel} ${week}`;
            const short = `${weekShortLabel}${week}`;
            return {
              label: level === 'days' && px >= weekLongMin ? long : px >= weekShortMin ? short : '',
              title: long,
            };
          });

    const lines =
      level === 'days'
        ? days.map((day) => day.col)
        : (level === 'weeks' ? weeks : months).map((cell) => cell.col);
    const monthLines =
      level === 'months'
        ? []
        : monthStarts
            .filter((start) => start > 0 && !weekStarts.includes(start))
            .map((start) => span(start, 1));

    const isOffDay = (iso: string): boolean => isWeekend(utcDate(iso)) || closed.has(iso);
    const lead = daysToWorkingDay(from, -1, isOffDay);
    const trail = daysToWorkingDay(to, 1, isOffDay);
    const todayIndex = daysBetween(from, today);
    return {
      count,
      isos,
      dayWidth,
      fine,
      scrolls: count * minDay > available,
      bridging: {
        from: addDays(from, -lead),
        to: addDays(to, trail),
        lead,
        off: [
          ...Array.from({ length: lead }, (_, k) => isOffDay(addDays(from, k - lead))),
          ...off,
          ...Array.from({ length: trail }, (_, k) => isOffDay(addDays(to, k + 1))),
        ],
      },
      columns: `${NAME_WIDTH + DAYS_INSET}px repeat(${2 * count}, minmax(0, 1fr))`,
      minWidth: Math.ceil(NAME_WIDTH + 2 * DAYS_INSET + count * minDay),
      years,
      months,
      weeks,
      days,
      offDays,
      lines,
      monthLines,
      todayCol: todayIndex >= 0 && todayIndex < count ? span(todayIndex, 1) : null,
    };
  });

  protected readonly order = computed<TimelineSort>(() => {
    const sort = this.sort();
    if ((TIMELINE_SORTS as readonly unknown[]).includes(sort)) {
      return sort;
    }
    if (this.invalidSort !== sort) {
      this.invalidSort = sort;
      warnInvalidInput(SELECTOR, 'sort', sort, 'expected "asc" or "desc", using "asc"');
    }
    return 'asc';
  });

  protected readonly sortView = computed(() => {
    const descending = this.order() === 'desc';
    const current = descending ? this.sortDescLabel() : this.sortAscLabel();
    const next = descending ? this.sortAscLabel() : this.sortDescLabel();
    return {
      icon: descending ? ('arrow-up' as const) : ('arrow-down' as const),
      text: current,
      label: `${this.sortLabel()}: ${current}`,
      title: `${this.sortLabel()}: ${next}`,
    };
  });

  private readonly orderedRows = computed(() => {
    const rows = this.rows();
    if (!this.sortable()) {
      return rows;
    }
    const collator = new Intl.Collator(this.lang(), { sensitivity: 'base', numeric: true });
    const direction = this.order() === 'desc' ? -1 : 1;
    return rows
      .map((row, index) => ({ row, index }))
      .sort(
        (a, b) =>
          Number(!!b.row.pinned) - Number(!!a.row.pinned) ||
          (a.row.pinned
            ? 0
            : direction * collator.compare(String(a.row.name ?? ''), String(b.row.name ?? ''))) ||
          a.index - b.index,
      )
      .map(({ row }) => row);
  });

  protected readonly rowViews = computed(() => {
    const { count, isos, bridging, dayWidth, fine } = this.layout();
    const { from, to, lead, off } = bridging;
    const base: HalfDay = this.showPresent() ? 'present' : 'empty';
    const lang = this.lang();
    const labels = { absent: this.absentLabel(), requested: this.requestedLabel() };
    const fromNoon = ` (${this.fromNoonLabel()})`;
    const untilNoon = ` (${this.untilNoonLabel()})`;
    const separator = ` ${this.rangeSeparator()} `;

    return this.orderedRows().map((row) => {
      const rank = new Uint8Array(2 * off.length);
      for (const entry of row.entries) {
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
        if (before !== undefined && before === halves[end + 1] && (before !== 'present' || !fine)) {
          bridged.fill(before, start, end + 1);
        }
        start = end;
      }

      const filled = bridged.slice(2 * lead, 2 * (lead + count));
      const bars: Bar[] = [];
      for (let start = 0; start < filled.length; start++) {
        const state = filled[start];
        let end = start;
        while (filled[end + 1] === state) {
          end++;
        }
        const col = `${2 + start} / ${3 + end}`;
        if (state === 'present') {
          bars.push({ start, state, col, label: '', tip: '' });
        } else if (state === 'absent' || state === 'requested') {
          const firstDay = isos[start >> 1];
          const lastDay = isos[end >> 1];
          const head = formatDay(firstDay, lang) + (start % 2 ? fromNoon : '');
          const tail = end % 2 ? '' : untilNoon;
          const period =
            firstDay === lastDay ? head + tail : head + separator + formatDay(lastDay, lang) + tail;
          const wide = ((end - start + 1) * dayWidth) / 2 >= BAR_LABEL_WIDTH;
          bars.push({
            start,
            state,
            col,
            label: wide ? labels[state] : '',
            tip: `${row.name}: ${labels[state]}, ${period}`,
          });
        }
        start = end;
      }

      const suffix = row.suffix ?? '';
      return {
        id: row.id,
        name: row.name,
        suffix,
        title: suffix ? `${row.name} ${suffix}` : row.name,
        bars,
      };
    });
  });

  protected readonly focusableScroller = computed(
    () =>
      this.layout().scrolls &&
      !this.rowViews().some((row) => row.bars.some((bar) => bar.state !== 'present')),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // jsdom has no ResizeObserver; the days then share the fallback width of 850px
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(([entry]) => this.width.set(entry.contentRect.width));
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected toggleSort(): void {
    this.sort.set(this.order() === 'asc' ? 'desc' : 'asc');
  }

  protected revealOnKeyboardFocus(event: FocusEvent): void {
    const bar = event.target as HTMLElement;
    if (bar.matches(':focus-visible')) {
      // jsdom has no scrollIntoView
      bar.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }
}
