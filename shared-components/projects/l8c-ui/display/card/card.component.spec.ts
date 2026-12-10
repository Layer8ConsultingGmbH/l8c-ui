import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cCardComponent } from './card.component';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cCardComponent],
  template: `
    <l8c-card [title]="title()" [padding]="padding()" [collapsible]="collapsible()">
      @if (withAddon()) {
        <span slot="title-addon" class="addon">2026</span>
      }
      @if (withActions()) {
        <button slot="header-actions" class="action" type="button">Export</button>
      }
      <p class="body">Body</p>
    </l8c-card>
  `,
})
class CardHostComponent {
  readonly title = signal<string | undefined>('My vacation');
  readonly padding = signal<'none' | 'medium'>('medium');
  readonly collapsible = signal(false);
  readonly withAddon = signal(true);
  readonly withActions = signal(false);
}

@Component({
  imports: [L8cCardComponent],
  template: `<l8c-card title="Sick report"><input class="field" /></l8c-card>`,
})
class StaticTitleHostComponent {}

describe('L8cCardComponent', () => {
  let component: L8cCardComponent;
  let fixture: ComponentFixture<L8cCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cCardComponent);
    component = fixture.componentInstance;
  });

  function render(inputs: Record<string, unknown> = {}): HTMLElement {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement.firstElementChild;
  }

  function find(selector: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(selector);
  }

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display title when provided', () => {
    render({ title: 'Test Title' });

    const titleElement = find('.card-title');
    expect(titleElement).toBeTruthy();
    expect(titleElement!.textContent).toContain('Test Title');
  });

  it('shows the eyebrow above the title', () => {
    render({ eyebrow: 'Prevent', title: 'Awareness and audits' });

    const content = fixture.nativeElement.querySelector('.card-header-content');
    const eyebrow = content.querySelector('.card-eyebrow');
    expect(eyebrow.textContent.trim()).toBe('Prevent');
    expect(content.firstElementChild).toBe(eyebrow);
    expect(eyebrow.nextElementSibling.classList.contains('card-title-row')).toBe(true);
    expect(eyebrow.nextElementSibling.firstElementChild.classList.contains('card-title')).toBe(
      true,
    );
  });

  it('shows the header for an eyebrow alone and no eyebrow without one', () => {
    render({ eyebrow: 'Industries' });
    expect(find('.card-header')).toBeTruthy();

    render({ eyebrow: undefined, title: 'Title only' });
    expect(find('.card-eyebrow')).toBeNull();
  });

  it('is solid by default and glass with surface="glass"', () => {
    const card = render();
    expect(component.surface()).toBe('solid');
    expect(card.classList.contains('surface-glass')).toBe(false);

    render({ surface: 'glass' });
    expect(card.classList.contains('surface-glass')).toBe(true);
    expect(card.classList.contains('elevation-low')).toBe(true);
    expect(card.classList.contains('padding-medium')).toBe(true);
    expect(getComputedStyle(card).backgroundColor + getComputedStyle(card).background).toContain(
      '--glass-bg',
    );
  });

  it.each([
    {
      name: 'should apply correct elevation class',
      inputs: { elevation: 'high' },
      cssClass: 'elevation-high',
    },
    {
      name: 'should apply correct padding class',
      inputs: { padding: 'large' },
      cssClass: 'padding-large',
    },
    {
      name: 'should apply clickable class when clickable is true',
      inputs: { clickable: true },
      cssClass: 'clickable',
    },
  ])('$name', ({ inputs, cssClass }) => {
    expect(render(inputs).classList.contains(cssClass)).toBe(true);
  });

  it.each([
    { name: 'should emit cardClick event when clicked and clickable', clickable: true, clicks: 1 },
    { name: 'should not emit cardClick event when not clickable', clickable: false, clicks: 0 },
  ])('$name', ({ clickable, clicks }) => {
    const clicked = vi.fn();
    component.cardClick.subscribe(clicked);

    render({ clickable }).click();

    expect(clicked).toHaveBeenCalledTimes(clicks);
  });

  it.each([
    { name: 'should show collapse button when collapsible is true', collapsible: true },
    { name: 'should not show collapse button when collapsible is false', collapsible: false },
  ])('$name', ({ collapsible }) => {
    render({ collapsible, title: 'Test' });

    expect(find('.collapse-button') !== null).toBe(collapsible);
  });

  it('should toggle collapsed state and emit expandedChange when collapse button is clicked', () => {
    const emitted: boolean[] = [];
    component.expandedChange.subscribe((expanded) => emitted.push(expanded));
    render({ collapsible: true, title: 'Test' });
    expect(component.collapsed()).toBe(false);

    const collapseButton = find('.collapse-button')!;
    collapseButton.click();
    fixture.detectChanges();
    expect(component.collapsed()).toBe(true);

    collapseButton.click();
    fixture.detectChanges();
    expect(component.collapsed()).toBe(false);
    expect(emitted).toEqual([false, true]);
  });

  it('should hide content and apply collapsed class when collapsed', () => {
    const card = render({ collapsible: true, title: 'Test' });
    expect(find('.card-content')).toBeTruthy();

    component.collapsed.set(true);
    fixture.detectChanges();

    expect(find('.card-content')).toBeNull();
    expect(card.classList.contains('collapsed')).toBe(true);
  });

  it('should sync the collapsed state from the isExpanded input when collapsible', () => {
    render({ collapsible: true, isExpanded: false });
    expect(component.collapsed()).toBeTruthy();

    render({ isExpanded: true });
    expect(component.collapsed()).toBeFalsy();
  });

  it('should ignore isExpanded when not collapsible', () => {
    render({ collapsible: false, isExpanded: false });

    expect(component.collapsed()).toBeFalsy();
  });

  it('shows a static title without the browser tooltip over the card', () => {
    const page = TestBed.createComponent(StaticTitleHostComponent);
    page.detectChanges();

    const card = page.nativeElement.querySelector('l8c-card') as HTMLElement;
    expect(card.querySelector('.card-title')!.textContent!.trim()).toBe('Sick report');
    expect(card.hasAttribute('title')).toBe(false);
    expect(page.nativeElement.querySelector('.field').closest('[title]')).toBeNull();
  });

  describe('header content', () => {
    let host: ComponentFixture<CardHostComponent>;
    const q = (selector: string): HTMLElement | null => host.nativeElement.querySelector(selector);

    beforeEach(() => {
      host = TestBed.createComponent(CardHostComponent);
    });

    it('places title-addon content next to the title, in one wrapping row', () => {
      host.detectChanges();

      const row = q('.card-title-row')!;
      expect(row.firstElementChild!.classList.contains('card-title')).toBe(true);
      expect(row.children[1].classList.contains('addon')).toBe(true);
      expect(getComputedStyle(row).flexWrap).toBe('wrap');
      expect(q('.card-content .body')).toBeTruthy();
      expect(q('.card-header .body')).toBeNull();
    });

    it('shows title-addon content without a title', () => {
      host.componentInstance.title.set(undefined);
      host.detectChanges();

      expect(q('.card-title')).toBeNull();
      expect(q('.card-title-row .addon')).toBeTruthy();
      expect(getComputedStyle(q('.card-header')!).display).not.toBe('none');
    });

    it('puts header-actions on the right, before the collapse button', () => {
      host.componentInstance.withActions.set(true);
      host.componentInstance.collapsible.set(true);
      host.detectChanges();

      const actions = q('.card-header-actions')!;
      expect(actions.previousElementSibling!.classList.contains('card-header-content')).toBe(true);
      expect(actions.children[0].classList.contains('action')).toBe(true);
      expect(actions.children[1].classList.contains('collapse-button')).toBe(true);
    });

    it('hides the header when it has nothing to show', () => {
      host.componentInstance.title.set(undefined);
      host.componentInstance.withAddon.set(false);
      host.detectChanges();
      expect(getComputedStyle(q('.card-header')!).display).toBe('none');

      host.componentInstance.withActions.set(true);
      host.detectChanges();
      expect(getComputedStyle(q('.card-header')!).display).not.toBe('none');
    });

    it('keeps the header padding when the card has padding="none"', () => {
      host.componentInstance.padding.set('none');
      host.detectChanges();

      expect(getComputedStyle(q('.card')!).padding).toMatch(/^0(px)?$/);
      expect(getComputedStyle(q('.card-header')!).padding).toBe('1.25rem 1.25rem 0px');
    });

    it('sets the title in the card title size and the display font', () => {
      host.detectChanges();

      const title = getComputedStyle(q('.card-title')!);
      expect(title.fontSize).toContain('--font-size-card-title');
      expect(title.fontFamily).toContain('--font-display');
    });
  });

  describe('input validation', () => {
    const warn = spyOnConsoleWarn();

    it.each([
      {
        name: 'falls back to low elevation for an unknown elevation',
        input: 'elevation' as const,
        value: 'extreme',
        expected: 'low',
        selector: '.elevation-low',
      },
      {
        name: 'falls back to medium padding for an unknown padding',
        input: 'padding' as const,
        value: 'huge',
        expected: 'medium',
        selector: '.padding-medium',
      },
      {
        name: 'falls back to the solid surface for an unknown surface',
        input: 'surface' as const,
        value: 'frosted',
        expected: 'solid',
        selector: ':not(.surface-glass)',
      },
    ])('$name', ({ input, value, expected, selector }) => {
      const card = render({ [input]: value });

      expect(component[input]()).toBe(expected);
      expect(card.matches(selector)).toBe(true);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('reads bare boolean attributes and keeps isExpanded uncontrolled when unset', () => {
      render({ clickable: '', collapsible: 'true', isExpanded: null });

      expect(component.clickable()).toBe(true);
      expect(component.collapsible()).toBe(true);
      expect(component.isExpanded()).toBeUndefined();
      expect(warn).not.toHaveBeenCalled();
    });

    it('rejects a non-string title', () => {
      render({ title: {} });

      expect(find('.card-title')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
