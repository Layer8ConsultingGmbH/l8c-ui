import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { L8cSelectComponent, SelectOption } from './select.component';

describe('L8cSelectComponent', () => {
  let component: L8cSelectComponent;
  let fixture: ComponentFixture<L8cSelectComponent>;

  const options: SelectOption[] = [
    { value: 'de', label: 'German' },
    { value: 'en', label: 'English' },
  ];

  function selectValue(value: string) {
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    select.value = value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [L8cSelectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(L8cSelectComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render label and required indicator', () => {
    fixture.componentRef.setInput('label', 'Language');
    fixture.componentRef.setInput('required', true);
    fixture.detectChanges();

    const label = fixture.nativeElement.querySelector('.select-label');
    expect(label.textContent).toContain('Language');
    expect(fixture.nativeElement.querySelector('.required-indicator')).toBeTruthy();
  });

  it('should render all options plus the placeholder option', () => {
    fixture.componentRef.setInput('placeholder', 'Choose...');
    fixture.detectChanges();

    const optionElements = fixture.nativeElement.querySelectorAll('option');
    expect(optionElements.length).toBe(3);
    expect(optionElements[0].textContent.trim()).toBe('Choose...');
    expect(optionElements[1].textContent.trim()).toBe('German');
  });

  it('should emit valueChange and call the registered onChange on selection', () => {
    let emitted: string | undefined;
    let cvaValue: string | undefined;
    component.valueChange.subscribe((value) => (emitted = value));
    component.registerOnChange((value: string) => (cvaValue = value));

    selectValue('en');

    expect(emitted).toBe('en');
    expect(cvaValue).toBe('en');
    expect(component.value()).toBe('en');
  });

  it('should keep the selection when a placeholder exists', async () => {
    let cvaValue: string | undefined;
    component.registerOnChange((value: string) => (cvaValue = value));
    fixture.componentRef.setInput('placeholder', 'Choose...');
    fixture.detectChanges();

    selectValue('en');
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(component.value()).toBe('en');
    expect(cvaValue).toBe('en');
    expect(fixture.nativeElement.querySelector('select').value).toBe('en');
  });

  it('should keep the selection when no placeholder exists', async () => {
    selectValue('en');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(component.value()).toBe('en');
  });

  describe('resetAfterSelect', () => {
    it('reports the selection, then returns to the placeholder', async () => {
      const emitted: string[] = [];
      const cvaValues: string[] = [];
      component.valueChange.subscribe((value) => emitted.push(value));
      component.registerOnChange((value: string) => cvaValues.push(value));
      fixture.componentRef.setInput('placeholder', 'Add language...');
      fixture.componentRef.setInput('resetAfterSelect', true);
      fixture.detectChanges();

      selectValue('en');
      expect(component.value()).toBe('en');

      await new Promise((resolve) => setTimeout(resolve, 0));
      fixture.detectChanges();

      expect(emitted).toEqual(['en']);
      expect(cvaValues).toEqual(['en', '']);
      expect(component.value()).toBe('');
      expect(fixture.nativeElement.querySelector('select').value).toBe('');
    });

    it('has no effect without a placeholder', async () => {
      fixture.componentRef.setInput('resetAfterSelect', true);
      fixture.detectChanges();

      selectValue('en');
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(component.value()).toBe('en');
    });

    it('reads a bare resetAfterSelect attribute', () => {
      fixture.componentRef.setInput('resetAfterSelect', '');
      expect(component.resetAfterSelect()).toBe(true);
    });
  });

  describe('in a reactive form', () => {
    @Component({
      imports: [L8cSelectComponent, ReactiveFormsModule],
      template: `<l8c-select
        [formControl]="control"
        [options]="options"
        placeholder="Choose..."
      />`,
    })
    class HostComponent {
      readonly control = new FormControl('');
      readonly options = options;
    }

    it('keeps the chosen value in the control and shows the placeholder only without one', async () => {
      const host = TestBed.createComponent(HostComponent);
      host.detectChanges();
      const select: HTMLSelectElement = host.nativeElement.querySelector('select');
      expect(select.value).toBe('');
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Choose...');

      select.value = 'de';
      select.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve, 0));
      host.detectChanges();

      expect(host.componentInstance.control.value).toBe('de');
      expect(select.value).toBe('de');

      host.componentInstance.control.setValue('');
      host.detectChanges();
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Choose...');
    });
  });

  it('should apply a value written before the options arrive', () => {
    fixture.componentRef.setInput('options', []);
    fixture.detectChanges();
    component.writeValue('en');
    fixture.detectChanges();

    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('en');
  });

  it('should update the value via writeValue', () => {
    component.writeValue('de');
    expect(component.value()).toBe('de');

    component.writeValue(null as unknown as string);
    expect(component.value()).toBe('');
  });

  it('should disable the select via setDisabledState', () => {
    component.setDisabledState(true);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select');
    expect(select.disabled).toBe(true);
    expect(component.disabled()).toBe(true);
  });

  it('should track focus state and call onTouched on blur', () => {
    let touched = false;
    component.registerOnTouched(() => (touched = true));
    const select = fixture.nativeElement.querySelector('select');

    select.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(component.isFocused()).toBe(true);

    select.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(component.isFocused()).toBe(false);
    expect(touched).toBe(true);
  });

  it('should show the error message', () => {
    fixture.componentRef.setInput('error', 'Required field');
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.error-message');
    expect(error.textContent.trim()).toBe('Required field');
  });
  describe('input validation', () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('renders no options for a non-array and drops empty entries', () => {
      fixture.componentRef.setInput('options', 'de,en' as unknown as SelectOption[]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('option').length).toBe(0);

      fixture.componentRef.setInput('options', [options[0], null] as unknown as SelectOption[]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('option').length).toBe(1);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('reads a bare required attribute and rejects other text', () => {
      fixture.componentRef.setInput('required', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('select').required).toBe(true);

      fixture.componentRef.setInput('required', 'nope');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('select').required).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});
