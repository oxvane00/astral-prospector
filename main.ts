// ASTRAL PROSPECTOR — entry program (main.ts, Node 22).
// Hands the game in: copies game/ and screenshots/ to the output directory
// and writes dossier.json — an outline of the source the judge reads
// (each file's path, size and declarations), plus the screenshot list.
//
// Output directory: /output, or $MAKEFUN_OUTPUT_DIR when set (local runs).
// The program is deterministic: two runs write identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const ROOT = resolve(import.meta.dirname);
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

type FileEntry = { path: string; size: number; declarations: string[] };

function listFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) out.push(p);
    }
  };
  walk(dir);
  return out.sort();
}

// Top-level declarations only (column 0) — the judge's source outline
// lists what a file defines, not its locals.
function declarationsOf(file: string, text: string): string[] {
  const found = new Set<string>();
  for (const line of text.split('\n')) {
    if (/^\s/.test(line) || !line.trim()) continue;
    const m = line.match(/^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/)
      || line.match(/^(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/)
      || line.match(/^(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/);
    if (m) found.add(m[1]);
  }
  void file;
  return [...found].sort();
}

function main(): void {
  const gameDir = join(ROOT, 'game');
  const shotsDir = join(ROOT, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing');

  mkdirSync(join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  cpSync(gameDir, join(OUT, 'game'), { recursive: true, dereference: true });
  cpSync(shotsDir, join(OUT, 'screenshots'), { recursive: true, dereference: true });
  const license = join(ROOT, 'LICENSE');
  if (existsSync(license)) cpSync(license, join(OUT, 'LICENSE'));

  const files: FileEntry[] = [];
  for (const dir of [join(OUT, 'game'), join(OUT, 'screenshots')]) {
    for (const f of listFiles(dir)) {
      const rel = relative(OUT, f).split(sep).join('/');
      const buf = readFileSync(f);
      let decls: string[] = [];
      if (rel.endsWith('.js') || rel.endsWith('.html')) {
        decls = declarationsOf(rel, buf.toString('utf8'));
      }
      files.push({ path: rel, size: buf.length, declarations: decls });
    }
  }
  files.sort((a, b) => (a.path < b.path ? -1 : 1));

  const screenshots = files
    .filter((f) => f.path.startsWith('screenshots/'))
    .map((f) => f.path);

  const dossier = {
    competition: 'best-space-exploration-game-20261204-1200',
    title: 'ASTRAL PROSPECTOR',
    entry: 'game/index.html',
    description:
      'Survey the Veridian Reach: pilot the ship Kestrel, chart six planets, mine the asteroid belt, scan anomalies, trade at Haven Port, and gather Xenocrystal to charge the jump drive home.',
    files,
    screenshots,
  };

  writeFileSync(join(OUT, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
  console.log(`wrote ${files.length} files + dossier.json to ${OUT}`);
}

main();
