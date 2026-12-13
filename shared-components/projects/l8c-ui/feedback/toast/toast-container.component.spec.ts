import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cToastContainerComponent } from './toast-container.component';
import { L8cToastService } from './toast.service';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('L8cToastContainerComponent', () => {
  let fixture: ComponentFixture<L8cToastContainerComponent>;
  let service: L8cToastService;

  const toasts = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('l8c-toast'));
  const dismissButton = (toast: HTMLElement): HTMLButtonElement | null =>
    toast.querySelector('.toast-dismiss button');
  const placement = () => {
    const style = getComputedStyle(fixture.nativeElement);
    return {
      top: style.top,
      left: style.left,
      right: style.right,
      marginInline: style.marginInline,
      width: style.width,
      maxWidth: style.maxWidth,
      alignItems: style.alignItems,
    };
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cToastContainerComponent],
    }).compileComponents();
    service = TestBed.inject(L8cToastService);
    fixture = TestBed.createComponent(L8cToastContainerComponent);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(toasts()).toEqual([]);
  });

  it('shows the toasts top right below the top navigation by default', () => {
    expect(fixture.nativeElement.getAttribute('data-position')).toBe('top-right');
    expect(placement()).toEqual({
      top: 'calc(var(--top-nav-min-height, 64px) + 12px)',
      left: '',
      right: 'var(--spacing-lg, 20px)',
      marginInline: '',
      width: '',
      maxWidth: 'calc(100vw - 2 * var(--spacing-lg, 20px))',
      alignItems: 'flex-end',
    });
  });

  it('centres the toasts below the top navigation with position top-center', () => {
    fixture.componentRef.setInput('position', 'top-center');
    fixture.detectChanges();

    expect(fixture.nativeElement.getAttribute('data-position')).toBe('top-center');
    expect(placement()).toEqual({
      top: 'calc(var(--top-nav-min-height, 64px) + 12px)',
      left: '0px',
      right: '0px',
      marginInline: 'auto',
      width: 'fit-content',
      maxWidth: 'calc(100vw - 2 * var(--spacing-lg, 20px))',
      alignItems: 'center',
    });
  });

  it('shows the toasts oldest first with their tone and message', () => {
    service.info('Applied');
    service.success('Saved');
    service.error('Not saved');
    fixture.detectChanges();

    expect(toasts().map((toast) => toast.getAttribute('data-tone'))).toEqual([
      'info',
      'success',
      'error',
    ]);
    expect(toasts().map((toast) => toast.querySelector('.toast-message')?.textContent)).toEqual([
      'Applied',
      'Saved',
      'Not saved',
    ]);
  });

  it('uses role status for info and success and role alert for errors', () => {
    service.info('Applied');
    service.success('Saved');
    service.error('Not saved');
    fixture.detectChanges();

    expect(toasts().map((toast) => toast.getAttribute('role'))).toEqual([
      'status',
      'status',
      'alert',
    ]);
  });

  it('shows the circle-check icon for info and success and circle-alert for errors', () => {
    service.success('Saved');
    service.error('Not saved');
    fixture.detectChanges();

    const firstPath = (toast: HTMLElement) =>
      toast.querySelector('.toast-icon svg > *:first-child')?.tagName.toLowerCase();
    const [success, error] = toasts();
    expect(firstPath(success)).toBe('circle');
    expect(success.querySelectorAll('.toast-icon svg > *').length).toBe(2);
    expect(error.querySelectorAll('.toast-icon svg > *').length).toBe(3);
  });

  it('gives only error toasts a dismiss button, labelled with dismissLabel', () => {
    fixture.componentRef.setInput('dismissLabel', 'Dismiss');
    service.success('Saved');
    service.error('Not saved');
    fixture.detectChanges();

    const [success, error] = toasts();
    expect(dismissButton(success)).toBeNull();
    expect(dismissButton(error)?.getAttribute('aria-label')).toBe('Dismiss');
    expect(error.querySelector('.toast-dismiss')?.getAttribute('title')).toBe('Dismiss');
  });

  it('removes an error toast when its dismiss button is clicked', () => {
    service.error('Not saved');
    fixture.detectChanges();

    dismissButton(toasts()[0])!.click();
    fixture.detectChanges();

    expect(toasts()).toEqual([]);
    expect(service.toasts()).toEqual([]);
  });

  it('does not move the focus when a toast appears', () => {
    const button = document.createElement('button');
    document.body.appendChild(button);
    button.focus();

    service.error('Not saved');
    fixture.detectChanges();

    expect(document.activeElement).toBe(button);
    button.remove();
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it('falls back to top-right for an unknown position', () => {
      fixture.componentRef.setInput('position', 'bottom-left');
      fixture.detectChanges();

      expect(fixture.componentInstance.position()).toBe('top-right');
      expect(fixture.nativeElement.getAttribute('data-position')).toBe('top-right');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
