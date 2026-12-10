import { IconName } from '@l8c/ui/display/icon';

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
