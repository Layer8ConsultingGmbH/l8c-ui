import { Component, input, output, ChangeDetectionStrategy, signal } from '@angular/core';
import { L8cIconComponent, IconName } from '@l8c/ui/data/icon';
import { arrayInput, stringInput, type StringInput } from '@l8c/ui/internal';

const C = 'l8c-account-menu';

export interface AccountMenuOption {
  label: string;
  value: string;
  icon?: IconName;
  type?: 'action' | 'divider' | 'header' | 'button-group';
  buttons?: AccountMenuButton[];
}

export interface AccountMenuButton {
  label: string;
  value: string;
  icon?: IconName;
  isActive?: boolean;
}

/** Pill with the user name that opens a menu of actions, headers, dividers and button groups */
@Component({
  selector: 'l8c-account-menu',
  imports: [L8cIconComponent],
  templateUrl: './account-menu.component.html',
  styleUrls: ['./account-menu.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onClickOutside($event)',
  },
})
export class L8cAccountMenuComponent {
  userName = input.required<string, StringInput>({ transform: stringInput(C, 'userName', '') });
  menuOptions = input.required<
    AccountMenuOption[],
    readonly AccountMenuOption[] | null | undefined
  >({ transform: arrayInput(C, 'menuOptions') });

  optionSelected = output<string>();

  isOpen = signal(false);
  hoveredOption = signal<string | null>(null);

  toggle() {
    this.isOpen.set(!this.isOpen());
  }

  close() {
    this.isOpen.set(false);
  }

  selectOption(value: string) {
    this.optionSelected.emit(value);

    const keepOpenValues = ['Dark', 'Light', 'EN', 'DE'];
    if (!keepOpenValues.includes(value)) {
      this.close();
    }
  }

  onOptionHover(value: string | null) {
    this.hoveredOption.set(value);
  }

  onClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.account-menu')) {
      this.close();
    }
  }
}
