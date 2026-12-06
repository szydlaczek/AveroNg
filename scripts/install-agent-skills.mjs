import { cp, mkdir, readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--destination')) {
  throw new Error(
    'Usage: node scripts/install-agent-skills.mjs [--destination <skills-directory>]',
  );
}
const source = resolve(dirname(fileURLToPath(import.meta.url)), '../skills');
const destination = args.length
  ? resolve(args[1])
  : join(process.env['CODEX_HOME'] || join(homedir(), '.codex'), 'skills');

const entries = await readdir(source, { withFileTypes: true });
for (const entry of entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))) {
  const skill = join(source, entry.name);
  const instructions = await readFile(join(skill, 'SKILL.md'), 'utf8');
  if (!instructions.startsWith('---') || !instructions.includes(`name: ${entry.name}`)) {
    throw new Error(`Invalid skill metadata: ${entry.name}`);
  }
  const target = join(destination, entry.name);
  if (resolve(target) === resolve(skill) || resolve(destination).startsWith(resolve(skill))) {
    throw new Error('Choose a destination outside the source skill.');
  }
  await mkdir(destination, { recursive: true });
  await cp(skill, target, { recursive: true });
  console.log(`Installed ${entry.name}: ${target}`);
}
