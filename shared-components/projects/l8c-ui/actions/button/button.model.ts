import { IconName } from '@l8c/ui/display/icon';

export const BUTTON_ACTIONS = ['primary', 'nav', 'secondary', 'ghost', 'tab', 'danger'] as const;

export const BUTTON_SIZES = ['default', 'mini', 'large'] as const;

export const BUTTON_TONES = ['default', 'primary', 'danger', 'success', 'warning'] as const;

export const BUTTON_POPUPS = ['dialog', 'menu', 'listbox', 'tree', 'grid', 'true'] as const;

export type ButtonAction = (typeof BUTTON_ACTIONS)[number];

export type ButtonSize = (typeof BUTTON_SIZES)[number];

export type ButtonIconType = IconName | 'none';

export type ButtonTone = (typeof BUTTON_TONES)[number];

export type ButtonPopup = (typeof BUTTON_POPUPS)[number];
