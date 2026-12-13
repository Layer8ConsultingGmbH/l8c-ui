export type ToastTone = 'info' | 'success' | 'error';

export const TOAST_POSITIONS = ['top-right', 'top-center'] as const;

export type ToastPosition = (typeof TOAST_POSITIONS)[number];

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}
