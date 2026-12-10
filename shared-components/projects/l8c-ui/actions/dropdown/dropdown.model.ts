import { IconName } from '@l8c/ui/display/icon';

export const DROPDOWN_ICON_POSITIONS = ['left', 'right'] as const;

export type DropdownIconPosition = (typeof DROPDOWN_ICON_POSITIONS)[number];

export interface DropdownOption {
  label: string;
  value?: string;
  icon?: IconName;
  iconAlternative?: IconName;
  isActive?: boolean;
  submenu?: DropdownOption[];
}
