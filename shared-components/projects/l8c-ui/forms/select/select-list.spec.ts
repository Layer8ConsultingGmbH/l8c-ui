import {
  SELECT_TYPE_AHEAD_MS,
  nextEnabledEntry,
  scrollTopToReveal,
  selectEntries,
  typeAhead,
  typedEntry,
} from './select-list';
import { SelectOption } from './select.model';

const OPTIONS: SelectOption[] = [
  { value: 'cp', label: 'Customer portal' },
  { value: 'cs', label: 'Customer survey' },
  { value: 'gl', label: 'Go-live' },
  { value: 'in', label: 'Internal', disabled: true },
  { value: 'ib', label: 'Invoicing' },
  { value: 'wr', label: ' website relaunch' },
];

describe('select list', () => {
  describe('selectEntries', () => {
    it.each([
      {
        name: 'offers the placeholder first in an optional field',
        placeholder: 'No project',
        required: false,
        first: '',
      },
      {
        name: 'keeps the placeholder out of a required field',
        placeholder: 'Choose project',
        required: true,
        first: 'cp',
      },
      {
        name: 'offers nothing without a placeholder',
        placeholder: '',
        required: false,
        first: 'cp',
      },
    ])('$name', ({ placeholder, required, first }) => {
      const entries = selectEntries(OPTIONS, placeholder, required);

      expect(entries[0].value).toBe(first);
      expect(entries.length).toBe(OPTIONS.length + (first === '' ? 1 : 0));
    });

    it('labels the placeholder entry with the placeholder', () => {
      expect(selectEntries(OPTIONS, 'No project', false)[0]).toEqual({
        value: '',
        label: 'No project',
      });
    });

    it('adds no second empty entry to options that have one', () => {
      const options = [{ value: '', label: 'None' }, ...OPTIONS];

      expect(selectEntries(options, 'No project', false)).toEqual(options);
    });
  });

  describe('nextEnabledEntry', () => {
    it.each([
      { name: 'goes to the first entry from none', from: -1, step: 1 as const, result: 0 },
      { name: 'moves down', from: 0, step: 1 as const, result: 1 },
      { name: 'skips a disabled entry downwards', from: 2, step: 1 as const, result: 4 },
      { name: 'skips a disabled entry upwards', from: 4, step: -1 as const, result: 2 },
      { name: 'stops at the last entry', from: 5, step: 1 as const, result: -1 },
      { name: 'stops at the first entry', from: 0, step: -1 as const, result: -1 },
      { name: 'goes to the last entry from past the end', from: 6, step: -1 as const, result: 5 },
    ])('$name', ({ from, step, result }) => {
      expect(nextEnabledEntry(OPTIONS, from, step)).toBe(result);
    });
  });

  describe('typeAhead', () => {
    it('extends the text with a letter typed within the time and in lower case', () => {
      expect(typeAhead({ text: 'c', at: 1000 }, 'U', 1000 + SELECT_TYPE_AHEAD_MS - 1)).toEqual({
        text: 'cu',
        at: 1000 + SELECT_TYPE_AHEAD_MS - 1,
      });
    });

    it('starts a new text after the time', () => {
      expect(typeAhead({ text: 'cu', at: 1000 }, 'g', 1000 + SELECT_TYPE_AHEAD_MS)).toEqual({
        text: 'g',
        at: 1000 + SELECT_TYPE_AHEAD_MS,
      });
    });
  });

  describe('typedEntry', () => {
    it.each([
      { name: 'jumps to the first entry with the letter', active: -1, text: 'g', result: 2 },
      {
        name: 'keeps an active entry that the prefix still matches',
        active: 0,
        text: 'cu',
        result: 0,
      },
      { name: 'moves on to the next entry with the same letter', active: 0, text: 'c', result: 1 },
      { name: 'moves on when the same letter comes again', active: 0, text: 'cc', result: 1 },
      { name: 'starts over at the top after the last entry', active: 1, text: 'c', result: 0 },
      { name: 'skips a disabled entry', active: -1, text: 'i', result: 4 },
      { name: 'ignores case and leading spaces of the label', active: -1, text: 'web', result: 5 },
      { name: 'finds nothing for a prefix no label has', active: 2, text: 'xy', result: -1 },
      { name: 'reads a space within the prefix', active: -1, text: 'customer s', result: 1 },
    ])('$name', ({ active, text, result }) => {
      expect(typedEntry(OPTIONS, active, text)).toBe(result);
    });
  });

  describe('scrollTopToReveal', () => {
    const list = { top: 100, bottom: 420 };

    it.each([
      {
        name: 'keeps the position for an entry inside the list',
        item: { top: 200, bottom: 240 },
        result: 50,
      },
      { name: 'scrolls up to an entry above the list', item: { top: 80, bottom: 120 }, result: 26 },
      {
        name: 'scrolls down to an entry below the list',
        item: { top: 400, bottom: 440 },
        result: 74,
      },
    ])('$name', ({ item, result }) => {
      expect(scrollTopToReveal(list, item, 50, 4)).toBe(result);
    });
  });
});
