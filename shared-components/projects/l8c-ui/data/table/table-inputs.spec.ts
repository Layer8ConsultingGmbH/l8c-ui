import {
  columnStateInput,
  editMessageInput,
  editRowInput,
  labelsInput,
  rowsChoiceInput,
  withLabels,
} from './table-inputs';
import { spyOnConsoleWarn } from '../../testing/console-warn';

describe('table inputs', () => {
  const warn = spyOnConsoleWarn();

  describe('columnStateInput', () => {
    it('passes a state with order and hidden through and reads null and undefined as null', () => {
      const state = { order: ['day', 'hours'], hidden: ['hours'] };

      expect(columnStateInput(state)).toBe(state);
      expect(columnStateInput(null)).toBeNull();
      expect(columnStateInput(undefined)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      { name: 'a string', value: 'day,hours' },
      { name: 'an array', value: ['day'] },
      { name: 'a state without hidden', value: { order: ['day'] } },
      { name: 'a state whose order is no array', value: { order: 'day', hidden: [] } },
    ])('reads $name as null with a warning', ({ value }) => {
      expect(columnStateInput(value as never)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('labelsInput', () => {
    const transform = labelsInput<{ title: string }>('columnMenuLabels');

    it('passes an object of texts through and reads null and undefined as null', () => {
      const labels = { title: 'Spalten' };

      expect(transform(labels)).toBe(labels);
      expect(transform(null)).toBeNull();
      expect(transform(undefined)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      { name: 'a string', value: 'Spalten' },
      { name: 'an array', value: ['Spalten'] },
    ])('reads $name as null with a warning', ({ value }) => {
      expect(transform(value as never)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('withLabels', () => {
    const defaults = { title: 'Columns', reset: 'Reset columns' };

    it('keeps the defaults without given texts', () => {
      expect(withLabels(defaults, null)).toEqual(defaults);
    });

    it('takes the given texts and keeps the default of a text left out', () => {
      expect(withLabels(defaults, { title: 'Spalten' })).toEqual({
        title: 'Spalten',
        reset: 'Reset columns',
      });
    });

    it('ignores a name the defaults do not have and a text that is no string', () => {
      const given = { title: 7, other: 'Text' } as never;

      expect(withLabels(defaults, given)).toEqual(defaults);
    });
  });

  describe('editRowInput', () => {
    it('passes a row object through and reads null and undefined as null', () => {
      const row = { id: 1 };

      expect(editRowInput(row)).toBe(row);
      expect(editRowInput(null)).toBeNull();
      expect(editRowInput(undefined)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      { name: 'a string', value: 'row 1' },
      { name: 'an array', value: [{ id: 1 }] },
    ])('reads $name as null with a warning', ({ value }) => {
      expect(editRowInput(value)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('editMessageInput', () => {
    it.each([
      { name: 'an error', value: { tone: 'error', text: 'Choose a type' } },
      {
        name: 'a warning shown in an empty row',
        value: { tone: 'warning', text: 'Late', evenIfEmpty: true },
      },
    ])('passes $name through', ({ value }) => {
      expect(editMessageInput(value as never)).toBe(value);
      expect(warn).not.toHaveBeenCalled();
    });

    it('reads null and undefined as null', () => {
      expect(editMessageInput(null)).toBeNull();
      expect(editMessageInput(undefined)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      { name: 'a string', value: 'Choose a type' },
      { name: 'an unknown tone', value: { tone: 'info', text: 'Choose a type' } },
      { name: 'a text that is no string', value: { tone: 'error', text: 7 } },
      {
        name: 'an evenIfEmpty that is no boolean',
        value: { tone: 'error', text: 'x', evenIfEmpty: 'yes' },
      },
    ])('reads $name as null with a warning', ({ value }) => {
      expect(editMessageInput(value as never)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('rowsChoiceInput', () => {
    const transform = rowsChoiceInput<(row: { id: number }) => boolean>('canEditRow');

    it('passes a function that picks rows through', () => {
      const isEven = (row: { id: number }) => row.id % 2 === 0;

      expect(transform(isEven)).toBe(isEven);
    });

    it('reads everything else as a boolean for all rows', () => {
      expect(transform(true)).toBe(true);
      expect(transform('')).toBe(true);
      expect(transform(false)).toBe(false);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
