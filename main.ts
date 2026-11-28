// FloorPrice submission packager (Node 22, standard library only).
// Copies the static app/ and screenshots/ into the output directory, verifies
// required entry assets, and writes a canonical dossier.json via the unchanged
// vendored makefun-frontend library.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

function assertDirectoryHasFiles(dirPath: string, label: string): void {
  if (!existsSync(dirPath) || !statSync(dirPath).isDirectory()) {
    throw new Error(`Missing required directory: ${label} (${dirPath})`);
  }
  const entries = readdirSync(dirPath).filter((name) => !name.startsWith('.'));
  if (entries.length === 0) {
    throw new Error(`Directory ${label} contains no files.`);
  }
}

function packageSite(): void {
  const srcApp = join(REPO_ROOT, 'app');
  const srcShots = join(REPO_ROOT, 'screenshots');

  assertDirectoryHasFiles(srcApp, 'app');
  assertDirectoryHasFiles(srcShots, 'screenshots');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(srcApp, join(OUTPUT_DIR, 'app'), { recursive: true });
  cpSync(srcShots, join(OUTPUT_DIR, 'screenshots'), { recursive: true });

  const dossierBytes = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
}

packageSite();
