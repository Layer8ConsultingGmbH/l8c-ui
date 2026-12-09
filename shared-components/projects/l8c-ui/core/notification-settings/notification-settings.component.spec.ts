import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  L8cNotificationSettingsComponent,
  NotificationSettingChange,
  NotificationSettingsEvent,
} from './notification-settings.component';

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

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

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
  });
});
