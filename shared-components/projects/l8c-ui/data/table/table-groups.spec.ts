import { groupTableRows } from './table-groups';

interface Booking {
  id: number;
  day: string;
}

const booking = (id: number, day: string): Booking => ({ id, day });
const byDay = (row: Booking): unknown => row.day;
const ids = (rows: Booking[] | null): number[] | null => rows && rows.map((row) => row.id);

describe('groupTableRows', () => {
  it('should merge neighbouring rows with the same value and give each group its rows as action rows', () => {
    const rows = [booking(1, 'Mon'), booking(2, 'Mon'), booking(3, 'Tue'), booking(4, 'Wed')];

    const groups = groupTableRows(rows, byDay, true);

    expect(
      groups.map((group) => ({
        value: group.value,
        rows: ids(group.rows),
        start: group.start,
        actionRows: ids(group.actionRows),
      })),
    ).toEqual([
      { value: 'Mon', rows: [1, 2], start: 0, actionRows: [1, 2] },
      { value: 'Tue', rows: [3], start: 2, actionRows: [3] },
      { value: 'Wed', rows: [4], start: 3, actionRows: [4] },
    ]);
  });

  it('should keep rows with the same value apart when other rows lie between them', () => {
    const rows = [booking(1, 'Mon'), booking(2, 'Tue'), booking(3, 'Mon')];

    expect(groupTableRows(rows, byDay, true).map((group) => ids(group.rows))).toEqual([
      [1],
      [2],
      [3],
    ]);
  });

  it('should make every row a group of its own when dissolved, with the action in the first row of each value', () => {
    const rows = [booking(1, 'Wed'), booking(2, 'Mon'), booking(3, 'Wed'), booking(4, 'Mon')];

    const groups = groupTableRows(rows, byDay, false);

    expect(
      groups.map((group) => ({ rows: ids(group.rows), actionRows: ids(group.actionRows) })),
    ).toEqual([
      { rows: [1], actionRows: [1, 3] },
      { rows: [2], actionRows: [2, 4] },
      { rows: [3], actionRows: null },
      { rows: [4], actionRows: null },
    ]);
  });

  it('should compare the values the value function returns', () => {
    const rows = [booking(1, 'Mon 07'), booking(2, 'Mon 14'), booking(3, 'Tue 08')];

    const groups = groupTableRows(rows, (row) => row.day.slice(0, 3), true);

    expect(groups.map((group) => [group.value, ids(group.rows)])).toEqual([
      ['Mon', [1, 2]],
      ['Tue', [3]],
    ]);
  });
});
