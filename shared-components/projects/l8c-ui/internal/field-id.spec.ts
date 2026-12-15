import { APP_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectFieldId } from './field-id';

describe('injectFieldId', () => {
  function startApplication(appId = 'ng') {
    TestBed.configureTestingModule({ providers: [{ provide: APP_ID, useValue: appId }] });
  }

  function nextId(prefix: string): string {
    return TestBed.runInInjectionContext(() => injectFieldId(prefix));
  }

  it('counts each prefix from 0', () => {
    startApplication();

    expect([nextId('a'), nextId('a'), nextId('b'), nextId('a')]).toEqual([
      'a-0',
      'a-1',
      'b-0',
      'a-2',
    ]);
  });

  it('starts again from 0 in a new application, as the page that hydrates a server render', () => {
    startApplication();
    nextId('a');
    nextId('a');
    TestBed.resetTestingModule();
    startApplication();

    expect(nextId('a')).toBe('a-0');
  });

  it('adds the APP_ID that the application sets', () => {
    startApplication('shop');

    expect(nextId('a')).toBe('a-shop-0');
  });
});
