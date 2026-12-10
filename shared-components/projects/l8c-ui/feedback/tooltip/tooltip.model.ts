export const TOOLTIP_PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const;

export type TooltipPlacement = (typeof TOOLTIP_PLACEMENTS)[number];
