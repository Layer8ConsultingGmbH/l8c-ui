# l8c-ui

A small, standalone Angular UI component library by [Layer8 Consulting](https://l8c.io). It powers our own products and is published to npm as [`@l8c/ui`](https://www.npmjs.com/package/@l8c/ui).

[![npm version](https://img.shields.io/npm/v/%40l8c%2Fui?logo=npm)](https://www.npmjs.com/package/@l8c/ui)
[![CI](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-run-tests.yml/badge.svg)](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-run-tests.yml)
[![Dependency Scan](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-dependency-scan.yml/badge.svg)](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-dependency-scan.yml)
[![Lint](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-lint.yml/badge.svg)](https://github.com/Layer8ConsultingGmbH/l8c-ui/actions/workflows/ci-lint.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Built with:**

![AI-assisted](https://img.shields.io/badge/AI--assisted-8A2BE2)
![Angular](https://img.shields.io/badge/Angular%2022-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-CC6699?logo=sass&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)

- **Standalone components** under the `l8c-` selector prefix, no NgModules required
- **Signal-based API** (`input()` / `output()`), tree-shakeable and `sideEffects: false`
- **Themeable via CSS custom properties** with sensible built-in fallbacks, so it works out of the box and adapts to your design tokens
- **No runtime dependencies** besides Angular itself

## Installation

```bash
npm install @l8c/ui
```

Peer dependencies: `@angular/common`, `@angular/core`, `@angular/forms` and `@angular/platform-browser` `^22.0.0`.

## Usage

Every component is standalone. Import it directly into the component that uses it:

```ts
import { Component } from '@angular/core';
import { L8cButtonComponent } from '@l8c/ui';

@Component({
  selector: 'app-save-bar',
  imports: [L8cButtonComponent],
  template: `
    <l8c-button action="primary" icon="save" (clicked)="save()">Save</l8c-button>
    <l8c-button action="ghost" (clicked)="cancel()">Cancel</l8c-button>
  `,
})
export class SaveBarComponent {
  save() {}
  cancel() {}
}
```

Supporting types such as `TableColumn`, `SelectOption` or `SideNavItem` are exported from the package root as well. The full public surface is listed in the `public-api.ts` of each entry point under [shared-components/projects/l8c-ui](shared-components/projects/l8c-ui).

## Entry points

Every component is an entry point of its own, built into its own file and named after its folder: `@l8c/ui/<group>/<component>`. Every symbol can also be imported from `@l8c/ui`, which gives the same result. An application bundler puts a component into the chunk of a lazy route when only that route uses it, so an application loads at start-up only the components its shell uses.

The groups are folders, not entry points: there is no `@l8c/ui/forms`.

| Group | Entry points |
| --- | --- |
| `actions` | `@l8c/ui/actions/button`, `@l8c/ui/actions/dropdown` |
| `forms` | `@l8c/ui/forms/input`, `number-input`, `select` (`SelectOption`), `checkbox`, `radio`, `radio-group` (`RadioGroupOption`, `RadioGroupLayout`), `switch` (`SwitchLabelPosition`), `search-field`, `file-input` (`FileInputItem`), `color-input`, `date-picker` (with the `l8cFormatDate` pipe, `formatDate`, `parseIsoDate`, `toIsoDate`), `time-picker`, `year-month-picker` (`YearMonthValue`, `YearMonthPickerKind`), `duration-input` (with `parseDuration`, `formatDuration`, `durationToSegments`, `durationFromSegments`) |
| `feedback` | `@l8c/ui/feedback/dialog`, `confirm-dialog`, `toast` (`l8c-toast`, `l8c-toast-container`, `L8cToastService`), `tooltip` (`l8cTooltip`), `spinner`, `status` (`StatusTone`, `WorkflowStatus`) |
| `notifications` | `@l8c/ui/notifications/notification-badge` (`NotificationBadgeTone`), `notification-list` (`NotificationItem`, `NotificationTone`, `NotificationListLang`, `formatNotificationDate`), `notification-settings` (`NotificationSettingsEvent`, `NotificationSettingsChannel`, `NotificationSettingsValue`, `NotificationSettingChange`, `NotificationSettingsLayout`), `notification-center` |
| `navigation` | `@l8c/ui/navigation/side-nav` (`SideNavItem`, `SideNavSubItem`), `navigation-bar` (`NavigationBarType`), `tabs` (`TabItem`, `TabsSize`), `account-menu` (`AccountMenuOption`, `AccountMenuButton`), `product-switcher` (`PlatformProduct`) |
| `data` | `@l8c/ui/data/table` (with the `l8cTableEdit` directive; `TableColumn`, `PageableData`, `CellType`, `ColumnSort`, `CellBadge`, `TableGroupActionsContext`, `TableColumnState`, `TableColumnMenuLabels`, `TableEditContext`, `TableEditLabels`, `TableEditMessage`, `TableEditRowRequest`, `TableAddRowRequest`), `pagination` (`PageChangeEvent`), `timeline` (`TimelineLevel`, `TimelineState`, `TimelineEntry`, `TimelineRow`, `TimelineClosedDay`), `copy-field` |
| `display` | `@l8c/ui/display/card`, `carousel` (`l8c-carousel`, `l8c-carousel-slide`), `icon` (`IconName`, `isIconName`) |
| `brand` | `@l8c/ui/brand/brand-model` (`BrandConfig`, `applyBrand`, `readBrandDefaults`, `mergeBrandConfig`, `compactBrandConfig`, `hexToRgb`, token lists), `@l8c/ui/brand/brand-editor` (`BRAND_EDITOR_LABELS`, `mergeBrandEditorLabels`) |
| `internal` | `@l8c/ui/internal` (input validation) and `@l8c/ui/internal/picker` (helpers of the pickers). Not part of the public API and may change in any release |

The brand model and the brand editor are two entry points: an app that applies a brand at start-up with `applyBrand` does not load the brand editor for it.

```ts
import { L8cButtonComponent } from '@l8c/ui';
import { L8cDatePickerComponent } from '@l8c/ui/forms/date-picker';
```

## Components

| Component | Description |
| --- | --- |
| `l8c-button` | Button with actions (`primary`, `secondary`, `ghost`, `danger`, …), sizes, tones, optional icon, `pill` shape and `raised` shadow; projected content is a row of centred items 0.5rem apart, so an `l8c-icon` in the button text sits like the `icon` input |
| `l8c-card` | Content card container; header content next to the title, header actions, optional eyebrow and glass surface |
| `l8c-input` / `l8c-number-input` | Text and number form fields |
| `l8c-checkbox` / `l8c-radio` | Selection controls |
| `l8c-switch` | On and off control for a setting that applies at once |
| `l8c-radio-group` | A required choice between a few options as one form field: label, radios, hint or error |
| `l8c-select` / `l8c-dropdown` | Option pickers; `l8c-select` with `searchable` searches options the application loads |
| `l8c-search-field` | Search input |
| `l8c-table` | Data table with sorting and pageable data; rows can share a group cell and a group action, column lines, a sticky header, a column menu in which people show, hide and order the columns, and rows edited in place on request |
| `l8c-pagination` | Pagination controls |
| `l8c-timeline` | Availability of a team over a period, one row per person: present, absent and requested on half days |
| `l8c-carousel` / `l8c-carousel-slide` | Slide carousel |
| `l8c-dialog` / `l8c-confirm-dialog` | Modal dialogs; the confirm dialog asks a question (`mode="confirm"`, cancel and confirm) or shows a message with a single close button (`mode="info"`) |
| `l8c-navigation-bar` / `l8c-side-nav` | App navigation; the navigation bar is one slim row that fits its width and steps through numbered items, info items unnumbered (`navigationBarType="item"`), or shows the back link and done button (`"action"`) |
| `l8c-tabs` | Section tabs on a rail that switch between views of one page |
| `l8c-account-menu` | User account menu |
| `l8c-product-switcher` | Switch between platform products |
| `l8c-icon` | Icon component with bundled icon registry |
| `l8c-spinner` | Loading indicator |
| `l8c-toast` / `l8c-toast-container` | Short feedback after an action (info, success, error), fed by `L8cToastService` |
| `l8c-color-input` | Color field: swatch with the system picker plus a text field for any CSS color |
| `l8c-date-picker` | Date field with a calendar popover, value ISO `YYYY-MM-DD`, shown as `07 Mar 2026` |
| `l8c-time-picker` | 24-hour time entry `HH:MM` with a list of times |
| `l8c-year-month-picker` | A year (`2026`) or a month (`"2026-12"`) next to a card title: value with arrows and a year or month grid |
| `l8c-duration-input` | Duration as four segments D · H · M · S, value `DD:HH:MM:SS` |
| `l8c-file-input` | File selection as a drop zone with a file list, or as a plain button |
| `l8c-copy-field` | Read-only value with a copy button; announces the copy |
| `l8c-status` | Workflow / row status chip with a tone dot; known statuses map to a color |
| `l8c-notification-badge` | Unread count or dot on the corner of an icon button, avatar or navigation entry |
| `l8c-notification-center` | Bell of the top bar with the unread count and a panel of the newest notifications |
| `l8c-notification-list` | Notifications of one person with icon, text, date and an unread mark |
| `l8c-notification-settings` | Which notifications a person gets: one switch per event and channel |
| `l8cTooltip` | Directive: text hint on hover and keyboard focus, replaces native `title` attributes |
| `l8c-brand-editor` | Organization branding: configurations, logos, theme colors, typography and design tokens; host-controlled |

### Card header: content next to the title, actions, tables

Content with `slot="title-addon"` sits next to the card title, left-aligned, and wraps below it on narrow cards, for example a year or month picker. Content with `slot="header-actions"` sits on the right of the header, before the collapse button. With `padding="none"` the header keeps its padding (`1.25rem`), so a table fills the card below a padded title. The title uses `--font-size-card-title` (fallback `--font-size-lg`) and `--font-display`.

```html
<l8c-card title="My vacation">
  <l8c-year-month-picker slot="title-addon" kind="year" [formControl]="year" />
  <l8c-button slot="header-actions" action="ghost" size="mini" icon="download">Export</l8c-button>
  …
</l8c-card>

<l8c-card title="Projects" padding="none">
  <l8c-table … />
</l8c-card>
```

### Card: eyebrow and glass

`eyebrow` puts a short label in capitals above the title (“Prevent” above “Awareness and audits”), colored by `--eyebrow-color`. `surface="glass"` makes the card a milky, translucent pane: `--glass-bg`, a light edge `--glass-border`, `backdrop-filter: blur(var(--glass-blur))` and `--glass-shadow` (in place of the `none` and `low` shadows). The background shows through blurred, so use it over a hero, a brand band, an image or a gradient; forms, tables and long text stay on solid cards. A band that stays dark in the light theme too sets the dark token values on itself (in the Layer8 Design System the class `l8c-on-dark`).

```html
<section class="hero">
  <l8c-card surface="glass" eyebrow="Prevent" title="Awareness and audits">…</l8c-card>
</section>
```

### Pill buttons for header actions

`pill` gives `l8c-button` fully rounded ends (`--radius-pill`); an icon-only button becomes round. Only the shape changes. Header actions such as theme, search, language and sign in are `size="mini" pill`, `ghost` for the quiet ones and `primary` for the main one; buttons in forms, dialogs and tables keep the standard corners.

```html
<l8c-button icon="search" size="mini" pill ariaLabel="Search" />
<l8c-button action="ghost" size="mini" pill>DE</l8c-button>
<l8c-button action="primary" size="mini" pill>Sign in</l8c-button>
```

### Raised buttons for page and section actions

`raised` lays a soft shadow in the accent color under `l8c-button`: `0 4px 14px` at 0.36 and `0 1px 3px` at 0.24 of `--primary-rgb`. The shadow stays on hover and takes the place of the glow of `active`; keyboard focus on an icon-only button shows its focus ring together with it. A disabled button has no shadow. The one main action of a page, right of the page title, and the action of a table section, right of its heading, are primary pill buttons with an icon and `raised`.

```html
<l8c-button action="primary" icon="plus" pill raised>Add item</l8c-button>
```

### Buttons that open a popup

`ariaHaspopup` sets `aria-haspopup` on the button of `l8c-button`, so screen readers say what it opens: `dialog`, `menu`, `listbox`, `tree`, `grid` or `true` (a menu). Without it the button has no `aria-haspopup`. Nothing visible changes.

```html
<l8c-button icon="plus" size="mini" ariaLabel="Add a row" ariaHaspopup="dialog" />
```

### Section tabs

`l8c-tabs` switches between views of one page (Personal overview · Team overview). The tabs sit on a rail, a hairline across the full width that is the top edge of the content below; the active tab has a 3px `--primary` underline on the rail. Hover fills the whole tab with `--text-hover` (and a `--border-strong` underline), keyboard focus draws a 2px ring inside its edge, so label and underline are always inside them. `size="large"` (default, `--font-size-lg`) for page sections, `medium` (`--font-size-base`) inside cards; each tab can have an `icon` before and a `count` after the label, and can be `disabled`. Project the content of the active tab: it becomes the tab panel under the rail. On narrow screens the row scrolls sideways and keeps the active tab in view.

`role="tablist"` named by `label`, each tab `role="tab"` with `aria-selected` and `aria-controls`, the content `role="tabpanel"` named by the active tab. Tab enters at the active tab; ArrowLeft / ArrowRight show the previous / next tab, Home / End the first / last, disabled tabs are skipped. For section tabs use `l8c-tabs` instead of `l8c-button action="tab"`; for navigation between pages use `l8c-side-nav`.

```html
<l8c-tabs label="Overview" [tabs]="tabs" [(active)]="view">
  @if (view() === 'personal') {
    <app-personal-overview />
  } @else {
    <app-team-overview />
  }
</l8c-tabs>
```

### Side nav groups and links

An item with `children` is a group, such as Manage with Templates and Users.

- **The group row only opens and closes the sub-items.** It never emits `itemSelected`. A chevron on the right points right while the group is closed and turns down while it is open.
- **Several groups can be open at once.** The group of the `active` entry opens whenever `active` changes. On that page the user can still close it.
- **The open groups are remembered** in `localStorage` under `groupsStorageKey` (default `l8c-side-nav-open-groups`). localStorage is per origin, so each app keeps its own. Bind `null` to remember nothing.
- **Sub-items** stand indented beside a guide line, and the active one marks its piece of the line. A closed group keeps them in the DOM, hidden and `inert`.
- **One box:** a group that holds the active entry shows a primary icon and a semibold label, but no box. The box belongs to the entry.
- **Accessibility:** the group button has `aria-expanded` and `aria-controls`; only the active entry has `aria-current="page"`.
- **Collapsed rail:** a group shows a small chevron on its icon and opens a flyout next to the rail.

Give items and sub-items an `href` and they render as links in the list inside `<nav>`, so Ctrl or Cmd click, the middle button and "Open in new tab" work.
- A plain click still only emits `itemSelected` and keeps the browser from loading the page, so routing stays with the app.
- On a group, `href` is ignored.

```ts
items: SideNavItem[] = [
  {
    key: 'manage',
    label: 'Manage',
    icon: 'table',
    children: [
      { key: 'templates', label: 'Templates', href: '/templates' },
      { key: 'users', label: 'Users', href: '/users' },
    ],
  },
  { key: 'overview', label: 'Overview', icon: 'list-checks', href: '/overview' },
];
```

```html
<l8c-side-nav [items]="items" [active]="active()" (itemSelected)="navigate($event)" />
```

### Side nav help links and footer

Give a `SideNavItem` or `SideNavSubItem` a `helpLink` (such as the matching user guide chapter) and `l8c-side-nav` renders a `circle-help` link next to the entry that opens the page in a new tab (`target="_blank" rel="noopener"`, a plain `href`: routing stays with the host). Its accessible name is `<helpLabel>: <item label>`; pass a translated `helpLabel` like `collapseLabel` and `expandLabel`. Help links show on the expanded rail only. The `footerTemplate` renders on both rails and receives the collapsed state as its implicit context:

```html
<l8c-side-nav [items]="items" [helpLabel]="'Open user guide'" [footerTemplate]="guide" />
<ng-template #guide let-collapsed>
  <a href="guide" target="_blank" [l8cTooltip]="collapsed ? 'User guide' : ''">
    <l8c-icon [name]="'circle-help'" />
    @if (!collapsed) { User guide }
  </a>
</ng-template>
```

### Navigation bar

`l8c-navigation-bar` is one slim sticky row. Every bar sets `navigationBarType`: `item` steps through numbered positions, `action` shows `backLabel`, `doneLabel` and content marked `navActions`. Without a valid type the bar shows a red error row instead.

The item bar fits itself to its width: fewer numbers first, then without the jump label, the count and the label. Once not all numbers fit, first and last buttons appear. `infoPositions` show an icon and take no number, `completedPositions` are muted and can be hidden with the visibility toggle, and `problemPositions` show in red.

Two bars can stack as one block, for example the numbers under a bar with the page actions. The bar does not detect when it is stuck; the page does, and sets:

- `--navigation-bar-top` on a bar: its sticky offset, for example the height of the bar above (default `0`)
- `docked` on the lower bar: square top corners and no top border
- `hasDockedBar` on the upper bar: square bottom corners and no bottom border

```html
<l8c-navigation-bar navigationBarType="action" [hasDockedBar]="numbersStuck()" />
<l8c-navigation-bar
  navigationBarType="item"
  style="--navigation-bar-top: 48px"
  [docked]="numbersStuck()"
  [totalItems]="questions.length"
/>
```

### Dialog width and layout

`l8c-dialog` takes its width from the `width` input (px number or CSS length) or from `--dialog-width` on any ancestor, default 520px, never wider than the viewport. Set the property in the app instead of overriding the component's styles:

```css
.import-dialog { --dialog-width: 780px; }
```

The open dialog is a flex column capped at 90vh: the header keeps its height, only the content scrolls, and the content keeps an 8px gutter so focus rings and hover glows at its edge are not clipped. `contentLayout="flex"` makes the content area a non-scrolling flex column, for projected content that scrolls a part of itself and pins the rest.

Closing: Escape always closes the dialog, and with dialogs on top of each other only the top one. An open list of `l8c-select` in the dialog takes the Escape first and closes alone. A click on the backdrop closes it only with `closeOnBackdrop` (default off); the press has to start and end on the backdrop, so selecting text inside and releasing outside keeps it open, and so does a click on the padding of the dialog. `closed` reports either way. `l8c-confirm-dialog` takes `closeOnBackdrop` too and treats such a click like Escape: `cancelled` in confirm mode, `closed` in info mode.

### Number input

`l8c-number-input` is a number field with a chevron stepper, 36px high like the date and time pickers. `label` stands above the field like the label of `l8c-input` and names the field for screen readers (`ariaLabel` names a field without a visible label); `suffix` stands beside the field (`%`), `hint` below it. The field takes only digits, one leading minus when `min` allows a negative value and, with `decimals` above 0, one decimal separator (`.` or `,`). The value is kept within `min` and `max`; the arrows and ArrowUp/ArrowDown step by `step`. Works with `(valueChange)` and as a form control.

With `allowEmpty` the field can stay empty, so "nothing entered" and `0` look different. A form value `null` shows no number but `placeholder` (drawn like the placeholder of `l8c-input`), and the field has no `aria-valuenow`. Such a field has the fill of `l8c-input` (`--surface`, `--surface-2` when disabled), so its placeholder has the same contrast as in `l8c-input`. Clearing the field sets the form value to `null`; `valueChange` is not emitted then and keeps its type `number`, so read an empty field through the form. The stepper and the arrow keys start an empty field from `min`, or from 0 without `min`, and keep the result within `min` and `max`: with `min="0"` and `step="5"`, up gives 5 and down 0. Without `allowEmpty` a form value `null` shows 0 and clearing the field gives 0, as before.

```html
<l8c-number-input
  label="Break"
  allowEmpty
  placeholder="No break"
  min="0"
  step="5"
  suffix="min"
  [formControl]="breakMinutes"
/>
```

`error` shows the error of `l8c-input` and `l8c-time-picker`: the border of the box turns `--error` and keeps it while the field has the focus, which then shows the focus ring (`--shadow-focus`), and the message stands under the field in `--font-size-xs` and `--error`, in place of the hint, which returns once `error` is empty again. The field gets `aria-invalid="true"`, and the line under it, the error or else the hint, is its description (`aria-describedby`). The component only shows the error; the app decides when, for example when the field is left or the form is saved, and clears it once the value is right. A typed number stays within `min` and `max` without a message: 6 in a field with `max="5"` becomes 5. In a row that `l8c-table` edits the field keeps its compact height and shows the error under it in the cell. The number and the suffix are drawn in `--text`, like the value of `l8c-input`. The ids of the field and its message are unique per field and the same in a server render and after hydration.

`required` marks the field like `l8c-input`: the label ends in a `*` in `--error`, and the field gets `required` and `aria-required="true"`. The star is hidden from screen readers, which take the required state from `aria-required`. The bare attribute `required` works too. The field stays 36px high. The component shows no error for an empty required field by itself; the app sets `error` when it should show.

```html
<l8c-number-input
  label="Guests"
  required
  allowEmpty
  min="0"
  max="5"
  suffix="people"
  hint="Up to 5 per booking"
  [error]="guestsError()"
  [formControl]="guests"
/>
```

### Select

`l8c-select` opens the list of the Layer8 Design System, in every browser and on touch devices; there is no native select list. The closed field is a button with `role="combobox"` in the box of before and keeps its look and its height: 39px with the border at 16px text, 37px at 14px, and 32px with 14px text where it is compact (in a row that `l8c-table` edits and in a compact table). It shows the label of the value, or the placeholder in `--text-muted`.

- **The list** lies in the top layer (`popover="manual"`), so a dialog or a box that scrolls neither clips it nor gets a scrollbar. While it is open it follows its field in every frame: when the page or a box around it scrolls, when the window changes its size and when content above moves the field, such as a block inserted above it or text that wraps anew once a font has loaded. It opens 6px below the field, or above it when there is less room below and more above. It is as wide as the field from its left edge and at least 200px next to a narrow field; only a list that would leave the window on the right moves left, so that it ends 4px inside it and not under a scrollbar of the page. It is at most 320px high with its border; longer lists scroll inside it, and in a small window it takes the room of the larger side, at least 120px.
- **Look:** `--surface` with a 1px `--border`, `--radius-lg`, `--shadow-high` and 4px padding; entries 10px 12px in `--font-size-sm` with `--radius-sm`. The active entry (pointer or keys) has the light primary fill `--text-hover` with a 1px line in `--text-hover-border`; the selected entry is semibold with a 16px check in `--primary`; an option with `disabled: true` is `--text-faint`, cannot be picked and is skipped by the keys; the `hint` of an option, for example an e-mail address, stands after its label in `--text-muted` and `--font-size-xs`. The list takes no color, weight, line height or alignment from a cell, a dialog or a page around it.
- **Placeholder:** a `required` field keeps its `placeholder` in the field only. A field that is not `required` offers it as the first entry of the list, muted, which clears the value (`""`) and carries the check while the value is empty, for example "No project". Options with a value `""` of their own get no second empty entry.
- **The active entry** when the list opens: the selected entry, in an optional field without a value the placeholder entry; without a value none, until the pointer moves over an entry or an arrow key is pressed. It scrolls into view inside the list; the page does not scroll.
- **Keys on the closed field:** Enter, Space, ArrowDown and Alt+ArrowDown open the list, and so does a click or a tap. In a row that `l8c-table` edits, Enter on the closed field confirms the row and Escape discards it instead (see *Editing in place*). The other keys do nothing; the arrow keys and typed letters no longer change the value, as those of the native select did on Windows and Linux.
- **Keys in the open list,** while the focus stays on the field: ArrowDown and ArrowUp move the active entry (without one, both go to the first), Home and End jump to the first and the last, and the keys stop at the ends. Typed letters jump to the next entry whose label starts with them, ignoring case: letters within one second form a prefix ("cu" stays on "Customer portal"), the same letter again moves on to the next entry with it and starts over at the top after the last. Enter and Space pick the active entry and close the list; Enter without an active entry closes it without a change, and a Space within one second of a letter belongs to the prefix. Escape closes without a change, and only the list: a dialog or a row of `l8c-table` in editing around it stays as it is. Tab closes without a change and moves the focus on; a press outside, or the focus moving to another control, closes without a change too. After a pick and after Escape the focus is on the field, before `valueChange` and `valueChosen` are emitted, so a dialog that a choice opens takes the focus after it.
- **Screen readers:** the field is a `combobox` with `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` while the list is open and the active entry as `aria-activedescendant`; its name is `ariaLabel`, else the label (`aria-labelledby`). `required` sets `aria-required`, `error` sets `aria-invalid` and `aria-describedby` on the error text, and the star of a required label is hidden from screen readers. The list is a `listbox` with the same name, its entries are `option`s with `aria-selected` and, when disabled, `aria-disabled`.
- **Tests of an application** find the field with `[role="combobox"]` instead of `select`, and while the list is open its entries with `[role="option"]` instead of `option`. A test picks a value with a click on the field and a click on the entry, or with the keys on the field (for example ArrowDown, then Enter); setting `value` on a `select` and dispatching `change` no longer works. The field takes part in no native form validation; `required` with a form control works through the validators of Angular as before.

### Select: a choice

- `(valueChange)` and the form get every new value from the list, also `""` of the placeholder entry, and nothing for a pick of the value the field has.
- `(valueChosen)` gets every pick in the list: a click, a tap, Enter or Space on an entry, also of the value the field already has. It never gets the placeholder: the placeholder entry, and an option with the value `""` while the field has a `placeholder`, are no choice. An app that starts something with a choice, such as a dialog, listens to `(valueChosen)`; the keys on the closed field change no value, so they start nothing either.
- For an "Add …" picker that returns to its placeholder after each pick, set `placeholder` and `resetAfterSelect`: `(valueChosen)`, `(valueChange)` and the form get the chosen value, then the form gets `""` again. Without a `placeholder` there is nothing to return to and `resetAfterSelect` has no effect.

```html
<l8c-select [options]="types" [formControl]="type" (valueChosen)="openDialogFor($event)" />
<l8c-select [options]="users" placeholder="Add member…" resetAfterSelect (valueChosen)="add($event)" />
```

### Select with search

With `searchable`, `l8c-select` searches a list that the application loads from its server, for example groups or users. The closed field looks and works as without it, and the open list gets a search input above its entries. The select loads nothing: it reports the term with `searchRequested`, and the application passes what it found as `options`, with `total`, `loading` and `loadError`.

```html
<l8c-select
  searchable
  required
  label="Receiver group"
  placeholder="Select group…"
  searchPlaceholder="Search groups…"
  [formControl]="group"
  [options]="page.items"
  [total]="page.total"
  [loading]="busy"
  [loadError]="failed ? 'The groups could not be loaded.' : undefined"
  [selectedLabel]="groupName"
  (searchRequested)="search($event)"
  (retryRequested)="search($event)"
/>
```

- **The term:** the field opens as without search. The term is empty then, `searchRequested` reports `""` for the first entries, and the focus moves into the search input. After that `searchRequested` reports every change of the term, from the first character on. The application waits about 300 ms after the last key, drops answers to older terms and sets `loading` meanwhile; which entries match is up to it, for example the labels that contain the term, ignoring case.
- **At most 10 entries:** the list shows the first 10 `options` and does not scroll; an application asks its server for 10 and passes the number of all matches as `total`. While `total` is larger, a line below the entries says "10 of 37 shown · type a more precise term for better matches" (`moreText`, in which `{shown}` and `{total}` are replaced): the way to an entry is a more precise term. The list is as high as its content and, as without search, as wide as the field from its left edge and at least 200px; only in a small window, as high as the larger side allows and at least 120px, do its entries scroll between the search input and the line below them.
- **Loading:** while `loading` is set, a spinner turns in the search input and the entries shown stay but are dimmed, so the list does not jump. Without entries yet, on the first request, the list shows `loadingText`, "Loading…", with a spinner. Without `loading`, `loadError` and entries it shows `noResultsText`, "No matches".
- **A failed request:** `loadError` takes the place of the entries, with an alert icon and the button `retryLabel`, "Try again", which reports the term with `retryRequested`. The application can also show its error toast.
- **Placeholder:** a `required` field keeps its `placeholder` in the field. A field that is not `required` offers it as an empty first entry while nothing is typed, for example "No group", which clears the value and carries the check while the value is empty; there is no clear button in the field.
- **The value outside the list:** the field shows the label of its value while it is among `options`, else `selectedLabel`, which the application knows from the record it loaded, else the label the value had in an earlier list, else the value itself.
- **The active entry:** the selected entry if it is listed, else the first match that is not disabled, when the list opens and after every new list.
- **Keys in the search input:** letters, Space and the other keys of a text field change the term. ArrowDown and ArrowUp move the active entry, Home and End jump to the first and the last, while there are entries. Enter picks the active entry and closes the list; without one it does nothing. Escape closes without a change, and only the list. After Enter and Escape the focus is on the field. Tab closes without a change and moves the focus on from the field; a press outside, or the focus moving to another control, closes without a change too. "Try again" takes a click or a tap; with the keys, a changed term asks again.
- **Screen readers:** the search input is named by `searchLabel`, "Search", and points at the `listbox` with `aria-controls` and the active entry with `aria-activedescendant`. The list is `aria-busy` while `loading` is set; "Loading…", "No matches" and the line below the entries are announced as a status, a failed request as an alert.
- **Texts:** `searchPlaceholder`, `searchLabel`, `loadingText`, `noResultsText`, `moreText` and `retryLabel` have English defaults; pass the texts of another language.

**Creating an option:** with `createLabel`, a function that returns the label for the typed text, the list ends with an entry that offers to create it.

```html
<l8c-select
  searchable
  label="Group"
  [createLabel]="createLabel"
  [formControl]="group"
  [options]="groups"
  (searchRequested)="search($event)"
  (createRequested)="createGroup($event)"
/>
```

```ts
createLabel = (text: string) => `Create “${text}”`;
```

- **When it shows:** while the trimmed text is not empty and equals the label of no option in `options`, ignoring case. Options that match in part stay listed above it. The select knows only the options it gets, so an application that loads its matches in parts lists an exact match first. It is hidden while `loading` is set and after a failed request, because the text may exist already.
- **Look:** a 16px `plus` in `--primary` before the label, and a line in `--border` between the entry and the matches above it.
- **A pick** with Enter or a click closes the list, puts the focus on the field, empties the text and emits the trimmed text once with `createRequested`. The value does not change: the application creates the option, adds it to `options` and sets the value, with `selectedLabel` while the option is not listed. In a picker with `resetAfterSelect` it adds the new option to its own selection instead.
- **Keys and screen readers:** the entry is the last `option` of the `listbox`, reached with ArrowDown and End and announced through `aria-activedescendant` like the others. Without a match it is the active entry, so Enter creates the text; "No matches" does not show then.

Without `searchable` the select ignores these inputs and reports no term. The `hint` of an option shows in both lists.

### Radio group

`l8c-radio-group` is a required choice between a few options as one form field, framed like `l8c-input` and `l8c-select`: label (with `*` when `required`), the options as `l8c-radio`, then the `error` or the `hint`. Use it instead of a select when all options fit on the screen (up to about five); nothing is chosen until the person picks. `options` takes the option model of `l8c-select` plus `disabled` per option. `layout="horizontal"` (default) wraps the options in a row, `vertical` stacks them; `appearance="row"` frames each option (and with an `error` the unchosen frames in the error colour). The value is the chosen option's `value`, `""` while nothing is chosen; works with `[(value)]` and as a form control, which counts as touched when the focus leaves the group.

`role="radiogroup"` is named by the label (`ariaLabel` without one), with `aria-required`, `aria-invalid` and the error or hint as description. Tab enters the group at the chosen option, the arrow keys move the choice and skip disabled options, a 2px ring marks the focused option.

```html
<l8c-radio-group
  label="Reason"
  required
  [options]="reasons"
  [formControl]="reason"
  [error]="reason.touched && reason.invalid ? 'Choose a reason.' : undefined"
/>
```

### Tooltips

`[l8cTooltip]="'Edit questionnaire'"` on any element shows the text after `tooltipDelay` (300 ms) on hover or focus and hides on leave, blur, Escape or when a scroll container around the element scrolls. `tooltipPlacement` is `top` (default), `bottom`, `left` or `right`; there is no automatic flipping, but the tooltip stays inside the viewport. It is rendered into `<body>` with a fixed position, so tables and dialogs never clip it, and it adds `aria-describedby` to the element while it shows, unless its text equals the element's `aria-label`: keep the element's own accessible name (`ariaLabel`), the tooltip only describes. Text only, at most a short sentence.

### Notification badge

`l8c-notification-badge` pins an unread count to the top right corner of the element it wraps, usually an icon-only `l8c-button`. It is hidden at `count` 0; counts above `max` (default 99) read `99+`. `dot` shows a bare dot instead of the number, `show` forces the badge on or off. `tone` is `error` (default), `primary`, `success` or `warning`; the badge has a 2px ring in `--surface-2` so it stands off the icon. It is `aria-hidden` and takes no pointer events: name the count in the control's own label.

```html
<l8c-notification-badge [count]="unread()">
  <l8c-button icon="bell" [ariaLabel]="unread() ? 'Notifications, ' + unread() + ' unread' : 'Notifications'" />
</l8c-notification-badge>
```

### Notifications

Notifications inside an app use three components; the app owns the data and the requests (Design System v0.5.29).

- `l8c-notification-center` is the bell of the top bar, left of `l8c-account-menu`, as high as its toggle and round. Its badge shows `unreadCount` (unset: the unread entries of `items`, above `max` read `99+`) and the bell is named after it ("Notifications, 3 unread"). A click opens a panel under the bell (`[(open)]`, `panelWidth` 400px at most the viewport) with the `items` as a list, "Mark all as read" while something is unread (`markAllRead`), a gear (`settings`, hide it with `settingsButton="false"`) and "Show all notifications" at the bottom (`showAll`, `showAllButton="false"`). A pick (`itemSelected`), the gear and the footer close the panel; Escape closes it and returns the focus to the bell, a click outside or Tab out of it closes it too. `loading` shows a spinner in place of the list. Every text is an input: `label`, `unreadCountLabel` (`{count}` is replaced), `markAllReadLabel`, `settingsLabel`, `showAllLabel`, `emptyLabel`, `unreadLabel`, `loadingLabel`.
- `l8c-notification-list` shows `items` (`id`, `text`, `date`, `read`, `icon`, `tone` `neutral`, `primary`, `success`, `warning` or `error`) newest first: an icon chip in the tone, the text, date and time ("09 Dec 2026, 14:05", a date without time "09 Dec 2026", `lang` `en` or `de`) and for unread ones semibold text, a faint primary wash, a dot and the hidden prefix `unreadLabel` for screen readers. With `selectable` every row is a button that emits `itemSelected`; without items it shows `emptyLabel`. The panel uses it, and so can a page with all notifications.
- `l8c-notification-settings` lists `events` (`key`, `label`, `description`, `group`, `tag` such as "Admin", `disabled`) with one `l8c-switch` per channel (`channels`, default one column "In app"). `value` holds per event and channel whether the notification is on, missing entries are off. A switch emits `settingChange` (`event`, `channel`, `on`) at once; apply it to `value`, and set it back if saving fails. Events with a `group` are listed under that heading; every switch is named "channel: event".
- `layout` of `l8c-notification-settings` (default `auto`) shows the table where it fits the width of the component itself, not of the screen, so it also follows an expanded navigation or a narrow card: 200px for the event column and 112px per channel, so 312px with one channel, 424px with two and 536px with three. Below that every event becomes a block with a hairline above it: the label with its tag and description across the full width, under it one switch per channel in equal columns with the channel name as its visible label above it. A click on the name switches too, each switch keeps its name "channel: event", group names stand above their blocks and name them as a `group`, a `caption` names the whole list, and nothing scrolls sideways; `eventLabel` belongs to the table only. `table` and `stacked` force one layout; a forced table in a narrower box scrolls sideways. The width is the layout width of the host less its borders and padding, observed with a `ResizeObserver` and read before the first paint, so a scrollbar inside the component does not change the layout. Give the component a container that sets its width, such as the body of a card; while it is not shown (width 0) and in a server render it shows the table. The host carries `data-layout="table"` or `"stacked"`.
- `l8c-switch` is the on and off control of the settings, also on its own: `[(checked)]`, a projected label (`labelPosition` `end` or `start`), `disabled` and `ariaLabel` when there is no label. It is a checkbox with `role="switch"`; use `l8c-checkbox` for a choice that a form sends later.

```html
<l8c-notification-center
  [items]="latest()"
  [unreadCount]="unread()"
  [(open)]="panelOpen"
  (itemSelected)="openNotification($event)"
  (markAllRead)="markAllRead()"
  (settings)="router.navigate(['/notifications/settings'])"
  (showAll)="router.navigate(['/notifications'])"
/>
<l8c-notification-settings
  [events]="events"
  [channels]="[{ key: 'app', label: 'In app' }, { key: 'email', label: 'Email' }]"
  [value]="settings()"
  (settingChange)="save($event)"
/>
```

### Table

`l8c-table` shows `data`, or the `items` of `pageableData`, in `columns`. Sorting and filtering are the app's: the table keeps the sort direction for its icons, reports `sortChanged` and `filterChanged`, and shows the rows the app passes back. The box inside the border of the table is positioned: an element in a cell template with `position: absolute` and no positioned ancestor of its own is placed against that box, scrolls with the table and is clipped at its border. In a table wider than its box the cells of the actions are positioned themselves (see *Actions at the right edge*).

**Fields in cells** (`compact`): an app may put fields into the cells of an action column (`#cellTemplate`) and into the group action, for example a select that starts a row on a day without entries. In a table with `compact`, `l8c-input`, `l8c-select`, `l8c-number-input` and `l8c-time-picker` there take the size of the fields in the row in editing, 32px high with 14px text, so a row with a field stays close to the height of the other rows. A cell that holds only such fields, with no element around them, keeps 4px above and below and 2px at the sides, like the cells of the row in editing, so the field gets nearly the full width of its column; a field inside another element keeps the padding of the cell. A table without `compact` leaves them at their normal size, except in the row in editing.

**Row groups** (`groupBy`, the key of the group column): for long lists with several rows per item, such as the bookings of a month with one group per day. Neighbouring rows with the same value share one cell in the group column; it spans their rows, and its content stands in the middle of them. The app passes the rows in the order it wants, the group column usually first. `groupValue` sets the value to compare when it is not the cell value, for example a date behind a label.

- Each group is a `tbody` of its own, and the group cell is a `th scope="rowgroup"`: for assistive technology it is the header of every row of the group.
- Lines: solid between groups, dashed between the rows of a group. A table with groups draws them, the line below the header and its outer border in `--border-grid` (fallback `--border-strong`), so they read at 3:1 against `--surface`.
- Hover marks the whole group: all its cells get `--text-hover`, and a 3px bar in `--primary` runs down its left edge. `striped` alternates per group.
- Sorting by another column dissolves the groups: every row shows its group value again, and all lines are solid. Sorting by the group column, or no sorting, brings them back. A filter keeps the remaining rows of a group together.
- Pagination together with groups is not designed: a page edge can cut a group, and each part keeps its group cell.

**Group action** (a template `#groupActions` with the rows of the group and their `value`): one cell per group at the end of the row. It spans the rows of the group, and its content stands in the middle (*Book* for a day). When the last column is an action column (`cellType: 'action'`), the two stand as one block on the right: one header cell spans both, and no line separates them; otherwise the group action has an empty header cell of its own. With the groups dissolved, the group action stays once per group, in the first row of the group that the table shows. `groupActionsWidth` (px number or CSS length) gives its column a fixed width; without it the column is as narrow as its content. Row actions line up in every row when the action column has a `width`: a row without actions leaves the space empty.

**Column lines** (`columnLines`): a 1px line in `--border-grid` between all columns, in the header and in the rows, also next to a merged group cell; none between the row actions and the group action. A table with column lines draws all its lines as single 1px lines in `--border-grid`, the lines between the rows, the line below the header and the outer border too. Without the option the cell borders stay as they are.

**Actions at the right edge**: in a table wider than its box the actions stay at the right edge of the box while the other columns scroll sideways below them: the row actions, the column of Edit, the group action and the header cell above them with the gear of the column menu. With `stickyHeader` they stay at the right edge of the page's scroll area, over its padding, and the header cell in its top right corner. A table that fits its box looks as before.

- The cells of the actions keep the opaque color of their row, also on hover, in a striped row and in a group, so no text shows through. While columns lie below them, a 1px line marks their left edge, with a light shadow in `--shadow-low` to its left: in a table without `columnLines` the line is in `--border`, so the edge shows on a dark surface too, where the shadow alone hardly does; with `columnLines` it is the column line in `--border-grid`. The line is the left border of the first action cell and moves with it. Scrolled to the end, the actions stand in their own place without the shadow, with the lines of a table that fits.
- The header cell lies above the other header cells and the rows. An action cell lies above the action cells of the other rows while the focus is inside it, higher while the pointer is over it, and highest while a menu in it is open, that is while an element in it has `aria-expanded="true"`, like the toggle of `l8c-dropdown`. So a menu opened in an action cell stays on top, also in browsers that do not focus a clicked button. An app's own menu in an action cell sets `aria-expanded` on its trigger, or opens its panel in the top layer. Menus, dropdown panels, dialogs and toasts of the library lie above all of them.
- A field that gets the focus below the actions, for example with Tab in the row in editing, scrolls out from under them and stops 8px to their left. The order of the focus stays that of the columns.
- While the table is wider than its box, the cells of the actions are `position: sticky`: an element with `position: absolute` in an action cell is placed against the cell then, not against the box of the table.
- Classes for the app's styles: every cell of the actions has `sticky-actions`. The `.l8c-table` element has `wider-than-box` while the table is wider than its box (with `stickyHeader` than its container), and `columns-under-actions` while columns lie below the actions.

**Sticky header** (`stickyHeader`, `stickyTop`): the header row with its filter inputs stays at the top of the page's scroll area while the page scrolls. It keeps its opaque `--surface`, so the rows pass under it, and lies below menus, dropdown panels, the notification panel, dialogs and toasts (`z-index: 5`).

- No wrapper of the table is a scroll container: its outer box uses `overflow: clip` instead of `hidden`, which keeps the border and the rounded corners. An ancestor between the table and the scroll area with `overflow: hidden` or `auto` would hold the header too.
- `stickyTop` (px number or CSS length, default `0`) is the distance from the top of the scroll area, measured inside its padding. An app that scrolls the window passes the height of its top bar. A scroll area with padding on top passes the negative padding, for example `calc(-1 * var(--space-lg))`, so that no rows show above the header.
- When the table is wider than its container, the header still sticks. The bordered box grows with the table past the right edge of its container, so the border and the rounded corners enclose every column, and the page's scroll area scrolls sideways and down. The table does not scroll sideways on its own: a box that scrolls sideways scrolls up and down as well and would hold the header inside the table. The `l8c-table` element is a block then, as wide as its container. The actions stay at the right edge of the scroll area (see *Actions at the right edge*). Without `stickyHeader` a wider table scrolls sideways inside its border, its actions at the right edge of the border.
- The page's scroll area has to be able to scroll sideways: an ancestor between the table and the scroll area with `overflow-x: hidden` or `clip` cuts off the columns past its edge. A pagination below the table stretches with it. The table takes the narrowest layout its columns allow, so text in its cells wraps; a column that has to keep one line needs a `width`.

```html
<l8c-table
  [columns]="columns"
  [data]="bookings"
  groupBy="day"
  [groupActionsWidth]="96"
  columnLines
  stickyHeader
  compact
>
  <ng-template #cellTemplate let-row="row">…</ng-template>
  <ng-template #groupActions let-rows let-value="value">
    @if (bookable(value)) {
      <l8c-button action="secondary" size="mini" icon="plus">Book</l8c-button>
    }
  </ng-template>
</l8c-table>
```

```ts
columns: TableColumn[] = [
  { key: 'day', label: 'Day' },
  { key: 'type', label: 'Type', filterable: true },
  { key: 'hours', label: 'Hours', cellType: 'number', sortable: true },
  { key: 'actions', label: '', cellType: 'action', width: '76px' },
];
```

**Column menu** (`columnMenu`): people show, hide and order the columns, and the app keeps their choice. A small gear (the `settings` icon) without text opens the menu. It stands in the top right corner of the table, right-aligned in the header field over the actions: the row actions, the group action, or both where they share one header cell. A table without actions gets an empty last column for it, as narrow as the gear. Off by default; without it the table renders as before.

- The gear is a 28px icon-only button: muted until hover or keyboard focus, with the focus ring of the icon-only `l8c-button` and the accent while its panel is open. Its accessible name and its tooltip (`l8cTooltip`, below the gear, not while the panel is open) are the text `button` of `columnMenuLabels`, "Table settings" by default. It shows no text, so it makes its column no wider than the gear. It has `aria-haspopup="dialog"`, `aria-expanded` and the class `column-menu-button`.
- The panel opens under the gear, right-aligned with it and 320px wide (the window less 16px on a phone), or above it when there is more room there; it scrolls inside when the window is too low. It lists one row per column in the current order: a checkbox, a drag handle and the buttons Move up and Move down, named with the column ("Move Hours up"). Below the list stand a note and *Reset columns*.
- Every column with a title is in the panel, also one the app draws with a template (`cellType: 'action'`, for example a cell with two lines): people hide and move it like any other column, and `fixed`, `defaultHidden` and `groupBy` apply to it as well. An action column without a title (`label: ''`) holds the row actions: it is not in the panel, keeps its place at the right and is always shown. With the menu only the row actions share their header cell with the group action; a column with a title in the last place leaves the group action a header cell of its own, as it may move or be hidden.
- It is a non-modal dialog labelled by its title and takes the focus when it opens. Escape closes it and puts the focus back on the gear; the key goes no further, so a dialog around the table stays open. A press outside the panel or Tab out of it closes it too. It lies in the top layer and follows the gear while the page scrolls and when the window or the table changes its size, so neither the border of the table, its sideways scroll nor a stuck header cuts or covers it.
- Dragging a row by its handle onto another row gives the column that row's place. After Move up or Move down the focus stays on the button, or goes to the other one at the end of the list, and screen readers hear the new place ("Hours: place 2 of 6"). The place counts every row of the panel, hidden and fixed columns included.
- Hiding a column clears its filter and the sorting by it, so no row is missing without a visible reason: the table reports `filterChanged` with an empty value and `sortChanged` with `none`. This holds whatever hides the column: its checkbox, *Reset columns* or a new `columnState`.
- `fixed: true` on a column keeps it shown and in place: the panel lists it with a ticked, disabled checkbox and a lock, without handle and move buttons, and the other columns move around it. The `groupBy` column is always fixed. Besides the fixed columns at least one column stays shown: the checkbox of the only one shown is off ("At least one column stays visible").
- `defaultHidden: true` hides a column until the person shows it. Like `columnState` it applies only with `columnMenu`, as without the menu nobody could show the column again.
- The table keeps no column state of its own and writes nothing to the browser. It shows `columnState` (`{ order, hidden }` in column keys, `null` for the default) and reports every change with `columnStateChange`: `order` lists the columns of the menu, `hidden` the hidden ones. *Reset columns*, off while the table shows the default, reports `null`, so the app deletes what it kept. `[(columnState)]` binds both. A state from an older version of the app is used as far as it fits: keys the table does not know are ignored, and a new column appears at its default place.
- `columnMenuLabels` passes the texts in another language; a text left out keeps its English default: `button` (the name and tooltip of the gear), `title`, `hint`, `moveUp` and `moveDown` (with `{column}`), `moved` (with `{column}`, `{place}` and `{count}`), `fixed`, `lastShown`, `note` and `reset`.
- Column lines and the hover bar of a group follow the columns that are shown.

```html
<l8c-table
  [columns]="columns"
  [data]="bookings"
  groupBy="day"
  columnMenu
  [columnState]="columnState()"
  (columnStateChange)="saveColumns($event)"
>
  <ng-template #cellTemplate let-row="row" let-column="column">…</ng-template>
</l8c-table>
```

```ts
columns: TableColumn[] = [
  { key: 'day', label: 'Day' },
  { key: 'hours', label: 'Hours', cellType: 'number' },
  { key: 'request', label: 'Request', cellType: 'action' },
  { key: 'role', label: 'Role' },
  { key: 'break', label: 'Break', defaultHidden: true },
  { key: 'actions', label: '', cellType: 'action', width: '76px' },
];
columnState = signal<TableColumnState | null>(null);

saveColumns(state: TableColumnState | null): void {
  this.columnState.set(state);
}
```

**Name of the actions header** (`actionsLabel`): the header field above the row actions and the group action shows no title, at most the gear of the column menu. `actionsLabel` names it for screen readers and shows nowhere, for example "Edit, delete or add a row". The field is then a column header (`th`) whose `aria-label` is the text, so its name is exactly that text and screen readers read it with the actions in the rows below; the gear in it keeps its own name. It applies to the last column when it is an action column without a title, to the column the table adds for Edit and to the header cell of the group action, with or without the column menu; a last action column with a title keeps its title as its name. The app passes the text that fits the mode, for example another one while Edit and the plus open its dialog (see `editDialogChange` under *Editing in place*). Without `actionsLabel` the field is as before.

```html
<l8c-table
  …
  [actionsLabel]="editsInDialog() ? 'Edit, delete or add a row in a dialog' : 'Edit, delete or add a row'"
  (editDialogChange)="editsInDialog.set($event)"
/>
```

**Editing in place** (`canEditRow`, `canAddRow`, `editRow`): Edit turns a row into fields, a plus adds a row to a group, and Confirm in the row saves it. Off by default: without `canEditRow`, and without `canAddRow` together with `groupBy`, the table renders as before. Import `L8cTableEditDirective` next to `L8cTableComponent`.

- **The app keeps the row in editing.** `editRow` is that row with the values typed so far, `null` while no row is edited. Its `id` tells which row it is: an id that is in `data` edits that row, any other id is a new row. The fields call the app's setters, and the app passes the new `editRow`; the table keeps no copy. The app checks the row and passes the result as `editMessage`, saves it on `editConfirmed`, and ends editing by passing `null`, after Confirm as after `editDiscarded`.
- The table knows whether the row has changes: it compares `editRow` with the row in `data`, a new row with its **start values**, the values of the first `editRow` with its id. The app sets them in the row it passes after `addRowRequested`, or in a new row it starts itself through `startEditing` (see *One row at a time*), for example from a field in the cell template of a row that stands for a day without entries: a type chosen there is a start value, so choosing it is no change. A new row stands at the end of the group of its value, or in the place of a placeholder row of the group (see *Placeholder rows*); without a row of that value in `data` it gets a group of its own at the end. To make a value chosen in a new row a start value, the app passes the row again with a new id; the row keeps its fields and the focus. The new id makes every value of the row a start value, also one typed before, so the app does this only while the row still equals its start values; after any other change a value chosen is a change like the others. A new row counts as empty as long as its values equal its start values, also after a value was changed and changed back: Confirm stays off, no message shows unless it has `evenIfEmpty` (see *Message line*) and starting another row asks nothing, so an empty row is never saved.
- **Edit** (`pencil`, mini, tone primary) is the first row action, in a 28px slot in front of the app's actions in the last column of type `action`, with `columnMenu` only one without a title; a table without one gets a column of its own for it, 36px wide, 32px beside the group action. `canEditRow` is `true` for every row or a function that picks the rows; a row without Edit keeps the slot empty, so the actions stand at the same place in every row. While a row is edited, the X takes the place of its pencil and the app's actions of that row are hidden. Edit emits `editRowRequested` with `{ row, dialog }`.
- **The plus** (`canAddRow`, with `groupBy`) stands right of the group action in a 28px slot and emits `addRowRequested` with the `rows` and the `value` of its group and `dialog`; `canAddRow` is `true` for every group or a function of the rows and the value. The new row is the last row of its group, and the group cell and the group action span it. While a row of the group is edited, the plus is hidden and its place kept.
- **Placeholder rows** (`placeholderRow`, with `groupBy`): a function that picks the rows that stand for a group without entries, for example a day without bookings with a field that starts a row. While a new row is in editing, the table hides the placeholder rows of its group value and puts the new row in the place of the first of them, also while sorting dissolves the groups, so a group without entries shows the new row alone; the group cell and the group action span it, and the group action keeps its rows. The new row keeps the rules of a new row: its start values, no message and Confirm off while it equals them, and "Discard changes?" before another row starts. When editing ends, after the X, Escape, *Discard changes* or Confirm, the group shows its rows of `data` again: the placeholder row, or the row the app saved in its place. The focus then goes to the plus of the group, or without one to the first field of the placeholder row. A row of `data` in editing and a new row of a group without placeholder rows leave the placeholder rows as they are.
- **Fields:** an `ng-template l8cTableEdit="<column key>"` gives the field of a column, with the row in editing as context (`let-row`, `let-isNew="isNew"`), so the options may depend on the row. Two fields in one template stand one above the other, 4px apart. A column without a template shows its value with the values typed so far, so cells the app computes follow the fields. A column the app draws with a template (`cellType: 'action'`) and a title is a column like the others: its `l8cTableEdit` template gives its field, and without one its cell template shows the row in editing. An action column without a title in the last place holds the row actions and shows only the X; one in another place shows its cell template in the other rows and stays empty in the row in editing, without a field, Edit or Confirm. `l8c-input`, `l8c-select`, `l8c-number-input` and `l8c-time-picker` in the row in editing are compact by themselves, in an edit template as in a cell template: 32px high with 14px text. The cells of the row keep 4px above and below and 2px at the sides.
- **Column widths:** with editing on, the table lays out its columns with fixed widths (`table-layout: fixed`). Each column has its `width`, an action column without one 68px (64px for the row actions beside the group action), the group action its `groupActionsWidth` (without it 112px with a `#groupActions` template, else 36px). Columns without a width share the rest, at least 80px each, which sets the least width of the table. So no column changes its width when a row starts or stops editing; text wraps inside its cell, and the sort and filter icons wrap under a long label.
- **The action block:** beside a group action, Edit, the row actions and the plus stand as one block on the right, each button 4px from the next, also across the border between the row actions and the group action. The first button stands 4px from the left edge of the block, its line included, and the plus 4px from its right edge. With Edit, one action of 28px and the plus the block is 100px wide (64px and 36px), with Edit alone and the plus 68px (32px and 36px). A row actions column with a `width` of its own keeps that width, so the gap to the plus grows by the room its actions leave free.
- **Narrow block:** while no row the table holds can be edited, the row actions take no width: `canEditRow` is false for every row of `data` (or of the page in `pageableData`) and no row is in editing or being added. The block is then the group action alone, 36px for the plus, with the line on its left and the gear of the column menu in the header cell above the plus; the cells of the row actions stay empty. The first row that can be edited, or a row that starts editing, for example a new row from the plus, gives the row actions their width again, and the block narrows once more when no such row is left. A filter does not count: while a filter in the header has a value, the block does not narrow, also when the rows the app passes back hold no row that can be edited; it decides again once every filter is empty. `editWidthNeeded()` follows both widths. The narrowing relies on the app showing its row actions only in rows that `canEditRow` allows: an action in another row is not shown while the block is narrow. Without a group action the row actions keep their width, and a table without editing in place stays as before.
- **Confirm** (primary, mini, `check`) stands in the column `confirmColumn` names, below its field if it has one; while that column is hidden, or without `confirmColumn`, in the last column shown (never the group column or the row actions). It is off while a new row is empty or the message is an error, and named "Confirm {row}". Enter in a field (an input, a select, or the closed field of `l8c-select`, an element with `role="combobox"`) confirms, without Shift, Ctrl, Alt or Meta; a field that uses Enter itself keeps it, such as the open list of `l8c-select`, in which Enter picks an entry and the row stays in editing.
- **The X and Escape** discard: the table emits `editDiscarded`. A field that uses Escape itself keeps it: Escape first closes the open time list or the open list of `l8c-select`. The keys of the group cell and the group action belong to the group, also when the row in editing comes first in its group and holds these cells: Enter there does not confirm the row and Escape does not discard it. When Edit or the plus starts editing, the focus goes to the first field of the row; a row the app starts itself gets the focus from the app, for example in its next field. When editing ends, the focus goes back to the pencil or the plus that started it, unless the app moved the focus out of the table.
- **One row at a time:** starting another row while the row in editing has changes asks "Discard changes?" with "Your changes to {row} are not confirmed yet." (`l8c-confirm-dialog`). *Keep editing* returns to the first field of the row; *Discard changes* discards and starts the other row. Without changes the other row starts at once. A row the app starts itself, for example from a field in a cell template, follows the same rule when the app passes its start to `startEditing(start, keep?)` of the table (a `viewChild` of `L8cTableComponent`) instead of setting `editRow` itself: the table emits `editDiscarded` for the row in editing and runs `start`, with changes only after *Discard changes*; after *Keep editing* it runs `keep`, so the app can reset its field. A call while the question is still open ends the call before it as kept: its `keep` runs, then the new call waits for the answer, or, when the row has no changes any more, the question closes and the new call starts at once. So every call ends with `start` or `keep`, and an app that waits for one, for example a route guard, always gets an answer. An `editRow` the app sets to another row directly replaces the row in editing without the question.
- **A choice that opens a dialog:** a value chosen in the row in editing may need the app's own dialog instead of the row, for example a type that is booked as a period. The app then does not end the row itself but passes the opening of its dialog to `startEditing(start, keep?)`, and leaves `editRow` as it is for that choice. Without changes the table emits `editDiscarded` for the row and runs `start` at once. With changes it asks "Discard changes?" first: *Discard changes* emits `editDiscarded` and runs `start`; *Keep editing* keeps the row with its values and runs `keep`, in which the app puts its field back to the value of the row, and the focus returns to the first field of the row. A field bound to `editRow` with `ngModel` keeps the chosen value on screen until then, as its binding has not changed; `writeValue` of the field puts the value back. With `l8c-select` the app opens its dialog on `(valueChosen)`, a pick in the list, never the placeholder (see *Select: a choice*).
- **Message line** (`editMessage`, `{ tone: 'error' | 'warning', text, evenIfEmpty? }`): one line under the row in editing, across all columns but the group cell and the group action, which span it already. The `circle-alert` icon is in `--error` or `--warning`, the text in `--text`. Screen readers hear it with its tone ("Error: …"). An error turns Confirm off, a warning leaves it on. A new row that still equals its start values shows no message, unless the message has `evenIfEmpty: true`: for a reason that no value in the row can change, for example that no project can be booked on the day, the line shows at once. Confirm stays off in that row all the same, and it still counts as unchanged, so starting another row asks nothing.
- **Narrow widths** (`editMinWidth`, px, default `0`): when the columns do not fit into the width the table has, or that width is narrower than `editMinWidth`, Edit and the plus emit with `dialog: true`, and the app opens its dialog instead. The width is that of the table's box, with `stickyHeader` that of its container, which the box then reaches past. A row already in editing stays in the row. `editWidthNeeded()` of the table (a `viewChild` of `L8cTableComponent`, a signal) is the width in px the table needs for editing in place: the least width of its columns (see *Column widths*) and its 1px border on each side, `null` while editing is off. It follows the columns shown and the width of the row actions (see *Narrow block*). An app that makes room for the fields, for example by collapsing a side navigation, compares it, and its `editMinWidth`, with the width the table would have with the navigation open, not with the width it has now; else collapsing and opening the navigation alternate.
- **`editDialogChange`** tells the app this `dialog` before anyone clicks: once the table has measured its width, and again whenever it changes (the window, a side navigation, the columns shown, `editMinWidth`). The first value comes with the first rendering of the table, so the app can match its own controls before anything is painted, for example show a button that opens its dialog instead of a field that starts a row. Only with editing on; when editing turns off and on again, the table measures anew and tells the app once more, also the same value.
- **Screen readers** hear that Edit and the plus open a dialog: while they ask for one, the buttons of the pencil and the plus have `aria-haspopup="dialog"` (the `ariaHaspopup` of `l8c-button`). In row mode they have none, and the X never has it. The attribute follows the mode, like `editDialogChange`.
- Sorting and filtering stay the app's. Sorting by another column dissolves the groups as before; a new row then follows the row with the group action of its value. While it filters, the app keeps the row in editing in `data`, as a row that is not in `data` counts as new. A column hidden in the column menu shows no field. `rowClicked` is not emitted for the row in editing. Editing together with pagination is not designed.
- `editLabels` passes the texts in another language; a text left out keeps its English default: `edit`, `discard` (with `{row}`), `add`, `newRow` (with `{group}`), `confirm`, `confirmName`, `question`, `questionText` (with `{row}`), `discardButton`, `keepButton`, `error` and `warning`. `rowName` names a row in them; by default a row is named by the value of its first column shown.

```html
<l8c-table
  [columns]="columns"
  [data]="bookings()"
  groupBy="day"
  [canEditRow]="isBooking"
  canAddRow
  [placeholderRow]="isEmptyDay"
  [editRow]="draft()"
  [editMessage]="check(draft())"
  confirmColumn="status"
  (editRowRequested)="$event.dialog ? openDialog($event.row) : draft.set({ ...$event.row })"
  (addRowRequested)="$event.dialog ? openDialog() : draft.set(newBooking($event.value))"
  (editDialogChange)="editsInDialog.set($event)"
  (editConfirmed)="save($event); draft.set(null)"
  (editDiscarded)="draft.set(null)"
>
  <ng-template #groupActions let-value="value">…</ng-template>
  <ng-template l8cTableEdit="type" let-row let-isNew="isNew">
    <l8c-select
      #typeField
      ariaLabel="Type"
      [options]="isNew ? newTypes : types"
      [ngModel]="row.type"
      (ngModelChange)="pickType($event)"
      (valueChosen)="chooseType(row, $event, typeField)"
    />
  </ng-template>
  <ng-template l8cTableEdit="time" let-row>
    <l8c-time-picker hourLabel="Start hours" [value]="row.start" (valueChange)="change({ start: $event })" />
    <l8c-time-picker hourLabel="End hours" [value]="row.end" (valueChange)="change({ end: $event })" />
  </ng-template>
</l8c-table>
```

```ts
table = viewChild.required(L8cTableComponent);
draft = signal<Booking | null>(null);
editsInDialog = signal(false);
isEmptyDay = (row: Booking): boolean => !row.type;

change(patch: Partial<Booking>): void {
  this.draft.update((row) => row && { ...row, ...patch });
}

startOn(day: string, type: string): void {
  this.table().startEditing(() => this.draft.set({ ...newBooking(day), type }));
}

pickType(type: string): void {
  if (!opensDialog(type)) {
    this.change({ type });
  }
}

chooseType(row: Booking, type: string, field: L8cSelectComponent): void {
  if (opensDialog(type)) {
    this.table().startEditing(
      () => this.openTypeDialog(row.day, type),
      () => field.writeValue(row.type),
    );
  }
}
```

### Timeline

`l8c-timeline` shows the availability of a team over a period, one row per person. Every day has two half columns, so an entry can start at noon (`startsAtNoon`) or end at noon (`endsAtNoon`); a single day with both covers the afternoon. Absent beats requested beats present on the same half-day. Entries of one state in a row form one bar, and an absence or a request continues across weekends and closed days when it goes on after them, also at the start and the end of the period: there the working day outside the period counts (closed days outside it only when they are in `closedDays`). With `showPresent` (default) every working half-day without an entry is present; weekends and `closedDays` never are. The page owns the period, the level and any filter; the timeline sorts the names.

- **Period:** `from` and `to` are ISO dates (or `Date`), both inclusive. Without `from` the period starts on the first day of the month of `today`, and without `to` it ends on the last day of that month, so set both for a period outside the current month. `today` (ISO date or `Date`, default the local current date, read once when the timeline is created) is the day that is marked; bind it on a page that stays open over midnight. A `to` before `from` shows that one day; a period longer than 366 days is cut to 366 days with a warning.
- **Level:** `days` (default) shows a month, an ISO week and a day row, `weeks` a month and a week row, `months` a year and a month row. The days share the width of the component, at least 26, 8 or 2px a day; a longer period scrolls sideways under the sticky names. Labels shorten with the space (December 2026, Dec 2026, Dec; Week 50, W50); a `weekLabel` or `weekShortLabel` longer than the English one needs about 9px more per letter.
- **Order:** the rows are sorted by name, A to Z (`Intl.Collator` of `lang`: case and accents aside, numbers by value), and a switch in the corner above the names turns the order to Z to A and back (an arrow and the current order, 22px high). Rows with `pinned` (for example the own row) stay first in their given order; equal names keep it too. `[(sort)]` (`asc` default, `desc`) sets and follows the order; a filter of the page keeps it. `sortable="false"` keeps the given order and hides the switch.
- **Column lines:** a thin `--border-strong` line at the start of every day, week or month of the level runs from the top of the lowest header row (the day, week or month row) through all rows, behind the hatching, the bars and the today line. In that header row the lines take the place of the cell borders. A month that starts inside a week carries its line on through the week row, as a year line runs into the month row.
- **Marks:** weekends and closed days are hatched while a day is at least 6px wide, today is a 2px `--primary` line with its weekday and date in bold `--eyebrow-color` (fallback `--primary`), and bars from 76px on show their state. `showLegend` (default) explains the marks above the grid; it lists present only while `showPresent` is on.
- **Texts:** `lang` (`en` default, `de`) names the months and weekdays. Every text is an input with an English default: `presentLabel`, `absentLabel`, `requestedLabel`, `halfDayLabel`, `closedLabel`, `todayLabel`, `weekLabel`, `weekShortLabel` (a German page passes `KW`), `fromNoonLabel`, `untilNoonLabel`, `rangeSeparator`, `emptyLabel`, `ariaLabel` and for the switch `sortLabel` (its accessible name, read with the current order: "Sort names: A–Z"), `sortAscLabel` and `sortDescLabel`.
- **Accessibility:** the timeline is a `group` named by `ariaLabel`. Absent and requested bars are focusable images named by their text, for example "Ada: Absent, Mon 08 Mar 2027 (from noon) to Fri 12 Mar 2027", which `l8cTooltip` shows on hover and focus; a bar that gets keyboard focus scrolls into view next to the names. The sort switch is a button and the first tab stop. Present bars, hatching, the today line, the column lines, the legend swatches and the cells of the week and day rows are `aria-hidden`; the year and month rows and the switch stay readable. When the grid scrolls sideways without an absent or requested bar, the grid itself is a focusable `region` named by `ariaLabel`, so the keyboard can scroll it. In forced colors (high contrast) absent is filled with `Highlight`, requested striped in `CanvasText`, present outlined in `GrayText`, today is a `Highlight` line and the column lines are `GrayText`.

```ts
team: TimelineRow[] = [
  {
    id: 'ada',
    name: 'Ada',
    suffix: '(you)',
    pinned: true,
    entries: [{ from: '2027-03-08', to: '2027-03-12', state: 'absent', startsAtNoon: true }],
  },
  { id: 'ben', name: 'Ben', entries: [{ from: '2027-03-22', to: '2027-03-24', state: 'requested' }] },
  { id: 'chris', name: 'Chris', entries: [] },
];
closed: TimelineClosedDay[] = [{ date: '2027-03-19', label: 'Office closed' }];
```

```html
<l8c-timeline [rows]="team" from="2027-03-01" to="2027-03-31" level="days" [closedDays]="closed" />
```

### File input, copy field and status

- `l8c-file-input`: `variant="dropzone"` (default) is a dashed area with the `upload` icon, `dropLabel`, a secondary mini `buttonLabel` and the `files` listed below with size and a remove button; `variant="button"` is just a button (`buttonAction`, `buttonIcon`) that opens the file dialog. `(filesChange)` gets `File[]` (one unless `multiple`); `accept` only filters the dialog, so validate type and size in the host and show the result through `error`. The native input stays hidden in the DOM.
- `l8c-copy-field`: a read-only value (ID, link, token) styled like a disabled input with a copy button at its right end. Only the button copies and is a tab stop; after copying the icon shows a check for 2 s and `copiedMessage` is announced through a live region. `(copiedValue)` reports the copy.
- `l8c-status`: workflow statuses Draft, Ready, Open, In Progress, Completed, Done and Archived use the `--status-<name>` and `--status-<name>-bg` tokens with `--status-border`; other known statuses (Scheduled, Sent, Approved, Pending, Overdue, …) map to a tone; `tone` overrides. The element carries `data-status` or `data-tone`. Every token has a fallback, so the chip works without the status tokens.

### Date, time, duration, year and month

- `l8c-date-picker` replaces the browser's native `type="date"`: the field is a button that opens a calendar (weeks start on Monday, arrows move by day and week, PageUp/PageDown by month, Enter picks, Escape closes). `min` / `max` are ISO dates and also appear as attributes on the field. `today` (ISO date or `Date`) is the day the calendar marks as today and the Today button fills; the month and year views mark its month and year. Without it, today is the browser's local date. An application that counts its days in another time zone than the browser's passes its own date, and the mark follows when it changes while the calendar is open. `lang` (`en`, `de`) picks the month names, `todayLabel`, `clearLabel`, `openLabel`, `prevLabel`, `nextLabel` are the translated texts. Works with `[(value)]` and as a form control. `formatDate(iso, lang)` and the `l8cFormatDate` pipe render the platform notation. The calendar is as wide as the field, between 236px (narrowest readable width) and 284px. `open()` opens the calendar from code, on the current value (or today) with the keyboard focus in the day grid, for example when a "New entry" dialog should start with the date; it does nothing while the picker is disabled or already open. `close()` closes it without moving the focus.
- `l8c-year-month-picker` picks a year or a month with one click in an overview, made for the header of a card (`slot="title-addon"` of `l8c-card`, see *Card header*). `kind="year"` takes and reports a year as number (`2026`), `kind="month"` a month as `"YYYY-MM"` (`"2026-12"`), shown as “December 2026” in `lang` (`en`, `de`); `min` and `max` have the same type. Without a value it shows the current year or month and reports nothing. `today` (ISO date or `Date`, default the browser's local date) sets which year or month is the current one: the one shown without a value, marked in the panel and filled by the footer action, as on the date picker. The value is a framed control in body size (`--font-size-base`, medium, 28px high), a step below the card title; the arrows beside it (`stepper`, default on) step one year or month and stop at `min` and `max`. The panel is the month and year view of `l8c-date-picker` (same grids, marking and keys): `kind="year"` shows a block of twelve years, `kind="month"` the months of a year, whose title opens the years. Enter, Space or ArrowDown on the value opens it with the focus on the chosen value; Escape goes back from the years to the months, otherwise closes. The panel starts at the left arrow and is as wide as arrows and value, between 200px and 284px. Texts: `chooseLabel`, `prevLabel`, `nextLabel`, `currentLabel` (defaults by kind: “Choose year”, “Previous month”, “This year”, …), `chooseYearLabel`, `prevYearLabel`, `nextYearLabel`, `prevYearsLabel`, `nextYearsLabel`. Works with `[(value)]` and as a form control; `open()` and `close()` as on the date picker.
- `l8c-time-picker`: two typed segments (hours stop at 23, minutes at 59, `:` and the arrows jump) plus a clock button that lists every `step` minutes (default 30), in a list as wide as the field (96px to 120px). The times in the list are centred and look like the entries of the list of `l8c-select`: hover in `--text-hover`, the selected time semibold in `--text-active` with a 1px line in `--text-active-border`. Emits `HH:MM`, or `""` while both segments are empty.
- `l8c-duration-input`: four segments that fill from the left and hand over on their own; days up to 365. Emits `DD:HH:MM:SS` with empty segments as zero, `""` while nothing is filled; `readOnly` renders the value as text; `legacyHint` shows a stored value that is no duration. `parseDuration`, `formatDuration`, `durationToSegments` and `durationFromSegments` are exported.
- Typing over a value, in both: a segment selects its text when it gets the focus (a click, Tab, `:` or the jump from the segment before), so the digits typed replace it: a click into the hours of 09:00 and 1, 0, 3, 0 give 10:30. A second click puts the caret into the segment; a digit typed into a full segment then starts it anew.

### Brand editor

`l8c-brand-editor` edits a `BrandConfig` (name, description, logos and favicon, 19 color tokens per theme, typography, design tokens). **The host owns the data**: the editor keeps only the draft and reports intents, the host loads and stores and then passes the new `configs` / `config` back in.

```ts
<l8c-brand-editor
  [configs]="items"                 // BrandConfigItem[]: { id, name, isCurrent }
  [selectedId]="selectedId"
  [config]="storedConfigOfSelection"
  [defaults]="defaults"             // readBrandDefaults(): the stylesheet values in use
  [activeTheme]="theme"
  [saving]="busy"
  [labels]="translate.instant('brandEditor')"
  [cancelLabel]="'Cancel'" [deleteLabel]="'Delete'"
  (selected)="open($event)"         // after the discard check; null = nothing selected
  (created)="create($event)"        // with the default name
  (saved)="save($event)"            // the compact draft (only filled values)
  (activated)="activate($event)"
  (deleted)="remove($event)"        // after the delete confirmation
  (preview)="applyBrand($event, theme)"  // every change; null while nothing is selected
/>
```

- Switching or creating while the draft is dirty asks first; delete always asks, with a stronger message for the active configuration. "Unsaved changes" badge; Save needs a selection, a change and a name; Activate only for a saved, inactive configuration. `draft` resumes an unsaved draft after navigating back.
- Helpers: `applyBrand(config, theme, root?)` writes the config as CSS custom properties (status colors bring their pill tint and border, `primary` sets `--primary-rgb`, radius `lg` sets `--surface-radius`; `null` removes them), `readBrandDefaults()` reads the stylesheet values of both themes, `mergeBrandConfig()` and `compactBrandConfig()` combine and trim configs.
- Logos PNG, JPEG, WebP or SVG, favicon PNG, SVG or ICO, each up to 200 KB, stored as data URLs.
- `labels` takes the l8c-survey `brandEditor` translation object as it is (English defaults built in, see `BRAND_EDITOR_LABELS`); `{{name}}` is replaced with the configuration name.

### Toasts

`L8cToastService` (provided in root) holds the toasts; `l8c-toast-container` renders them fixed below the top navigation, top right by default, oldest first. Place the container once in the app shell, outside any layout switch, so toasts show on every page and survive navigation.

```ts
import { L8cToastContainerComponent, L8cToastService } from '@l8c/ui';

@Component({
  selector: 'app-root',
  imports: [L8cToastContainerComponent],
  template: `
    <router-outlet />
    <l8c-toast-container [dismissLabel]="'Close'" />
  `,
})
export class App {}

@Component({ /* … */ })
export class SaveBarComponent {
  private toasts = inject(L8cToastService);
  save() {
    this.toasts.success('Draft saved.');
  }
}
```

- `info(message, duration?)` and `success(message, duration?)` close after `DEFAULT_TOAST_DURATION` (2600 ms); `setDuration(ms)` changes the default for the app, e.g. from its runtime configuration.
- `error(message)` stays until the user dismisses it, so it cannot vanish unread; only error toasts have a dismiss button, whose accessible name and tooltip is the container's `dismissLabel`.
- `role="status"` for info and success, `role="alert"` for errors. Toasts let clicks through to the page; only the dismiss button takes them.
- `position="top-center"` centres the container below the top navigation instead and stacks the toasts in the middle, so a message appears in the upper third in the middle of the screen. Centred toasts are as wide as at the top right: up to 420px, on a narrow screen the viewport less `--spacing-lg` on each side.
- Messages are finished strings: pass translated values from the host app.

## Theming

Components style themselves through CSS custom properties and ship with fallback values, so nothing needs to be configured to get started. To match your brand, define the tokens on `:root` (or any ancestor element) in your global stylesheet:

```css
:root {
  /* Colors */
  --primary: #2a7ab8;
  --primary-hover: #3d8ecb;
  --primary-dark: #1d5d92;
  --primary-rgb: 42, 122, 184;
  --on-primary: #ffffff;
  --bg: #0b1220;
  --surface: #121b2d;
  --surface-2: #0f1726;
  --surface-3: #1a2436;
  --text: #e6e9f2;
  --text-muted: #98a3b8;
  --text-faint: #5b6678;
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);
  --error: #e5484d;
  --success: #30a46c;
  --warning: #f5a524;
  --eyebrow-color: #389bd6; /* light theme: #134e7a */

  /* Glass cards (l8c-card surface="glass"); light theme: rgba(255, 255, 255, 0.62) / 0.85 */
  --glass-bg: rgba(255, 255, 255, 0.07);
  --glass-border: rgba(255, 255, 255, 0.14);
  --glass-blur: 12px;
  --glass-shadow: 0 4px 24px rgba(0, 0, 0, 0.18);

  /* Availability (l8c-timeline) */
  --availability-present-bg: rgba(16, 185, 129, 0.24); /* light theme: rgba(16, 185, 129, 0.20) */
  --availability-present-border: rgba(16, 185, 129, 0.80); /* light theme: #059669 */
  --availability-absent: #7c3aed;
  --on-availability-absent: #ffffff;
  --availability-absent-border: #a78bfa; /* light theme: #6d28d9 */
  --availability-requested-stripe: rgba(255, 149, 0, 0.45); /* light theme: rgba(255, 149, 0, 0.55) */
  --availability-requested-bg: rgba(255, 149, 0, 0.12); /* light theme: rgba(255, 149, 0, 0.14) */
  --availability-requested-border: #ff9500; /* light theme: #d97706 */
  --availability-off-stripe: rgba(152, 163, 184, 0.18); /* light theme: rgba(100, 116, 139, 0.24) */

  /* Typography */
  --font-family: 'Inter', system-ui, sans-serif;
  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;

  /* Shape & spacing */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
  --space-2xs: 0.25rem;
  --space-xs: 0.5rem;
  --space-sm: 0.75rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;

  /* Motion */
  --transition-fast: 120ms ease;
  --transition-base: 200ms ease;
}
```

Only override what you need. Search the component stylesheets under [shared-components/projects/l8c-ui](shared-components/projects/l8c-ui) for `var(--` to see every token a component reads.

## Compatibility

| `@l8c/ui` | Angular |
| --- | --- |
| 1.x | 22.x |

## Development

The Angular CLI workspace lives in [shared-components/](shared-components/):

```bash
cd shared-components
npm install
```

| Script | Purpose |
| --- | --- |
| `npm run build` | Production build of the library (output in `dist/l8c-ui`) |
| `npm run build:dev` | Development build |
| `npm run watch` | Rebuild on change (for local linking) |
| `npm test` | Run unit tests (Vitest) |
| `npm run pack` | Create a tarball from `dist/l8c-ui` |
| `npm run publish:local` | Build and pack in one step |

### Testing changes in a consuming app

Build and pack the library, then install the tarball in your app:

```bash
npm run publish:local
# in the consuming app:
npm install ../l8c-ui/shared-components/dist/l8c-ui/l8c-ui-<version>.tgz
```

## Releasing

Releases use npm [staged publishing](https://docs.npmjs.com/staged-publishing/) with [trusted publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC, no tokens). Merging a commit into `main` that bumps `version` in [projects/l8c-ui/package.json](shared-components/projects/l8c-ui/package.json) triggers the [publish workflow](.github/workflows/cd-publish-npm.yml), which builds and tests the library, packs the tarball once, uploads exactly this file to npm's staging queue with a provenance attestation, tags the commit (`vX.Y.Z`) and creates a GitHub release with the tarball, its checksums and the matching [CHANGELOG.md](CHANGELOG.md) section as notes. Merges that leave the version unchanged do nothing.

The staged version is **not installable** until a maintainer approves it with two-factor authentication. This keeps a compromised CI run or GitHub account from shipping a release on its own.

To release:

1. Bump `version` in `projects/l8c-ui/package.json` following [Semantic Versioning](https://semver.org/).
2. Move the **Unreleased** entries in `CHANGELOG.md` under the new version and date.
3. Open a pull request and merge it into `main`.
4. Compare the SHASUM npm shows for the staged version with the SHASUM in the summary of the publish run, and approve only if they are equal, on [npmjs.com](https://www.npmjs.com/package/@l8c/ui) or from a terminal:

   ```bash
   npm stage list @l8c/ui
   npm stage approve <stage-id>
   ```

The GitHub release carries the tarball the workflow built and a file with its checksums. After the approval the [verify workflow](.github/workflows/cd-verify-npm.yml) compares the version on npm with them and checks its provenance; [SECURITY.md](SECURITY.md#verifying-a-release) shows how to repeat that for an installed version.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and coding conventions, and note that this project follows a [Code of Conduct](CODE_OF_CONDUCT.md).

Found a security issue? Please follow the process in [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

[MIT](LICENSE) © 2026 Layer8 Consulting GmbH

The icons of `l8c-icon` come from [Lucide](https://lucide.dev) (ISC License, parts MIT from Feather). [THIRD_PARTY_NOTICES.md](shared-components/projects/l8c-ui/THIRD_PARTY_NOTICES.md) lists what the package contains from others; the license texts are in [licenses/](shared-components/projects/l8c-ui/licenses) and ship with the package.
