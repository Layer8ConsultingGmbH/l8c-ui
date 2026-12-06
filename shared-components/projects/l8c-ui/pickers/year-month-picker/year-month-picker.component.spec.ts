import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  L8cYearMonthPickerComponent,
  YearMonthPickerKind,
  YearMonthValue,
} from './year-month-picker.component';

@Component({
  imports: [L8cYearMonthPickerComponent, ReactiveFormsModule],
  template: `
    <l8c-year-month-picker
      [kind]="kind()"
      [lang]="lang()"
      [min]="min()"
      [max]="max()"
      [stepper]="stepper()"
      [currentLabel]="currentLabel()"
      [formControl]="control"
    />
  `,
})
class HostComponent {
  control = new FormControl<YearMonthValue | null>(2026);
  kind = signal<YearMonthPickerKind>('year');
  lang = signal('en');
  min = signal<YearMonthValue | undefined>(undefined);
  max = signal<YearMonthValue | undefined>(undefined);
  stepper = signal(true);
  currentLabel = signal<string | undefined>(undefined);
}

describe('L8cYearMonthPickerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const q = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);
  const trigger = (): HTMLButtonElement => q<HTMLButtonElement>('.ym-trigger')!;
  const panel = (): HTMLElement | null => q('.picker-panel');
  const prev = (): HTMLButtonElement => q<HTMLButtonElement>('[data-step="prev"]')!;
  const next = (): HTMLButtonElement => q<HTMLButtonElement>('[data-step="next"]')!;
  const title = (): string => q('.title-button, .title-text')!.textContent!.trim();
  const year = (y: number): HTMLButtonElement | null => q(`[data-year="${y}"]`);
  const month = (m: number): HTMLButtonElement | null => q(`[data-month="${m}"]`);
  const key = (target: Element, k: string) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true }));
    fixture.detectChanges();
  };
  const open = async () => {
    trigger().click();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const useMonths = (value: YearMonthValue | null) => {
    host.kind.set('month');
    host.control.setValue(value);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('value', () => {
    it('shows a year in body size, medium, and names the control', () => {
      expect(trigger().textContent!.trim()).toBe('2026');
      expect(trigger().getAttribute('aria-label')).toBe('Choose year: 2026');
      expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
      const style = getComputedStyle(trigger());
      expect(style.fontSize).toContain('--font-size-base');
      expect(style.fontWeight).toContain('--font-weight-medium');
    });

    it('shows a month by its full name in the language', () => {
      useMonths('2026-12');
      expect(trigger().textContent!.trim()).toBe('December 2026');
      expect(trigger().getAttribute('aria-label')).toBe('Choose month: December 2026');

      host.lang.set('de');
      fixture.detectChanges();
      expect(trigger().textContent!.trim()).toBe('Dezember 2026');
    });

    it('shows the current year or month without a value', () => {
      const now = new Date();
      host.control.setValue(null);
      fixture.detectChanges();
      expect(trigger().textContent!.trim()).toBe(String(now.getFullYear()));

      useMonths(null);
      expect(trigger().textContent!.trim()).toContain(String(now.getFullYear()));
      expect(host.control.value).toBeNull();
    });
  });

  describe('arrows', () => {
    it('step one year and report it as a number', () => {
      next().click();
      fixture.detectChanges();
      expect(host.control.value).toBe(2027);
      expect(trigger().textContent!.trim()).toBe('2027');

      prev().click();
      prev().click();
      fixture.detectChanges();
      expect(host.control.value).toBe(2025);
      expect(host.control.touched).toBe(true);
    });

    it('step one month across the turn of the year and report "YYYY-MM"', () => {
      useMonths('2026-12');
      next().click();
      fixture.detectChanges();
      expect(host.control.value).toBe('2027-01');
      expect(trigger().textContent!.trim()).toBe('January 2027');

      prev().click();
      prev().click();
      fixture.detectChanges();
      expect(host.control.value).toBe('2026-11');
    });

    it('stop at min and max', () => {
      host.min.set(2025);
      host.max.set(2026);
      fixture.detectChanges();
      expect(next().disabled).toBe(true);
      expect(prev().disabled).toBe(false);

      useMonths('2026-12');
      host.max.set('2026-12');
      host.min.set('2026-12');
      fixture.detectChanges();
      expect(next().disabled).toBe(true);
      expect(prev().disabled).toBe(true);
    });

    it('are left out with stepper off', () => {
      host.stepper.set(false);
      fixture.detectChanges();
      expect(q('.step-button')).toBeNull();
      expect(trigger()).toBeTruthy();
    });
  });

  describe('kind="year"', () => {
    it('opens a block of twelve years with the chosen year marked and focused', async () => {
      await open();

      expect(panel()!.getAttribute('role')).toBe('dialog');
      expect(panel()!.dataset['view']).toBe('years');
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
      expect(title()).toBe('2016 – 2027');
      expect(q('.title-button')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('.option').length).toBe(12);
      expect(year(2026)!.classList.contains('selected')).toBe(true);
      expect(year(2026)!.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(year(2026));
    });

    it('picks a year by click, closes and returns the focus', async () => {
      await open();
      year(2019)!.click();
      fixture.detectChanges();

      expect(host.control.value).toBe(2019);
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('steps twelve years with the panel arrows', async () => {
      await open();
      (q('[data-nav="next"]') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(title()).toBe('2028 – 2039');
    });

    it('opens with ArrowDown, moves with the keyboard and picks with Enter', async () => {
      key(trigger(), 'ArrowDown');
      await fixture.whenStable();
      expect(panel()).not.toBeNull();

      const grid = q('.option-grid')!;
      key(grid, 'ArrowRight');
      key(grid, 'ArrowDown');
      expect(document.activeElement).toBe(year(2030));
      key(grid, 'PageDown');
      expect(title()).toBe('2040 – 2051');
      key(grid, 'Home');
      expect(document.activeElement).toBe(year(2040));
      key(grid, 'Enter');

      expect(host.control.value).toBe(2040);
      expect(panel()).toBeNull();
    });
  });

  describe('kind="month"', () => {
    beforeEach(() => useMonths('2026-12'));

    it('opens the months of the year with the chosen month marked and focused', async () => {
      await open();

      expect(panel()!.dataset['view']).toBe('months');
      expect(title()).toBe('2026');
      expect(month(11)!.classList.contains('selected')).toBe(true);
      expect(month(11)!.getAttribute('aria-label')).toBe('December 2026');
      expect(document.activeElement).toBe(month(11));
    });

    it('picks a month of another year through the year view', async () => {
      await open();
      (q('.title-button') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(panel()!.dataset['view']).toBe('years');

      year(2024)!.click();
      fixture.detectChanges();
      expect(panel()!.dataset['view']).toBe('months');
      expect(title()).toBe('2024');
      expect(host.control.value).toBe('2026-12');

      month(2)!.click();
      fixture.detectChanges();
      expect(host.control.value).toBe('2024-03');
      expect(trigger().textContent!.trim()).toBe('March 2024');
      expect(panel()).toBeNull();
    });

    it('goes back from the years to the months with Escape, then closes', async () => {
      await open();
      (q('.title-button') as HTMLButtonElement).click();
      fixture.detectChanges();

      key(panel()!, 'Escape');
      expect(panel()!.dataset['view']).toBe('months');
      key(panel()!, 'Escape');
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('moves by month and row with the keyboard', async () => {
      await open();
      const grid = q('.option-grid')!;
      key(grid, 'ArrowUp');
      expect(document.activeElement).toBe(month(8));
      key(grid, 'Home');
      key(grid, 'Enter');
      expect(host.control.value).toBe('2026-01');
    });

    it('disables months and years outside min and max, and the panel arrows at the edges', async () => {
      host.min.set('2026-03');
      host.max.set('2027-02');
      fixture.detectChanges();
      await open();

      expect(month(1)!.disabled).toBe(true);
      expect(month(2)!.disabled).toBe(false);
      expect((q('[data-nav="prev"]') as HTMLButtonElement).disabled).toBe(true);
      expect((q('[data-nav="next"]') as HTMLButtonElement).disabled).toBe(false);

      (q('.title-button') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(year(2025)!.disabled).toBe(true);
      expect(year(2027)!.disabled).toBe(false);
      // the next block (2028 – 2039) is entirely after max
      expect((q('[data-nav="next"]') as HTMLButtonElement).disabled).toBe(true);
    });
  });

  it('jumps back to the current year from the footer, disabled outside the range', async () => {
    host.control.setValue(2020);
    host.currentLabel.set('Dieses Jahr');
    fixture.detectChanges();
    await open();

    const current = q<HTMLButtonElement>('.calendar-footer .text-action')!;
    expect(current.textContent!.trim()).toBe('Dieses Jahr');
    current.click();
    fixture.detectChanges();
    expect(host.control.value).toBe(new Date().getFullYear());

    host.max.set(2000);
    fixture.detectChanges();
    await open();
    expect(q<HTMLButtonElement>('.calendar-footer .text-action')!.disabled).toBe(true);
  });

  it('makes the panel as wide as arrows and value, from 200px to 284px', async () => {
    const control = q('.ym-control')!;
    vi.spyOn(control, 'getBoundingClientRect').mockReturnValue({ width: 230 } as DOMRect);
    await open();

    expect(panel()!.style.width).toBe('230px');
    const style = getComputedStyle(panel()!);
    expect(style.minWidth).toBe('200px');
    expect(style.maxWidth).toBe('284px');
  });

  it('closes on a click outside and marks the control touched', async () => {
    await open();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(host.control.touched).toBe(true);
  });

  it('follows the disabled state of the form control', () => {
    host.control.disable();
    fixture.detectChanges();
    expect(trigger().disabled).toBe(true);
    expect(prev().disabled).toBe(true);
    expect(next().disabled).toBe(true);
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => warn.mockRestore());

    it('falls back to years for an unknown kind', () => {
      host.kind.set('week' as unknown as YearMonthPickerKind);
      fixture.detectChanges();
      expect(trigger().textContent!.trim()).toBe('2026');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('ignores a min that is no year or month', () => {
      host.min.set('soon');
      fixture.detectChanges();
      expect(prev().disabled).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
