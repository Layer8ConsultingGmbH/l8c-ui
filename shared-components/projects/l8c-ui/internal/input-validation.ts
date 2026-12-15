import { isDevMode } from '@angular/core';

export type NumberInput = number | string | null | undefined;
/** `''` is the bare attribute and reads as true */
export type BooleanInput = boolean | string | null | undefined;
export type StringInput = string | number | null | undefined;
export type CssLengthInput = number | string | null | undefined;

export interface NumberInputOptions {
  /** Smallest allowed value; smaller values are clamped to it */
  min?: number;
  /** Largest allowed value; larger values are clamped to it */
  max?: number;
  /** Round to an integer */
  integer?: boolean;
}

/** Logs a rejected input value in dev mode. Never throws. */
export function warnInvalidInput(
  component: string,
  name: string,
  value: unknown,
  reason: string,
): void {
  if (!isDevMode()) {
    return;
  }
  let shown: string;
  try {
    shown = JSON.stringify(value) ?? String(value);
  } catch {
    shown = String(value);
  }
  console.warn(`[@l8c/ui] <${component}> input "${name}": ${reason}; got ${shown}`);
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function applyRange(value: number, options: NumberInputOptions): number {
  let result = options.integer ? Math.round(value) : value;
  if (options.min !== undefined && result < options.min) {
    result = options.min;
  }
  if (options.max !== undefined && result > options.max) {
    result = options.max;
  }
  return result;
}

/** Accepts numbers and numeric strings, clamps to `min`/`max`; anything else warns and reads as `fallback` */
export function numberInput(
  component: string,
  name: string,
  fallback: number,
  options: NumberInputOptions = {},
): (value: NumberInput) => number {
  return (value) => {
    if (value === null || value === undefined) {
      return fallback;
    }
    const parsed = toNumber(value);
    if (parsed === undefined) {
      warnInvalidInput(component, name, value, `expected a number, using ${fallback}`);
      return fallback;
    }
    const result = applyRange(parsed, options);
    if (result !== parsed && !(options.integer && Math.round(parsed) === result)) {
      warnInvalidInput(component, name, value, `out of range, using ${result}`);
    }
    return result;
  };
}

/** Like `numberInput`, but `null`, `undefined` and invalid values yield `undefined`. */
export function optionalNumberInput(
  component: string,
  name: string,
  options: NumberInputOptions = {},
): (value: NumberInput) => number | undefined {
  return (value) => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    const parsed = toNumber(value);
    if (parsed === undefined) {
      warnInvalidInput(component, name, value, 'expected a number, ignoring it');
      return undefined;
    }
    const result = applyRange(parsed, options);
    if (result !== parsed && !(options.integer && Math.round(parsed) === result)) {
      warnInvalidInput(component, name, value, `out of range, using ${result}`);
    }
    return result;
  };
}

/** Accepts booleans, the bare attribute (`''`) and `'true'`/`'false'`; anything else warns and reads as `fallback` */
export function booleanInput(
  component: string,
  name: string,
  fallback = false,
): (value: BooleanInput) => boolean {
  return (value) => {
    if (typeof value === 'boolean') {
      return value;
    }
    if (value === null || value === undefined) {
      return fallback;
    }
    if (value === '' || value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    warnInvalidInput(component, name, value, `expected a boolean, using ${fallback}`);
    return fallback;
  };
}

/** String input: numbers are stringified, `null`/`undefined` become `fallback`. */
export function stringInput(
  component: string,
  name: string,
  fallback: string,
): (value: StringInput) => string {
  return (value) => {
    if (typeof value === 'string') {
      return value;
    }
    if (value === null || value === undefined) {
      return fallback;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
    warnInvalidInput(component, name, value, `expected a string, using "${fallback}"`);
    return fallback;
  };
}

/** Like `stringInput`, but `null`, `undefined`, and invalid values yield `undefined`. */
export function optionalStringInput(
  component: string,
  name: string,
): (value: StringInput) => string | undefined {
  return (value) => {
    if (typeof value === 'string') {
      return value;
    }
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
    warnInvalidInput(component, name, value, 'expected a string, ignoring it');
    return undefined;
  };
}

/** Input limited to a set of literal values; unknown values warn and read as `fallback` */
export function oneOf<T extends string>(
  component: string,
  name: string,
  allowed: readonly T[],
  fallback: T,
): (value: T | null | undefined) => T {
  return (value) => {
    if (value === null || value === undefined) {
      return fallback;
    }
    if (allowed.includes(value as T)) {
      return value as T;
    }
    warnInvalidInput(
      component,
      name,
      value,
      `expected one of ${allowed.map((v) => `"${v}"`).join(', ')}, using "${fallback}"`,
    );
    return fallback;
  };
}

/** Like `oneOf`, but `null`, `undefined` and unknown values yield `undefined`. */
export function optionalOneOf<T extends string>(
  component: string,
  name: string,
  allowed: readonly T[],
): (value: T | null | undefined) => T | undefined {
  return (value) => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (allowed.includes(value as T)) {
      return value as T;
    }
    warnInvalidInput(
      component,
      name,
      value,
      `expected one of ${allowed.map((v) => `"${v}"`).join(', ')}, ignoring it`,
    );
    return undefined;
  };
}

/** Anything that is not an array warns and reads as `[]`; `null` and `undefined` entries are dropped */
export function arrayInput<T>(
  component: string,
  name: string,
): (value: readonly T[] | null | undefined) => T[] {
  return (value) => {
    if (value === null || value === undefined) {
      return [];
    }
    if (!Array.isArray(value)) {
      warnInvalidInput(component, name, value, 'expected an array, using []');
      return [];
    }
    const items = (value as T[]).filter((item) => item !== null && item !== undefined);
    if (items.length !== value.length) {
      warnInvalidInput(component, name, value, 'dropped empty entries');
    }
    return items;
  };
}

/** A callback such as a row accessor; anything that is not a function warns and reads as `undefined` */
export function optionalFunctionInput<F extends (...args: never[]) => unknown>(
  component: string,
  name: string,
): (value: F | null | undefined) => F | undefined {
  return (value) => {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value === 'function') {
      return value;
    }
    warnInvalidInput(component, name, value, 'expected a function, ignoring it');
    return undefined;
  };
}

const CSS_LENGTH =
  /^(auto|inherit|initial|unset|min-content|max-content|fit-content|0|[+]?(\d+\.?\d*|\.\d+)(px|em|rem|%|vw|vh|vmin|vmax|ch|ex|cm|mm|in|pt|pc)|(calc|min|max|clamp|var)\(.+\))$/i;

/** A px number >= 0 or a CSS length string such as `'100%'` or `'20rem'`; anything else warns and reads as `fallback` */
export function cssLengthInput<F extends number | string | undefined>(
  component: string,
  name: string,
  fallback: F,
): (value: CssLengthInput) => number | string | F {
  return (value) => {
    if (value === null || value === undefined || value === '') {
      return fallback;
    }
    if (typeof value === 'number') {
      if (Number.isFinite(value) && value >= 0) {
        return value;
      }
      warnInvalidInput(component, name, value, 'expected a px number >= 0, using the default');
      return fallback;
    }
    const text = value.trim();
    if (CSS_LENGTH.test(text)) {
      return text;
    }
    warnInvalidInput(component, name, value, 'expected a CSS length, using the default');
    return fallback;
  };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** ISO date `YYYY-MM-DD`, a `Date` reads as its local calendar day; anything else warns and reads as `undefined` */
export function isoDateInput(
  component: string,
  name: string,
): (value: string | Date | null | undefined) => string | undefined {
  return (value) => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        warnInvalidInput(component, name, value, 'invalid Date, ignoring it');
        return undefined;
      }
      const month = String(value.getMonth() + 1).padStart(2, '0');
      const day = String(value.getDate()).padStart(2, '0');
      return `${value.getFullYear()}-${month}-${day}`;
    }
    if (typeof value === 'string' && ISO_DATE.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      const probe = new Date(year, month - 1, day);
      if (
        probe.getFullYear() === year &&
        probe.getMonth() === month - 1 &&
        probe.getDate() === day
      ) {
        return value;
      }
    }
    warnInvalidInput(component, name, value, 'expected an ISO date (YYYY-MM-DD), ignoring it');
    return undefined;
  };
}
