import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cPickerYearGridComponent } from './picker-year-grid.component';

@Component({
  imports: [L8cPickerYearGridComponent],
  template: `
    <l8c-picker-year-grid
      [cursor]="cursor()"
      [selected]="selected()"
      [min]="min()"
      [max]="max()"
      [today]="today()"
      (cursorChange)="moved.push($event)"
      (picked)="picked.push($event)"
    />
  `,
})
class HostComponent {
  cursor = signal(2026);
  selected = signal<number | null>(null);
  min = signal<number | null>(null);
  max = signal<number | null>(null);
  today = signal<string | undefined>(undefined);
  moved: number[] = [];
  picked: number[] = [];
}

describe('L8cPickerYearGridComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const grid = (): HTMLElement => fixture.nativeElement.querySelector('l8c-picker-year-grid');
  const cells = (): HTMLButtonElement[] => Array.from(grid().querySelectorAll('.option'));
  const cell = (year: number): HTMLButtonElement =>
    grid().querySelector(`[data-year="${year}"]`) as HTMLButtonElement;
  const press = (key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
    cell(host.cursor()).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('is a grid of the twelve years of the block that holds the cursor', () => {
    expect(grid().getAttribute('role')).toBe('grid');
    expect(cells().map((button) => button.textContent?.trim())).toEqual(
      Array.from({ length: 12 }, (_, index) => String(2016 + index)),
    );
  });

  it('gives only the cursor year a tab stop', () => {
    expect(cell(2026).getAttribute('tabindex')).toBe('0');
    expect(cells().filter((button) => button.getAttribute('tabindex') === '0')).toHaveLength(1);
  });

  it('marks the selected year', () => {
    host.selected.set(2020);
    fixture.detectChanges();

    expect(cell(2020).classList).toContain('selected');
    expect(cell(2020).getAttribute('aria-selected')).toBe('true');
    expect(cell(2021).getAttribute('aria-selected')).toBe('false');
  });

  it('marks the year of today as current', () => {
    host.today.set('2019-12-31');
    fixture.detectChanges();

    expect(cells().filter((button) => button.classList.contains('current'))).toEqual([cell(2019)]);
    expect(cell(2019).getAttribute('aria-current')).toBe('date');
  });

  it.each([
    { name: 'ArrowLeft moves to the year before', key: 'ArrowLeft', to: 2025 },
    { name: 'ArrowDown moves one row down', key: 'ArrowDown', to: 2029 },
    { name: 'Home moves to the first year of the block', key: 'Home', to: 2016 },
    { name: 'End moves to the last year of the block', key: 'End', to: 2027 },
    { name: 'PageUp moves one block back', key: 'PageUp', to: 2014 },
    { name: 'PageDown moves one block on', key: 'PageDown', to: 2038 },
  ])('$name', ({ key, to }) => {
    const event = press(key);

    expect(host.moved).toEqual([to]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('picks the cursor year with Space and a clicked year', () => {
    press(' ');
    cell(2019).click();

    expect(host.picked).toEqual([2026, 2019]);
  });

  it('disables and does not pick years outside min and max', () => {
    host.min.set(2027);
    host.max.set(2027);
    fixture.detectChanges();

    expect(cells().filter((button) => !button.disabled)).toEqual([cell(2027)]);

    press('Enter');
    expect(host.picked).toEqual([]);
  });
});
