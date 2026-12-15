import { booleanInput, warnInvalidInput, type BooleanInput } from '@l8c/ui/internal';

import {
  TABLE_EDIT_MESSAGE_TONES,
  type TableColumnState,
  type TableEditMessage,
} from './table.model';

const C = 'l8c-table';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Anything but `{ order, hidden }` with two arrays warns and reads as `null`, the default columns */
export function columnStateInput(
  value: TableColumnState | null | undefined,
): TableColumnState | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPlainObject(value) || !Array.isArray(value.order) || !Array.isArray(value.hidden)) {
    warnInvalidInput(
      C,
      'columnState',
      value,
      'expected { order, hidden }, using the default columns',
    );
    return null;
  }
  return value;
}

/** Anything but an object of texts warns and reads as `null`, the default texts */
export function labelsInput<L extends object>(
  name: string,
): (value: Partial<L> | null | undefined) => Partial<L> | null {
  return (value) => {
    if (value === null || value === undefined) {
      return null;
    }
    if (!isPlainObject(value)) {
      warnInvalidInput(C, name, value, 'expected an object of texts, using the defaults');
      return null;
    }
    return value;
  };
}

/** The defaults with the given texts; a name the defaults do not have and a text that is no string are ignored */
export function withLabels<L extends object>(defaults: L, given: Partial<L> | null): L {
  const labels = { ...defaults };
  for (const [name, text] of Object.entries(given ?? {})) {
    if (name in labels && typeof text === 'string') {
      (labels as Record<string, string>)[name] = text;
    }
  }
  return labels;
}

/** Anything but a row object warns and reads as `null`, no row in editing */
export function editRowInput<T>(value: T | null | undefined): T | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPlainObject(value)) {
    warnInvalidInput(C, 'editRow', value, 'expected a row object, editing no row');
    return null;
  }
  return value;
}

/** Anything but `{ tone, text, evenIfEmpty? }` warns and reads as `null`, no message */
export function editMessageInput(
  value: TableEditMessage | null | undefined,
): TableEditMessage | null {
  if (value === null || value === undefined) {
    return null;
  }
  const valid =
    isPlainObject(value) &&
    TABLE_EDIT_MESSAGE_TONES.includes(value.tone) &&
    typeof value.text === 'string' &&
    (value.evenIfEmpty === undefined || typeof value.evenIfEmpty === 'boolean');
  if (!valid) {
    warnInvalidInput(
      C,
      'editMessage',
      value,
      'expected { tone: "error" | "warning", text, evenIfEmpty?: boolean }, showing no message',
    );
    return null;
  }
  return value;
}

/** A function that picks rows passes through; everything else reads as a boolean for all rows */
export function rowsChoiceInput<F extends (...args: never[]) => boolean>(
  name: string,
): (value: F | BooleanInput) => F | boolean {
  const toBoolean = booleanInput(C, name);
  return (value) => (typeof value === 'function' ? value : toBoolean(value));
}
