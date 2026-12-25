import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { L8cIconComponent } from '@l8c/ui/display/icon';
import { L8cNoticeComponent } from './notice.component';
import { NoticeTone } from './notice.model';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cNoticeComponent],
  template: `<l8c-notice [tone]="tone()">No entries yet. <a href="#add">Add one</a></l8c-notice>`,
})
class HostComponent {
  tone = signal<NoticeTone | null | undefined>(undefined);
}

describe('L8cNoticeComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  const notice = (): HTMLElement => fixture.nativeElement.querySelector('l8c-notice');
  const iconName = (): string =>
    fixture.debugElement.query(By.directive(L8cIconComponent)).componentInstance.name();

  function setTone(tone: NoticeTone | null | undefined): void {
    fixture.componentInstance.tone.set(tone);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it.each([
    {
      name: 'should be an info notice without a tone',
      tone: undefined,
      shown: 'info',
      icon: 'info',
    },
    { name: 'should show the tone info', tone: 'info' as const, shown: 'info', icon: 'info' },
    {
      name: 'should show the tone warning',
      tone: 'warning' as const,
      shown: 'warning',
      icon: 'circle-alert',
    },
  ])('$name', ({ tone, shown, icon }) => {
    setTone(tone);

    expect(notice().getAttribute('data-tone')).toBe(shown);
    expect(iconName()).toBe(icon);
  });

  it('should hide only the icon from screen readers and keep the projected content readable', () => {
    const hidden = notice().querySelectorAll('[aria-hidden="true"]');
    const text = notice().querySelector('.notice-text')!;

    expect(hidden[0].querySelector('l8c-icon')).toBeTruthy();
    expect(text.closest('[aria-hidden]')).toBeNull();
    expect(text.textContent).toBe('No entries yet. Add one');
    expect(text.querySelector('a')).toBeTruthy();
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('falls back to info for an unknown tone and warns', () => {
      setTone('success' as NoticeTone);

      expect(notice().getAttribute('data-tone')).toBe('info');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
