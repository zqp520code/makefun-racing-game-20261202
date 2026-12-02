import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const entry = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function refusalReport(dir: string, error: DossierError): string {
  const lines = [`main.ts: no dossier.json written: ${error.message}`];
  let entries = 0;
  let total = 0;
  const list = (relative: string) => {
    try {
      return readdirSync(join(dir, relative), { withFileTypes: true });
    } catch {
      lines.push(`${relative}/: cannot read directory`);
      return [];
    }
  };
  const visit = (folder: string) => {
    for (const item of list(folder)) {
      const path = folder + '/' + item.name;
      entries++;
      if (Buffer.byteLength(path.slice(5)) > caps.game_path_max_bytes!) lines.push(`${path}: path exceeds 1000 bytes`);
      if (item.isDirectory()) visit(path);
      else if (item.isFile()) {
        const bytes = lstatSync(join(dir, path)).size;
        total += bytes;
        if (path === 'game/index.html' && bytes > INDEX_HTML_MAX_BYTES) lines.push(`${path}: ${bytes} bytes exceeds ${INDEX_HTML_MAX_BYTES}`);
      } else lines.push(`${path}: expected a regular file or directory`);
    }
  };
  visit('game');
  if (entries > caps.game_max_files!) lines.push(`game/: ${entries} entries exceeds ${caps.game_max_files}`);
  if (total > caps.game_max_bytes!) lines.push(`game/: ${total} bytes exceeds ${caps.game_max_bytes}`);

  const images = list('screenshots').filter((item) => item.isFile() && !item.name.startsWith('.'));
  if (images.length < 3 || images.length > 4) lines.push(`screenshots/: expected 3–4 images, found ${images.length}`);
  for (const { name } of images) {
    const path = 'screenshots/' + name;
    const absolute = join(dir, path);
    if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(name)) lines.push(`${path}: invalid image filename`);
    const bytes = lstatSync(absolute).size;
    if (bytes > caps.screenshots!.max_bytes!) {
      lines.push(`${path}: ${bytes} bytes exceeds ${caps.screenshots!.max_bytes}`);
      continue;
    }
    const header = readFileSync(absolute).subarray(0, 8).toString('hex');
    if (header !== '89504e470d0a1a0a' && !header.startsWith('ffd8ff')) lines.push(`${path}: expected PNG or JPEG`);
  }
  return lines.join('\n');
}

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(entry, folder), join(output, folder), { recursive: true, verbatimSymlinks: true });
}
try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(refusalReport(output, error));
  process.exitCode = 1;
}
