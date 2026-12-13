import { groupTableRows } from './table-groups';
import {
  newTableRowPlace,
  sameTableRowValues,
  tableBodyParts,
  tableColumnPixels,
  tableMessageRuns,
} from './table-editing';

interface Row {
  id: number;
  day: string;
}

const ROWS: Row[] = [
  { id: 1, day: 'Mon' },
  { id: 2, day: 'Mon' },
  { id: 3, day: 'Tue' },
];
const NEW_ROW: Row = { id: 9, day: 'Mon' };
const byDay = (row: Row) => row.day;

function shape(parts: ReturnType<typeof tableBodyParts<Row>>): string[][] {
  return parts.map((part) =>
    part.items.map((item) =>
      item.message ? 'message' : `${item.row.id}${item.editing ? ' editing' : ''}`,
    ),
  );
}

describe('table editing', () => {
  it('compares two rows key by key', () => {
    expect(sameTableRowValues({ a: 1, b: 'x' }, { b: 'x', a: 1 })).toBe(true);
    expect(sameTableRowValues({ a: 1 }, { a: 1, b: undefined })).toBe(true);
    expect(sameTableRowValues({ a: 1 }, { a: 2 })).toBe(false);
    expect(sameTableRowValues({ a: 1 }, { a: 1, start: '09:00' })).toBe(false);
  });

  describe('newTableRowPlace', () => {
    it('adds a new row to the end of the last group of its value while the groups are merged', () => {
      const groups = groupTableRows(ROWS, byDay, true);

      expect(newTableRowPlace(groups, 'Mon', true)).toEqual({ index: 0, joinsGroup: true });
    });

    it('puts a new row after the row with the group action of its value while the groups are dissolved', () => {
      const sorted = [ROWS[2], ROWS[1], ROWS[0]];
      const groups = groupTableRows(sorted, byDay, false);

      expect(newTableRowPlace(groups, 'Mon', false)).toEqual({ index: 2, joinsGroup: false });
    });

    it('puts a new row of a value no row has into a group of its own at the end', () => {
      const groups = groupTableRows(ROWS, byDay, true);

      expect(newTableRowPlace(groups, 'Wed', true)).toEqual({ index: 2, joinsGroup: false });
    });
  });

  describe('tableBodyParts', () => {
    const editing = (original: Row | undefined, row: Row, showsMessage = false) => ({
      original,
      row,
      groupValue: row.day,
      showsMessage,
    });

    it('lists the rows by group without a row in editing', () => {
      const parts = tableBodyParts(ROWS, groupTableRows(ROWS, byDay, true), null, true);

      expect(shape(parts)).toEqual([['1', '2'], ['3']]);
      expect(parts[1].items[0].index).toBe(2);
    });

    it('marks the row in editing and puts the message line under it', () => {
      const parts = tableBodyParts(
        ROWS,
        groupTableRows(ROWS, byDay, true),
        editing(ROWS[0], { ...ROWS[0] }, true),
        true,
      );

      expect(shape(parts)).toEqual([['1 editing', 'message', '2'], ['3']]);
      expect(parts[0].items[1].index).toBeNull();
    });

    it('adds a new row with its message line as the last row of its group', () => {
      const parts = tableBodyParts(
        ROWS,
        groupTableRows(ROWS, byDay, true),
        editing(undefined, NEW_ROW, true),
        true,
      );

      expect(shape(parts)).toEqual([['1', '2', '9 editing', 'message'], ['3']]);
      expect(parts[0].items[2].index).toBeNull();
    });

    it('adds a new row of its own after the row with the group action while the groups are dissolved', () => {
      const sorted = [ROWS[2], ROWS[1], ROWS[0]];
      const parts = tableBodyParts(
        sorted,
        groupTableRows(sorted, byDay, false),
        editing(undefined, NEW_ROW),
        false,
      );

      expect(shape(parts)).toEqual([['3'], ['2'], ['9 editing'], ['1']]);
      expect(parts[2].group).toEqual({ value: 'Mon', rows: [], start: 3, actionRows: null });
    });

    it('adds a new row to the end of a table without groups, also when it has no rows', () => {
      expect(shape(tableBodyParts(ROWS, null, editing(undefined, NEW_ROW), true))).toEqual([
        ['1', '2', '3', '9 editing'],
      ]);
      expect(shape(tableBodyParts([], null, editing(undefined, NEW_ROW), true))).toEqual([
        ['9 editing'],
      ]);
      expect(tableBodyParts([], null, null, true)).toEqual([]);
    });
  });

  it('joins the columns of the message line that no cell of the group spans into runs', () => {
    expect(tableMessageRuns([true, false, false, false])).toEqual([{ first: 1, span: 3 }]);
    expect(tableMessageRuns([false, true, false])).toEqual([
      { first: 0, span: 1 },
      { first: 2, span: 1 },
    ]);
    expect(tableMessageRuns([false, false])).toEqual([{ first: 0, span: 2 }]);
  });

  it('reads px lengths and numbers as pixels and anything else as the fallback', () => {
    expect(tableColumnPixels('96px', 80)).toBe(96);
    expect(tableColumnPixels('104', 80)).toBe(104);
    expect(tableColumnPixels(112, 80)).toBe(112);
    expect(tableColumnPixels('20%', 80)).toBe(80);
    expect(tableColumnPixels(undefined, 80)).toBe(80);
  });
});
