# Avero UI workspace

This repository contains the standalone Angular component library `avero-ui`
in `projects/avero-ui` and its SSR documentation playground in `projects/playground`.
Use the Node versions declared in the root `package.json`.

## Building applications with Avero UI

Read `skills/avero-ui-build/SKILL.md` when creating a consuming application or
screen. It contains verified API references and a working starter with forms,
tables, dialogs and notifications. Use public component entrypoints such as
`avero-ui/input`; the aggregate `avero-ui` API remains supported. Check the
installed package's declarations when its version differs from this checkout.

## Working on this repository

- Component sources, templates, styles and focused tests live together under
  `projects/avero-ui/src/lib/<component>`.
- Each public component has a secondary entrypoint at
  `projects/avero-ui/<component>/ng-package.json`, pointing to the component's
  `public-api.ts`. The root `src/public-api.ts` aggregates these entrypoints.
  Imports between components use public entrypoints so services and directives
  have one identity in the built package.
- Playground examples use narrow imports and lazy routes. Keep route paths,
  visible headings, `seo.data.ts` and sidebar links in sync.
- The playground app resolves component source files during development;
  playground tests resolve the built package. Build the library before running
  playground tests. Library tests use source aliases.
- Shared colors live in `src/styles/theme.scss` within the library. Preserve
  component CSS variable overrides and body-mounted overlay inheritance.
- Keep browser-only work in render callbacks and clean up timers/listeners on
  destruction. IDs rendered during SSR must be scoped to the application, not
  to a process-global counter.

Run focused behavioral tests for the changed component. Use `npm run check` for
the complete production build, library/playground tests, HTTP SSR checks and
built package import checks. `npm run test:ssr` starts its own temporary server;
it requires a current playground build. Build output lives in `dist`.
