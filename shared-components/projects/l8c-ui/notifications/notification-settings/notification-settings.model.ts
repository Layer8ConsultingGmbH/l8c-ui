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
