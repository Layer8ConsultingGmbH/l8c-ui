export interface SideNavItem {
  key: string;
  label: string;
  icon?: string;
  /** Page address: renders as a link, a plain click still only emits `itemSelected`; ignored on a group */
  href?: string;
  /** Help page, opened in a new tab by a help link next to the item; expanded rail only */
  helpLink?: string;
  /** Sub-items: the item becomes a group whose row only opens and closes them */
  children?: SideNavSubItem[];
}

export interface SideNavSubItem {
  key: string;
  label: string;
  /** Page address: renders as a link, a plain click still only emits `itemSelected` */
  href?: string;
  /** Help page, opened in a new tab by a help link next to the sub-item */
  helpLink?: string;
}
