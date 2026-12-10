export const SWITCH_LABEL_POSITIONS = ['end', 'start'] as const;

/** Side of the projected label: after the track (`end`) or before it (`start`) */
export type SwitchLabelPosition = (typeof SWITCH_LABEL_POSITIONS)[number];
