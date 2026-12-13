import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { L8cTableEditDirective } from './table-edit.directive';
import { spyOnConsoleWarn } from '../../testing/console-warn';

@Component({
  imports: [L8cTableEditDirective],
  template: `<ng-template [l8cTableEdit]="column">field</ng-template>`,
})
class HostComponent {
  column: any = 'type';
  readonly edit = viewChild.required(L8cTableEditDirective);
}

describe('L8cTableEditDirective', () => {
  const warn = spyOnConsoleWarn();

  function render(column: unknown): HostComponent {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.column = column;
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('names the column and holds the template of its field', () => {
    const host = render('type');

    expect(host.edit().column()).toBe('type');
    expect(
      host.edit().template.createEmbeddedView({ $implicit: {}, row: {}, isNew: false }).rootNodes[0]
        .textContent,
    ).toBe('field');
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads a column key that is no string as no column and warns', () => {
    const host = render({ key: 'type' });

    expect(host.edit().column()).toBe('');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
