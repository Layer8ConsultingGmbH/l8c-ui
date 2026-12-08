import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cSwitchComponent } from './switch.component';

@Component({
  imports: [L8cSwitchComponent],
  template: `<l8c-switch [(checked)]="on">Email me</l8c-switch>`,
})
class LabelledHostComponent {
  on = signal(true);
}

describe('L8cSwitchComponent', () => {
  let component: L8cSwitchComponent;
  let fixture: ComponentFixture<L8cSwitchComponent>;

  const inputOf = (): HTMLInputElement => fixture.nativeElement.querySelector('input');

  function toggle() {
    inputOf().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cSwitchComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders a checkbox with the switch role', () => {
    expect(inputOf().type).toBe('checkbox');
    expect(inputOf().getAttribute('role')).toBe('switch');
  });

  it('toggles and emits checkedChange on change', () => {
    const emitted: boolean[] = [];
    component.checked.subscribe((value) => emitted.push(value));

    toggle();
    expect(component.checked()).toBe(true);
    expect(inputOf().checked).toBe(true);

    toggle();
    expect(component.checked()).toBe(false);
    expect(emitted).toEqual([true, false]);
  });

  it('does not toggle when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    toggle();
    expect(component.checked()).toBe(false);
    expect(inputOf().disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.switch').classList).toContain('disabled');
  });

  it('names the control with ariaLabel', () => {
    fixture.componentRef.setInput('ariaLabel', 'In app: leave decided');
    fixture.detectChanges();

    expect(inputOf().getAttribute('aria-label')).toBe('In app: leave decided');
  });

  it('puts the label before the track with labelPosition start', () => {
    expect(fixture.nativeElement.querySelector('.switch').classList).not.toContain('label-start');

    fixture.componentRef.setInput('labelPosition', 'start');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.switch').classList).toContain('label-start');
  });

  it('binds two way and shows the projected label', () => {
    const host = TestBed.createComponent(LabelledHostComponent);
    host.detectChanges();
    const input: HTMLInputElement = host.nativeElement.querySelector('input');

    expect(input.checked).toBe(true);
    expect(host.nativeElement.querySelector('.switch-label').textContent.trim()).toBe('Email me');

    input.dispatchEvent(new Event('change'));
    host.detectChanges();

    expect(host.componentInstance.on()).toBe(false);
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('reads a bare disabled attribute as true', () => {
      fixture.componentRef.setInput('disabled', '');
      fixture.detectChanges();

      expect(inputOf().disabled).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    });

    it('falls back for an unknown labelPosition, other disabled text and a non-string ariaLabel', () => {
      fixture.componentRef.setInput('labelPosition', 'top');
      fixture.componentRef.setInput('disabled', 'maybe');
      fixture.componentRef.setInput('ariaLabel', {} as unknown as string);
      fixture.detectChanges();

      expect(component.labelPosition()).toBe('end');
      expect(inputOf().disabled).toBe(false);
      expect(inputOf().getAttribute('aria-label')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(3);
    });
  });
});
