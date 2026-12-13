# Changelog

All notable changes to `@l8c/ui` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `l8c-table` groups rows (Layer8 Design System v0.5.34 DataTable): with the new `groupBy` input, the key of the group column, neighbouring rows with the same value share one cell in that column. It spans their rows with its content in the middle, each group is a `tbody` of its own, and the group cell is a `th scope="rowgroup"`. `groupValue` sets the value to compare when it is not the cell value. Solid lines between groups and dashed lines between the rows of a group, both like the line below the header and the outer border in `--border-grid` (fallback `--border-strong`); hover marks the whole group with `--text-hover` and a 3px bar in `--primary` at its left edge, and `striped` alternates per group. Sorting by another column dissolves the groups, so every row shows its group value again; sorting by the group column, or no sorting, brings them back. Without `groupBy` the table renders as before.
- `l8c-table`: a template `#groupActions` adds one action per group (context: the rows of the group and their `value`), in a cell at the end of the row that spans the group's rows, its content centred. A last column of type `action` and the group action share one header cell, without a line between them. With the groups dissolved, the group action stays once per group, in its first row the table shows. `groupActionsWidth` (px number or CSS length) fixes the width of its column; without it the column is as narrow as its content. Exports `TableGroupActionsContext`.
- `l8c-table`: new `columnLines` input (default off, Layer8 Design System v0.5.34 DataTable): a 1px line in `--border-grid` between all columns, in the header and the rows, also next to a merged group cell, and none between the row actions and the group action. With it all lines of the table are single 1px lines in `--border-grid`, the lines between the rows, the line below the header and the outer border too. Without it the cell borders stay as before.
- `l8c-table`: new `stickyHeader` input (default off, Layer8 Design System v0.5.34 DataTable): the header row with its filter inputs stays at the top of the page's scroll area, on its opaque `--surface` with `z-index: 2`, below the menus, dropdown panels, the notification panel, dialogs and toasts of the library. `stickyTop` (px number or CSS length, default `0`) sets its distance from the top of the scroll area; a scroll area with padding on top passes the negative padding, for example `calc(-1 * var(--space-lg))`. No wrapper of the table is a scroll container then: `overflow: clip` instead of `hidden` keeps the border and the rounded corners. A table wider than its container keeps its header stuck too: its bordered box grows past the right edge of the container and the page's scroll area scrolls sideways to every column; the `l8c-table` element is a block then. Without `stickyHeader` a wider table scrolls sideways inside its border as before.
- `l8c-table`: new `columnMenu` input (default off, Layer8 Design System v0.5.35 DataTable): a button *Columns* in the header field over the row actions or the group action, or in an empty last column without actions, opens a panel in which people show, hide and order the columns: a checkbox, a drag handle and Move up and Move down per column, and *Reset columns*. Every column with a title is in the panel, also one the app draws with a template (`cellType: 'action'`); an action column without a title holds the row actions, which stay out of the panel, in their place at the right and always shown, and with the menu only they share a header cell with the group action. The table keeps no column state of its own and writes nothing to the browser: it shows `columnState` (`{ order, hidden }`, column keys, `null` for the default) and reports every change with `columnStateChange`, after *Reset columns* with `null`; `[(columnState)]` binds both. Keys the table does not know are ignored, a new column appears at its default place. `TableColumn` gets `fixed` (always shown and in place, listed with a lock; the `groupBy` column is always fixed) and `defaultHidden` (hidden until the person shows it, only with the menu). Besides the fixed columns at least one column stays shown. Hiding a column clears its filter and the sorting by it and reports both. The panel is a non-modal dialog in the top layer: it takes the focus, Escape closes only the panel and puts the focus back on the button, the move buttons are named with the column, and screen readers hear the new place after a move. `columnMenuLabels` passes its texts in another language. Exports `TableColumnState` and `TableColumnMenuLabels`.
- `l8c-button`: new `raised` input (default off) from the Design System v0.5.32 Button: a soft shadow in the accent color under the button, `0 4px 14px` at 0.36 and `0 1px 3px` at 0.24 of `--primary-rgb`, for the one main action of a page or of a table section (`action="primary"`, `pill`, `raised`, with an icon). The shadow stays on hover and takes the place of the glow of `active`; keyboard focus on an icon-only button shows its focus ring together with it. A disabled button has no shadow.
- `l8c-toast-container`: new `position` input (`top-right`, `top-center`; default `top-right`, as before) from the Design System v0.5.32 ToastContainer. `top-center` centres the container below the top navigation and stacks the toasts in the middle, so a message appears in the upper third in the middle of the screen. Centred toasts are as wide as at the top right: up to 420px, on a narrow screen the viewport less `--spacing-lg` on each side. Exports `ToastPosition`.
- `l8c-table` edits a row in place (Layer8 Design System v0.5.36 DataTable), off by default. `canEditRow` (`true` or a function of the row) puts Edit (`pencil`) as the first row action in a 28px slot, in the last action column (with the column menu only one without a title) or, without one, in a 36px column of its own; with `groupBy`, `canAddRow` (`true` or a function of the rows and the value) puts a plus next to the group action. Both only report: `editRowRequested` and `addRowRequested`, with `dialog: true` when the columns do not fit the width the table has (with `stickyHeader` the width of its container, which the table then reaches past) or that width is narrower than `editMinWidth`. `editDialogChange` reports that `dialog` before anyone clicks (Layer8 Design System v0.5.37 DataTable): once the table has measured its width and then on every change, only with editing on. The app keeps the row in editing with the values typed so far and passes it as `editRow`; an id not in `data` is a new row at the end of its group, which the group cell and the group action span. An `ng-template l8cTableEdit="<column key>"` gives the field of a column (context: the row and `isNew`); the other cells show the values typed so far, a column the app draws with a template and a title through its cell template. The X takes the place of the pencil and hides the row actions of that row; Confirm (in `confirmColumn`, else the last column shown, never the row actions) and Enter in a field emit `editConfirmed`, the X and Escape `editDiscarded`. `editMessage` (`{ tone: 'error' | 'warning', text }`) shows a line under the row across the columns, announced with its tone; an error turns Confirm off, and so does a new row that still equals its start values, the values of the first `editRow` with its id, which the app sets; passed again with a new id, a new row takes new start values and keeps its fields and the focus. Starting another row while the row has changes asks "Discard changes?" first; a row the app starts itself, for example from a field in a cell template, goes through `startEditing(start, keep?)`, which emits `editDiscarded` for the row in editing and runs `start` by the same rule, and `keep` after *Keep editing*. The focus goes to the first field when Edit or the plus starts editing and back to the pencil or the plus when it ends. With editing on, the columns have fixed widths (`table-layout: fixed`, at least 80px for a column without a width), so no column changes its width while a row is edited. `rowName` and `editLabels` set the texts. Without `canEditRow` and `canAddRow` the table renders as before. Exports `L8cTableEditDirective`, `TableEditContext`, `TableEditLabels`, `TableEditMessage`, `TableEditRowRequest` and `TableAddRowRequest`.
- `l8c-input`, `l8c-select`, `l8c-number-input` and `l8c-time-picker` are compact in a row that `l8c-table` edits, and in a table with `compact` also in the cell templates and the group action of every row: 32px high with 14px text. Everywhere else they keep their size.

### Fixed

- `l8c-time-picker` and `l8c-duration-input` take digits typed over a value (Layer8 Design System v0.5.36 TimePicker and DurationInput). A segment now selects its text when it gets the focus, by a click, Tab, `:` or the jump from the segment before, so the digits typed replace it: a click into the hours of 09:00 and 1, 0, 3, 0 give 10:30. Before, the caret sat behind the full segment and its length limit dropped every further digit. A second click puts the caret into the segment, and a digit typed into a full segment then starts it anew.

## [2.1.0] - 2026-12-11

### Added

- `l8c-navigation-bar`: new `navigationBarType` input (`item`, `action`; no default). `item` renders the numbered navigation, `action` the back link, the done button and the projected `[navActions]` content. Without it, or with another value, the bar shows a red error row "l8c-navigation-bar: set navigationBarType to item or action" instead of a navigation, so a missing type is seen at once; another value also warns in the console. Exports `NavigationBarType`.
- `l8c-navigation-bar`: once not all numbers fit, the item row shows a first and a last button (`chevrons-left`, `chevrons-right`) outside previous and next. They go to the first and the last position the row offers, so with completed positions hidden to the first and last open one, and are disabled while that position is active. New inputs `firstLabel` and `lastLabel` (defaults `First`, `Last`) name them and give their tooltip.
- `l8c-navigation-bar`: hooks to stack two sticky bars as one block. `docked` squares the top corners and hides the top border, `hasDockedBar` squares the bottom corners and hides the bottom border, and `--navigation-bar-top` (default `0`) sets the sticky offset, for example the height of a bar above. The page sets them; the bar does not detect when it is stuck.
- `l8c-navigation-bar`: new inputs `previousLabel` and `nextLabel` (defaults `Previous`, `Next`) name the previous and next buttons and give their tooltip; before, they had no accessible name.
- `l8c-navigation-bar`: new input `problemPositions` marks 1-based positions with a problem, for example after a failed save: number and border in `--error`, also on a completed position; hover and the active look still win. The accessible name of such a button ends in the text of the new input `problemItemAriaLabel` (default `Problem`), for example "Question 3, Problem".

### Changed

- **Breaking:** `l8c-navigation-bar` renders one row, picked by `navigationBarType`, which every bar must now set; the back link and done button no longer show above the numbers. A page that shows both uses two bars and sets `navigationBarType="action"` on the one with `backLabel`, `doneLabel` and the `[navActions]` content and `navigationBarType="item"` on the other. The rows are named `.action-navigator` and `.item-navigator` instead of `.navigation-topbar` and `.navigation-row`.
- `l8c-navigation-bar`: `totalItems` is optional (default `0`), so a bar of type `action` needs none.
- `l8c-navigation-bar` takes the small look of the Design System NavigationBar (v0.5.29, `size="small"`) and drops the old one: padding 6px 10px, no shadow, 28px items on `--surface` with a 1px border, `--radius-sm` and `--font-size-sm`. The item row is centered: label, previous, numbers, next, then behind a divider "active / total", the jump label, a 52px jump field and the visibility toggle. Previous, next and the toggle are frameless icon buttons, the label, count and jump label are `--font-size-xs`. The back link is a ghost `mini` button, the done button a primary `mini` button; pass `mini` buttons as `[navActions]` too.
- `l8c-navigation-bar`: the projected `[navActions]` content and the done button wrap onto a second line, right-aligned, when the row is too narrow; before, they ran out of the bar.
- `l8c-navigation-bar` of type `item` fits itself to its width: it first shows fewer numbers (down to three), then hides the jump label, then the count, then the label. `maxVisibleItems` is now the upper limit for a wide bar; the jump label stays the accessible name of the jump field when it is hidden. An app no longer needs to measure the bar and feed it `maxVisibleItems`, `showCount`, `label` and `jumpLabel`.
- `l8c-navigation-bar`: info positions take no number. With info at positions 1 and 3 the buttons read info, 1, info, 2, 3 instead of info, 2, info, 4, 5; the info buttons are named "Info 1", "Info 2". The count reads "active / total" of the numbered positions, an active info position shows the number after it, and the jump field takes that number. `activeItem`, `completedPositions` and `itemSelected` still use positions.

### Fixed

- `l8c-navigation-bar`: when the window of numbers shifts, the highlight moves at once. Before, every number button faded all its colors over 0.2s, so the button that handed the highlight over briefly looked like the active one. Only hovering fades in now.
- Releases can be verified: the GitHub release of a version carries the tarball the publish workflow built and a file with its checksums, and a daily workflow compares the version on npm with them and checks its provenance. `SECURITY.md` has the commands to check an installed version.
- `l8c-number-input` can stay empty (Design System v0.5.33 NumberInput): with the new `allowEmpty` input (default off) a form value `null` shows no number but the new `placeholder` (default empty, drawn like the placeholder of `l8c-input`), and the field has no `aria-valuenow`. An `allowEmpty` field has the fill of `l8c-input` (`--surface`, `--surface-2` when disabled), so its placeholder has the same contrast as in `l8c-input`. Clearing the field, or leaving no number in it such as a lone minus, sets the form value to `null`; `valueChange` is not emitted then and keeps its type `number`. The stepper and ArrowUp/ArrowDown start an empty field from `min`, or from 0 without `min`, and keep the result within `min` and `max`: with `min` 0 and `step` 5, up gives 5 and down 0. The `value` signal of the component is `null` while the field is empty. Without `allowEmpty` nothing changes: a form value `null` shows 0 and clearing the field gives 0.
- `l8c-number-input`: new `label` input, set above the field like the label of `l8c-input` and `l8c-time-picker` (`--font-size-sm`, semibold) and tied to the field, so a screen reader names the field by it. Without `label` no label element is rendered.

### Changed

- `l8c-number-input` is 36px high like `l8c-date-picker` and `l8c-time-picker` (was 44px), so it lines up with the other fields in a row. The value keeps 12px space left and right and stays centred; the hint stays 12px below the field.

## [2.0.0] - 2026-12-10

### Upgrading from 1.5.0

- Imports from `@l8c/ui` work as before; nothing was removed or renamed there. Imports from a group entry point (`@l8c/ui/core`, `@l8c/ui/pickers`, `@l8c/ui/table`, …) have to change to `@l8c/ui` or to the entry point of the component, see "Changed".
- `@angular/forms` and `@angular/platform-browser` are peer dependencies now; an application needs both installed.
- `l8c-timeline` sorts its rows by name. Pass `sortable="false"` to keep the given order.

### Added

- `l8c-timeline`: the rows are sorted by name, A to Z by default (`Intl.Collator` of `lang`: case and accents aside, numbers by value), with a switch in the corner of the lowest header row that turns the order to Z to A and back (Design System v0.5.28 Timeline). Rows with the new `pinned` flag of `TimelineRow` (for example the own row) stay first in their given order. `[(sort)]` (`asc`, `desc`) sets and follows the order, `sortable="false"` keeps the given order and hides the switch; texts `sortLabel` ("Sort names", read with the current order), `sortAscLabel` ("A–Z") and `sortDescLabel` ("Z–A"). The switch is a button and the first tab stop. Exports `TimelineSort`. Rows used to show in the given order: pass `sortable="false"` to keep that.
- `l8c-timeline`: thin column lines in `--border-strong`, one at the start of every day, week or month of the level, from the top of the lowest header row through all rows, behind the hatching, the bars and the today line; in that header row they take the place of the cell borders. A month that starts inside a week carries its line on through the week row. `GrayText` in forced colors.
- `l8c-dialog` and `l8c-confirm-dialog`: new `closeOnBackdrop` input (default off). With it a click on the backdrop closes the dialog; the press has to start and end on the backdrop. `l8c-confirm-dialog` reports it like Escape: `cancelled` in confirm mode, `closed` in info mode. Escape closes as before, with dialogs on top of each other the top one only.
- `l8c-notification-center` in `@l8c/ui/notifications/notification-center` (Design System v0.5.29 NotificationCenter): the bell of the top bar with the unread count on an `l8c-notification-badge` and a panel under it. The bell is as high as the `l8c-account-menu` toggle next to it and as wide, so it stays round (`calc(22px + 0.6rem + 2px)`, 33.6px at a 16px root). Inputs `items`, `unreadCount` (unset: the unread entries of `items`), `max` (99), `[(open)]`, `loading`, `settingsButton` and `showAllButton` (both on), `lang`, `panelWidth` (400) and the texts `label`, `unreadCountLabel`, `markAllReadLabel`, `settingsLabel`, `showAllLabel`, `emptyLabel`, `unreadLabel` and `loadingLabel`; outputs `itemSelected`, `markAllRead`, `settings` and `showAll`. The panel is a `dialog` named by its title and takes the focus when it opens. A pick, the gear and the footer close it; Escape closes it and returns the focus to the bell, a click outside or Tab out of it closes it too.
- `l8c-notification-list` in `@l8c/ui/notifications/notification-list` (Design System NotificationList): notifications with an icon chip in their tone, text, date and time, and for unread ones semibold text, a wash, a dot and a hidden "Unread:" prefix. `selectable` makes every row a button that emits `itemSelected`; `lang`, `emptyLabel`, `unreadLabel`. Exports `NotificationItem`, `NotificationTone`, `NotificationListLang` and `formatNotificationDate`.
- `l8c-notification-settings` in `@l8c/ui/notifications/notification-settings` (Design System NotificationSettings): one row per event, one `l8c-switch` per channel, grouped by `group`, with an optional `tag` and `description`. Inputs `events`, `channels` (default "In app"), `value`, `disabled`, `eventLabel`, `caption`; output `settingChange` (`event`, `channel`, `on`). Exports `NotificationSettingsEvent`, `NotificationSettingsChannel`, `NotificationSettingsValue` and `NotificationSettingChange`.
- `l8c-switch` in `@l8c/ui/forms/switch` (Design System Switch): an on and off control for a setting that applies at once, a checkbox with `role="switch"`. `[(checked)]`, a projected label, `labelPosition` (`end`, `start`), `disabled` and `ariaLabel`; forced colors and reduced motion. Exports `SwitchLabelPosition`.
- The package ships `THIRD_PARTY_NOTICES.md` and the license text of [Lucide](https://lucide.dev) in `licenses/`; the icons of `l8c-icon` come from Lucide.

### Changed

- **Breaking:** one entry point per component, in folders by purpose: `actions`, `forms`, `feedback`, `notifications`, `navigation`, `data`, `display` and `brand`, for example `@l8c/ui/actions/button`, `@l8c/ui/forms/date-picker` or `@l8c/ui/data/table`. The group entry points `@l8c/ui/core`, `@l8c/ui/navigation`, `@l8c/ui/pickers`, `@l8c/ui/table`, `@l8c/ui/file-input`, `@l8c/ui/brand` and `@l8c/ui/timeline` are gone; import from `@l8c/ui`, which exports everything as before, or from the entry point of the component (the README lists them). An application bundler no longer puts a whole group into the initial chunks when the shell uses one component of it. Measured in the production build of l8c-survey: the initial chunks went from 609 kB to 578 kB, the navigation bar, number input, status, radio, checkbox and spinner moved into lazy chunks.
- `@angular/forms` and `@angular/platform-browser` are named as peer dependencies; the library imported them before without saying so.
- `l8c-timeline`: the cells of the week and day rows are `aria-hidden` instead of the whole rows, so the sort switch in their corner stays readable.

### Fixed

- `l8c-product-switcher`: a long product name ends in an ellipsis when the button is too narrow, for example in a side navigation; before, it pushed the chevron out of the button. The full name stays in the menu and in the accessible name of the button.
- `l8cTooltip`: a text without spaces, for example a long name, wraps inside the tooltip; before, it ran out of the 260px box.

## [1.5.0] - 2026-12-08

### Added

- `l8c-timeline` in `@l8c/ui/timeline`, a new entry point that `@l8c/ui` re-exports (Design System v0.5.28 Timeline): the availability of a team over a period, one row per person. `rows` (`id`, `name`, `suffix` such as "(you)", `entries` with `from`, `to`, `state` `absent` or `requested`, `startsAtNoon`, `endsAtNoon`); every day has two half columns, absent beats requested beats present on the same half-day, entries of one state in a row form one bar, and an absence or a request continues across weekends and closed days when it goes on after them, also at the start and the end of the period (closed days outside the period count when they are in `closedDays`). `showPresent` (default on) draws present on every working half-day without an entry. `from` and `to` (ISO dates, default the month of `today`, at most 366 days), `level` (default `days`: month, ISO week and day rows; `weeks`: month and week rows; `months`: year and month rows), `today` (default the local current date, read once; a 2px `--primary` line, its weekday and date in bold `--eyebrow-color` with `--primary` as fallback), `closedDays` (`date`, `label`) besides Saturday and Sunday, `showLegend` (present only while `showPresent` is on), `lang` (default `en`, `de`) and every text as an input (`weekShortLabel="KW"` for German; longer week labels need more room before they show). Rows that are not objects and `entries` that are not an array are ignored with a warning. The days share the width of the component with at least 26, 8 or 2px a day; a longer period scrolls sideways under the sticky names; weekends and closed days are hatched while a day is at least 6px wide. The component is a `group` named by `ariaLabel`; absent and requested bars are focusable images named by their text, which `l8cTooltip` also shows ("Ada: Absent, Mon 14 Dec 2026 (from noon) to Fri 18 Dec 2026"), and a bar that gets keyboard focus scrolls into view next to the names; present bars, hatching, the today line, the legend swatches and the week and day rows are `aria-hidden`. A grid that scrolls sideways without an absent or requested bar is a focusable `region`. In forced colors the states keep apart in system colors (absent `Highlight`, requested striped, present outlined, today a `Highlight` line). Exports `L8cTimelineComponent`, `TimelineLevel`, `TimelineState`, `TimelineEntry`, `TimelineRow` and `TimelineClosedDay`.
- Availability tokens (Design System v0.5.28), read by `l8c-timeline`: `--availability-present-bg` and `--availability-present-border` (present), `--availability-absent`, `--on-availability-absent` and `--availability-absent-border` (absent), `--availability-requested-stripe`, `--availability-requested-bg` and `--availability-requested-border` (requested, stripes at 135deg) and `--availability-off-stripe` (hatching at 45deg on `--surface-2` for weekends and closed days). All tokens have fallbacks with the dark values.

### Fixed

- `l8cTooltip`: a tooltip whose text equals the element's `aria-label` no longer adds itself as a description (`aria-describedby`), so screen readers do not read the same text twice. A description the element has of its own stays as it is.
- `l8cTooltip`: the tooltip hides when a scroll container around the element scrolls, for example a table or a grid that scrolls sideways. Before, it stayed in place and pointed past the element. This applies to every element with `l8cTooltip`.
- `l8c-button`: an `l8c-icon` placed in the button text now sits on the centre line of the text, as with the `icon` input; before, it sat about 1 to 2px lower. The projected content is laid out like the children of the Design System Button: a row of centred items 0.5rem apart, at least one text line high.
  - A button with an icon in its text gets about 4px wider (the gap replaces the space), so a wrapping row of such buttons can break one button earlier at some widths, and is as high as a text-only button. If the button text may wrap (`white-space: normal`), the icon stands beside the whole text block instead of in its first line.
  - A button that holds only a projected `l8c-icon` is as high as a text-only button, or as high as the icon plus the padding if the icon is taller than the text line, with the icon on its centre line; before, the low icon could make it up to about 2.5px higher.
  - An inline-block icon that sits on the text baseline, such as a 24px `mat-icon`, no longer has the text descent below it: a button with such an icon, alone or next to text, gets about 3.5 to 5px lower, and the icon moves about 2px down onto the centre line.
  - Every projected element becomes a vertically centred item of that row, so text mixed with other inline elements gets the same gap between its pieces, a piece in another font size (a `small` hint, a counter badge) is centred instead of sharing the baseline of the text, and block elements such as a title and a subtitle `div` sit side by side instead of one above the other. A text-only label and a `br` line break are unchanged; to keep several elements laid out as before, wrap them in one element.
  - In a row with `align-items: baseline`, a button whose content starts with an `l8c-icon` now takes its baseline from the bottom of that icon, as a button with the `icon` input already does: its text sits up to about 3.5px above or below the text beside it, and a button holding only an icon sits higher (about 8px with a 24px icon).

## [1.4.0] - 2026-12-07

### Added

- `l8c-date-picker`: public `open()` and `close()`. `open()` opens the calendar from code as a click on the field does, on the current value (or today) with the keyboard focus in the day grid; it does nothing while the picker is disabled or already open. `close()` closes it without moving the focus. Use it, for example, to start a form with the date.
- `l8c-year-month-picker` in `@l8c/ui/pickers` (Design System v0.5.26 YearMonthPicker): picks a year (`kind="year"`, value `2026`) or a month (`kind="month"`, value `"2026-12"`) with one click, made for the header of a card next to its title. A framed value in body size with arrows on both sides that step one year or month; the panel is the month and year view of `l8c-date-picker` (block of twelve years, months of a year with the years behind its title) with “This year” / “This month” in the footer. `min`, `max`, `lang` (`en`, `de`), `stepper`, all texts as inputs, keyboard and screen-reader use as in the grids of the date picker, `[(value)]` and form control, `open()` and `close()`. Exports `L8cYearMonthPickerComponent`, `YearMonthValue` and `YearMonthPickerKind`.
- `l8c-radio-group` in `@l8c/ui/core` (Design System v0.5.26 RadioGroup): a required choice between a few options as one form field, with `label`, `required` marker, `hint` and `error` like `l8c-input` and `l8c-select`; `options` in the option model of `l8c-select` plus `disabled` per option; `layout` (`horizontal`, `vertical`), `appearance` (`plain`, `row`), `disabled`. Built on `l8c-radio`; `role="radiogroup"` named by the label, `aria-required`, `aria-invalid`, the message as description; arrow keys move the choice and skip disabled options; a focus ring marks the focused option. Works with `[(value)]` and as a form control (touched when the focus leaves the group). Exports `L8cRadioGroupComponent`, `RadioGroupOption` and `RadioGroupLayout`.
- `l8c-tabs` in `@l8c/ui/navigation` (Design System v0.5.26 Tabs): section tabs that switch between views of one page, for example Personal overview and Team overview. The tabs sit on a rail (`--border`), the active one has a 3px `--primary` underline; hover (`--text-hover` wash) and keyboard focus (2px ring inside the edge) enclose the label and the underline, which `l8c-button action="tab"` did not (its hover outline lay on the text). `size` (`large`, `medium`), `icon` and `count` per tab, disabled tabs; the projected content becomes the tab panel; the row scrolls sideways on narrow screens and keeps the active tab in view. `role="tablist"`, `tab` and `tabpanel`; arrow keys, Home and End move between the tabs (automatic activation). Works with `[(active)]`. Exports `L8cTabsComponent`, `TabItem` and `TabsSize`.
- `l8c-notification-badge` in `@l8c/ui/core` (Design System v0.5.27 NotificationBadge): an unread count or a bare dot pinned to the top right corner of the projected element, for example an icon-only `l8c-button` with the `bell` icon. `count` (hidden at 0), `max` (default 99, higher counts read `99+`), `tone` (`error` by default, `primary`, `success`, `warning`), `dot`, `show` (forces the badge on or off). A 2px ring in `--surface-2` sets it off the icon. The badge is `aria-hidden` and takes no pointer events; the wrapped control names the count in its label. Exports `L8cNotificationBadgeComponent` and `NotificationBadgeTone`.
- `l8c-card`: header content next to the title and header actions (Design System v0.5.26 Card `titleAddon` and `headerActions`). Content with `slot="title-addon"` sits next to the title, left-aligned, and wraps below it on narrow cards (for example a year or month picker); content with `slot="header-actions"` sits on the right of the header, before the collapse button. The header shows as soon as one of them is there, also without a title.
- `l8c-card`: new `eyebrow` input, a short label in capitals above the title (`--eyebrow-color`, `--font-size-xs`, 600, letter spacing 0.08em), and new `surface` input: `glass` (default `solid`) is a milky, translucent pane for cards over a hero, a brand band, an image or a gradient — `--glass-bg`, `--glass-border`, `backdrop-filter: blur(var(--glass-blur))` and `--glass-shadow` in place of the `none` and `low` shadows (Design System v0.5.26 Card `eyebrow` and `surface="glass"`). All tokens have fallbacks with the dark values.
- `l8c-button`: new `pill` input, fully rounded ends (`--radius-pill`); an icon-only button becomes round. For header actions such as theme, search, language and sign in: `size="mini" pill` (Design System v0.5.26 Button and IconButton `pill`).
- `l8c-select`: new `resetAfterSelect` input for "Add …" pickers: after a selection `(valueChange)` and the form get the chosen value, then the form gets `""` and the placeholder shows again. Needs a `placeholder`.
- `l8c-side-nav`: optional `href` on `SideNavItem` and `SideNavSubItem` (Design System v0.5.27 SideNav).
  - An entry with `href` renders as a link, so Ctrl or Cmd click, the middle button and "Open in new tab" work.
  - A plain click still only emits `itemSelected` and keeps the browser from loading the page.
  - The flyout of the collapsed rail renders such entries as links too. Entries without `href` stay buttons.
- `l8c-side-nav`: new `groupsStorageKey` input. The localStorage key under which the open groups are remembered; default `l8c-side-nav-open-groups`, `null` remembers nothing.

### Changed

- `l8c-card`: with `padding="none"` the header keeps its padding (`1.25rem`, without padding at the bottom), so a table fills the card below a padded title; before, the title touched the card edge. The title uses `--font-size-card-title` (fallback `--font-size-lg`, as before) and the display font `--font-display` (fallback: the font of the card).
- **Form fields take their font sizes from the type scale** (Design System v0.5.26): labels use `--font-size-sm`, values `--font-size-base`, hints and errors `--font-size-xs`, in `l8c-input`, `l8c-select`, `l8c-search-field`, `l8c-date-picker`, `l8c-time-picker`, `l8c-duration-input`, `l8c-number-input`, `l8c-color-input` and `l8c-copy-field`. Visible in apps that define the tokens: the values of input and select were a fixed `1rem` and now follow `--font-size-base` (for example 14px instead of 16px in a 1400px window), so card titles stand out from the fields; the values of the pickers, the duration, number and color inputs and the copy field move from `--font-size-sm` up to the same size; the copy field's label moves from `--font-size-base` down to the label size. Without the tokens the fallbacks keep the previous sizes of input and select (`0.875rem` labels, `1rem` values).
- `l8c-date-picker`, `l8c-time-picker`: the panel is as wide as the field instead of a fixed width, so it no longer reaches past the field's right edge. The calendar takes 236px to 284px, the time list 96px to 120px; only a field narrower than that keeps a wider panel, so the days and times stay readable.
- `l8c-select`: **the select keeps the chosen value when it has a `placeholder`.** Before, every select with a placeholder jumped back to it right after a selection and set its form control to `""`, so a select with a placeholder could not hold a value in a form. The placeholder now shows only while nothing is chosen. Selects that rely on the old behavior (add an item, then show the placeholder again) set `resetAfterSelect`.
- `l8c-side-nav`: **a click on a group no longer selects its first sub-item** (Design System v0.5.27 SideNav). An item with `children` is a group.
  - Its row only opens and closes the sub-items, with a chevron on the right that turns down while the group is open, and emits no `itemSelected`.
  - Several groups can be open at once. The group of the `active` entry opens whenever `active` changes, and the open groups are remembered in localStorage (`groupsStorageKey`).
  - Before, the sub-items showed only while their group held the active entry.
  - Sub-items now stand beside a guide line under the group icon; the active one marks its piece of the line. A closed group keeps them in the DOM, hidden and `inert`.
  - On the expanded rail, a group that holds the active entry shows a primary icon and a semibold label instead of a second box.
  - `aria-current="page"` now marks only the active entry, no longer its group. The group button has `aria-expanded` and `aria-controls`.
  - On the collapsed rail, a small chevron on the icon marks a group; the flyout is unchanged.
  - The entries are a list (`ul`) inside the `nav`.
  - End-to-end tests that click a group and then a sub-item should click the group only while it is closed (`aria-expanded="false"`); on a page inside the group it is already open.

### Fixed

- `l8c-card`, `l8c-dialog`: a static `title="…"` no longer shows the browser's tooltip over the whole card or dialog. Angular also set the text as the HTML attribute `title` on the host element, so the browser showed it next to the pointer over every field inside; the components now remove the attribute, the input still renders the title.
- README: the row of `l8c-brand-editor` stood below the date section instead of in the component table.
- README: the usage example imports `L8cButtonComponent`; it named a `ButtonComponent` that the library does not export.
- CHANGELOG 1.2.0: two characters that were stored with the wrong encoding (`07 Mär 2026`, `D · H · M · S`).

## [1.3.0] - 2026-11-16

### Added

- Secondary entry points: the library is built into one file per entry point instead of a single file: `@l8c/ui/core`, `@l8c/ui/navigation`, `@l8c/ui/pickers`, `@l8c/ui/table`, `@l8c/ui/file-input` and `@l8c/ui/brand` (plus `@l8c/ui/internal` for shared helpers, not public API). `@l8c/ui` re-exports all of them, so existing imports keep working and no import path has to change. An application bundler can now put components that only a lazy route uses into the chunk of that route. Measured in the production build of l8c-survey: the library share of the initial chunks went from 311 kB (1.2.0) to 163 kB, 145 kB moved into lazy chunks; the same result with imports from `@l8c/ui` and from the entry points. The README lists the exports of each entry point.
- `isIconName` is exported next to `IconName`.

- `l8c-confirm-dialog`: new `mode` input (Design System v0.5.4 ConfirmDialog). `confirm` (default, unchanged) shows the cancel and the confirm button; `info` shows a single button for messages that need no decision, labelled by the new `closeLabel` input (default "Close"), and emits the new `closed` output instead of `confirmed` or `cancelled`.

### Changed

- `l8c-button`: every button shows a focus ring on keyboard focus (2px `primary` outline with 2px offset, the Design System focus ring); before, only icon-only buttons did, and a button reached with Tab looked like any other.
- `l8c-dialog`: `closed` is now also emitted when the browser closes the dialog (Escape), once per closing; before, only `close()` and the header button emitted it. Apps that reset state on `closed` now also do so on Escape.
- `l8c-confirm-dialog`: Escape counts as dismissing and emits `cancelled` (confirm mode) or `closed` (info mode); before, it closed the dialog without an event.
- `l8c-confirm-dialog`: a long message scrolls inside the dialog while the buttons stay visible below it; before, the buttons scrolled away with the message.

## [1.2.0] - 2026-11-12

Everything the story "Next version of @l8c/ui: new components, icons and fixes" needs, so the apps can drop their local workarounds (Design System v0.5.1).

### Added

- `l8c-toast`, `l8c-toast-container` and `L8cToastService` (Design System v0.5.1 Toast, ported from l8c-survey): info, success and error toasts top right below the top navigation; info and success close after `DEFAULT_TOAST_DURATION` (2600 ms, changeable via `setDuration()` or per call), error toasts stay until dismissed and are the only ones with a dismiss button (`dismissLabel` on the container). `role="status"` / `role="alert"`, clicks pass through to the page, no motion with `prefers-reduced-motion`.
- `l8cTooltip` directive (Design System v0.5.1 Tooltip): hover and focus hint instead of native `title`, `tooltipPlacement`, `tooltipDelay`, rendered into `<body>` with a fixed position, `aria-describedby` while shown, hides on leave, blur and Escape.
- `l8c-file-input` (Design System v0.5.1 FileInput): drop zone with file list or a plain button that opens the file dialog; `filesChange` with `File[]`, `accept`, `multiple`, `buttonAction`, `buttonIcon`, translated texts as inputs. The brand editor's logo buttons use it.
- `l8c-copy-field` (Design System v0.5.1 CopyField, ported from l8c-survey): read-only value with a copy button, check mark and live-region announcement for 2 s after copying, `copiedValue` output.
- `l8c-status` (Design System v0.5.1 StatusBadge, ported from l8c-survey `app-status-badge`): workflow statuses on the `--status-*` tokens with `--status-border`, other known statuses on the pill tones, `tone` override, `data-status` / `data-tone` attributes; all tokens with fallbacks.
- `l8c-date-picker` (Design System v0.5.1 DatePicker): calendar popover instead of the native `type="date"`, ISO value, platform notation `07 Mar 2026` / `07 Mär 2026` via `lang`, `min` / `max`, keyboard navigation, Today and Clear in the footer, translated labels as inputs; `ControlValueAccessor` and `[(value)]`. With `formatDate`, `parseIsoDate`, `toIsoDate` and the `l8cFormatDate` pipe.
- `l8c-time-picker` (Design System v0.5.1 TimePicker): `HH:MM` as two typed segments plus a list of times every `step` minutes; lines up with the date picker.
- `l8c-duration-input` (Design System v0.5.1 DurationInput, ported from l8c-survey): D · H · M · S segments, `DD:HH:MM:SS`, legacy `HH:MM:SS` read, read-only rendering, `legacyHint` for stored values that are no duration. With `parseDuration`, `formatDuration`, `durationToSegments`, `durationFromSegments`.
- `l8c-color-input` (Design System v0.5.1 ColorInput): a swatch on a checkerboard that opens the system color picker plus a text field for any CSS color; `invalidMessage` while the browser cannot read the value; `ControlValueAccessor`.
- `l8c-brand-editor` (Design System v0.5.1 BrandEditor, ported from l8c-survey): configurations (select, new, activate, delete with confirmation), name and description, logos and favicon (200 KB, type check), 19 color tokens per theme via `l8c-color-input`, typography and design tokens. Host-controlled: `selected`, `created`, `saved`, `activated`, `deleted` and `preview` outputs; `labels` takes the Survey `brandEditor` translation object. With the brand model (`BrandConfig`, `BrandConfigItem`, token lists) and the helpers `applyBrand`, `readBrandDefaults`, `mergeBrandConfig`, `compactBrandConfig`, `hexToRgb`.
- `l8c-icon`: new icons from Design System v0.5.1: `upload`, `save`, `server`, `ban`, `map-pin` and `circle-question-mark` with its alias `circle-help` (the older Lucide name, used by the side-nav help link).

### Changed

- All components validate their inputs: numbers and booleans are coerced from strings (so bare attributes and `size="20"` work), numbers are clamped to a sensible range, literal unions, arrays, CSS lengths and ISO dates are checked, and invalid values fall back to the default with a `console.warn` in dev mode instead of breaking the component. The read types are unchanged, the write types now also accept `null`, `undefined` and numeric strings.
- `l8c-number-input`: the field is now a text input with the numeric or decimal on-screen keyboard (`inputmode`) and `role="spinbutton"` instead of `type="number"`, whose key filtering differs per browser (Firefox takes any text). The component filters keys and pastes itself: digits, one leading minus when `min` allows a negative value and, with `decimals` above 0, one `.` or `,` as separator. Everything else is dropped, so the typed text is always a number or empty. ArrowUp and ArrowDown still step.
- `l8c-date-picker` and `l8c-time-picker`: the calendar and the time list are `popover="manual"` elements placed in viewport coordinates below the field (or above it when there is more room), so a card or dialog with `overflow: hidden` around the field does not clip them. The panel follows scrolling and resizing while open. Browsers without the Popover API keep the fixed position without the top layer.
- `l8c-date-picker`: month and year views for quick navigation across years. The title of the day view opens the twelve months of the year, the title of the month view opens a block of twelve years; prev/next step by month, year or block depending on the view. In the day grid Shift+PageUp/PageDown move by a year; in the month and year grids the arrows move by one and by row, PageUp/PageDown by year or block, Enter picks, Escape steps back one view. Months and years with no selectable day are disabled. Label inputs: `chooseMonthLabel`, `chooseYearLabel`, `prevYearLabel`, `nextYearLabel`, `prevYearsLabel`, `nextYearsLabel`. The design system's DatePicker does not have these views yet and should be updated to match.
- Unit tests added for `l8c-toast`, `l8c-carousel-slide`, the icon registry, the date, duration and brand label helpers, and an `input validation` block in every component spec. `npm run test:coverage` writes a coverage report.
- `l8c-side-nav`: items and sub-items take an optional `helpLink` (e.g. the matching user guide chapter); a `circle-help` link next to the entry opens it in a new tab, named `<helpLabel>: <item label>` (new `helpLabel` input, default "Open user guide"). Shown on the expanded rail only. The `footerTemplate` now renders on the collapsed rail as well and gets the collapsed state as its implicit context (`let-collapsed`), so an app can show its footer entry as an icon there. **Breaking for footers that ignore the state:** they now also show on the collapsed rail.
- `l8c-pagination`: the page-size select uses a minimum height instead of a fixed 28px, so its value is not clipped on wide screens where the fluid font sizes grow.
- `l8c-button`: icon-only buttons show a visible focus ring on keyboard focus (`primary` border plus `shadow-focus`), as the Design System IconButton.
- `l8c-table`: the cell, value and status pills use the pill tokens (`neutral`, `info`, `success`, `warning`, `error` with `-bg` and `-border`) instead of literal colors; the literal values remain as fallbacks only.
- `l8c-dialog`: the width comes from the new `width` input (px number or CSS length) or the custom property `--dialog-width` on any ancestor (default 520px), never wider than the viewport; apps no longer need `::ng-deep` overrides. The open dialog is a flex column capped at 90vh in which only the content scrolls (no more fixed `calc(90vh - 120px)` content height), and `contentLayout="flex"` turns the content area into a non-scrolling flex column for content that pins its own footer. The content keeps an 8px inner gutter so focus rings and hover glows at its edge are no longer clipped.

### Fixed

- `l8c-icon`: `file-output` now uses the current Lucide path data (the previous glyph was a broken mix of two revisions).

### Security

- Resolved all 11 advisories reported by `npm audit` (2 critical, 6 high, 3 moderate) by updating the build and test toolchain: Angular packages `22.1.1`/`22.1.3` to `22.2.3`/`22.2.5`, `ng-packagr` to `^22.2.5`, and `vitest` and `@vitest/coverage-v8` to `^4.1.12`. This covers the `@angular/router` SSR denial-of-service issues, the `piscina` prototype-pollution RCE, the `vite`/`launch-editor` command-execution and path-disclosure issues, `@modelcontextprotocol/sdk` and `zod` (via `@angular/cli`), `@hono/node-server` and `@vitest/mocker`. The published peer dependency ranges are unchanged, so consumers are not affected.

## [1.1.0] - 2026-09-14

### Added

- `l8c-table`: text cells can render their value as a toned pill via the new `TableColumn.valueTone` callback (Design System Badge without status dot).
- `l8c-table`: `CellBadge` accepts an optional `tone` (defaults to `neutral`).
- `l8c-table`: status `scheduled` maps to the `primary` tone.
- `l8c-navigation-bar`: numbered items are shown as a window around the active item, limited by the new `maxVisibleItems` input (default `10`); hidden ranges are reachable via clickable `â€¦` buttons that page the window.
- `l8c-navigation-bar`: new `showCount` input (default `true`) renders `active / total` next to the numbers.
- `l8c-navigation-bar`: custom actions can be projected into the top row next to the done button via `<ng-content select="[navActions]">`.
- `l8c-icon`: new `grip-vertical` icon for drag-and-drop handles.

### Changed

- `l8c-table`: cell badges are now rendered after the cell value instead of before it, and all pills (`cell-badge`, `value-badge`, `status-badge`) share one `.badge` base style with semantic tones.
- `l8c-icon`: removed unused SVG asset files from `src/icon/assets`; icons are inlined in the component, so the available `IconName` values are unchanged.

## [1.0.2] - 2026-09-08

### Changed

- Project published as open source under the MIT license; added README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY and this changelog.
- npm package now ships LICENSE, a consumer-facing README and full package metadata (`license`, `homepage`, `bugs`, `keywords`).

## [1.0.1] - 2026-08-19

### Fixed

- Peer dependency ranges for `@angular/common` and `@angular/core` (`^22.0.0`).

## [1.0.0] - 2026-08-19 [DEPRECATED]

Deprecated on npm in favour of 1.0.1 because of incorrect peer dependency ranges.

### Added

- Initial public release with standalone components: button, card, input, number-input, checkbox, radio, select, dropdown, search-field, table, pagination, carousel, dialog, confirm-dialog, navigation-bar, side-nav, account-menu, product-switcher, icon and spinner.

[Unreleased]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.5.0...v2.0.0
[1.5.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/Layer8ConsultingGmbH/l8c-ui/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Layer8ConsultingGmbH/l8c-ui/releases/tag/v1.0.0
