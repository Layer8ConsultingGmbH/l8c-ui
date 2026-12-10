import { SelectOption } from '@l8c/ui/forms/select';

export const RADIO_GROUP_LAYOUTS = ['horizontal', 'vertical'] as const;

/** `horizontal`: options in a row that wraps on narrow screens; `vertical`: stacked */
export type RadioGroupLayout = (typeof RADIO_GROUP_LAYOUTS)[number];

/** The option model of `l8c-select`, plus `disabled` for a single option */
export interface RadioGroupOption extends SelectOption {
  disabled?: boolean;
}
