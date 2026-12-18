import { APP_ID, InjectionToken, inject } from '@angular/core';

const FIELD_ID_COUNTS = new InjectionToken<Map<string, number>>('l8c field id counts', {
  providedIn: 'root',
  factory: () => new Map(),
});

/** An id counted per application from 0, so a server render and its hydration get the same ids */
export function injectFieldId(prefix: string): string {
  const counts = inject(FIELD_ID_COUNTS);
  const appId = inject(APP_ID);
  const count = counts.get(prefix) ?? 0;
  counts.set(prefix, count + 1);
  return appId === 'ng' ? `${prefix}-${count}` : `${prefix}-${appId}-${count}`;
}
