import { optionGridKeyAction } from './option-grid-keys';

describe('optionGridKeyAction', () => {
  it.each([
    { name: 'ArrowLeft moves one cell back', key: 'ArrowLeft', by: -1 },
    { name: 'ArrowRight moves one cell on', key: 'ArrowRight', by: 1 },
    { name: 'ArrowUp moves one row up', key: 'ArrowUp', by: -3 },
    { name: 'ArrowDown moves one row down', key: 'ArrowDown', by: 3 },
    { name: 'Home moves to the first cell', key: 'Home', by: -4 },
    { name: 'End moves to the last cell', key: 'End', by: 7 },
  ])('$name', ({ key, by }) => {
    expect(optionGridKeyAction(key, 4, 12)).toEqual({ kind: 'move', by });
  });

  it.each([
    { name: 'Home stays on the first cell', key: 'Home', index: 0 },
    { name: 'End stays on the last cell', key: 'End', index: 11 },
  ])('$name', ({ key, index }) => {
    expect(optionGridKeyAction(key, index, 12)).toEqual({ kind: 'move', by: 0 });
  });

  it.each([
    { name: 'PageUp shows the grid before', key: 'PageUp', by: -1 },
    { name: 'PageDown shows the grid after', key: 'PageDown', by: 1 },
  ])('$name', ({ key, by }) => {
    expect(optionGridKeyAction(key, 4, 12)).toEqual({ kind: 'page', by });
  });

  it.each([
    { name: 'Enter picks the cursor cell', key: 'Enter' },
    { name: 'Space picks the cursor cell', key: ' ' },
  ])('$name', ({ key }) => {
    expect(optionGridKeyAction(key, 4, 12)).toEqual({ kind: 'pick' });
  });

  it.each([
    { name: 'Escape is left to the panel', key: 'Escape' },
    { name: 'Tab is left to the browser', key: 'Tab' },
    { name: 'a letter does nothing', key: 'a' },
  ])('$name', ({ key }) => {
    expect(optionGridKeyAction(key, 4, 12)).toBeNull();
  });
});
