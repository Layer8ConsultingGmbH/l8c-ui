import { APP_ID, InjectionToken, inject } from '@angular/core';

const FIELD_ID_COUNTS = new InjectionToken<Map<string, number>>('l8c field id counts', {
  providedIn: 'root',
  factory: () => new Map(),
});

/**
 * An id for one field, unique in the application: each application counts its fields from 0 in
 * the order they are created, so a server render and the page that hydrates it get the same ids
 */
export function injectFieldId(prefix: string): string {
  const counts = inject(FIELD_ID_COUNTS);
  const appId = inject(APP_ID);
  const count = counts.get(prefix) ?? 0;
  counts.set(prefix, count + 1);
  return appId === 'ng' ? `${prefix}-${count}` : `${prefix}-${appId}-${count}`;
}
