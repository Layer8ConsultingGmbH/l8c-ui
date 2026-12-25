export const NOTICE_TONES = ['info', 'warning'] as const;

export type NoticeTone = (typeof NOTICE_TONES)[number];
