import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cNotificationSettingsComponent } from './notification-settings.component';
import {
  NotificationSettingChange,
  NotificationSettingsEvent,
  NotificationSettingsLayout,
} from './notification-settings.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

const CHANNELS = [
  { key: 'app', label: 'In app' },
  { key: 'chat', label: 'Chat' },
  { key: 'email', label: 'Email' },
];

const EVENTS: NotificationSettingsEvent[] = [
  { key: 'leave_decided', label: 'My leave request was decided', group: 'Your requests' },
  {
    key: 'leave_waiting',
    label: 'A leave request waits for approval',
    group: 'Approvals',
    tag: 'Admin',
    description: 'Only for admins',
  },
  { key: 'sick_reported', label: 'A colleague reported sick', group: 'Approvals', disabled: true },
];

describe('L8cNotificationSettingsComponent', () => {
  let component: L8cNotificationSettingsComponent;
  let fixture: ComponentFixture<L8cNotificationSettingsComponent>;

  const switches = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('input[role="switch"]'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cNotificationSettingsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cNotificationSettingsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('events', EVENTS);
    fixture.componentRef.setInput('value', { leave_decided: { app: true } });
    fixture.detectChanges();
  });

  it('renders one switch per event in the default channel In app', () => {
    const heads = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('thead th'));
    expect(heads.map((th) => th.textContent?.trim())).toEqual(['Event', 'In app']);
    expect(switches().length).toBe(3);
  });

  it('reads the value and treats missing entries as off', () => {
    expect(switches().map((input) => input.checked)).toEqual([true, false, false]);
  });

  it('lists events under their group heading', () => {
    const bodies = fixture.nativeElement.querySelectorAll('tbody');
    expect(bodies.length).toBe(2);
    const groups = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('th[scope="rowgroup"]'),
    );
    expect(groups.map((th) => th.textContent?.trim())).toEqual(['Your requests', 'Approvals']);
    expect(groups[0].getAttribute('colspan')).toBe('2');
  });

  it('shows tag and description of an event', () => {
    const row = fixture.nativeElement.querySelectorAll('th[scope="row"]')[1];
    expect(row.querySelector('.tag').textContent).toBe('Admin');
    expect(row.querySelector('.event-description').textContent).toBe('Only for admins');
  });

  it('names every switch after channel and event', () => {
    expect(switches()[1].getAttribute('aria-label')).toBe(
      'In app: A leave request waits for approval',
    );
  });

  it('emits settingChange with event, channel and the new state', () => {
    const changes: NotificationSettingChange[] = [];
    component.settingChange.subscribe((change) => changes.push(change));

    switches()[1].dispatchEvent(new Event('change'));

    expect(changes).toEqual([{ event: 'leave_waiting', channel: 'app', on: true }]);
  });

  it('turns a switch only when the value follows the change', () => {
    switches()[1].dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(switches()[1].checked).toBe(false);

    fixture.componentRef.setInput('value', {
      leave_decided: { app: true },
      leave_waiting: { app: true },
    });
    fixture.detectChanges();
    expect(switches()[1].checked).toBe(true);
  });

  it('shows the value again when the app takes a change back', () => {
    fixture.componentRef.setInput('value', {
      leave_decided: { app: true },
      leave_waiting: { app: true },
    });
    fixture.detectChanges();
    switches()[1].dispatchEvent(new Event('change'));
    fixture.componentRef.setInput('value', {
      leave_decided: { app: true },
      leave_waiting: { app: false },
    });
    fixture.componentRef.setInput('value', {
      leave_decided: { app: true },
      leave_waiting: { app: true },
    });
    fixture.detectChanges();

    expect(switches()[1].checked).toBe(true);
  });

  it('disables a disabled event and every switch when disabled', () => {
    expect(switches().map((input) => input.disabled)).toEqual([false, false, true]);

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(switches().every((input) => input.disabled)).toBe(true);
  });

  it('renders one column per channel and the caption', () => {
    fixture.componentRef.setInput('channels', [
      { key: 'app', label: 'In app' },
      { key: 'email', label: 'Email' },
    ]);
    fixture.componentRef.setInput('caption', 'Notifications');
    fixture.detectChanges();

    expect(switches().length).toBe(6);
    expect(fixture.nativeElement.querySelector('caption').textContent.trim()).toBe('Notifications');
  });

  describe('layout', () => {
    let resize: (width: number) => void;
    let observedBox: ResizeObserverBoxOptions | undefined;

    const shown = (): string | null => fixture.nativeElement.getAttribute('data-layout');
    const blocks = (): HTMLElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('.block'));
    const texts = (elements: Element[]): string[] =>
      elements.map((element) => element.textContent?.trim() ?? '');

    function render(width: number, layout?: NotificationSettingsLayout): void {
      fixture = TestBed.createComponent(L8cNotificationSettingsComponent);
      component = fixture.componentInstance;
      Object.defineProperty(fixture.nativeElement, 'offsetWidth', {
        configurable: true,
        value: width,
      });
      fixture.componentRef.setInput('events', EVENTS);
      fixture.componentRef.setInput('channels', CHANNELS);
      fixture.componentRef.setInput('value', { leave_decided: { app: true, chat: true } });
      if (layout) {
        fixture.componentRef.setInput('layout', layout);
      }
      fixture.detectChanges();
    }

    beforeEach(() => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(private readonly callback: () => void) {}
          observe(target: HTMLElement, options?: ResizeObserverOptions): void {
            observedBox = options?.box;
            resize = (width) => {
              Object.defineProperty(target, 'offsetWidth', { configurable: true, value: width });
              this.callback();
              fixture.detectChanges();
            };
          }
          disconnect(): void {}
        },
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    it('lays out automatically by default', () => {
      expect(component.layout()).toBe('auto');
    });

    it.each([
      {
        name: 'blocks where three channels do not fit',
        width: 535,
        layout: undefined,
        stacked: true,
      },
      { name: 'the table where three channels fit', width: 536, layout: undefined, stacked: false },
      {
        name: 'the table when forced in a narrow box',
        width: 300,
        layout: 'table',
        stacked: false,
      },
      { name: 'blocks when forced in a wide box', width: 1200, layout: 'stacked', stacked: true },
    ] as const)('shows $name', ({ width, layout, stacked }) => {
      render(width, layout);

      expect(shown()).toBe(stacked ? 'stacked' : 'table');
      expect(fixture.nativeElement.querySelector('table') === null).toBe(stacked);
      expect(blocks().length).toBe(stacked ? 3 : 0);
      expect(switches().length).toBe(9);
    });

    it('follows its own width as it changes, measured on the border box', () => {
      render(1200);
      expect(shown()).toBe('table');
      expect(observedBox).toBe('border-box');

      resize(400);
      expect(shown()).toBe('stacked');

      resize(600);
      expect(shown()).toBe('table');
    });

    it('takes the table again when fewer channels fit the width', () => {
      render(500);
      expect(shown()).toBe('stacked');

      fixture.componentRef.setInput('channels', CHANNELS.slice(0, 2));
      fixture.detectChanges();

      expect(shown()).toBe('table');
    });

    it('labels the channel columns of the table only in their heads', () => {
      render(1200);

      const labels = fixture.nativeElement.querySelectorAll('.switch-label');
      expect(texts(Array.from(labels))).toEqual(Array(9).fill(''));
    });

    describe('blocks', () => {
      beforeEach(() => render(320));

      it('shows the event with tag and description above one labelled switch per channel', () => {
        const block = blocks()[1];

        expect(block.querySelector('.block-event .event-label')?.textContent).toContain(
          'A leave request waits for approval',
        );
        expect(block.querySelector('.tag')?.textContent).toBe('Admin');
        expect(block.querySelector('.event-description')?.textContent).toBe('Only for admins');
        expect(texts(Array.from(block.querySelectorAll('.block-switches .switch-label')))).toEqual([
          'In app',
          'Chat',
          'Email',
        ]);
      });

      it('names every switch after channel and event and reads the value', () => {
        expect(switches().map((input) => input.getAttribute('aria-label'))).toEqual(
          EVENTS.flatMap((event) => CHANNELS.map((channel) => `${channel.label}: ${event.label}`)),
        );
        expect(switches().map((input) => input.checked)).toEqual([
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ]);
      });

      it('emits settingChange on a click on the channel name', () => {
        const changes: NotificationSettingChange[] = [];
        component.settingChange.subscribe((change) => changes.push(change));

        blocks()[0].querySelectorAll<HTMLElement>('.switch-label')[2].click();

        expect(changes).toEqual([{ event: 'leave_decided', channel: 'email', on: true }]);
      });

      it('names each group after its heading and the whole list after the caption', () => {
        fixture.componentRef.setInput('caption', 'Notifications');
        fixture.detectChanges();

        const groups = Array.from<HTMLElement>(
          fixture.nativeElement.querySelectorAll('[role="group"]'),
        );
        const names = groups.map(
          (group) => document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent,
        );
        expect(names).toEqual(['Notifications', 'Your requests', 'Approvals']);
      });

      it('disables a disabled event and every switch when disabled', () => {
        expect(switches().map((input) => input.disabled)).toEqual([
          ...Array(6).fill(false),
          ...Array(3).fill(true),
        ]);

        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(switches().every((input) => input.disabled)).toBe(true);
      });
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('reads null channels and value as the defaults without a warning', () => {
      fixture.componentRef.setInput('channels', null);
      fixture.componentRef.setInput('value', null);
      fixture.detectChanges();

      expect(component.channels()).toEqual([{ key: 'app', label: 'In app' }]);
      expect(component.value()).toEqual({});
      expect(warn).not.toHaveBeenCalled();
    });

    it('falls back for events and channels that are no array and a value that is no object', () => {
      fixture.componentRef.setInput('events', 'all' as unknown as NotificationSettingsEvent[]);
      fixture.componentRef.setInput('channels', 3 as unknown as []);
      fixture.componentRef.setInput('value', [] as unknown as Record<string, never>);
      fixture.detectChanges();

      expect(component.events()).toEqual([]);
      expect(component.channels()).toEqual([]);
      expect(component.value()).toEqual({});
      expect(warn).toHaveBeenCalledTimes(3);
    });

    it('falls back to the automatic layout for an unknown layout', () => {
      fixture.componentRef.setInput('layout', 'grid' as NotificationSettingsLayout);
      fixture.detectChanges();

      expect(component.layout()).toBe('auto');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
