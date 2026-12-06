# Avero UI

Standalone Angular components with typed forms, data tables, overlays, media and
light/dark themes. `projects/avero-ui` is the reusable package; `projects/playground`
is its documentation app with SSR and hydration.

## Local development

Use a Node version supported by `package.json` (22.22.3+, 24.15+ or 26+) and npm.

```powershell
npm ci
npm run build:lib
npm start
```

Open http://localhost:4200. Playground development resolves component sources;
its tests resolve the built package, so rebuild the library after changing it
before running playground tests.

## Build and verification

```powershell
npm run check
```

This builds the library and production playground, runs library and playground
tests, checks rendered routes/metadata/cache over HTTP, and verifies the built
package's public entrypoints and shared class identities.

For focused work, use `npm run test:lib`, `npm run test:playground`, or
`npx ng test avero-ui --watch=false --include=<component-test-path>`.
`npm run test:ssr` and `npm run test:package` require current build output.

```powershell
npm run build
npm run serve:ssr:playground
```

Open http://localhost:4000. Deploy both `dist/playground/browser` and
`dist/playground/server`. See [VPS deployment](deploy/vps/README.md) or
[Docker deployment](deploy/docker/README.md).

## Use the component package

The package name in this checkout is `avero-ui`. Build a local tarball to try it
in another application:

```powershell
npm run build:lib
npm pack ./dist/avero-ui --pack-destination ./dist
```

Install the generated `.tgz` in the consuming app, then use public component
paths to keep lazy screens small:

```typescript
import { AvInput } from 'avero-ui/input';
import { AvButton } from 'avero-ui/button';
```

The aggregate `avero-ui` import remains supported. Angular peers must match the
ranges in the package manifest. Chart.js is an optional peer: install it only
when using `AvChart`. Import `avero-ui/styles/theme` in global SCSS for the shared
palette and set `data-theme="dark"` on `<html>` for dark mode.

See the [component documentation](projects/avero-ui/README.md) and playground
examples for actual inputs, outputs and typed templates. A public release still
requires the maintainer to choose package metadata, licensing and publication.

## Agent skill

[avero-ui-build](skills/avero-ui-build/SKILL.md) helps an agent build application
screens with the real library API. It includes a compilable starter with a typed
form, searchable table, dialog and notifications, plus focused API references.
Install it in the current user's Codex skills directory:

```powershell
npm run agents:install
```

It respects `CODEX_HOME`. To choose another skills directory, pass
`-- --destination <directory>`. Other agents can read `SKILL.md` directly. The
built npm package also includes the skill and installer:
`node node_modules/avero-ui/scripts/install-agent-skills.mjs`.

Example prompt: `$avero-ui-build Zbuduj panel klientów z wyszukiwaniem, tabelą i formularzem w dialogu`.
Repository maintenance guidance is in [AGENTS.md](AGENTS.md).
