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
  StringInput,
  booleanInput,
  isoDateInput,
  oneOf,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';
import {
  L8cPickerMonthGridComponent,
  L8cPickerYearGridComponent,
  MONTHS_LONG,
  PickerLang,
  YEARS_PER_VIEW,
  YearMonth,
  fromMonthIndex,
  monthIndex,
  pickerLangInput,
  pickerPanel,
  pickerToday,
  yearBlockStart,
} from '@l8c/ui/internal/picker';
import {
  DEFAULT_LABELS,
  KINDS,
  YearMonthPickerKind,
  YearMonthValue,
  formatYearMonth,
  parseYearMonth,
} from './year-month-format';

import { YearMonthPickerView } from './year-month-picker.model';
export type { YearMonthPickerKind, YearMonthValue } from './year-month-format';

const SELECTOR = 'l8c-year-month-picker';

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

/**
 * Picks one year or one month in an overview panel, with optional arrows
 * beside the value that step by one. Made for the header of a card, next to
 * its title. Works with `[(value)]` and as a form control.
 */
@Component({
  selector: 'l8c-year-month-picker',
  imports: [L8cIconComponent, L8cPickerMonthGridComponent, L8cPickerYearGridComponent],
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
  /** Day whose year or month is the current one, ISO; default the local current date */
  readonly today = input<string | undefined, string | Date | null | undefined>(undefined, {
    transform: isoDateInput(SELECTOR, 'today'),
  });
  /** Language of the month names; unknown languages fall back to English */
  readonly lang = input<PickerLang, PickerLang | string | null | undefined>('en', {
    transform: pickerLangInput(SELECTOR),
  });
  /** The arrows beside the value that step one year or month; default on */
  readonly stepper = input<boolean, BooleanInput>(true, {
    transform: booleanInput(SELECTOR, 'stepper'),
  });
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

  protected readonly view = signal<YearMonthPickerView>('years');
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

  protected readonly selected = computed<YearMonth>(() => {
    const parsed = parseYearMonth(this.value());
    if (parsed) {
      return this.isMonth() ? parsed : { y: parsed.y, m: 0 };
    }
    return this.current();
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
  protected readonly currentDisabled = computed(() => this.isOut(this.current()));

  private readonly blockStart = computed(() => yearBlockStart(this.cursor().y));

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

  protected readonly selectedMonth = computed(() => (this.isMonth() ? this.selected() : null));

  private readonly control = viewChild<ElementRef<HTMLElement>>('control');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);
  private readonly popover = pickerPanel({
    anchor: () => this.control()?.nativeElement,
    panel: () => this.panel()?.nativeElement,
    trigger: () => this.trigger()?.nativeElement,
    closed: () => this.onTouched(),
  });
  protected readonly isOpen = this.popover.isOpen;

  private onChange: (value: YearMonthValue) => void = () => {};
  private onTouched: () => void = () => {};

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

  /** Opens the panel on the chosen value; does nothing while disabled or already open */
  open(): void {
    if (this.isOpen() || this.disabled()) {
      return;
    }
    this.cursor.set(this.selected());
    this.view.set(this.isMonth() ? 'months' : 'years');
    this.popover.open();
    this.focusCursor();
  }

  /** Closes the panel without moving the focus. Does nothing while it is closed. */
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

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && !this.isOpen()) {
      event.preventDefault();
      this.open();
    }
  }

  protected stepValue(direction: 1 | -1): void {
    this.emit(this.neighbour(direction));
    this.onTouched();
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (this.isMonth() && this.view() === 'years') {
      this.showView('months');
    } else {
      this.popover.close(true);
    }
  }

  protected onTitleClick(): void {
    if (this.view() === 'months') {
      this.showView('years');
    }
  }

  protected stepPanel(direction: 1 | -1): void {
    this.moveYears(this.view() === 'months' ? direction : direction * YEARS_PER_VIEW);
  }

  protected moveCursor(cursor: YearMonth): void {
    this.cursor.set(cursor);
    this.focusCursor();
  }

  protected moveCursorToYear(year: number): void {
    this.moveCursor({ y: year, m: this.cursor().m });
  }

  protected pickMonth(month: YearMonth): void {
    this.emit(month);
    this.popover.close(true);
  }

  protected pickYear(year: number): void {
    if (this.isMonth()) {
      this.cursor.set({ y: year, m: this.cursor().m });
      this.showView('months');
      return;
    }
    this.emit({ y: year, m: 0 });
    this.popover.close(true);
  }

  protected pickCurrent(): void {
    this.emit(this.current());
    this.popover.close(true);
  }

  private current(): YearMonth {
    const today = pickerToday(this.today());
    return { y: today.getFullYear(), m: this.isMonth() ? today.getMonth() : 0 };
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
    const next: YearMonthValue = this.isMonth() ? formatYearMonth(value) : value.y;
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

  private moveYears(years: number): void {
    this.moveCursorToYear(this.cursor().y + years);
  }

  private showView(view: YearMonthPickerView): void {
    this.view.set(view);
    this.focusCursor();
  }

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
