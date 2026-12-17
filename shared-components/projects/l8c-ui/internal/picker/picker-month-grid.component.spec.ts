import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cPickerMonthGridComponent } from './picker-month-grid.component';
import { YearMonth } from './picker-year-month';

@Component({
  imports: [L8cPickerMonthGridComponent],
  template: `
    <l8c-picker-month-grid
      [cursor]="cursor()"
      [selected]="selected()"
      [min]="min()"
      [max]="max()"
      [lang]="lang()"
      [fullNames]="fullNames()"
      [today]="today()"
      (cursorChange)="moved.push($event)"
      (picked)="picked.push($event)"
    />
  `,
})
class HostComponent {
  cursor = signal<YearMonth>({ y: 2026, m: 4 });
  selected = signal<YearMonth | null>(null);
  min = signal<YearMonth | null>(null);
  max = signal<YearMonth | null>(null);
  lang = signal<'en' | 'de'>('en');
  fullNames = signal(false);
  today = signal<string | undefined>(undefined);
  moved: YearMonth[] = [];
  picked: YearMonth[] = [];
}

describe('L8cPickerMonthGridComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const grid = (): HTMLElement => fixture.nativeElement.querySelector('l8c-picker-month-grid');
  const cells = (): HTMLButtonElement[] => Array.from(grid().querySelectorAll('.option'));
  const cell = (month: number): HTMLButtonElement => cells()[month];
  const current = (): HTMLButtonElement[] =>
    cells().filter((button) => button.classList.contains('current'));
  const press = (key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
    cell(host.cursor().m).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('is a grid of twelve months with the short names of the language', () => {
    expect(grid().getAttribute('role')).toBe('grid');
    expect(cells().map((button) => button.textContent?.trim())).toEqual([
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]);

    host.lang.set('de');
    fixture.detectChanges();

    expect(cell(11).textContent?.trim()).toBe('Dez');
  });

  it('gives only the cursor month a tab stop', () => {
    expect(cells().map((button) => button.getAttribute('tabindex'))).toEqual(
      cells().map((_, month) => (month === 4 ? '0' : '-1')),
    );
  });

  it('marks the selected month only in its year', () => {
    host.selected.set({ y: 2026, m: 2 });
    fixture.detectChanges();
    expect(cell(2).classList).toContain('selected');
    expect(cell(2).getAttribute('aria-selected')).toBe('true');

    host.cursor.set({ y: 2027, m: 4 });
    fixture.detectChanges();
    expect(cell(2).classList).not.toContain('selected');
  });

  it('marks the month of today as current only in its year', () => {
    host.today.set('2026-02-14');
    fixture.detectChanges();
    expect(current()).toEqual([cell(1)]);
    expect(cell(1).getAttribute('aria-current')).toBe('date');

    host.cursor.set({ y: 2027, m: 4 });
    fixture.detectChanges();
    expect(current()).toEqual([]);
  });

  it('names the months in full with the year only with fullNames', () => {
    expect(cell(4).hasAttribute('aria-label')).toBe(false);

    host.fullNames.set(true);
    fixture.detectChanges();

    expect(cell(4).getAttribute('aria-label')).toBe('May 2026');
  });

  it.each([
    { name: 'ArrowRight moves to the next month', key: 'ArrowRight', to: { y: 2026, m: 5 } },
    { name: 'ArrowUp moves one row up', key: 'ArrowUp', to: { y: 2026, m: 1 } },
    { name: 'Home moves to January', key: 'Home', to: { y: 2026, m: 0 } },
    { name: 'End moves to December', key: 'End', to: { y: 2026, m: 11 } },
    {
      name: 'PageDown moves to the same month of the next year',
      key: 'PageDown',
      to: { y: 2027, m: 4 },
    },
  ])('$name', ({ key, to }) => {
    const event = press(key);

    expect(host.moved).toEqual([to]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('moves across the turn of the year', () => {
    host.cursor.set({ y: 2026, m: 0 });
    fixture.detectChanges();

    press('ArrowLeft');

    expect(host.moved).toEqual([{ y: 2025, m: 11 }]);
  });

  it('picks the cursor month with Enter and a clicked month', () => {
    press('Enter');
    cell(9).click();

    expect(host.picked).toEqual([
      { y: 2026, m: 4 },
      { y: 2026, m: 9 },
    ]);
  });

  it('disables and does not pick months outside min and max', () => {
    host.min.set({ y: 2026, m: 5 });
    host.max.set({ y: 2026, m: 8 });
    fixture.detectChanges();

    expect(cells().map((button) => button.disabled)).toEqual(
      cells().map((_, month) => month < 5 || month > 8),
    );

    press('Enter');
    expect(host.picked).toEqual([]);
  });

  it('leaves other keys to the panel', () => {
    const event = press('Escape');

    expect(event.defaultPrevented).toBe(false);
    expect(host.moved).toEqual([]);
  });
});
