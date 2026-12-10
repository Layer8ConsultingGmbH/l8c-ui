import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cToastComponent } from './toast.component';
import { ToastTone } from './toast.service';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cToastComponent', () => {
  let fixture: ComponentFixture<L8cToastComponent>;
  let component: L8cToastComponent;

  const host = (): HTMLElement => fixture.nativeElement;
  const dismissButton = (): HTMLButtonElement | null =>
    host().querySelector('.toast-dismiss button');

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [L8cToastComponent] }).compileComponents();
    fixture = TestBed.createComponent(L8cToastComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('tone', 'info');
    fixture.componentRef.setInput('message', 'Applied');
    fixture.detectChanges();
  });

  it('renders the message and the tone', () => {
    expect(host().querySelector('.toast-message')?.textContent).toBe('Applied');
    expect(host().getAttribute('data-tone')).toBe('info');
    expect(host().querySelector('.toast-icon svg')).toBeTruthy();
  });

  it('uses role status for info and success and role alert for errors', () => {
    const roles: Record<ToastTone, string> = { info: 'status', success: 'status', error: 'alert' };
    for (const [tone, role] of Object.entries(roles)) {
      fixture.componentRef.setInput('tone', tone);
      fixture.detectChanges();
      expect(host().getAttribute('role')).toBe(role);
    }
  });

  it('shows a dismiss button only on error toasts, labelled with dismissLabel', () => {
    fixture.componentRef.setInput('dismissLabel', 'Dismiss');
    fixture.detectChanges();
    expect(dismissButton()).toBeNull();

    fixture.componentRef.setInput('tone', 'error');
    fixture.detectChanges();

    expect(dismissButton()?.getAttribute('aria-label')).toBe('Dismiss');
    expect(host().querySelector('.toast-dismiss')?.getAttribute('title')).toBe('Dismiss');
  });

  it('emits dismissed when the dismiss button is clicked', () => {
    let dismissed = 0;
    component.dismissed.subscribe(() => dismissed++);
    fixture.componentRef.setInput('tone', 'error');
    fixture.detectChanges();

    dismissButton()!.click();

    expect(dismissed).toBe(1);
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it.each([
      { name: 'an unknown tone', input: 'tone', value: 'fatal', expected: 'info' },
      { name: 'a dismissLabel that is no text', input: 'dismissLabel', value: {}, expected: '' },
    ] as const)('warns about $name and reads it as $expected', ({ input, value, expected }) => {
      fixture.componentRef.setInput(input, value);
      fixture.detectChanges();

      expect(component[input]()).toEqual(expected);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
