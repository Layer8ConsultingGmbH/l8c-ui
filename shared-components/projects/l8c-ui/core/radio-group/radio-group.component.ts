import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
  model,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  BooleanInput,
  StringInput,
  arrayInput,
  booleanInput,
  oneOf,
  optionalStringInput,
  stringInput,
} from '@l8c/ui/internal';
import { L8cRadioComponent, RadioAppearance } from '../radio/radio.component';
import { SelectOption } from '../select/select.component';

const SELECTOR = 'l8c-radio-group';
const LAYOUTS = ['horizontal', 'vertical'] as const;
const APPEARANCES = ['plain', 'row'] as const;

/** `horizontal`: options in a row that wraps on narrow screens; `vertical`: stacked */
export type RadioGroupLayout = (typeof LAYOUTS)[number];

/** The option model of `l8c-select`, plus `disabled` for a single option */
export interface RadioGroupOption extends SelectOption {
  disabled?: boolean;
}

let nextId = 0;

/**
 * A required choice between a few options as one form field: label with
 * required marker, the options as `l8c-radio`, hint or error below, like
 * `l8c-input` and `l8c-select`. Use it instead of a select when all options
 * fit on the screen (up to about five); nothing is chosen until the person
 * picks.
 *
 * `layout="horizontal"` (default) puts the options in a row that wraps,
 * `vertical` stacks them. `appearance="plain"` (circle and label, default) or
 * `row` (framed rows, for longer labels).
 *
 * Accessibility: `role="radiogroup"` named by the label, `aria-required`,
 * `aria-invalid` and the error or hint as description. The options are native
 * radios of one name: Tab enters the group at the chosen option (or the
 * first), the arrow keys move the choice and skip disabled options, a focus
 * ring marks the option. The control counts as touched when the focus leaves
 * the group. Works with `[(value)]` and as a form control.
 */
@Component({
  selector: 'l8c-radio-group',
  imports: [L8cRadioComponent],
  templateUrl: './radio-group.component.html',
  styleUrls: ['./radio-group.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => L8cRadioGroupComponent),
      multi: true,
    },
  ],
})
export class L8cRadioGroupComponent implements ControlValueAccessor {
  /** The value of the chosen option, `""` while nothing is chosen */
  readonly value = model<string>('');
  readonly label = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'label'),
  });
  readonly options = input<RadioGroupOption[], readonly RadioGroupOption[] | null | undefined>([], {
    transform: arrayInput(SELECTOR, 'options'),
  });
  /** Native name of the radios; default a generated one per group */
  readonly name = input<string, StringInput>('', {
    transform: stringInput(SELECTOR, 'name', ''),
  });
  readonly required = input<boolean, BooleanInput>(false, {
    transform: booleanInput(SELECTOR, 'required'),
  });
  readonly hint = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'hint'),
  });
  readonly error = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'error'),
  });
  // Writable input: also set internally by setDisabledState
  readonly disabled = model<boolean>(false);
  readonly layout = input<RadioGroupLayout, RadioGroupLayout | null | undefined>('horizontal', {
    transform: oneOf(SELECTOR, 'layout', LAYOUTS, 'horizontal'),
  });
  readonly appearance = input<RadioAppearance, RadioAppearance | null | undefined>('plain', {
    transform: oneOf(SELECTOR, 'appearance', APPEARANCES, 'plain'),
  });
  /** Accessible name of the group when it has no visible label */
  readonly ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'ariaLabel'),
  });

  protected readonly id = `l8c-radio-group-${nextId++}`;
  protected readonly labelId = `${this.id}-label`;
  protected readonly messageId = `${this.id}-message`;
  protected readonly groupName = computed(() => this.name() || this.id);
  protected readonly message = computed(() => this.error() || this.hint());

  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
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

  protected isDisabled(option: RadioGroupOption): boolean {
    return this.disabled() || !!option.disabled;
  }

  /** A radio reports `true` when it is picked */
  protected choose(option: RadioGroupOption, checked: boolean): void {
    if (checked && !this.isDisabled(option)) {
      this.update(option.value);
    }
  }

  /**
   * The arrow keys move the choice to the next or previous enabled option and
   * wrap around, as native radios do; handled here so that every browser and
   * the tests behave the same.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0 || this.disabled()) {
      return;
    }
    const options = this.options();
    const enabled = options.filter((option) => !option.disabled);
    if (enabled.length === 0) {
      return;
    }
    event.preventDefault();
    const current = enabled.findIndex((option) => option.value === this.value());
    const from = current === -1 ? (step === 1 ? -1 : 0) : current;
    const target = enabled[(from + step + enabled.length) % enabled.length];
    this.update(target.value);
    const index = options.indexOf(target);
    this.host.nativeElement
      .querySelectorAll<HTMLInputElement>('input[type="radio"]')
      [index]?.focus();
  }

  /** Touched once the focus leaves the group, so an error shows only after the person left it */
  protected onFocusout(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !this.host.nativeElement.contains(next)) {
      this.onTouched();
    }
  }

  private update(value: string): void {
    if (value === this.value()) {
      return;
    }
    this.value.set(value);
    this.onChange(value);
  }
}
