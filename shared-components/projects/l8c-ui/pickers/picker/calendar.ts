/**
 * Shared by the calendar pickers (l8c-date-picker, l8c-year-month-picker):
 * the year block of the year view and the `lang` input.
 */
import { warnInvalidInput } from '@l8c/ui/internal';
import { PICKER_LANGS, PickerLang } from '../date-picker/date-format';

/** Years shown at once in the year view */
export const YEARS_PER_VIEW = 12;

/** First year of the block of twelve that holds `year`, e.g. 2016 for 2026 */
export function yearBlockStart(year: number): number {
  return Math.floor(year / YEARS_PER_VIEW) * YEARS_PER_VIEW;
}

/**
 * Transform of a picker's `lang` input: a supported language; a locale such as
 * "de-DE" is read by its language, unknown ones warn and read as English.
 */
export function pickerLangInput(
  selector: string,
): (value: PickerLang | string | null | undefined) => PickerLang {
  return (value) => {
    if (value === null || value === undefined || value === '') {
      return 'en';
    }
    if (typeof value !== 'string') {
      warnInvalidInput(selector, 'lang', value, 'expected a language code, using "en"');
      return 'en';
    }
    const language = value.trim().toLowerCase().split(/[-_]/)[0];
    if ((PICKER_LANGS as readonly string[]).includes(language)) {
      return language as PickerLang;
    }
    warnInvalidInput(
      selector,
      'lang',
      value,
      `expected one of ${PICKER_LANGS.map((l) => `"${l}"`).join(', ')}, using "en"`,
    );
    return 'en';
  };
}
