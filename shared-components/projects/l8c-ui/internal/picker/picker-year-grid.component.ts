import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { YEARS_PER_VIEW, yearBlockStart } from './picker-calendar';
import { pickerToday } from './picker-date-format';
import { optionGridKeyAction } from './option-grid-keys';

/** The block of twelve years around the cursor as a grid of three columns, for the panels of the pickers. */
@Component({
  selector: 'l8c-picker-year-grid',
  templateUrl: './picker-year-grid.component.html',
  styleUrls: ['./option-grid.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'option-grid years',
    role: 'grid',
    '(keydown)': 'onKeydown($event)',
  },
})
export class L8cPickerYearGridComponent {
  /** The year that takes the focus; its block of twelve is shown */
  readonly cursor = input.required<number>();
  readonly selected = input<number | null>(null);
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  /** The day whose year is marked as current, ISO; default the local current date */
  readonly today = input<string | undefined>(undefined);

  /** The cursor after a key moved it, also into another block */
  readonly cursorChange = output<number>();
  readonly picked = output<number>();

  protected readonly years = computed(() => {
    const start = yearBlockStart(this.cursor());
    const cursor = this.cursor();
    const selected = this.selected();
    const currentYear = pickerToday(this.today()).getFullYear();
    return Array.from({ length: YEARS_PER_VIEW }, (_, index) => {
      const year = start + index;
      return {
        year,
        selected: year === selected,
        current: year === currentYear,
        cursor: year === cursor,
        disabled: this.isOutOfRange(year),
      };
    });
  });

  protected onKeydown(event: KeyboardEvent): void {
    const cursor = this.cursor();
    const action = optionGridKeyAction(event.key, cursor - yearBlockStart(cursor), YEARS_PER_VIEW);
    if (!action) {
      return;
    }
    event.preventDefault();
    switch (action.kind) {
      case 'move':
        this.cursorChange.emit(cursor + action.by);
        break;
      case 'page':
        this.cursorChange.emit(cursor + action.by * YEARS_PER_VIEW);
        break;
      case 'pick':
        this.pick(cursor);
        break;
    }
  }

  protected pick(year: number): void {
    if (!this.isOutOfRange(year)) {
      this.picked.emit(year);
    }
  }

  private isOutOfRange(year: number): boolean {
    const min = this.min();
    const max = this.max();
    return (min !== null && year < min) || (max !== null && year > max);
  }
}
