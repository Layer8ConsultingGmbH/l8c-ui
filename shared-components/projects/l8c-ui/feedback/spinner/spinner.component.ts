import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  BooleanInput,
  booleanInput,
  oneOf,
  optionalStringInput,
  StringInput,
} from '@l8c/ui/internal';

const SPINNER_SIZES = ['small', 'medium', 'large'] as const;
type SpinnerSize = (typeof SPINNER_SIZES)[number];

/** Animated spinner for a loading state, inline or as an overlay over the whole viewport. */
@Component({
  selector: 'l8c-spinner',
  templateUrl: './spinner.component.html',
  styleUrls: ['./spinner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cSpinnerComponent {
  readonly size = input<SpinnerSize, SpinnerSize | null | undefined>('medium', {
    transform: oneOf('l8c-spinner', 'size', SPINNER_SIZES, 'medium'),
  });

  /** Covers the viewport with a blurred backdrop. Default false */
  readonly overlay = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-spinner', 'overlay'),
  });

  /** Text below the spinner; none while unset */
  readonly message = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-spinner', 'message'),
  });
}
