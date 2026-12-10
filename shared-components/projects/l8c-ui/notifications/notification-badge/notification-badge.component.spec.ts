import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cNotificationBadgeComponent } from './notification-badge.component';
import { NotificationBadgeTone } from './notification-badge.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cNotificationBadgeComponent],
  template: `
    <l8c-notification-badge
      [count]="count()"
      [max]="max()"
      [tone]="tone()"
      [dot]="dot()"
      [show]="show()"
    >
      <button type="button" class="bell" (click)="clicks = clicks + 1">Notifications</button>
    </l8c-notification-badge>
  `,
})
class HostComponent {
  count = signal<number | undefined>(3);
  max = signal(99);
  tone = signal<NotificationBadgeTone>('error');
  dot = signal(false);
  show = signal<boolean | undefined>(undefined);
  clicks = 0;
}

describe('L8cNotificationBadgeComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const badge = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('.notification-badge');

  const update = (change: () => void): void => {
    change();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('projects the wrapped element and pins the count to it', () => {
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('l8c-notification-badge');
    expect(wrapper.querySelector('button.bell')).toBeTruthy();
    expect(badge()?.textContent?.trim()).toBe('3');
    expect(badge()?.classList.contains('dot')).toBe(false);
  });

  it('hides the badge at a count of 0 and without a count', () => {
    update(() => host.count.set(0));
    expect(badge()).toBeNull();

    update(() => host.count.set(undefined));
    expect(badge()).toBeNull();
  });

  it('reads counts above max as "max+"', () => {
    update(() => host.count.set(150));
    expect(badge()?.textContent?.trim()).toBe('99+');

    update(() => host.count.set(99));
    expect(badge()?.textContent?.trim()).toBe('99');

    update(() => {
      host.count.set(12);
      host.max.set(9);
    });
    expect(badge()?.textContent?.trim()).toBe('9+');
  });

  it('shows a bare dot without a number', () => {
    update(() => {
      host.count.set(0);
      host.dot.set(true);
    });
    expect(badge()).toBeTruthy();
    expect(badge()?.classList.contains('dot')).toBe(true);
    expect(badge()?.textContent?.trim()).toBe('');
  });

  it('lets show force the badge on and off', () => {
    update(() => {
      host.count.set(0);
      host.show.set(true);
    });
    expect(badge()).toBeTruthy();

    update(() => {
      host.count.set(5);
      host.show.set(false);
    });
    expect(badge()).toBeNull();
  });

  it('marks the tone, error by default', () => {
    expect(badge()?.getAttribute('data-tone')).toBe('error');

    for (const tone of ['primary', 'success', 'warning'] as const) {
      update(() => host.tone.set(tone));
      expect(badge()?.getAttribute('data-tone')).toBe(tone);
    }
  });

  it('is hidden from assistive technology and lets clicks through to the control', () => {
    expect(badge()?.getAttribute('aria-hidden')).toBe('true');
    expect(badge()?.hasAttribute('tabindex')).toBe(false);

    (fixture.nativeElement.querySelector('button.bell') as HTMLButtonElement).click();
    expect(host.clicks).toBe(1);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();
    let plain: ComponentFixture<L8cNotificationBadgeComponent>;

    beforeEach(() => {
      plain = TestBed.createComponent(L8cNotificationBadgeComponent);
      plain.detectChanges();
    });

    it.each([
      { name: 'a count that is no number', input: 'count', value: 'many', expected: undefined },
      { name: 'a negative count', input: 'count', value: -4, expected: 0 },
      { name: 'max text', input: 'max', value: 'lots', expected: 99 },
      { name: 'an unknown tone', input: 'tone', value: 'purple', expected: 'error' },
      { name: 'other dot text', input: 'dot', value: 'yes', expected: false },
      { name: 'other show text', input: 'show', value: 'yes', expected: false },
    ] as const)('warns about $name and reads it as $expected', ({ input, value, expected }) => {
      plain.componentRef.setInput(input, value);
      plain.detectChanges();

      expect(plain.componentInstance[input]()).toEqual(expected);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('rounds a fraction in count without a warning', () => {
      plain.componentRef.setInput('count', 2.6);
      plain.detectChanges();

      expect(plain.componentInstance.count()).toBe(3);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
