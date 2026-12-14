export const NAVIGATION_BAR_TYPES = ['action', 'item'] as const;

export type NavigationBarType = (typeof NAVIGATION_BAR_TYPES)[number];
