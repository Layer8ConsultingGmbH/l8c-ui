import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  BooleanInput,
  CssLengthInput,
  StringInput,
  booleanInput,
  cssLengthInput,
  isoDateInput,
  optionalStringInput,
  stringInput,
} from '@l8c/ui/internal';
import {
  L8cPickerMonthGridComponent,
  L8cPickerYearGridComponent,
  MONTHS_LONG,
  PickerLang,
  WEEKDAYS,
  YEARS_PER_VIEW,
  YearMonth,
  formatDate,
  monthIndex,
  parseIsoDate,
  pickerLang,
  pickerLangInput,
  pickerPanel,
  pickerToday,
  toIsoDate,
  yearBlockStart,
} from '@l8c/ui/internal/picker';
import { L8cFormatDatePipe } from './format-date.pipe';

import { DatePickerView } from './date-picker.model';
const SELECTOR = 'l8c-date-picker';

let nextId = 0;

interface CalendarDay {
  date: Date;
  iso: string;
  label: number;
  inMonth: boolean;
  selected: boolean;
  today: boolean;
  cursor: boolean;
  disabled: boolean;
}

/**
 * Date field with a calendar popover that replaces the native `type="date"`,
 * with day, month and year views. The value is ISO "YYYY-MM-DD" or "".
 * Works with `[(value)]` and as a form control.
 */
@Component({
  selector: 'l8c-date-picker',
  imports: [
    L8cIconComponent,
    L8cFormatDatePipe,
    L8cPickerMonthGridComponent,
    L8cPickerYearGridComponent,
  ],
  templateUrl: './date-picker.component.html',
  styleUrls: ['./date-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cDatePickerComponent),
      multi: true,
    },
  ],
})
export class L8cDatePickerComponent implements ControlValueAccessor {
  /** ISO "YYYY-MM-DD" or "" */
  value = model<string>('');
  label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'label'),
  });
  placeholder = input<string, StringInput>('Select date', {
    transform: stringInput(SELECTOR, 'placeholder', 'Select date'),
  });
  required = input<boolean, BooleanInput>(false, {
    transform: booleanInput(SELECTOR, 'required'),
  });
  hint = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'hint'),
  });
  error = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'error'),
  });
  disabled = model<boolean>(false);
  /** Earliest selectable day, ISO (a Date is read as its local calendar day) */
  min = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'min'),
  });
  /** Latest selectable day, ISO (a Date is read as its local calendar day) */
  max = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'max'),
  });
  /** Day marked as today and filled by the Today button, ISO; default the local current date */
  today = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'today'),
  });
  /** Language of month names and weekdays; unknown languages fall back to English */
  lang = input<PickerLang, PickerLang | string | null | undefined>('en', {
    transform: pickerLangInput(SELECTOR),
  });
  todayLabel = input<string, StringInput>('Today', {
    transform: stringInput(SELECTOR, 'todayLabel', 'Today'),
  });
  clearLabel = input<string, StringInput>('Clear', {
    transform: stringInput(SELECTOR, 'clearLabel', 'Clear'),
  });
  openLabel = input<string, StringInput>('Open calendar', {
    transform: stringInput(SELECTOR, 'openLabel', 'Open calendar'),
  });
  prevLabel = input<string, StringInput>('Previous month', {
    transform: stringInput(SELECTOR, 'prevLabel', 'Previous month'),
  });
  nextLabel = input<string, StringInput>('Next month', {
    transform: stringInput(SELECTOR, 'nextLabel', 'Next month'),
  });
  /** Accessible name of the title in the day view, which opens the month view */
  chooseMonthLabel = input<string, StringInput>('Choose month', {
    transform: stringInput(SELECTOR, 'chooseMonthLabel', 'Choose month'),
  });
  /** Accessible name of the title in the month view, which opens the year view */
  chooseYearLabel = input<string, StringInput>('Choose year', {
    transform: stringInput(SELECTOR, 'chooseYearLabel', 'Choose year'),
  });
  prevYearLabel = input<string, StringInput>('Previous year', {
    transform: stringInput(SELECTOR, 'prevYearLabel', 'Previous year'),
  });
  nextYearLabel = input<string, StringInput>('Next year', {
    transform: stringInput(SELECTOR, 'nextYearLabel', 'Next year'),
  });
  prevYearsLabel = input<string, StringInput>('Previous years', {
    transform: stringInput(SELECTOR, 'prevYearsLabel', 'Previous years'),
  });
  nextYearsLabel = input<string, StringInput>('Next years', {
    transform: stringInput(SELECTOR, 'nextYearsLabel', 'Next years'),
  });
  /** Field width as px number or CSS length; default 260px */
  width = input<number | string, CssLengthInput>(260, {
    transform: cssLengthInput(SELECTOR, 'width', 260),
  });

  protected readonly id = `l8c-date-picker-${nextId++}`;
  protected readonly view = signal<DatePickerView>('days');
  protected readonly cursor = signal<Date>(pickerToday());

  protected readonly language = computed(() => pickerLang(this.lang()));
  protected readonly weekdays = computed(() => WEEKDAYS[this.language()]);
  protected readonly selectedDate = computed(() => parseIsoDate(this.value()));
  protected readonly displayValue = computed(() =>
    this.value() ? formatDate(this.value(), this.language()) : '',
  );
  protected readonly cssWidth = computed(() => {
    const width = this.width();
    return typeof width === 'number' ? `${width}px` : width;
  });
  protected readonly todayDisabled = computed(() => this.isOutOfRange(this.todayDate()));

  private readonly yearBlockStart = computed(() => yearBlockStart(this.cursor().getFullYear()));

  protected readonly title = computed(() => {
    const cursor = this.cursor();
    switch (this.view()) {
      case 'days':
        return `${MONTHS_LONG[this.language()][cursor.getMonth()]} ${cursor.getFullYear()}`;
      case 'months':
        return String(cursor.getFullYear());
      case 'years': {
        const start = this.yearBlockStart();
        return `${start} – ${start + YEARS_PER_VIEW - 1}`;
      }
    }
  });
  protected readonly titleLabel = computed(() => {
    switch (this.view()) {
      case 'days':
        return this.chooseMonthLabel();
      case 'months':
        return this.chooseYearLabel();
      case 'years':
        return null;
    }
  });
  protected readonly prevStepLabel = computed(() => {
    switch (this.view()) {
      case 'days':
        return this.prevLabel();
      case 'months':
        return this.prevYearLabel();
      case 'years':
        return this.prevYearsLabel();
    }
  });
  protected readonly nextStepLabel = computed(() => {
    switch (this.view()) {
      case 'days':
        return this.nextLabel();
      case 'months':
        return this.nextYearLabel();
      case 'years':
        return this.nextYearsLabel();
    }
  });

  protected readonly days = computed<CalendarDay[]>(() => {
    const cursor = this.cursor();
    const selected = this.selectedDate();
    const today = this.todayDate();
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return {
        date,
        iso: toIsoDate(date),
        label: date.getDate(),
        inMonth: date.getMonth() === cursor.getMonth(),
        selected: sameDay(date, selected),
        today: sameDay(date, today),
        cursor: sameDay(date, cursor),
        disabled: this.isOutOfRange(date),
      };
    });
  });

  protected readonly cursorMonth = computed(() => toYearMonth(this.cursor()));
  protected readonly selectedMonth = computed(() => {
    const selected = this.selectedDate();
    return selected ? toYearMonth(selected) : null;
  });
  protected readonly minMonth = computed(() => {
    const min = parseIsoDate(this.min());
    return min ? toYearMonth(min) : null;
  });
  protected readonly maxMonth = computed(() => {
    const max = parseIsoDate(this.max());
    return max ? toYearMonth(max) : null;
  });

  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);
  private readonly popover = pickerPanel({
    anchor: () => this.trigger()?.nativeElement,
    panel: () => this.panel()?.nativeElement,
    trigger: () => this.trigger()?.nativeElement,
    closed: () => this.onTouched(),
  });
  protected readonly isOpen = this.popover.isOpen;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  /** Opens the calendar on the value or today; does nothing while disabled or already open */
  open(): void {
    if (this.isOpen() || this.disabled()) {
      return;
    }
    this.cursor.set(this.selectedDate() ?? this.todayDate());
    this.view.set('days');
    this.popover.open();
    this.focusCursor();
  }

  /** Closes the calendar without moving the focus. Does nothing while it is closed. */
  close(): void {
    if (this.isOpen()) {
      this.popover.close(false);
    }
  }

  protected toggle(): void {
    if (this.isOpen()) {
      this.popover.close(true);
      return;
    }
    this.open();
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (this.view() === 'days') {
      this.popover.close(true);
    } else {
      this.showView(this.view() === 'years' ? 'months' : 'days');
    }
  }

  protected onTitleClick(): void {
    if (this.view() === 'days') {
      this.showView('months');
    } else if (this.view() === 'months') {
      this.showView('years');
    }
  }

  protected stepPrev(): void {
    this.step(-1);
  }

  protected stepNext(): void {
    this.step(1);
  }

  private step(direction: 1 | -1): void {
    switch (this.view()) {
      case 'days':
        this.moveMonths(direction);
        break;
      case 'months':
        this.moveYears(direction);
        break;
      case 'years':
        this.moveYears(direction * YEARS_PER_VIEW);
        break;
    }
  }

  protected onGridKeydown(event: KeyboardEvent): void {
    const cursor = this.cursor();
    const weekday = (cursor.getDay() + 6) % 7;
    switch (event.key) {
      case 'ArrowLeft':
        this.moveDays(-1);
        break;
      case 'ArrowRight':
        this.moveDays(1);
        break;
      case 'ArrowUp':
        this.moveDays(-7);
        break;
      case 'ArrowDown':
        this.moveDays(7);
        break;
      case 'PageUp':
        if (event.shiftKey) {
          this.moveYears(-1);
        } else {
          this.moveMonths(-1);
        }
        break;
      case 'PageDown':
        if (event.shiftKey) {
          this.moveYears(1);
        } else {
          this.moveMonths(1);
        }
        break;
      case 'Home':
        this.moveDays(-weekday);
        break;
      case 'End':
        this.moveDays(6 - weekday);
        break;
      case 'Enter':
      case ' ':
        this.pick(cursor);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected moveMonths(months: number): void {
    this.cursor.set(shiftMonths(this.cursor(), months));
    this.focusCursor();
  }

  protected moveYears(years: number): void {
    this.cursor.set(shiftMonths(this.cursor(), years * 12));
    this.focusCursor();
  }

  private moveDays(days: number): void {
    const next = new Date(this.cursor());
    next.setDate(next.getDate() + days);
    this.cursor.set(next);
    this.focusCursor();
  }

  protected pick(date: Date): void {
    if (this.isOutOfRange(date)) {
      return;
    }
    this.update(toIsoDate(date));
    this.popover.close(true);
  }

  protected pickToday(): void {
    this.pick(this.todayDate());
  }

  protected clear(): void {
    this.update('');
    this.popover.close(true);
  }

  protected moveCursorToMonth(month: YearMonth): void {
    this.moveMonths(monthIndex(month) - monthIndex(this.cursorMonth()));
  }

  protected moveCursorToYear(year: number): void {
    this.moveYears(year - this.cursor().getFullYear());
  }

  protected pickMonth(month: YearMonth): void {
    this.moveCursorToMonth(month);
    this.showView('days');
  }

  protected pickYear(year: number): void {
    this.moveCursorToYear(year);
    this.showView('months');
  }

  private showView(view: DatePickerView): void {
    this.view.set(view);
    this.focusCursor();
  }

  private update(value: string): void {
    this.value.set(value);
    this.onChange(value);
  }

  private todayDate(): Date {
    return pickerToday(this.today());
  }

  private isOutOfRange(date: Date): boolean {
    const min = parseIsoDate(this.min());
    const max = parseIsoDate(this.max());
    return (min !== null && date < min) || (max !== null && date > max);
  }

  private focusCursor(): void {
    afterNextRender(
      () => {
        const panel = this.panel()?.nativeElement;
        if (!panel) {
          return;
        }
        const cursor = this.cursor();
        let selector: string;
        switch (this.view()) {
          case 'days':
            selector = `[data-date="${toIsoDate(cursor)}"]`;
            break;
          case 'months':
            selector = `[data-month="${cursor.getMonth()}"]`;
            break;
          case 'years':
            selector = `[data-year="${cursor.getFullYear()}"]`;
            break;
        }
        panel.querySelector<HTMLElement>(selector)?.focus();
      },
      { injector: this.injector },
    );
  }
}

function sameDay(a: Date | null, b: Date | null): boolean {
  return a !== null && b !== null && toIsoDate(a) === toIsoDate(b);
}

function toYearMonth(date: Date): YearMonth {
  return { y: date.getFullYear(), m: date.getMonth() };
}

function shiftMonths(date: Date, months: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
}
