import { Component, ElementRef, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { pickerPanel } from './picker-panel';
import { PanelHeightLimits } from './picker-popover';

@Component({
  template: `
    <button #trigger type="button">Open</button>
    @if (popover.isOpen()) {
      <div #panel class="panel"></div>
    }
  `,
})
class HostComponent {
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  closings = 0;
  limits: PanelHeightLimits | undefined;
  readonly popover = pickerPanel({
    anchor: () => this.trigger()?.nativeElement,
    panel: () => this.panel()?.nativeElement,
    trigger: () => this.trigger()?.nativeElement,
    closed: () => this.closings++,
    heightLimits: () => this.limits,
  });
}

describe('pickerPanel', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const trigger = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
  const panel = (): HTMLElement | null => fixture.nativeElement.querySelector('.panel');
  const pressOn = (target: EventTarget) => {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('places the panel at its anchor once it is rendered', () => {
    host.popover.open();
    fixture.detectChanges();

    expect(host.popover.isOpen()).toBe(true);
    expect(panel()?.dataset['placement']).toBe('below');
  });

  it('reads the height limits on every opening', () => {
    host.limits = { max: 320, min: 120 };
    host.popover.open();
    fixture.detectChanges();
    expect(panel()!.style.maxHeight).toBe('320px');
    host.popover.close(false);
    fixture.detectChanges();

    host.limits = { min: 120 };
    host.popover.open();
    fixture.detectChanges();

    expect(panel()!.style.maxHeight).toBe('');
  });

  it('closes on a press outside the component and reports it', () => {
    host.popover.open();
    fixture.detectChanges();

    pressOn(panel()!);
    expect(host.popover.isOpen()).toBe(true);

    pressOn(document.body);
    expect(host.popover.isOpen()).toBe(false);
    expect(host.closings).toBe(1);
  });

  it('ignores a press outside while closed', () => {
    pressOn(document.body);

    expect(host.closings).toBe(0);
  });

  it('returns the focus to the trigger only when asked to', () => {
    host.popover.open();
    fixture.detectChanges();
    host.popover.close(false);
    expect(document.activeElement).not.toBe(trigger());

    host.popover.open();
    fixture.detectChanges();
    host.popover.close(true);
    expect(document.activeElement).toBe(trigger());
    expect(host.closings).toBe(2);
  });

  it('stops listening when the component is destroyed', () => {
    host.popover.open();
    fixture.detectChanges();
    fixture.destroy();

    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

    expect(host.popover.isOpen()).toBe(false);
    expect(host.closings).toBe(0);
  });
});
