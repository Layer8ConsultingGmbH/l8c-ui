export const CONFIRM_DIALOG_MODES = ['confirm', 'info'] as const;

export type ConfirmDialogMode = (typeof CONFIRM_DIALOG_MODES)[number];
