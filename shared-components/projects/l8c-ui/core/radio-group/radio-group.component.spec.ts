import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RadioAppearance } from '../radio/radio.component';
import {
  L8cRadioGroupComponent,
  RadioGroupLayout,
  RadioGroupOption,
} from './radio-group.component';

const REASONS: RadioGroupOption[] = [
  { value: 'wedding', label: 'Own wedding' },
  { value: 'birth', label: 'Birth of a child' },
  { value: 'funeral', label: 'Funeral', disabled: true },
  { value: 'move', label: 'Moving house' },
];

@Component({
  imports: [L8cRadioGroupComponent, ReactiveFormsModule],
  template: `
    <l8c-radio-group
      label="Reason"
      [options]="options()"
      [required]="true"
      [hint]="hint()"
      [error]="control.touched && control.invalid ? 'Choose a reason.' : undefined"
      [layout]="layout()"
      [appearance]="appearance()"
      [formControl]="control"
    />
    <button type="button" class="outside">Next</button>
  `,
})
class HostComponent {
  control = new FormControl('', { nonNullable: true, validators: Validators.required });
  options = signal<RadioGroupOption[]>(REASONS);
  hint = signal<string | undefined>('Proof needed for special leave.');
  layout = signal<RadioGroupLayout>('horizontal');
  appearance = signal<RadioAppearance>('plain');
}

describe('L8cRadioGroupComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const q = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);
  const group = (): HTMLElement => q('[role="radiogroup"]')!;
  const radios = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input[type="radio"]'));
  const radio = (value: string): HTMLInputElement =>
    q<HTMLInputElement>(`l8c-radio[data-value="${value}"] input`)!;
  const pick = (value: string) => {
    radio(value).click();
    fixture.detectChanges();
  };
  const key = (target: Element, k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('is a radiogroup named by its label, with the options as radios of one name', () => {
    const label = q('.radio-group-label')!;
    expect(label.textContent).toContain('Reason');
    expect(label.querySelector('.required-indicator')!.textContent).toBe('*');
    expect(group().getAttribute('aria-labelledby')).toBe(label.id);
    expect(group().getAttribute('aria-required')).toBe('true');

    expect(radios().length).toBe(4);
    const names = new Set(radios().map((r) => r.name));
    expect(names.size).toBe(1);
    expect([...names][0]).toBeTruthy();
    expect(radios().some((r) => r.checked)).toBe(false);
  });

  it('gives the form control the picked value', () => {
    pick('birth');
    expect(host.control.value).toBe('birth');
    expect(radio('birth').checked).toBe(true);

    pick('move');
    expect(host.control.value).toBe('move');
    expect(radio('birth').checked).toBe(false);
  });

  it('checks the radio of a value set from code', () => {
    host.control.setValue('move');
    fixture.detectChanges();
    expect(radio('move').checked).toBe(true);
    expect(q('l8c-radio[data-value="move"]')!.classList.contains('chosen')).toBe(true);

    host.control.setValue('');
    fixture.detectChanges();
    expect(radios().some((r) => r.checked)).toBe(false);
  });

  it('shows the hint, and the error once the focus left the group without a choice', () => {
    expect(q('.hint-message')!.textContent).toContain('Proof needed');
    expect(group().getAttribute('aria-describedby')).toBe(q('.hint-message')!.id);
    expect(q('.error-message')).toBeNull();

    // moving within the group does not touch it
    radios()[0].dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: radios()[1] }),
    );
    fixture.detectChanges();
    expect(host.control.touched).toBe(false);

    radios()[1].dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: q('.outside') }),
    );
    fixture.detectChanges();
    expect(host.control.touched).toBe(true);
    const error = q('.error-message')!;
    expect(error.textContent).toContain('Choose a reason.');
    expect(group().getAttribute('aria-invalid')).toBe('true');
    expect(group().getAttribute('aria-describedby')).toBe(error.id);
    expect(q('.hint-message')).toBeNull();
  });

  it('cannot pick a disabled option or anything in a disabled group', () => {
    expect(radio('funeral').disabled).toBe(true);
    pick('funeral');
    expect(host.control.value).toBe('');

    host.control.disable();
    fixture.detectChanges();
    expect(radios().every((r) => r.disabled)).toBe(true);
    expect(group().getAttribute('aria-disabled')).toBe('true');
    pick('wedding');
    expect(host.control.value).toBe('');
  });

  it('moves the choice with the arrow keys, skips disabled options and wraps', () => {
    pick('birth');
    const event = key(radio('birth'), 'ArrowRight');
    expect(event.defaultPrevented).toBe(true);
    expect(host.control.value).toBe('move');
    expect(document.activeElement).toBe(radio('move'));

    key(radio('move'), 'ArrowDown');
    expect(host.control.value).toBe('wedding');

    key(radio('wedding'), 'ArrowUp');
    expect(host.control.value).toBe('move');
    key(radio('move'), 'ArrowLeft');
    expect(host.control.value).toBe('birth');
  });

  it('starts at the first option with an arrow key while nothing is chosen', () => {
    key(radios()[0], 'ArrowRight');
    expect(host.control.value).toBe('wedding');
  });

  it('stacks the options vertically and frames them as rows', () => {
    const options = q('.radio-group-options')!;
    expect(getComputedStyle(options).flexWrap).toBe('wrap');
    expect(options.classList.contains('vertical')).toBe(false);

    host.layout.set('vertical');
    host.appearance.set('row');
    fixture.detectChanges();
    expect(options.classList.contains('vertical')).toBe(true);
    expect(getComputedStyle(options).flexDirection).toBe('column');
    expect(q('.radio-option.row')).toBeTruthy();
  });

  it('frames the unchosen rows in the error colour', () => {
    host.appearance.set('row');
    host.control.markAsTouched();
    fixture.detectChanges();
    expect(q('.radio-group-options')!.classList.contains('has-error')).toBe(true);
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => warn.mockRestore());

    it('falls back to horizontal and plain for unknown values', () => {
      host.layout.set('grid' as unknown as RadioGroupLayout);
      host.appearance.set('card' as unknown as RadioAppearance);
      fixture.detectChanges();

      expect(q('.radio-group-options')!.classList.contains('vertical')).toBe(false);
      expect(q('.radio-option.row')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('shows no options for options that are no list', () => {
      host.options.set('wedding' as unknown as RadioGroupOption[]);
      fixture.detectChanges();
      expect(radios().length).toBe(0);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
