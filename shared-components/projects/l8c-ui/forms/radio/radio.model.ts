export const RADIO_APPEARANCES = ['plain', 'row'] as const;

export type RadioAppearance = (typeof RADIO_APPEARANCES)[number];
