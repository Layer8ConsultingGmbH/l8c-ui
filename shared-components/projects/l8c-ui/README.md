# @l8c/ui

Standalone Angular UI components by [Layer8 Consulting](https://l8c.io). Signal-based, tree-shakeable and themeable through CSS custom properties.

## Installation

```bash
npm install @l8c/ui
```

Peer dependencies: `@angular/common`, `@angular/core`, `@angular/forms` and `@angular/platform-browser` `^22.0.0`.

## Usage

```ts
import { Component } from '@angular/core';
import { L8cButtonComponent } from '@l8c/ui';

@Component({
  selector: 'app-save-bar',
  imports: [L8cButtonComponent],
  template: `<l8c-button action="primary" (clicked)="save()">Save</l8c-button>`,
})
export class SaveBarComponent {
  save() {}
}
```

## Components

`l8c-button`, `l8c-card`, `l8c-input`, `l8c-number-input`, `l8c-checkbox`, `l8c-radio`, `l8c-select`, `l8c-dropdown`, `l8c-search-field`, `l8c-table`, `l8c-pagination`, `l8c-carousel`, `l8c-dialog`, `l8c-confirm-dialog`, `l8c-navigation-bar`, `l8c-side-nav`, `l8c-account-menu`, `l8c-product-switcher`, `l8c-icon`, `l8c-spinner`, `l8c-toast` / `l8c-toast-container` (with `L8cToastService`), `l8c-color-input`, `l8c-brand-editor` (with `applyBrand`, `readBrandDefaults`), `l8c-date-picker` (with `formatDate`), `l8c-time-picker`, `l8c-duration-input` (with `parseDuration`), `l8c-file-input`, `l8c-copy-field`, `l8c-status`, `l8c-notice`, `l8c-timeline`, `l8cTooltip` (directive)

## Entry points

Every symbol can be imported from `@l8c/ui`. Every component is also an entry point of its own, for example `@l8c/ui/actions/button` or `@l8c/ui/forms/date-picker`, each built into its own file, so a bundler can load the components of a lazy route together with that route. The entry points are listed in the [repository README](https://github.com/Layer8ConsultingGmbH/l8c-ui#entry-points).

## Theming

Components read CSS custom properties such as `--primary`, `--surface`, `--text`, `--border`, `--font-family` and `--radius-md`, each with a built-in fallback. Define them on `:root` in your global stylesheet to apply your own design tokens.

## Documentation

Full documentation, the token reference and the development guide live in the [GitHub repository](https://github.com/Layer8ConsultingGmbH/l8c-ui).

## License

[MIT](https://github.com/Layer8ConsultingGmbH/l8c-ui/blob/main/LICENSE) © 2026 Layer8 Consulting GmbH

The icons of `l8c-icon` come from [Lucide](https://lucide.dev) (ISC License, parts MIT from Feather); see `THIRD_PARTY_NOTICES.md` and `licenses/` in this package.
