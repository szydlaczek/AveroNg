import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Loading partial Angular declarations in Node needs the JIT compiler. This check
// uses the real built FESM files, independently of workspace TypeScript aliases.
import '@angular/compiler';

const directory = resolve(dirname(fileURLToPath(import.meta.url)), '../dist/avero-ui');
const manifest = JSON.parse(await readFile(resolve(directory, 'package.json'), 'utf8'));
const load = (entry) => import(pathToFileURL(resolve(directory, entry.default)).href);
const root = await load(manifest.exports['.']);
let entries = 0;
let symbols = 0;
for (const [path, entry] of Object.entries(manifest.exports)) {
  if (path === '.' || !entry.default?.endsWith('.mjs')) continue;
  const component = await load(entry);
  for (const [name, value] of Object.entries(component)) {
    assert.ok(Object.hasOwn(root, name), `${path}: ${name} is missing from the root API`);
    assert.equal(root[name], value, `${path}: ${name} has a different identity in the root API`);
    symbols++;
  }
  entries++;
}
assert.ok(entries > 0, 'No public component entrypoints were built');
assert.ok(root.AvInput && root.AvTable && root.AvDialog, 'Expected components are missing');
assert.equal(manifest.peerDependenciesMeta?.['chart.js']?.optional, true);
await readFile(resolve(directory, manifest.exports['./styles/theme'].default), 'utf8');
await readFile(resolve(directory, 'skills/avero-ui-build/SKILL.md'), 'utf8');
await readFile(resolve(directory, 'scripts/install-agent-skills.mjs'), 'utf8');
console.log(
  `Built package verified: ${entries} entrypoints, ${symbols} shared runtime exports, theme and agent skill.`,
);
