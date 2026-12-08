import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cIconComponent } from '../icon/icon.component';
import { ButtonIconType, L8cButtonComponent } from './button.component';

@Component({
  imports: [L8cButtonComponent, L8cIconComponent],
  template: `
    <l8c-button [icon]="icon()">
      @if (projectedIcon()) {
        <l8c-icon name="plus" [size]="16" />
      }
      @if (projectedText()) {
        New item
      }
    </l8c-button>
  `,
})
class ProjectedContentHostComponent {
  readonly icon = signal<ButtonIconType>('none');
  readonly projectedIcon = signal(true);
  readonly projectedText = signal(true);
}

describe('L8cButtonComponent', () => {
  let component: L8cButtonComponent;
  let fixture: ComponentFixture<L8cButtonComponent>;

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should default to a nav button of default size', () => {
    expect(button().classList.contains('btn-nav')).toBe(true);
    expect(button().classList.contains('btn-default')).toBe(true);
    expect(button().type).toBe('button');
  });

  it('should apply action, size and tone classes', () => {
    fixture.componentRef.setInput('action', 'danger');
    fixture.componentRef.setInput('size', 'mini');
    fixture.componentRef.setInput('tone', 'warning');
    fixture.detectChanges();

    expect(button().classList.contains('btn-danger')).toBe(true);
    expect(button().classList.contains('btn-mini')).toBe(true);
    expect(button().classList.contains('tone-warning')).toBe(true);
  });

  it('should mark the active state', () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    expect(button().classList.contains('btn-active')).toBe(true);
  });

  it('keeps the standard corners unless pill is set', () => {
    expect(component.pill()).toBe(false);
    expect(button().classList.contains('btn-pill')).toBe(false);
  });

  it('rounds the ends fully with pill, also as a bare attribute and on icon-only buttons', () => {
    fixture.componentRef.setInput('pill', '');
    fixture.componentRef.setInput('size', 'mini');
    fixture.componentRef.setInput('icon', 'search');
    fixture.detectChanges();

    expect(component.pill()).toBe(true);
    expect(button().classList.contains('btn-pill')).toBe(true);
    expect(button().classList.contains('btn-icon-only')).toBe(true);
    expect(getComputedStyle(button()).borderRadius).toContain('--radius-pill');
  });

  it('should render no icon by default', () => {
    expect(fixture.nativeElement.querySelector('l8c-icon')).toBeNull();
    expect(button().classList.contains('btn-icon-only')).toBe(false);
  });

  it('should render an icon sized by the button size', () => {
    fixture.componentRef.setInput('icon', 'plus');
    fixture.componentRef.setInput('size', 'large');
    fixture.detectChanges();

    const svg = fixture.nativeElement.querySelector('l8c-icon svg');
    expect(svg.getAttribute('width')).toBe('22');
    expect(button().classList.contains('btn-icon-only')).toBe(true);
  });

  it('should set the submit type and aria-label', () => {
    fixture.componentRef.setInput('type', 'submit');
    fixture.componentRef.setInput('ariaLabel', 'Save changes');
    fixture.detectChanges();

    expect(button().type).toBe('submit');
    expect(button().getAttribute('aria-label')).toBe('Save changes');
  });

  it('should emit clicked on click', () => {
    let clicked = false;
    component.clicked.subscribe(() => (clicked = true));

    button().click();

    expect(clicked).toBe(true);
  });

  it('should not emit clicked when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    let clicked = false;
    component.clicked.subscribe(() => (clicked = true));

    button().click();

    expect(button().disabled).toBe(true);
    expect(clicked).toBe(false);
  });

  it('should toggle the hover class on mouseenter/mouseleave', () => {
    const host: HTMLElement = fixture.nativeElement;

    host.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(host.classList.contains('button-hovered')).toBe(true);

    host.dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(host.classList.contains('button-hovered')).toBe(false);
  });

  describe('projected content', () => {
    let host: ComponentFixture<ProjectedContentHostComponent>;
    const q = (selector: string): HTMLElement => host.nativeElement.querySelector(selector);

    beforeEach(() => {
      host = TestBed.createComponent(ProjectedContentHostComponent);
    });

    it('lays out a projected icon and the text as centred items 0.5rem apart', () => {
      host.detectChanges();

      const label = q('.btn-label');
      expect(label.firstElementChild!.tagName).toBe('L8C-ICON');
      expect(label.textContent!.trim()).toBe('New item');
      const style = getComputedStyle(label);
      expect(style.display).toBe('inline-flex');
      expect(style.alignItems).toBe('center');
      expect(style.gap).toBe('0.5rem');
      expect(style.minHeight).toBe('1lh');
      expect(q('button').classList.contains('btn-icon-only')).toBe(false);
    });

    it('keeps a label that holds only a projected icon one text line high', () => {
      host.componentInstance.projectedText.set(false);
      host.detectChanges();

      const label = q('.btn-label');
      expect(label.firstElementChild!.tagName).toBe('L8C-ICON');
      expect(label.textContent!.trim()).toBe('');
      expect(getComputedStyle(label).minHeight).toBe('1lh');
      expect(q('button').classList.contains('btn-icon-only')).toBe(false);
    });

    it('leaves the empty label of an icon-only button without a minimum height', () => {
      host.componentInstance.icon.set('save');
      host.componentInstance.projectedIcon.set(false);
      host.componentInstance.projectedText.set(false);
      host.detectChanges();

      const label = q('.btn-label');
      expect(label.matches(':empty')).toBe(true);
      expect(getComputedStyle(label).minHeight).not.toBe('1lh');
      expect(q('button').classList.contains('btn-icon-only')).toBe(true);
    });

    it('keeps the icon input before the label, outside the projected content', () => {
      host.componentInstance.icon.set('save');
      host.componentInstance.projectedIcon.set(false);
      host.detectChanges();

      const button = q('button');
      const icon = button.firstElementChild as HTMLElement;
      expect(icon.tagName).toBe('L8C-ICON');
      expect(icon.querySelector('svg')!.getAttribute('width')).toBe('18');
      expect(icon.nextElementSibling!.classList.contains('btn-label')).toBe(true);
      expect(q('.btn-label l8c-icon')).toBeNull();
      expect(getComputedStyle(button).gap).toBe('0.5rem');
      expect(button.classList.contains('btn-icon-only')).toBe(false);
    });
  });

  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('falls back to the defaults for unknown action, size, tone and type', () => {
      fixture.componentRef.setInput('action', 'huge' as unknown as 'nav');
      fixture.componentRef.setInput('size', 'xl' as unknown as 'mini');
      fixture.componentRef.setInput('tone', 'pink' as unknown as 'danger');
      fixture.componentRef.setInput('type', 'reset' as unknown as 'button');
      fixture.detectChanges();

      expect(button().classList.contains('btn-nav')).toBe(true);
      expect(button().classList.contains('btn-default')).toBe(true);
      expect(component.tone()).toBe('default');
      expect(button().type).toBe('button');
      expect(warn).toHaveBeenCalledTimes(4);
    });

    it('ignores an unknown icon name', () => {
      fixture.componentRef.setInput('icon', 'no-such-icon' as unknown as 'x');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('l8c-icon')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads a bare disabled attribute as true and rejects other text', () => {
      fixture.componentRef.setInput('disabled', '');
      fixture.detectChanges();
      expect(button().disabled).toBe(true);

      fixture.componentRef.setInput('disabled', 'yes');
      fixture.detectChanges();
      expect(button().disabled).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
