import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import {
  BooleanInput,
  booleanInput,
  oneOf,
  optionalStringInput,
  StringInput,
} from '@l8c/ui/internal';

const SELECTOR = 'l8c-switch';
const LABEL_POSITIONS = ['end', 'start'] as const;

/** Side of the projected label: after the track (`end`) or before it (`start`) */
export type SwitchLabelPosition = (typeof LABEL_POSITIONS)[number];

/**
 * On and off control for a setting that applies at once, such as one notification event
 * (Design System Switch). A native checkbox with `role="switch"` stays in the accessibility
 * tree and track and thumb are drawn around it. Use `l8c-checkbox` for a choice that a form
 * sends later. Two-way bindable via `[(checked)]`; the label is projected.
 */
@Component({
  selector: 'l8c-switch',
  templateUrl: './switch.component.html',
  styleUrls: ['./switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cSwitchComponent {
  checked = model<boolean>(false);
  disabled = input<boolean, BooleanInput>(false, {
    transform: booleanInput(SELECTOR, 'disabled'),
  });
  labelPosition = input<SwitchLabelPosition, SwitchLabelPosition | null | undefined>('end', {
    transform: oneOf(SELECTOR, 'labelPosition', LABEL_POSITIONS, 'end'),
  });
  /** Accessible name when no label is projected, for example in a table cell */
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'ariaLabel'),
  });

  protected onToggle(): void {
    if (!this.disabled()) {
      this.checked.set(!this.checked());
    }
  }
}
