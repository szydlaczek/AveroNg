# Integration, theming, and SSR

## Consume the package actually available

In this checkout, `projects/avero-ui/package.json` describes the library, `ng-package.json` describes its build, and the root/test TypeScript configuration resolves `avero-ui` and its public subpaths to `dist/avero-ui`. The app configuration can override these with source aliases. Build the library before the complete playground checks:

```powershell
npm run build:lib
npx ng build playground --configuration production
npx ng test avero-ui --watch=false
npx ng test playground --watch=false
npm run test:ssr
```

Read the current package scripts before running these commands; a consumer app has different commands. `test:ssr` requires a fresh playground production build.

For another app, use its existing installed package, an available package release, or a local tarball. For example, after building this checkout, create a tarball from `dist/avero-ui` with `npm pack` and install the produced file in the consuming app. Check actual peer ranges instead of silently upgrading Angular or replacing the app's build system. Do not copy the entire playground to obtain components.

Use the public per-component entrypoints for smaller lazy-route dependencies:

```typescript
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';
import { AvTable } from 'avero-ui/table';
```

The aggregate `avero-ui` entrypoint remains available for compatibility. Check the installed version's exports before using subpaths. Native Avero fields retain native value accessors; custom form controls implement `ControlValueAccessor`. Import `ReactiveFormsModule` for typed reactive forms, or `FormsModule` for `ngModel`. Do not bind the same control to both forms strategies.

## Theme at the document root

The optional shared theme is an SCSS entrypoint:

```scss
@use 'avero-ui/styles/theme';

body {
  margin: 0;
  background: var(--av-background);
  color: var(--av-text);
  font-family: system-ui, sans-serif;
}
```

Use `data-theme="dark"` on `<html>` for graphite surfaces, or `data-theme="light"` for the light palette. Apply the attribute to `<html>`, rather than one page container, because tooltip/dynamic overlay content can be attached to `document.body`.

Compose app styles from `--av-background`, `--av-surface`, `--av-surface-muted`, `--av-surface-hover`, `--av-text`, `--av-text-strong`, `--av-text-muted`, `--av-border`, `--av-border-strong`, `--av-primary`, and `--av-primary-soft`. For filled accent buttons with light text, use `--av-primary-solid` with `--av-on-solid`: the `--av-primary` token becomes a bright text/focus accent in dark mode.

Public component tokens take precedence over shared semantic defaults. Prefer those scoped overrides over reaching into component internals. Check `projects/avero-ui/src/styles/theme.scss` and the component's `.scss` for the installed vocabulary.

The playground's `theme.service.ts` and `index.html` show persisted light/dark preferences with system fallback. They are application code, not library exports. Adapt them when the target app needs a toggle; do not import a nonexistent `ThemeService` from `avero-ui`.

## SSR and browser-only behavior

Keep initial markup and IDs deterministic across server and client. For repeated controls and overlays, pass stable domain-derived `inputId` values. Initialize local-storage or media-query state after hydration; an early head script can apply theme colors before paint. Browser storage can be blocked, so retain a functioning in-memory fallback.

Put DOM measurement, observers, canvas work, and native `showModal()`/popover calls in browser render callbacks such as `afterNextRender`, not module initialization or the first server render. Existing Avero overlays manage their native browser lifecycle; control them through their public API. Clean up application observers, listeners, and subscriptions when their view is destroyed.

## Keep optional features lazy

Chart.js is an optional peer dependency. Install `chart.js` in a consuming app
when it uses `AvChart`; an application using only the other components does not need it.

Use `loadComponent` for substantial routes when that fits the app's routing. Keep chart screens separate from a simple form or CRUD screen. Import only the standalone classes the screen uses from their public per-component paths; verify the production output before claiming separate download chunks, because the aggregate flat entrypoint can still produce a shared chunk.

`AvChart` imports Chart.js during a browser render callback and handles SSR without creating a canvas chart server-side. Do not add a global `chart.js/auto` import merely to use `AvChart`. Use immutable `data`/`options` references to update it; `refresh()` exists for intentional in-place edits. Chart labels/grids require concrete color values in options; CSS variables alone do not color the canvas. Supply a textual summary or data table as the accessible alternative.
