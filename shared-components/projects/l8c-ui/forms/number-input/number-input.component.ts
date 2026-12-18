import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import {
  BooleanInput,
  booleanInput,
  NumberInput,
  numberInput,
  optionalNumberInput,
  optionalStringInput,
  StringInput,
  stringInput,
  injectCompactField,
  injectFieldId,
} from '@l8c/ui/internal';

/**
 * Number field with a custom stepper, optional label, suffix and a hint or error line;
 * with `allowEmpty` it can stay empty. It only takes digits, one leading minus (when
 * `min` allows a negative value) and, with `decimals` above 0, one decimal separator
 * (`.` or `,`).
 */
@Component({
  selector: 'l8c-number-input',
  imports: [L8cIconComponent],
  templateUrl: './number-input.component.html',
  styleUrls: ['./number-input.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cNumberInputComponent),
      multi: true,
    },
  ],
})
export class L8cNumberInputComponent implements ControlValueAccessor {
  protected readonly compact = injectCompactField();
  /** Text above the field; it also names the field for screen readers */
  label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-number-input', 'label'),
  });
  /** Increment applied by the stepper arrows and the arrow keys; 0 reads as 1 */
  step = input<number, NumberInput>(1, {
    transform: numberInput('l8c-number-input', 'step', 1, { min: 0 }),
  });
  /** Fraction digits used to format the value for display */
  decimals = input<number, NumberInput>(0, {
    transform: numberInput('l8c-number-input', 'decimals', 0, { min: 0, max: 20, integer: true }),
  });
  /** Lower bound; the stepper starts an empty field from here, without it from 0 */
  min = input<number | undefined, NumberInput>(undefined, {
    transform: optionalNumberInput('l8c-number-input', 'min'),
  });
  max = input<number | undefined, NumberInput>(undefined, {
    transform: optionalNumberInput('l8c-number-input', 'max'),
  });
  /** Static text rendered next to the field (e.g. "%") */
  suffix = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-number-input', 'suffix'),
  });
  hint = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-number-input', 'hint'),
  });
  /** Shows the required marker of `l8c-input` after the label and sets `aria-required` */
  required = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-number-input', 'required'),
  });
  /** Shown under the field in place of the hint, marks the field invalid; default empty */
  error = input<string, StringInput>('', {
    transform: stringInput('l8c-number-input', 'error', ''),
  });
  /** The field may stay empty: a form value `null` shows `placeholder`, clearing it gives `null` */
  allowEmpty = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-number-input', 'allowEmpty'),
  });
  /** Text in the empty field, drawn like the placeholder of `l8c-input` */
  placeholder = input<string, StringInput>('', {
    transform: stringInput('l8c-number-input', 'placeholder', ''),
  });
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-number-input', 'ariaLabel'),
  });

  private effectiveStep = computed(() => (this.step() > 0 ? this.step() : 1));
  private allowsNegative = computed(() => {
    const min = this.min();
    return min === undefined || min < 0;
  });
  disabled = model<boolean>(false);
  valueChange = output<number>();

  /** The current number; `null` only while an `allowEmpty` field is empty */
  value = signal<number | null>(0);
  isFocused = signal<boolean>(false);
  private editingText = signal<string | null>(null);
  protected readonly id = injectFieldId('l8c-number-input');
  protected readonly messageId = `${this.id}-message`;

  displayValue = computed(() => {
    const editing = this.editingText();
    if (editing !== null) {
      return editing;
    }
    const value = this.value();
    return value === null ? '' : value.toFixed(this.decimals());
  });

  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: number | null | undefined): void {
    this.editingText.set(null);
    if (typeof value === 'number' && !isNaN(value)) {
      this.value.set(value);
    } else {
      this.value.set(this.allowEmpty() ? null : 0);
    }
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  /** Lets through digits, one leading minus and one decimal separator; ArrowUp and ArrowDown step */
  onKeydown(event: KeyboardEvent): void {
    // The field is type="text": browsers disagree on what type="number" lets through
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (event.key === 'ArrowUp') {
        this.increment();
      } else {
        this.decrement();
      }
      return;
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const field = event.target as HTMLInputElement;
    const next = this.replaceSelection(field, event.key);
    if (!this.isAllowedText(next)) {
      event.preventDefault();
    }
  }

  /** Inserts only the usable characters of the clipboard text */
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const field = event.target as HTMLInputElement;
    const pasted = event.clipboardData?.getData('text') ?? '';
    const next = this.sanitize(this.replaceSelection(field, pasted));
    if (next === field.value) {
      return;
    }
    field.value = next;
    this.applyText(next);
  }

  onInput(event: Event): void {
    const field = event.target as HTMLInputElement;
    // IME, drag and drop and browser autofill bypass the keydown and paste filters
    const text = this.sanitize(field.value);
    if (text !== field.value) {
      field.value = text;
    }
    this.applyText(text);
  }

  increment(): void {
    this.stepBy(this.effectiveStep());
  }

  decrement(): void {
    this.stepBy(-this.effectiveStep());
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
    this.editingText.set(null);
    this.onTouched();
  }

  private stepBy(delta: number): void {
    this.editingText.set(null);
    this.commit((this.value() ?? this.min() ?? 0) + delta);
  }

  private applyText(text: string): void {
    this.editingText.set(text);
    const num = parseFloat(text.replace(',', '.'));
    if (isNaN(num) && this.allowEmpty()) {
      this.value.set(null);
      this.onChange(null);
    } else {
      this.commit(isNaN(num) ? 0 : num);
    }
  }

  private replaceSelection(field: HTMLInputElement, insert: string): string {
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? field.value.length;
    return field.value.slice(0, start) + insert + field.value.slice(end);
  }

  private isAllowedText(text: string): boolean {
    const pattern = this.decimals() > 0 ? /^-?\d*(?:[.,]\d*)?$/ : /^-?\d*$/;
    return pattern.test(text) && (this.allowsNegative() || !text.startsWith('-'));
  }

  private sanitize(text: string): string {
    let result = '';
    for (const char of text) {
      if (this.isAllowedText(result + char)) {
        result += char;
      }
    }
    return result;
  }

  private commit(value: number): void {
    const min = this.min();
    const max = this.max();
    let next = value;
    if (min !== undefined && next < min) {
      next = min;
    }
    if (max !== undefined && next > max) {
      next = max;
    }
    this.value.set(next);
    this.onChange(next);
    this.valueChange.emit(next);
  }
}
