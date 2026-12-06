import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { L8cIconComponent } from '@l8c/ui/core';
import {
  BooleanInput,
  StringInput,
  booleanInput,
  oneOf,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';
import { MONTHS, MONTHS_LONG, PickerLang } from '../date-picker/date-format';
import { YEARS_PER_VIEW, pickerLangInput, yearBlockStart } from '../picker/calendar';
import { showPanel } from '../picker/popover';

const SELECTOR = 'l8c-year-month-picker';
const KINDS = ['year', 'month'] as const;

/** `year`: the value is a year (`2026`); `month`: the value is a month as "YYYY-MM" (`"2026-12"`) */
export type YearMonthPickerKind = (typeof KINDS)[number];
/** A year as number (`2026`) or a month as "YYYY-MM" (`"2026-12"`); a year can also be given as "YYYY" */
export type YearMonthValue = number | string;

/** What the panel shows: the twelve months of a year or a block of twelve years */
export type YearMonthPickerView = 'months' | 'years';

/** A year and a month (0–11); a year alone has month 0 */
interface YearMonth {
  y: number;
  m: number;
}

const DEFAULT_LABELS: Record<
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

const pad = (value: number) => String(value).padStart(2, '0');

/** 2026 → { y: 2026, m: 0 }; "2026-12" → { y: 2026, m: 11 }; "2026" → { y: 2026, m: 0 }; anything else → null */
function parseYearMonth(value: unknown): YearMonth | null {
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

/** Transform of `min` and `max`: a year or a "YYYY-MM" month, invalid values warn and are ignored */
function boundInput(name: 'min' | 'max') {
  return (value: YearMonthValue | null | undefined): YearMonth | null => {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const parsed = parseYearMonth(value);
    if (!parsed) {
      warnInvalidInput(SELECTOR, name, value, 'expected a year or "YYYY-MM", ignoring it');
    }
    return parsed;
  };
}

const monthIndex = (p: YearMonth) => p.y * 12 + p.m;
const fromMonthIndex = (index: number): YearMonth => ({
  y: Math.floor(index / 12),
  m: ((index % 12) + 12) % 12,
});

interface PanelMonth {
  index: number;
  label: string;
  name: string;
  selected: boolean;
  current: boolean;
  cursor: boolean;
  disabled: boolean;
}

interface PanelYear {
  year: number;
  selected: boolean;
  current: boolean;
  cursor: boolean;
  disabled: boolean;
}

/**
 * Picks one year or one month with one click in an overview instead of
 * stepping with arrows. Made for the header of a card, next to its title
 * (`slot="title-addon"` of `l8c-card`): "My vacation ‹ 2026 ⌄ ›",
 * "Team calendar ‹ December 2026 ⌄ ›". The value is a framed control in body
 * size, a step below the card title, so the title leads.
 *
 * `kind="year"`: the value is a year (number), the panel shows a block of
 * twelve years. `kind="month"`: the value is "YYYY-MM", the panel shows the
 * twelve months of a year and its title opens the years. Same grids, marking
 * and keys as the month and year views of `l8c-date-picker`. The small arrows
 * beside the value (`stepper`) step one year or month and stop at `min` and
 * `max`. Without a value the current year or month is shown.
 *
 * Keyboard: Enter, Space or ArrowDown on the value opens the panel with the
 * focus on the chosen value. In the grid the arrows move by one and by row,
 * PageUp/PageDown by year or block, Home/End to the row's ends, Enter picks.
 * Escape goes back from the years to the months, otherwise closes and returns
 * the focus to the value. Works with `[(value)]` and as a form control.
 */
@Component({
  selector: 'l8c-year-month-picker',
  imports: [L8cIconComponent],
  templateUrl: './year-month-picker.component.html',
  styleUrls: ['./year-month-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cYearMonthPickerComponent),
      multi: true,
    },
  ],
})
export class L8cYearMonthPickerComponent implements ControlValueAccessor {
  readonly kind = input<YearMonthPickerKind, YearMonthPickerKind | null | undefined>('year', {
    transform: oneOf(SELECTOR, 'kind', KINDS, 'year'),
  });
  /** A year (`kind="year"`) or "YYYY-MM" (`kind="month"`); `null` shows the current year or month */
  readonly value = model<YearMonthValue | null>(null);
  /** Earliest selectable year or month, same type as the value */
  readonly min = input<YearMonth | null, YearMonthValue | null | undefined>(null, {
    transform: boundInput('min'),
  });
  /** Latest selectable year or month, same type as the value */
  readonly max = input<YearMonth | null, YearMonthValue | null | undefined>(null, {
    transform: boundInput('max'),
  });
  /** Language of the month names; unknown languages fall back to English */
  readonly lang = input<PickerLang, PickerLang | string | null | undefined>('en', {
    transform: pickerLangInput(SELECTOR),
  });
  /** The arrows beside the value that step one year or month; default on */
  readonly stepper = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'stepper'),
  });
  // Writable input: also set internally by setDisabledState
  readonly disabled = model<boolean>(false);

  /** Accessible name of the value and the panel; default "Choose year" / "Choose month" */
  readonly chooseLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'chooseLabel'),
  });
  /** Left arrow; default "Previous year" / "Previous month" */
  readonly prevLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'prevLabel'),
  });
  /** Right arrow; default "Next year" / "Next month" */
  readonly nextLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'nextLabel'),
  });
  /** Footer action back to the current value; default "This year" / "This month" */
  readonly currentLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'currentLabel'),
  });
  /** Title of the month view, which opens the years (`kind="month"`) */
  readonly chooseYearLabel = input<string, StringInput>('Choose year', {
    transform: stringInput(SELECTOR, 'chooseYearLabel', 'Choose year'),
  });
  readonly prevYearLabel = input<string, StringInput>('Previous year', {
    transform: stringInput(SELECTOR, 'prevYearLabel', 'Previous year'),
  });
  readonly nextYearLabel = input<string, StringInput>('Next year', {
    transform: stringInput(SELECTOR, 'nextYearLabel', 'Next year'),
  });
  readonly prevYearsLabel = input<string, StringInput>('Previous years', {
    transform: stringInput(SELECTOR, 'prevYearsLabel', 'Previous years'),
  });
  readonly nextYearsLabel = input<string, StringInput>('Next years', {
    transform: stringInput(SELECTOR, 'nextYearsLabel', 'Next years'),
  });

  protected readonly isOpen = signal(false);
  protected readonly view = signal<YearMonthPickerView>('years');
  /** The month or year the keyboard is on while the panel is open */
  protected readonly cursor = signal<YearMonth>({ y: 0, m: 0 });

  protected readonly isMonth = computed(() => this.kind() === 'month');
  protected readonly labels = computed(() => {
    const defaults = DEFAULT_LABELS[this.kind()];
    return {
      choose: this.chooseLabel() || defaults.choose,
      prev: this.prevLabel() || defaults.prev,
      next: this.nextLabel() || defaults.next,
      current: this.currentLabel() || defaults.current,
    };
  });

  /** The chosen year or month, or the current one without a value */
  protected readonly selected = computed<YearMonth>(() => {
    const parsed = parseYearMonth(this.value());
    if (parsed) {
      return this.isMonth() ? parsed : { y: parsed.y, m: 0 };
    }
    return this.today();
  });
  protected readonly display = computed(() => {
    const selected = this.selected();
    return this.isMonth()
      ? `${MONTHS_LONG[this.lang()][selected.m]} ${selected.y}`
      : String(selected.y);
  });
  protected readonly prevDisabled = computed(
    () => this.disabled() || this.isOut(this.neighbour(-1)),
  );
  protected readonly nextDisabled = computed(
    () => this.disabled() || this.isOut(this.neighbour(1)),
  );
  protected readonly currentDisabled = computed(() => this.isOut(this.today()));

  private readonly blockStart = computed(() => yearBlockStart(this.cursor().y));

  /** Panel header: "2026" in the month view (opens the years), "2016 – 2027" in the year view */
  protected readonly header = computed(() => {
    const cursor = this.cursor();
    if (this.view() === 'months') {
      return {
        title: String(cursor.y),
        titleLabel: this.chooseYearLabel() as string | null,
        prevLabel: this.prevYearLabel(),
        nextLabel: this.nextYearLabel(),
        prevDisabled: this.isYearOut(cursor.y - 1),
        nextDisabled: this.isYearOut(cursor.y + 1),
      };
    }
    const start = this.blockStart();
    return {
      title: `${start} – ${start + YEARS_PER_VIEW - 1}`,
      titleLabel: null,
      prevLabel: this.prevYearsLabel(),
      nextLabel: this.nextYearsLabel(),
      prevDisabled: this.isYearOut(start - 1),
      nextDisabled: this.isYearOut(start + YEARS_PER_VIEW),
    };
  });

  /** The twelve months of the cursor's year */
  protected readonly months = computed<PanelMonth[]>(() => {
    const cursor = this.cursor();
    const selected = this.isMonth() ? this.selected() : null;
    const today = new Date();
    const lang = this.lang();
    return MONTHS[lang].map((label, index) => ({
      index,
      label,
      name: `${MONTHS_LONG[lang][index]} ${cursor.y}`,
      selected: selected !== null && selected.y === cursor.y && selected.m === index,
      current: today.getFullYear() === cursor.y && today.getMonth() === index,
      cursor: cursor.m === index,
      disabled: this.isMonthOut(cursor.y, index),
    }));
  });

  /** The twelve years of the cursor's block */
  protected readonly years = computed<PanelYear[]>(() => {
    const start = this.blockStart();
    const cursorYear = this.cursor().y;
    const selectedYear = this.selected().y;
    const currentYear = new Date().getFullYear();
    return Array.from({ length: YEARS_PER_VIEW }, (_, index) => {
      const year = start + index;
      return {
        year,
        selected: year === selectedYear,
        current: year === currentYear,
        cursor: year === cursorYear,
        disabled: this.isYearOut(year),
      };
    });
  });

  private readonly control = viewChild<ElementRef<HTMLElement>>('control');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);
  /** Stops the open panel from following scroll and resize; set while it is open */
  private stopFollowing: (() => void) | null = null;

  private onChange: (value: YearMonthValue) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.hidePanel());
  }

  writeValue(value: YearMonthValue | null | undefined): void {
    this.value.set(value === '' || value === undefined ? null : value);
  }

  registerOnChange(fn: (value: YearMonthValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  @HostListener('document:mousedown', ['$event'])
  protected onDocumentMousedown(event: MouseEvent): void {
    if (this.isOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.hidePanel();
      this.onTouched();
    }
  }

  /** Opens the panel on the chosen value with the keyboard focus on it. Does nothing while disabled or open. */
  open(): void {
    if (this.isOpen() || this.disabled()) {
      return;
    }
    this.cursor.set(this.selected());
    this.view.set(this.isMonth() ? 'months' : 'years');
    this.isOpen.set(true);
    afterNextRender(
      () => {
        // The whole control (arrows and value) places the panel, so the panel
        // starts at the left arrow and is at most as wide as the control
        const control = this.control()?.nativeElement;
        const panel = this.panel()?.nativeElement;
        if (control && panel && this.isOpen()) {
          this.stopFollowing = showPanel(control, panel);
        }
      },
      { injector: this.injector },
    );
    this.focusCursor();
  }

  /** Closes the panel without moving the focus. Does nothing while it is closed. */
  close(): void {
    if (this.isOpen()) {
      this.closePanel(false);
    }
  }

  protected toggle(): void {
    if (this.isOpen()) {
      this.closePanel(true);
      return;
    }
    this.open();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && !this.isOpen()) {
      event.preventDefault();
      this.open();
    }
  }

  /** The arrows beside the value: one year or one month */
  protected stepValue(direction: 1 | -1): void {
    this.emit(this.neighbour(direction));
    this.onTouched();
  }

  /** Escape goes back from the years to the months (`kind="month"`), otherwise closes */
  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (this.isMonth() && this.view() === 'years') {
      this.showView('months');
    } else {
      this.closePanel(true);
    }
  }

  // ---- panel header ----

  protected onTitleClick(): void {
    if (this.view() === 'months') {
      this.showView('years');
    }
  }

  protected stepPanel(direction: 1 | -1): void {
    this.moveYears(this.view() === 'months' ? direction : direction * YEARS_PER_VIEW);
  }

  // ---- month view ----

  protected onMonthsKeydown(event: KeyboardEvent): void {
    const month = this.cursor().m;
    switch (event.key) {
      case 'ArrowLeft':
        this.moveMonths(-1);
        break;
      case 'ArrowRight':
        this.moveMonths(1);
        break;
      case 'ArrowUp':
        this.moveMonths(-3);
        break;
      case 'ArrowDown':
        this.moveMonths(3);
        break;
      case 'PageUp':
        this.moveYears(-1);
        break;
      case 'PageDown':
        this.moveYears(1);
        break;
      case 'Home':
        this.moveMonths(-month);
        break;
      case 'End':
        this.moveMonths(11 - month);
        break;
      case 'Enter':
      case ' ':
        this.pickMonth(month);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected pickMonth(month: number): void {
    const year = this.cursor().y;
    if (this.isMonthOut(year, month)) {
      return;
    }
    this.emit({ y: year, m: month });
    this.closePanel(true);
  }

  // ---- year view ----

  protected onYearsKeydown(event: KeyboardEvent): void {
    const year = this.cursor().y;
    const start = this.blockStart();
    switch (event.key) {
      case 'ArrowLeft':
        this.moveYears(-1);
        break;
      case 'ArrowRight':
        this.moveYears(1);
        break;
      case 'ArrowUp':
        this.moveYears(-3);
        break;
      case 'ArrowDown':
        this.moveYears(3);
        break;
      case 'PageUp':
        this.moveYears(-YEARS_PER_VIEW);
        break;
      case 'PageDown':
        this.moveYears(YEARS_PER_VIEW);
        break;
      case 'Home':
        this.moveYears(start - year);
        break;
      case 'End':
        this.moveYears(start + YEARS_PER_VIEW - 1 - year);
        break;
      case 'Enter':
      case ' ':
        this.pickYear(year);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /** `kind="year"` picks the year; `kind="month"` shows its months */
  protected pickYear(year: number): void {
    if (this.isYearOut(year)) {
      return;
    }
    if (this.isMonth()) {
      this.cursor.set({ y: year, m: this.cursor().m });
      this.showView('months');
      return;
    }
    this.emit({ y: year, m: 0 });
    this.closePanel(true);
  }

  // ---- footer ----

  protected pickCurrent(): void {
    this.emit(this.today());
    this.closePanel(true);
  }

  // ---- shared ----

  private today(): YearMonth {
    const now = new Date();
    return { y: now.getFullYear(), m: this.isMonth() ? now.getMonth() : 0 };
  }

  private neighbour(direction: 1 | -1): YearMonth {
    const selected = this.selected();
    return this.isMonth()
      ? fromMonthIndex(monthIndex(selected) + direction)
      : { y: selected.y + direction, m: 0 };
  }

  private emit(value: YearMonth): void {
    if (this.isOut(value)) {
      return;
    }
    const next: YearMonthValue = this.isMonth() ? `${value.y}-${pad(value.m + 1)}` : value.y;
    this.value.set(next);
    this.onChange(next);
  }

  private isOut(value: YearMonth): boolean {
    return this.isMonth() ? this.isMonthOut(value.y, value.m) : this.isYearOut(value.y);
  }

  private isYearOut(year: number): boolean {
    const min = this.min();
    const max = this.max();
    return (min !== null && year < min.y) || (max !== null && year > max.y);
  }

  private isMonthOut(year: number, month: number): boolean {
    const min = this.min();
    const max = this.max();
    const index = monthIndex({ y: year, m: month });
    return (min !== null && index < monthIndex(min)) || (max !== null && index > monthIndex(max));
  }

  private moveMonths(months: number): void {
    this.cursor.set(fromMonthIndex(monthIndex(this.cursor()) + months));
    this.focusCursor();
  }

  private moveYears(years: number): void {
    const cursor = this.cursor();
    this.cursor.set({ y: cursor.y + years, m: cursor.m });
    this.focusCursor();
  }

  private showView(view: YearMonthPickerView): void {
    this.view.set(view);
    this.focusCursor();
  }

  private closePanel(refocus: boolean): void {
    this.hidePanel();
    this.onTouched();
    if (refocus) {
      this.trigger()?.nativeElement.focus();
    }
  }

  /** Closes the panel; removing it from the DOM also takes it out of the top layer */
  private hidePanel(): void {
    this.stopFollowing?.();
    this.stopFollowing = null;
    this.isOpen.set(false);
  }

  /** Moves the focus to the cursor's cell of the current view once it is rendered */
  private focusCursor(): void {
    afterNextRender(
      () => {
        const panel = this.panel()?.nativeElement;
        if (!panel) {
          return;
        }
        const cursor = this.cursor();
        const selector =
          this.view() === 'months' ? `[data-month="${cursor.m}"]` : `[data-year="${cursor.y}"]`;
        panel.querySelector<HTMLElement>(selector)?.focus();
      },
      { injector: this.injector },
    );
  }
}
