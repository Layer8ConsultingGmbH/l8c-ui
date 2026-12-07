import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { L8cCardComponent } from './card.component';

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
    // Do not call detectChanges here - let each test control it
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display title when provided', () => {
    fixture.componentRef.setInput('title', 'Test Title');
    fixture.detectChanges();

    const cardElement = fixture.nativeElement;
    const titleElement = cardElement.querySelector('.card-title');

    expect(titleElement).toBeTruthy();
    expect(titleElement.textContent).toContain('Test Title');
  });

  it('shows the eyebrow above the title', () => {
    fixture.componentRef.setInput('eyebrow', 'Prevent');
    fixture.componentRef.setInput('title', 'Awareness and audits');
    fixture.detectChanges();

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
    fixture.componentRef.setInput('eyebrow', 'Industries');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.card-header')).toBeTruthy();

    fixture.componentRef.setInput('eyebrow', undefined);
    fixture.componentRef.setInput('title', 'Title only');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.card-eyebrow')).toBeNull();
  });

  it('is solid by default and glass with surface="glass"', () => {
    fixture.detectChanges();
    const card = fixture.nativeElement.firstElementChild;
    expect(component.surface()).toBe('solid');
    expect(card.classList.contains('surface-glass')).toBe(false);

    fixture.componentRef.setInput('surface', 'glass');
    fixture.detectChanges();
    expect(card.classList.contains('surface-glass')).toBe(true);
    // the elevation and padding classes stay next to the surface class
    expect(card.classList.contains('elevation-low')).toBe(true);
    expect(card.classList.contains('padding-medium')).toBe(true);
    expect(getComputedStyle(card).backgroundColor + getComputedStyle(card).background).toContain(
      '--glass-bg',
    );
  });

  it('should apply correct elevation class', () => {
    fixture.componentRef.setInput('elevation', 'high');
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    expect(cardElement.classList.contains('elevation-high')).toBeTruthy();
  });

  it('should apply clickable class when clickable is true', () => {
    fixture.componentRef.setInput('clickable', true);
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    expect(cardElement.classList.contains('clickable')).toBeTruthy();
  });

  it('should emit cardClick event when clicked and clickable', () => {
    fixture.componentRef.setInput('clickable', true);
    let emitted = false;
    component.cardClick.subscribe(() => {
      emitted = true;
    });
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    cardElement.click();

    expect(emitted).toBeTruthy();
  });

  it('should not emit cardClick event when not clickable', () => {
    fixture.componentRef.setInput('clickable', false);
    let emitted = false;
    component.cardClick.subscribe(() => {
      emitted = true;
    });
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    cardElement.click();

    expect(emitted).toBeFalsy();
  });

  it('should apply correct padding class', () => {
    fixture.componentRef.setInput('padding', 'large');
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    expect(cardElement.classList.contains('padding-large')).toBeTruthy();
  });

  it('should show collapse button when collapsible is true', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('title', 'Test');
    fixture.detectChanges();

    const collapseButton = fixture.nativeElement.querySelector('.collapse-button');
    expect(collapseButton).toBeTruthy();
  });

  it('should not show collapse button when collapsible is false', () => {
    fixture.componentRef.setInput('collapsible', false);
    fixture.componentRef.setInput('title', 'Test');
    fixture.detectChanges();

    const collapseButton = fixture.nativeElement.querySelector('.collapse-button');
    expect(collapseButton).toBeFalsy();
  });

  it('should toggle collapsed state when collapse button is clicked', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('title', 'Test');
    fixture.detectChanges();

    expect(component.collapsed()).toBeFalsy();

    const collapseButton = fixture.nativeElement.querySelector('.collapse-button');
    collapseButton.click();
    fixture.detectChanges();

    expect(component.collapsed()).toBeTruthy();

    collapseButton.click();
    fixture.detectChanges();

    expect(component.collapsed()).toBeFalsy();
  });

  it('should hide content when collapsed', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('title', 'Test');
    fixture.detectChanges();

    let contentElement = fixture.nativeElement.querySelector('.card-content');
    expect(contentElement).toBeTruthy();

    component.collapsed.set(true);
    fixture.detectChanges();

    contentElement = fixture.nativeElement.querySelector('.card-content');
    expect(contentElement).toBeFalsy();
  });

  it('should sync the collapsed state from the isExpanded input when collapsible', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('isExpanded', false);
    fixture.detectChanges();
    expect(component.collapsed()).toBeTruthy();

    fixture.componentRef.setInput('isExpanded', true);
    fixture.detectChanges();
    expect(component.collapsed()).toBeFalsy();
  });

  it('should ignore isExpanded when not collapsible', () => {
    fixture.componentRef.setInput('collapsible', false);
    fixture.componentRef.setInput('isExpanded', false);
    fixture.detectChanges();

    expect(component.collapsed()).toBeFalsy();
  });

  it('should emit expandedChange when toggling', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('title', 'Test');
    const emitted: boolean[] = [];
    component.expandedChange.subscribe((expanded) => emitted.push(expanded));
    fixture.detectChanges();

    const collapseButton = fixture.nativeElement.querySelector('.collapse-button');
    collapseButton.click();
    collapseButton.click();

    expect(emitted).toEqual([false, true]);
  });

  it('should apply collapsed class when collapsed', () => {
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('title', 'Test');
    component.collapsed.set(true);
    fixture.detectChanges();

    const cardElement = fixture.nativeElement.firstElementChild;
    expect(cardElement.classList.contains('collapsed')).toBeTruthy();
  });
  it('shows a static title without the browser tooltip over the card', () => {
    const page = TestBed.createComponent(StaticTitleHostComponent);
    page.detectChanges();

    const card = page.nativeElement.querySelector('l8c-card') as HTMLElement;
    expect(card.querySelector('.card-title')!.textContent!.trim()).toBe('Sick report');
    // a title attribute on the host would show as a native tooltip over every field inside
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
      // the body stays in the content area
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
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('falls back to low elevation and medium padding for unknown values', () => {
      fixture.componentRef.setInput('elevation', 'extreme' as unknown as 'high');
      fixture.componentRef.setInput('padding', 'huge' as unknown as 'large');
      fixture.detectChanges();

      const card = fixture.nativeElement.firstElementChild;
      expect(card.classList.contains('elevation-low')).toBe(true);
      expect(card.classList.contains('padding-medium')).toBe(true);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('reads bare boolean attributes and keeps isExpanded uncontrolled when unset', () => {
      fixture.componentRef.setInput('clickable', '');
      fixture.componentRef.setInput('collapsible', 'true');
      fixture.componentRef.setInput('isExpanded', null);
      fixture.detectChanges();

      expect(component.clickable()).toBe(true);
      expect(component.collapsible()).toBe(true);
      expect(component.isExpanded()).toBeUndefined();
      expect(warn).not.toHaveBeenCalled();
    });

    it('falls back to the solid surface for an unknown surface', () => {
      fixture.componentRef.setInput('surface', 'frosted' as unknown as 'glass');
      fixture.detectChanges();

      expect(component.surface()).toBe('solid');
      expect(fixture.nativeElement.firstElementChild.classList.contains('surface-glass')).toBe(
        false,
      );
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('rejects a non-string title', () => {
      fixture.componentRef.setInput('title', {} as unknown as string);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.card-title')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
