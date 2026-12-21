import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { L8cSwitchComponent } from '@l8c/ui/forms/switch';
import {
  BooleanInput,
  StringInput,
  arrayInput,
  booleanInput,
  injectFieldId,
  oneOf,
  optionalStringInput,
  stringInput,
  warnInvalidInput,
} from '@l8c/ui/internal';

import {
  notificationSettingsInnerWidth,
  notificationSettingsStacked,
} from './notification-settings-layout';
import {
  NOTIFICATION_SETTINGS_LAYOUTS,
  NotificationSettingChange,
  NotificationSettingChannelChange,
  NotificationSettingsChannel,
  NotificationSettingsEvent,
  NotificationSettingsLayout,
  NotificationSettingsValue,
} from './notification-settings.model';
const SELECTOR = 'l8c-notification-settings';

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
 * one `l8c-switch` per channel, events with a `group` under that heading, with `allLabel` a first
 * row that switches all events of a channel. Where the table does not fit its own width, blocks
 * instead. Changes are emitted; a switch turns only when the app applies them to `value`.
 */
@Component({
  selector: 'l8c-notification-settings',
  imports: [L8cSwitchComponent, NgTemplateOutlet],
  templateUrl: './notification-settings.component.html',
  styleUrls: ['./notification-settings.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-layout]': "stacked() ? 'stacked' : 'table'" },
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
  /** Label of a first row with one switch per channel for all its events; unset, no such row */
  allLabel = input<string | undefined, StringInput>(undefined, {
    transform: optionalStringInput(SELECTOR, 'allLabel'),
  });
  /** Default `auto`: the table where its own width holds 200px plus 112px per channel, else blocks */
  layout = input<NotificationSettingsLayout, NotificationSettingsLayout | null | undefined>(
    'auto',
    {
      transform: oneOf(SELECTOR, 'layout', NOTIFICATION_SETTINGS_LAYOUTS, 'auto'),
    },
  );

  settingChange = output<NotificationSettingChange>();
  /** From the `allLabel` row: set every event of `channel` that is not disabled to `on` */
  channelChange = output<NotificationSettingChannelChange>();

  protected readonly id = injectFieldId(SELECTOR);

  private readonly width = signal(0);

  protected readonly stacked = computed(() =>
    notificationSettingsStacked(this.layout(), this.width(), this.channels().length),
  );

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

  protected readonly allShown = computed(() => !!this.allLabel() && this.events().length > 0);

  protected readonly allDisabled = computed(
    () => this.disabled() || this.events().every((event) => event.disabled),
  );

  private readonly allCounted = computed(() => {
    const enabled = this.events().filter((event) => !event.disabled);
    return enabled.length > 0 ? enabled : this.events();
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect({
      read: (onCleanup) => {
        if (this.layout() !== 'auto') {
          return;
        }
        const measure = (): void => this.width.set(notificationSettingsInnerWidth(host));
        measure();
        // jsdom has no ResizeObserver
        if (typeof ResizeObserver === 'undefined') {
          return;
        }
        const observer = new ResizeObserver(measure);
        observer.observe(host, { box: 'border-box' });
        onCleanup(() => observer.disconnect());
      },
    });
  }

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

  protected isAllOn(channel: string): boolean {
    return this.allCounted().every((event) => this.isOn(event.key, channel));
  }

  protected toggleAll(channel: string, on: boolean, control: L8cSwitchComponent): void {
    const current = this.isAllOn(channel);
    if (on === current) {
      return;
    }
    this.channelChange.emit({ channel, on });
    control.checked.set(current);
  }
}
