export interface SideNavItem {
  key: string;
  label: string;
  icon?: string;
  /**
   * Optional page address. The item renders as a link, so Ctrl click and
   * "Open in new tab" work; a plain click still only emits `itemSelected`.
   * Ignored on an item with `children`: a group only opens and closes.
   */
  href?: string;
  /**
   * Optional help page (e.g. the matching user guide chapter), opened in a
   * new tab by a help link next to the item; expanded rail only
   */
  helpLink?: string;
  /** Sub-items: the item becomes a group whose row only opens and closes them */
  children?: SideNavSubItem[];
}

export interface SideNavSubItem {
  key: string;
  label: string;
  /** Optional page address: renders as a link, a plain click still only emits `itemSelected` */
  href?: string;
  /** Optional help page, opened in a new tab by a help link next to the sub-item */
  helpLink?: string;
}
