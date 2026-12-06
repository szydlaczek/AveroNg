import { execFileSync } from 'node:child_process';
import { cp, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(
  process.execPath,
  [
    join(root, 'node_modules/@angular/cli/bin/ng.js'),
    'build',
    'avero-ui',
    '--configuration',
    'production',
  ],
  { cwd: root, stdio: 'inherit' },
);

// ng-packagr only permits assets inside the library project. Keep the skill's
// versioned source at the repository root and copy it into the finished package.
const output = join(root, 'dist/avero-ui');
await mkdir(join(output, 'skills'), { recursive: true });
await mkdir(join(output, 'scripts'), { recursive: true });
await cp(join(root, 'skills/avero-ui-build'), join(output, 'skills/avero-ui-build'), {
  recursive: true,
});
await cp(
  join(root, 'scripts/install-agent-skills.mjs'),
  join(output, 'scripts/install-agent-skills.mjs'),
);
console.log('Included the Avero UI agent skill and installer in the built package.');
