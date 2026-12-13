import { InjectionToken, inject } from '@angular/core';

/** True for the fields of a row that l8c-table edits in place and of a compact l8c-table: 32px high with 14px text */
export const COMPACT_FIELD = new InjectionToken<boolean>('l8c compact field');

/** Whether the field is compact; call it where `inject` works */
export function injectCompactField(): boolean {
  return inject(COMPACT_FIELD, { optional: true }) ?? false;
}
