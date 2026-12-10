import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import { BooleanInput, booleanInput, optionalStringInput, StringInput } from '@l8c/ui/internal';

/** Custom-styled checkbox with a projected label, two-way bindable via `[(checked)]`. */
@Component({
  selector: 'l8c-checkbox',
  imports: [L8cIconComponent],
  templateUrl: './checkbox.component.html',
  styleUrls: ['./checkbox.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cCheckboxComponent {
  checked = model<boolean>(false);
  disabled = input<boolean, BooleanInput>(false, {
    transform: booleanInput('l8c-checkbox', 'disabled'),
  });
  ariaLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput('l8c-checkbox', 'ariaLabel'),
  });

  onToggle(): void {
    if (!this.disabled()) {
      this.checked.set(!this.checked());
    }
  }
}
