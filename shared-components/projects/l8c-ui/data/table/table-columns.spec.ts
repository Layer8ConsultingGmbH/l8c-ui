import {
  TableColumnArrangement,
  arrangeTableColumns,
  dropTableColumn,
  fillTableLabel,
  isTableRowActions,
  moveTableColumn,
  placeTableColumnMenu,
  tableColumnMenuEntries,
  toggleTableColumn,
} from './table-columns';
import { TableColumn } from './table.model';

const COLUMNS: TableColumn[] = [
  { key: 'day', label: 'Day' },
  { key: 'project', label: 'Project' },
  { key: 'time', label: 'Time' },
  { key: 'hours', label: 'Hours' },
  { key: 'note', label: 'Note', defaultHidden: true },
  { key: 'actions', label: '', cellType: 'action' },
];

const arrange = (
  state: { order: string[]; hidden: string[] } | null,
  columns: TableColumn[] = COLUMNS,
): TableColumnArrangement => arrangeTableColumns(columns, state, 'day', true);
const shown = (arrangement: TableColumnArrangement): string[] =>
  arrangement.order.filter((key) => !arrangement.hidden.has(key));

describe('arrangeTableColumns', () => {
  it('should show every column in the order of columns without the menu, whatever the state says', () => {
    const arrangement = arrangeTableColumns(
      COLUMNS,
      { order: ['hours', 'project'], hidden: ['time'] },
      'day',
      false,
    );

    expect(shown(arrangement)).toEqual(['day', 'project', 'time', 'hours', 'note', 'actions']);
    expect(arrangement.isDefault).toBe(true);
  });

  it('should show the default columns without a state: the order of columns, without those that start hidden', () => {
    const arrangement = arrange(null);

    expect(shown(arrangement)).toEqual(['day', 'project', 'time', 'hours', 'actions']);
    expect([...arrangement.hidden]).toEqual(['note']);
    expect(arrangement.isDefault).toBe(true);
  });

  it('should show the columns of the state in its order and keep the group column and the row actions shown and in place', () => {
    const arrangement = arrange({
      order: ['note', 'hours', 'day', 'project', 'actions', 'time'],
      hidden: ['project', 'day', 'actions'],
    });

    expect(arrangement.order).toEqual(['day', 'note', 'hours', 'project', 'time', 'actions']);
    expect(shown(arrangement)).toEqual(['day', 'note', 'hours', 'time', 'actions']);
    expect(arrangement.listed).toEqual(['day', 'note', 'hours', 'project', 'time']);
    expect(arrangement.isDefault).toBe(false);
  });

  it('should treat a column with a title that the app draws with a template like any other column', () => {
    const columns: TableColumn[] = [
      { key: 'day', label: 'Day', cellType: 'action' },
      { key: 'request', label: 'Request', cellType: 'action' },
      { key: 'hours', label: 'Hours' },
      { key: 'note', label: 'Note', cellType: 'action', defaultHidden: true },
      { key: 'actions', label: '', cellType: 'action' },
    ];

    const byDefault = arrange(null, columns);
    const chosen = arrange({ order: ['hours', 'request', 'note'], hidden: ['request'] }, columns);

    expect(byDefault.listed).toEqual(['day', 'request', 'hours', 'note']);
    expect([...byDefault.fixed]).toEqual(['day']);
    expect([...byDefault.hidden]).toEqual(['note']);
    expect(chosen.order).toEqual(['day', 'hours', 'request', 'note', 'actions']);
    expect(shown(chosen)).toEqual(['day', 'hours', 'note', 'actions']);
  });

  it('should keep a fixed column shown and in place', () => {
    const columns = COLUMNS.map((column) =>
      column.key === 'time' ? { ...column, fixed: true } : column,
    );

    const arrangement = arrange({ order: ['hours', 'time', 'project'], hidden: ['time'] }, columns);

    expect(shown(arrangement)).toEqual(['day', 'hours', 'time', 'project', 'actions']);
    expect([...arrangement.fixed]).toEqual(['day', 'time']);
  });

  it('should ignore keys the table does not have and show a new column at its default place, hidden if it starts hidden', () => {
    const arrangement = arrange({ order: ['hours', 'removed', 'project'], hidden: ['removed'] });

    expect(arrangement.order).toEqual(['day', 'hours', 'time', 'project', 'note', 'actions']);
    expect([...arrangement.hidden]).toEqual(['note']);
  });

  it.each([
    {
      name: 'a state that hides all of them',
      state: {
        order: ['time', 'project', 'hours', 'note'],
        hidden: ['project', 'time', 'hours', 'note'],
      },
      columns: COLUMNS,
      first: 'time',
    },
    {
      name: 'columns that all start hidden',
      state: null,
      columns: COLUMNS.map((column) => ({ ...column, defaultHidden: true })),
      first: 'project',
    },
  ])(
    'should leave the first of the columns besides the fixed ones shown for $name',
    ({ state, columns, first }) => {
      const arrangement = arrange(state, columns);

      expect(arrangement.movable.filter((key) => !arrangement.hidden.has(key))).toEqual([first]);
    },
  );

  it('should count a state equal to the default as the default', () => {
    const arrangement = arrange({
      order: ['day', 'project', 'time', 'hours', 'note'],
      hidden: ['note'],
    });

    expect(arrangement.isDefault).toBe(true);
  });
});

describe('isTableRowActions', () => {
  it.each<{ name: string; column: TableColumn; rowActions: boolean }>([
    {
      name: 'an action column without a title',
      column: { key: 'actions', label: '', cellType: 'action' },
      rowActions: true,
    },
    {
      name: 'an action column with a blank title',
      column: { key: 'actions', label: '  ', cellType: 'action' },
      rowActions: true,
    },
    {
      name: 'an action column with a title',
      column: { key: 'request', label: 'Request', cellType: 'action' },
      rowActions: false,
    },
    {
      name: 'a text column without a title',
      column: { key: 'note', label: '' },
      rowActions: false,
    },
  ])('should take $name for the row actions: $rowActions', ({ column, rowActions }) => {
    expect(isTableRowActions(column)).toBe(rowActions);
  });
});

describe('tableColumnMenuEntries', () => {
  it('should list every column but the row actions, the fixed ones locked and the only shown one kept', () => {
    const arrangement = arrange({
      order: ['day', 'hours', 'project', 'time', 'note'],
      hidden: ['project', 'time', 'note'],
    });

    expect(tableColumnMenuEntries(arrangement, COLUMNS)).toEqual([
      {
        key: 'day',
        label: 'Day',
        fixed: true,
        shown: true,
        lastShown: false,
        first: false,
        last: false,
      },
      {
        key: 'hours',
        label: 'Hours',
        fixed: false,
        shown: true,
        lastShown: true,
        first: true,
        last: false,
      },
      {
        key: 'project',
        label: 'Project',
        fixed: false,
        shown: false,
        lastShown: false,
        first: false,
        last: false,
      },
      {
        key: 'time',
        label: 'Time',
        fixed: false,
        shown: false,
        lastShown: false,
        first: false,
        last: false,
      },
      {
        key: 'note',
        label: 'Note',
        fixed: false,
        shown: false,
        lastShown: false,
        first: false,
        last: true,
      },
    ]);
  });
});

describe('column state changes', () => {
  it('should report all columns of the menu in their order and the hidden ones when a column is hidden or shown', () => {
    const arrangement = arrange(null);

    expect(toggleTableColumn(arrangement, 'project', false)).toEqual({
      order: ['day', 'project', 'time', 'hours', 'note'],
      hidden: ['project', 'note'],
    });
    expect(toggleTableColumn(arrangement, 'note', true)).toEqual({
      order: ['day', 'project', 'time', 'hours', 'note'],
      hidden: [],
    });
  });

  it('should swap a column with its neighbour and leave the fixed columns in place', () => {
    const arrangement = arrange(null);

    expect(moveTableColumn(arrangement, 'hours', -1)?.order).toEqual([
      'day',
      'project',
      'hours',
      'time',
      'note',
    ]);
    expect(moveTableColumn(arrangement, 'project', 1)?.order).toEqual([
      'day',
      'time',
      'project',
      'hours',
      'note',
    ]);
  });

  it.each([
    { name: 'up from the first place', key: 'project', offset: -1 as const },
    { name: 'down from the last place', key: 'note', offset: 1 as const },
    { name: 'a fixed column', key: 'day', offset: 1 as const },
  ])('should not move $name', ({ key, offset }) => {
    expect(moveTableColumn(arrange(null), key, offset)).toBeNull();
  });

  it('should let a dropped column take the place of the target, which moves one place towards where the column came from', () => {
    const arrangement = arrange(null);

    expect(dropTableColumn(arrangement, 'time', 'project')?.order).toEqual([
      'day',
      'time',
      'project',
      'hours',
      'note',
    ]);
    expect(dropTableColumn(arrangement, 'project', 'hours')?.order).toEqual([
      'day',
      'time',
      'hours',
      'project',
      'note',
    ]);
  });

  it.each([
    { name: 'onto itself', key: 'time', target: 'time' },
    { name: 'onto a fixed column', key: 'time', target: 'day' },
    { name: 'a fixed column', key: 'day', target: 'time' },
  ])('should not drop $name', ({ key, target }) => {
    expect(dropTableColumn(arrange(null), key, target)).toBeNull();
  });
});

describe('fillTableLabel', () => {
  it('should fill in the named values and keep unknown names', () => {
    expect(
      fillTableLabel('{column}: place {place} of {count} {unknown}', {
        column: 'Hours',
        place: 2,
        count: 8,
      }),
    ).toBe('Hours: place 2 of 8 {unknown}');
  });
});

describe('placeTableColumnMenu', () => {
  const viewport = { width: 1000, height: 800 };
  const panel = { width: 320, height: 300 };

  it('should place the panel right-aligned below its button', () => {
    expect(placeTableColumnMenu({ top: 100, bottom: 130, right: 900 }, panel, viewport)).toEqual({
      top: 136,
      left: 580,
      maxHeight: 656,
    });
  });

  it('should open upwards when there is more room above', () => {
    expect(placeTableColumnMenu({ top: 600, bottom: 630, right: 900 }, panel, viewport)).toEqual({
      top: 294,
      left: 580,
      maxHeight: 586,
    });
  });

  it('should keep the panel inside the viewport when the button is near its left edge', () => {
    expect(placeTableColumnMenu({ top: 100, bottom: 130, right: 120 }, panel, viewport).left).toBe(
      8,
    );
  });
});
