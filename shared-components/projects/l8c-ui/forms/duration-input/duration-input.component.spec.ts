import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cDurationInputComponent } from './duration-input.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cDurationInputComponent],
  template: `<l8c-duration-input
    [value]="value()"
    [readOnly]="readOnly()"
    [segmentLabels]="labels()"
    [legacyHint]="'Wert: {{value}}'"
    (valueChange)="emitted.set($event)"
  />`,
})
class HostComponent {
  value = signal('');
  readOnly = signal(false);
  labels = signal<readonly string[]>(['Tage', 'Stunden', 'Minuten', 'Sekunden']);
  emitted = signal<string | null>(null);
}

describe('L8cDurationInputComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const segments = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input'));

  const texts = (): string[] => segments().map((input) => input.value);

  const units = (): string[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.unit')).map((unit) =>
      (unit as HTMLElement).textContent?.trim(),
    );

  function type(digits: string): void {
    for (const digit of digits) {
      const element = document.activeElement as HTMLInputElement;
      if (element.value.length >= element.maxLength) {
        return;
      }
      element.value = element.value + digit;
      element.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders four segments labelled with their units and the passed names', () => {
    expect(segments().map((input) => input.placeholder)).toEqual(['--', '--', '--', '--']);
    expect(segments().map((input) => input.getAttribute('aria-label'))).toEqual([
      'Tage',
      'Stunden',
      'Minuten',
      'Sekunden',
    ]);
    expect(texts()).toEqual(['', '', '', '']);
    expect(units()).toEqual(['D', 'H', 'M', 'S']);
  });

  it.each([
    {
      name: 'moves on to the next segment once two digits are typed',
      segment: 1,
      digits: '1111',
      shown: ['', '11', '11', ''],
      emitted: '00:11:11:00',
    },
    {
      name: 'moves on right away when a digit cannot start a valid value',
      segment: 2,
      digits: '75',
      shown: ['', '', '07', '5'],
      emitted: '00:00:07:05',
    },
    {
      name: 'takes three digits of days up to a year',
      segment: 0,
      digits: '365',
      shown: ['365', '', '', ''],
      emitted: '365:00:00:00',
    },
  ])('$name', ({ segment, digits, shown, emitted }) => {
    segments()[segment].focus();
    type(digits);

    expect(texts()).toEqual(shown);
    expect(host.emitted()).toBe(emitted);
  });

  it('pads a lone digit on blur and fills untouched segments with zeros', () => {
    segments()[1].focus();
    type('1');
    segments()[1].blur();
    fixture.detectChanges();

    expect(texts()).toEqual(['', '01', '', '']);
    expect(host.emitted()).toBe('00:01:00:00');
  });

  it('jumps between segments with ":" and the arrow keys', () => {
    segments()[0].focus();
    segments()[0].dispatchEvent(new KeyboardEvent('keydown', { key: ':', cancelable: true }));
    expect(document.activeElement).toBe(segments()[1]);

    segments()[1].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }),
    );
    expect(document.activeElement).toBe(segments()[0]);
  });

  it('replaces the segment clicked into and the one after the jump with the digits typed', () => {
    host.value.set('01:02:03:04');
    fixture.detectChanges();
    const hours = segments()[1];
    hours.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    hours.focus();
    const mouseup = new MouseEvent('mouseup', { bubbles: true, cancelable: true });
    hours.dispatchEvent(mouseup);

    expect(mouseup.defaultPrevented).toBe(true);
    expect([hours.selectionStart, hours.selectionEnd]).toEqual([0, 2]);

    for (const key of '1545') {
      const element = document.activeElement as HTMLInputElement;
      const keydown = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      element.dispatchEvent(keydown);
      if (!keydown.defaultPrevented) {
        element.setRangeText(key, element.selectionStart!, element.selectionEnd!, 'end');
        element.dispatchEvent(new Event('input'));
      }
      fixture.detectChanges();
    }

    expect(texts()).toEqual(['01', '15', '45', '04']);
    expect(host.emitted()).toBe('01:15:45:04');
  });

  it('stays empty while nothing is entered', () => {
    segments()[3].focus();
    type('1');
    const element = segments()[3];
    element.value = '';
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.emitted()).toBe('');
  });

  it('shows a stored value in its segments, including the legacy format', () => {
    host.value.set('01:02:03:04');
    fixture.detectChanges();
    expect(texts()).toEqual(['01', '02', '03', '04']);

    host.value.set('12:30:00');
    fixture.detectChanges();
    expect(texts()).toEqual(['00', '12', '30', '00']);
  });

  it.each([
    {
      name: 'reads a saved value with its units when read only',
      value: '99:23:59:59',
      text: '99D 23H 59M 59S',
    },
    {
      name: 'marks the segments of a missing value when read only',
      value: '',
      text: '--D --H --M --S',
    },
  ])('$name', ({ value, text }) => {
    host.readOnly.set(true);
    host.value.set(value);
    fixture.detectChanges();

    const display = fixture.nativeElement.querySelector('.duration-input');
    expect(display.textContent.replace(/\s+/g, ' ').trim()).toBe(text);
    expect(segments()).toEqual([]);
  });

  it('keeps a stored value that is not a duration visible', () => {
    host.value.set('99:99:99');
    fixture.detectChanges();

    expect(texts()).toEqual(['', '', '', '']);
    expect(fixture.nativeElement.querySelector('.legacy-hint').textContent.trim()).toBe(
      'Wert: 99:99:99',
    );
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();
    const ariaLabels = (): (string | null)[] =>
      segments().map((input) => input.getAttribute('aria-label'));

    it('pads missing segment labels with the defaults', () => {
      host.labels.set(['Tage', 'Stunden']);
      fixture.detectChanges();

      expect(ariaLabels()).toEqual(['Tage', 'Stunden', 'Minutes', 'Seconds']);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('uses all defaults when the labels are no array', () => {
      host.labels.set('Tage' as unknown as string[]);
      fixture.detectChanges();

      expect(ariaLabels()).toEqual(['Days', 'Hours', 'Minutes', 'Seconds']);
      expect(warn).toHaveBeenCalled();
    });

    it('reads a missing value as empty and a bare readOnly attribute as true', () => {
      host.value.set(null as unknown as string);
      host.readOnly.set('' as unknown as boolean);
      fixture.detectChanges();

      expect(segments()).toEqual([]);
      expect(fixture.nativeElement.querySelector('.legacy-hint')).toBeNull();
      expect(warn).not.toHaveBeenCalled();

      host.readOnly.set('yes' as unknown as boolean);
      fixture.detectChanges();
      expect(segments().length).toBe(4);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
