import { IconName } from '@l8c/ui/display/icon';

export const NOTIFICATION_TONES = ['neutral', 'primary', 'success', 'warning', 'error'] as const;

export const NOTIFICATION_LIST_LANGS = ['en', 'de'] as const;

/** Color of the icon chip of a notification */
export type NotificationTone = (typeof NOTIFICATION_TONES)[number];

/** Language of the month names in the dates */
export type NotificationListLang = (typeof NOTIFICATION_LIST_LANGS)[number];

/** One notification; `date` is an ISO date and time, or a date without time */
export interface NotificationItem {
  id: string | number;
  text: string;
  date?: string | Date | null;
  read?: boolean;
  icon?: IconName;
  tone?: NotificationTone;
}
