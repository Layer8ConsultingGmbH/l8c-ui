export interface SelectOption {
  value: string;
  label: string;
  /** Shown faint in the list and cannot be picked; the keys skip it */
  disabled?: boolean;
}
