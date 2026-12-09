import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { L8cSwitchComponent } from '../switch/switch.component';
import {
  BooleanInput,
  StringInput,
  arrayInput,
  booleanInput,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';

const SELECTOR = 'l8c-notification-settings';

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

const DEFAULT_CHANNELS: readonly NotificationSettingsChannel[] = [{ key: 'app', label: 'In app' }];
const channelsArray = arrayInput<NotificationSettingsChannel>(SELECTOR, 'channels');

function settingsValue(
  value: NotificationSettingsValue | null | undefined,
): NotificationSettingsValue {
  if (value === null || value === undefined) {
    return {};
  }
  if (typeof value !== 'object' || Array.isArray(value)) {
    warnInvalidInput(SELECTOR, 'value', value, 'expected an object, using {}');
    return {};
  }
  return value;
}

/**
 * Which notifications a person gets (Design System NotificationSettings): one row per event and
 * one `l8c-switch` per channel. A change applies at once and is emitted as `settingChange`; the
 * switches always show `value`, so a switch turns only when the app applies the change.
 * Events with a `group` are listed under that heading; every switch is named after channel and
 * event.
 */
@Component({
  selector: 'l8c-notification-settings',
  imports: [L8cSwitchComponent],
  templateUrl: './notification-settings.component.html',
  styleUrls: ['./notification-settings.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class L8cNotificationSettingsComponent {
  events = input<
    NotificationSettingsEvent[],
    readonly NotificationSettingsEvent[] | null | undefined
  >([], { transform: arrayInput(SELECTOR, 'events') });
  /** Columns of switches; unset, one column "In app" */
  channels = input<
    NotificationSettingsChannel[],
    readonly NotificationSettingsChannel[] | null | undefined
  >([...DEFAULT_CHANNELS], {
    transform: (value) =>
      value === null || value === undefined ? [...DEFAULT_CHANNELS] : channelsArray(value),
  });
  /** Missing entries read as off; apply every `settingChange` to it */
  value = input<NotificationSettingsValue, NotificationSettingsValue | null | undefined>(
    {},
    { transform: settingsValue },
  );
  disabled = input<boolean, BooleanInput>(false, {
    transform: booleanInput(SELECTOR, 'disabled'),
  });
  /** Heading of the event column */
  eventLabel = input<string, StringInput>('Event', {
    transform: stringInput(SELECTOR, 'eventLabel', 'Event'),
  });
  caption = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'caption'),
  });

  settingChange = output<NotificationSettingChange>();

  protected groups = computed(() => {
    const groups: { name: string; events: NotificationSettingsEvent[] }[] = [];
    for (const event of this.events()) {
      const name = event.group ?? '';
      let group = groups.find((entry) => entry.name === name);
      if (!group) {
        group = { name, events: [] };
        groups.push(group);
      }
      group.events.push(event);
    }
    return groups;
  });

  protected isOn(event: string, channel: string): boolean {
    return this.value()[event]?.[channel] === true;
  }

  protected toggle(event: string, channel: string, on: boolean, control: L8cSwitchComponent): void {
    const current = this.isOn(event, channel);
    if (on === current) {
      return;
    }
    this.settingChange.emit({ event, channel, on });
    control.checked.set(current);
  }
}
