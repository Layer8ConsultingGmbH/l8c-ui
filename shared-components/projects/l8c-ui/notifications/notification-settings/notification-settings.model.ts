/** One event a person can get notified about; `tag` marks events only some people get */
export interface NotificationSettingsEvent {
  key: string;
  label: string;
  description?: string;
  group?: string;
  tag?: string;
  disabled?: boolean;
}

/** A way to deliver notifications, such as in the app or in Teams */
export interface NotificationSettingsChannel {
  key: string;
  label: string;
}

/** Per event key and channel key whether the notification is on */
export type NotificationSettingsValue = Record<string, Record<string, boolean>>;

/** One switched setting */
export interface NotificationSettingChange {
  event: string;
  channel: string;
  on: boolean;
}

/** All events of one channel switched at once */
export interface NotificationSettingChannelChange {
  channel: string;
  on: boolean;
}

export const NOTIFICATION_SETTINGS_LAYOUTS = ['auto', 'table', 'stacked'] as const;

/** `auto` shows the table where it fits the width of the component and one block per event where not */
export type NotificationSettingsLayout = (typeof NOTIFICATION_SETTINGS_LAYOUTS)[number];
