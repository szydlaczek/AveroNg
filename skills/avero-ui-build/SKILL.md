---
name: avero-ui-build
description: Build or extend Angular application screens with Avero UI, using its real standalone components, forms, data tables, overlays, and light/dark theme. Use for applications consuming Avero UI; implementation of the component library itself needs its source and tests instead.
---

# Build with Avero UI

Turn the requested product workflow into working Angular screens using the installed Avero UI API. Preserve the application's routing, state, styling, and data conventions. Avero UI supplies components; it does not supply an application backend, authentication, domain models, or a full page-layout framework.

## Establish the integration

- Inspect the target application's `package.json`, Angular configuration, and existing routes. Use the actual installed package name and peer versions. This checkout currently builds the package `avero-ui`; do not assume a public npm release or a differently scoped package exists.
- In an Avero UI source checkout, identify its root from the working directory or a user-provided location, then verify `projects/avero-ui/src/public-api.ts` exists. The skill may be installed elsewhere: repository paths below are relative to that verified checkout, not to this skill folder.
- In a consuming app, inspect the installed package's exports and declaration files. Prefer those over this skill's examples if versions differ. Prefer public per-component paths such as `avero-ui/button` for lazy screens; the aggregate `avero-ui` entrypoint remains compatible. Import classes directly into standalone component `imports`; no aggregate Avero module is needed.
- For installation, local builds, theming, SSR, and lazy charts, read [integration.md](references/integration.md).

## Choose the building blocks

Use [components.md](references/components.md) when selecting components or checking required inputs. Its source map points to the exact implementation and playground example to inspect for less common APIs. Read only the components needed for the screen.

- Build the application shell with semantic HTML, CSS grid/flex, and Angular Router. Use Avero components inside the shell; do not copy the documentation sidebar or invent an `AvLayout`/`AvAppShell` component.
- Prefer native `<input avInput>`, `<textarea avTextarea>`, and `<button avButton>` for their native semantics. The library's composed controls integrate through Angular forms.
- A useful starting point for a dashboard or CRUD screen is [workspace-page.ts](assets/workspace-page.ts) with [workspace-page.scss](assets/workspace-page.scss). It demonstrates a responsive shell, typed reactive form, table custom cells, controlled dialog, and mounted toast. Copy only the parts that fit the user's app.
- For server paging, fixed-size virtualization, controlled overlays, and chart examples, read [recipes.md](references/recipes.md).

## Implement the requested behavior

Keep state typed. Use stable IDs for lists and table `trackBy`, computed state for filtering/derived data, and new array/object references when changing values supplied to OnPush components. Avero component inputs are Angular inputs, not arbitrary HTML attributes.

Forms need visible labels, relevant autocomplete, validation messages, and an actual submit action. `AvButton` defaults to `type="button"`; use `type="submit"` explicitly for submitting a form. Required inputs such as `inputId` and `label` must be supplied to composed controls. Set disabled state through the reactive form when it owns the control.

Connect actions to the application's real state or service. The starter deliberately keeps members in memory and labels this behavior; replace that store when persistence is part of the task. Emit a success notification after the operation succeeds, and keep loading, empty, and error states usable. For searchable server data, cancel superseded requests or ignore stale responses.

Theme through the shared semantic tokens and documented `--av-<component>-*` overrides. Set the theme attribute on `<html>` so body-mounted overlays inherit it. Preserve focus and keyboard behavior when composing controls; custom templates still need meaningful labels and text equivalents.

## Verify the resulting screen

Run the target app's relevant type/template checks and production build. Exercise the user workflow, including validation, empty/error states, keyboard operation, narrow layout, and both themes when supported. For SSR apps, verify a server render and hydration before relying on browser-only APIs. Check output sizes for a performance-sensitive change; importing a standalone symbol does not by itself prove a separate network chunk.

When working in this source checkout, build `avero-ui` before the complete playground checks: the root/test TypeScript paths resolve `dist/avero-ui`, while the app configuration may use source aliases for development. Keep library tests separate from playground tests. Report the checks actually run and any remaining failures rather than treating a passing component build as a complete application test.
