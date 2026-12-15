import { Directive, TemplateRef, inject, input } from '@angular/core';
import { StringInput, stringInput } from '@l8c/ui/internal';
import { TableEditContext } from './table.model';

/**
 * The field of a column in the row that l8c-table edits in place, named by the
 * column key: `<ng-template l8cTableEdit="type" let-row let-isNew="isNew">`.
 */
@Directive({ selector: 'ng-template[l8cTableEdit]' })
export class L8cTableEditDirective<T = any> {
  /** Key of the column whose field the template is */
  readonly column = input<string, StringInput>('', {
    alias: 'l8cTableEdit',
    transform: stringInput('ng-template[l8cTableEdit]', 'l8cTableEdit', ''),
  });
  readonly template = inject<TemplateRef<TableEditContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _directive: L8cTableEditDirective<T>,
    context: unknown,
  ): context is TableEditContext<T> {
    return true;
  }
}
