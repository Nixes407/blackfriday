// Packages this entry for hand-in: copies app/ (the deal board itself — static files, no build step) and
// screenshots/ (the PNG/JPEG captures of it running) next to this file into the output directory, then writes
// dossier.json there with the vendored dossier builder. vendor/makefun-frontend.ts is untouched on purpose — the
// written dossier.json has to match what that file's own buildDossier produces for these same inputs.
//
// Local run (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// To browse the board itself instead: node serve.ts, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** How many regular files live under `dir`, walked recursively (directories themselves don't count). */
function countFiles(dir: string): number {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir, { recursive: true })
    .map((entry) => join(dir, entry.toString()))
    .filter((entryPath) => statSync(entryPath).isFile()).length;
}

mkdirSync(outputDir, { recursive: true });

cpSync(join(projectRoot, 'app'), join(outputDir, 'app'), { recursive: true });

mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const screenshotsSrc = join(projectRoot, 'screenshots');
if (existsSync(screenshotsSrc)) cpSync(screenshotsSrc, join(outputDir, 'screenshots'), { recursive: true });

// Caps mirrored from this bounty's gate.json. text_max_bytes is the only one that actually shapes the dossier's
// text; the rest just make buildDossier refuse locally for the same reasons the real gate would, so a bad entry
// fails here instead of at submission.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const dossierPath = join(outputDir, 'dossier.json');
const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(dossierPath, dossierBytes);

const appFileCount = countFiles(join(outputDir, 'app'));
const screenshotCount = countFiles(join(outputDir, 'screenshots'));
console.log(
  `Packaged ${appFileCount} app file${appFileCount === 1 ? '' : 's'} and ${screenshotCount} screenshot${screenshotCount === 1 ? '' : 's'} into ${outputDir}; ` +
    `wrote dossier.json (${dossierBytes.length.toLocaleString('en-US')} bytes).`,
);
