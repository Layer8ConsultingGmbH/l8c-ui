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
import { L8cIconComponent } from '../icon/icon.component';
import {
  arrayInput,
  BooleanInput,
  booleanInput,
  optionalStringInput,
  stringInput,
  StringInput,
} from '@l8c/ui/internal';

export interface SelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'l8c-select',
  imports: [L8cIconComponent],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cSelectComponent),
      multi: true,
    },
  ],
})
export class L8cSelectComponent implements ControlValueAccessor {
  label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-select', 'label'),
  });
  placeholder = input<string | undefined, StringInput>('', {
    transform: stringInput('l8c-select', 'placeholder', ''),
  });
  options = input<SelectOption[], readonly SelectOption[] | null | undefined>([], {
    transform: arrayInput('l8c-select', 'options'),
  });
  // Writable input: also set internally by setDisabledState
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
  /**
   * Returns to the placeholder right after each selection, for a select that
   * adds items elsewhere (an "Add …" picker): `valueChange` and the form get the
   * chosen value, then the form gets the empty value. Needs a placeholder to
   * return to; without one it has no effect. Off by default: the select keeps
   * its value, with or without a placeholder.
   */
  resetAfterSelect = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-select', 'resetAfterSelect'),
  });
  valueChange = output<string>();

  value = signal<string>('');
  isFocused = signal<boolean>(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string): void {
    this.value.set(value || '');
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

    // Opt-in: back to the empty value after the selection was reported
    if (this.resetAfterSelect() && this.placeholder() && this.value()) {
      setTimeout(() => {
        this.value.set('');
        this.onChange('');
      }, 0);
    }
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
    this.onTouched();
  }
}
