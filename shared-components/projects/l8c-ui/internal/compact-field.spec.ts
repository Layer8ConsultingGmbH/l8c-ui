import { TestBed } from '@angular/core/testing';
import { COMPACT_FIELD, injectCompactField } from './compact-field';

describe('injectCompactField', () => {
  it('is false where nothing provides COMPACT_FIELD', () => {
    expect(TestBed.runInInjectionContext(injectCompactField)).toBe(false);
  });

  it.each([true, false])('reads the provided value %s', (compact) => {
    TestBed.configureTestingModule({ providers: [{ provide: COMPACT_FIELD, useValue: compact }] });

    expect(TestBed.runInInjectionContext(injectCompactField)).toBe(compact);
  });
});
