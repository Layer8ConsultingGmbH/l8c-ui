import { IconName } from '@l8c/ui/display/icon';

export const TABS_SIZES = ['large', 'medium'] as const;

/** `large` (default) for page sections, `medium` inside cards */
export type TabsSize = (typeof TABS_SIZES)[number];

/** One tab: `key` identifies it in `active`, `icon` stands before the label, `count` after it */
export interface TabItem {
  key: string;
  label: string;
  icon?: IconName;
  count?: number | string | null;
  disabled?: boolean;
}
