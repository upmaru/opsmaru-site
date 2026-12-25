// Copies the design files this site uses from a version tag of upmaru/design.
// Run with `npm run design -- v0.5.0`, then commit the result. Builds need no access to that repository.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORY = 'git@github.com:upmaru/design.git';
const FILES = {
  'web/tokens.css': 'src/design/tokens.css',
  'src/orb.mjs': 'src/design/orb.mjs',
  'logo/macus-icon.svg': 'public/products/macus.svg',
  'logo/omacus-icon.svg': 'public/products/omacus.svg',
};

const version = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('Name a version tag, for example: npm run design -- v0.5.0');
  process.exit(1);
}

const root = fileURLToPath(new URL('../', import.meta.url));
const checkout = mkdtempSync(join(tmpdir(), 'upmaru-design-'));
try {
  execFileSync(
    'git',
    ['-c', 'advice.detachedHead=false', 'clone', '--quiet', '--depth', '1', '--branch', version, REPOSITORY, checkout],
    { stdio: 'inherit' },
  );
  for (const [from, to] of Object.entries(FILES)) cpSync(join(checkout, from), join(root, to));
  writeFileSync(
    join(root, 'src/design/README.md'),
    `These files are copied from upmaru/design ${version}. Do not edit them here.\n\nChange them in that repository, tag a version, then run \`npm run design -- <tag>\`.\n`,
  );
  console.log(`Design files updated to ${version}.`);
} finally {
  rmSync(checkout, { recursive: true, force: true });
}
