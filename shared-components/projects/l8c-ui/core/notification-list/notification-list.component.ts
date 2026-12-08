import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { L8cIconComponent } from '../icon/icon.component';
import { IconName } from '../icon/icon-registry';
import {
  BooleanInput,
  StringInput,
  arrayInput,
  booleanInput,
  oneOf,
  stringInput,
} from '@l8c/ui/internal';

const SELECTOR = 'l8c-notification-list';
const TONES = ['neutral', 'primary', 'success', 'warning', 'error'] as const;
const LANGS = ['en', 'de'] as const;
const MONTHS: Record<NotificationListLang, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

/** Color of the icon chip of a notification */
export type NotificationTone = (typeof TONES)[number];

/** Language of the month names in the dates */
export type NotificationListLang = (typeof LANGS)[number];

/** One notification; `date` is an ISO date and time, or a date without time */
export interface NotificationItem {
  id: string | number;
  text: string;
  date?: string | Date | null;
  read?: boolean;
  icon?: IconName;
  tone?: NotificationTone;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** "09 Dec 2026, 14:05" in local time; a date without time reads "09 Dec 2026" */
export function formatNotificationDate(
  value: string | Date | null | undefined,
  lang: NotificationListLang = 'en',
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const months = MONTHS[lang] ?? MONTHS.en;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return `${pad(day)} ${months[month - 1]} ${year}`;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return `${pad(date.getDate())} ${months[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * The notifications of one person, newest first (Design System NotificationList): an icon in
 * the tone of the event, the text, date and time, and for unread ones semibold text, a faint
 * primary wash and a dot. With `selectable` every row is a button that emits `itemSelected`.
 * Used in the panel of `l8c-notification-center` and on a page with all notifications.
 */
@Component({
  selector: 'l8c-notification-list',
  imports: [L8cIconComponent, NgTemplateOutlet],
  templateUrl: './notification-list.component.html',
  styleUrls: ['./notification-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cNotificationListComponent {
  items = input<NotificationItem[], readonly NotificationItem[] | null | undefined>([], {
    transform: arrayInput(SELECTOR, 'items'),
  });
  /** Rows are buttons that emit `itemSelected` */
  selectable = input<boolean, BooleanInput>(false, {
    transform: booleanInput(SELECTOR, 'selectable'),
  });
  lang = input<NotificationListLang, NotificationListLang | null | undefined>('en', {
    transform: oneOf(SELECTOR, 'lang', LANGS, 'en'),
  });
  emptyLabel = input<string, StringInput>('No notifications.', {
    transform: stringInput(SELECTOR, 'emptyLabel', 'No notifications.'),
  });
  /** Read by screen readers before the text of an unread notification */
  unreadLabel = input<string, StringInput>('Unread', {
    transform: stringInput(SELECTOR, 'unreadLabel', 'Unread'),
  });

  itemSelected = output<NotificationItem>();

  protected rows = computed(() =>
    this.items().map((item) => ({
      item,
      unread: !item.read,
      tone: TONES.includes(item.tone as NotificationTone) ? item.tone : 'neutral',
      date: formatNotificationDate(item.date, this.lang()),
    })),
  );
}
