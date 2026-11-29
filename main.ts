// Home Ledger hand-in program (Node 22, standard library only).
//
// The site itself is the static app/ folder beside this file: plain HTML, CSS and ES modules
// that a browser opens at app/index.html with no build step and no network request. This
// program hands the site in: it copies app/ and screenshots/ into the output directory and
// writes dossier.json there with buildDossier from the vendored make.fun library, exactly as
// the scorer rebuilds it. The output directory itself is only ever created, never removed:
// in the grader it is a mount point, so the hand-in clears nothing and copies over it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (from the kit's gate): the dossier text is shaped by
// text_max_bytes; the rest refuse up front what the scorer would refuse anyway.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree(join(repoDir, 'app'), join(outputDir, 'app'));
if (existsSync(join(repoDir, 'screenshots'))) {
  copyTree(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'));
}

const dossierText = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossierText);
