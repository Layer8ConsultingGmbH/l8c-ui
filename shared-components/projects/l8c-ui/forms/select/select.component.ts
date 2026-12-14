import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  arrayInput,
  BooleanInput,
  booleanInput,
  optionalStringInput,
  stringInput,
  StringInput,
  injectCompactField,
} from '@l8c/ui/internal';

import { SelectOption } from './select.model';

const STEP_KEYS = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];

/** Native select with label, placeholder and error line, usable as a form control. */
@Component({
  selector: 'l8c-select',
  imports: [L8cIconComponent],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cSelectComponent),
      multi: true,
    },
  ],
})
export class L8cSelectComponent implements ControlValueAccessor {
  protected readonly compact = injectCompactField();
  label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'label'),
  });
  placeholder = input<string | undefined, StringInput>('', {
    transform: stringInput('l8c-select', 'placeholder', ''),
  });
  options = input<SelectOption[], readonly SelectOption[] | null | undefined>([], {
    transform: arrayInput('l8c-select', 'options'),
  });
  disabled = model<boolean>(false);
  required = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'required'),
  });
  error = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'error'),
  });
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'ariaLabel'),
  });
  /** Returns to the placeholder after `valueChosen`, or when the focus leaves a value the keys stepped to; no effect without a placeholder */
  resetAfterSelect = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'resetAfterSelect'),
  });
  /** Every new value, also each step of the arrow keys or of a typed letter on the closed select */
  valueChange = output<string>();
  /** A value chosen with a click or Enter, never the placeholder; a step of the keys on the closed select counts only after Enter */
  valueChosen = output<string>();

  // Selected per option in the template: a value set on the select before its option exists does not apply
  value = signal<string>('');
  isFocused = signal<boolean>(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private stepKeyPressed = false;
  private unchosenStep = false;

  writeValue(value: string): void {
    const next = value || '';
    if (next !== this.value()) {
      this.unchosenStep = false;
    }
    this.value.set(next);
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

  onChange_internal(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.value.set(target.value);
    this.onChange(this.value());
    this.valueChange.emit(this.value());

    const stepped = this.stepKeyPressed;
    this.stepKeyPressed = false;
    this.unchosenStep = stepped && !this.showsPlaceholder();
    if (!stepped) {
      this.choose();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Enter') {
      this.stepKeyPressed = false;
      if (this.unchosenStep && !event.shiftKey) {
        event.preventDefault();
        this.unchosenStep = false;
        this.choose();
      }
    } else if (STEP_KEYS.includes(event.key) || (event.key.length === 1 && event.key !== ' ')) {
      this.stepKeyPressed = true;
      // Where the keys open the list instead (macOS), no change follows in the same task
      setTimeout(() => (this.stepKeyPressed = false), 0);
    }
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
    this.stepKeyPressed = false;
    if (this.unchosenStep) {
      this.unchosenStep = false;
      if (this.resetAfterSelect() && this.placeholder() && this.value()) {
        this.backToPlaceholder();
      }
    }
    this.onTouched();
  }

  private showsPlaceholder(): boolean {
    return !!this.placeholder() && !this.value();
  }

  private choose(): void {
    if (this.showsPlaceholder()) {
      return;
    }
    this.valueChosen.emit(this.value());
    if (this.resetAfterSelect() && this.placeholder()) {
      setTimeout(() => this.backToPlaceholder(), 0);
    }
  }

  private backToPlaceholder(): void {
    this.value.set('');
    this.onChange('');
  }
}
