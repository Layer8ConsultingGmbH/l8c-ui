import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MONTHS, MONTHS_LONG, PickerLang, pickerToday } from './picker-date-format';
import { optionGridKeyAction } from './option-grid-keys';
import { YearMonth, fromMonthIndex, monthIndex } from './picker-year-month';

const MONTHS_PER_YEAR = 12;

/** The twelve months of the cursor's year as a grid of three columns, for the panels of the pickers. */
@Component({
  selector: 'l8c-picker-month-grid',
  templateUrl: './picker-month-grid.component.html',
  styleUrls: ['./option-grid.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'option-grid months',
    role: 'grid',
    '(keydown)': 'onKeydown($event)',
  },
})
export class L8cPickerMonthGridComponent {
  /** The year shown and the month that takes the focus */
  readonly cursor = input.required<YearMonth>();
  readonly selected = input<YearMonth | null>(null);
  readonly min = input<YearMonth | null>(null);
  readonly max = input<YearMonth | null>(null);
  readonly lang = input<PickerLang>('en');
  /** Screen readers hear the full month name with the year instead of the short label */
  readonly fullNames = input(false);
  /** The day whose month is marked as current, ISO; default the local current date */
  readonly today = input<string | undefined>(undefined);

  /** The cursor after a key moved it, also into another year */
  readonly cursorChange = output<YearMonth>();
  readonly picked = output<YearMonth>();

  protected readonly months = computed(() => {
    const cursor = this.cursor();
    const selected = this.selected();
    const today = pickerToday(this.today());
    const lang = this.lang();
    const fullNames = this.fullNames();
    return MONTHS[lang].map((label, index) => ({
      index,
      label,
      name: fullNames ? `${MONTHS_LONG[lang][index]} ${cursor.y}` : null,
      selected: selected !== null && selected.y === cursor.y && selected.m === index,
      current: today.getFullYear() === cursor.y && today.getMonth() === index,
      cursor: cursor.m === index,
      disabled: this.isOutOfRange({ y: cursor.y, m: index }),
    }));
  });

  protected onKeydown(event: KeyboardEvent): void {
    const cursor = this.cursor();
    const action = optionGridKeyAction(event.key, cursor.m, MONTHS_PER_YEAR);
    if (!action) {
      return;
    }
    event.preventDefault();
    switch (action.kind) {
      case 'move':
        this.cursorChange.emit(fromMonthIndex(monthIndex(cursor) + action.by));
        break;
      case 'page':
        this.cursorChange.emit({ y: cursor.y + action.by, m: cursor.m });
        break;
      case 'pick':
        this.pick(cursor.m);
        break;
    }
  }

  protected pick(month: number): void {
    const value = { y: this.cursor().y, m: month };
    if (!this.isOutOfRange(value)) {
      this.picked.emit(value);
    }
  }

  private isOutOfRange(value: YearMonth): boolean {
    const min = this.min();
    const max = this.max();
    const index = monthIndex(value);
    return (min !== null && index < monthIndex(min)) || (max !== null && index > monthIndex(max));
  }
}
