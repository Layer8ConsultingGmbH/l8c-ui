export interface SelectOption {
  value: string;
  label: string;
  /** Muted text after the label in the list, for example an e-mail address */
  hint?: string;
  /** Shown faint in the list and cannot be picked; the keys skip it */
  disabled?: boolean;
}
