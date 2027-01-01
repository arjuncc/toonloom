// The page Backgrounds and assets: the big pictures of the places, the creator's own background pictures, and the
// sheets with things. Only looks at them, never changes one. What is on a sheet stands in the table of assets.md.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DATA, problem, ROOT } from './show.mjs';

const REFS = process.env.TOONLOOM_REFS ? path.resolve(process.env.TOONLOOM_REFS) : path.join(ROOT, 'ref-img'); // another folder is for tests
const DIRS = { places: path.join(ROOT, 'public/art'), backgrounds: path.join(REFS, 'backgrounds'), sheets: path.join(REFS, 'asset-imges') }; // spelt so by the creator
const NOTES = path.join(ROOT, '.claude/skills/minnu-episode/references/assets.md'), SMALL = path.join(DATA, 'posters'), WIDTHS = { small: 640, large: 1800 }, PICTURE = /\.(png|jpe?g|webp)$/i;

const names = async dir => (await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])).filter(f => f.isFile() && PICTURE.test(f.name)).map(f => f.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
/** From the notes: file name without ending -> { title, things }. `6d (1)` is a short form; a line above the table says what `6d` stands for. */
export function sheetNotes(md) {
  const line = /^`[^`]+` = `[^`]+`.*$/m.exec(md)?.[0] ?? '', pairs = [...line.matchAll(/`([^`]+)` = `([^`]+)`/g)].map(m => [m[1], m[2]]), whole = pairs[0]?.[1] ?? '', stem = whole.slice(0, whole.lastIndexOf('_') + 1);
  const long = Object.fromEntries(pairs.map(([k, v]) => [k, v.replace(/^\.\.\._/, stem)])), out = {};
  for (const [, key, n, title, things] of md.matchAll(/^\| `(\w+) (\(\d+\)|-)` ([^|]+) \| ([^|]+) \|$/gm)) if (long[key]) out[long[key] + (n === '-' ? '' : ' ' + n)] = { title: capital(title.trim()), things: split(things.replaceAll('**', '')) };
  return out;
}
/** At the commas, but not at those inside brackets. */
const split = s => s.split(/,(?![^(]*\))/).map(x => x.trim()).filter(Boolean);

export async function pictures() {
  const [places, backgrounds, sheets, md] = await Promise.all([...Object.values(DIRS).map(names), fsp.readFile(NOTES, 'utf8').catch(() => '')]), notes = sheetNotes(md);
  return { places, backgrounds, sheets: sheets.map(file => ({ file, title: null, things: [], ...notes[path.parse(file).name] })) };
}
/** Only names that are really in the folder are found, so a made-up path leads nowhere. `size`: small, large or file. */
export async function pictureOf(group, size, name) {
  const dir = Object.hasOwn(DIRS, group) ? DIRS[group] : null; if (!dir || !(size === 'file' || Object.hasOwn(WIDTHS, size)) || !(await names(dir)).includes(name)) throw problem(404, 'This picture is not there');
  return size === 'file' ? path.join(dir, name) : smaller(path.join(dir, name), WIDTHS[size]);
}

const making = new Map(); let turn = Promise.resolve();
/** A smaller copy for a page, made once; the pictures themselves are 5 to 8 MB each. One after the other, so the computer stays free. `args`: for ffmpeg, before the file. */
export async function smaller(from, width, args = []) {
  const { mtimeMs, size } = await fsp.stat(from), to = path.join(SMALL, 'ref-' + crypto.createHash('sha1').update(`${from}|${mtimeMs}|${size}${width === 480 ? '' : '|' + width}`).digest('hex').slice(0, 20) + '.jpg'); if (fs.existsSync(to)) return to;
  if (!making.has(to)) making.set(to, (turn = turn.catch(() => {}).then(async () => {
    await fsp.mkdir(SMALL, { recursive: true }); const part = to.replace(/\.jpg$/, '.part.jpg');
    const code = await new Promise(done => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args, '-i', from, '-frames:v', '1', '-vf', `scale='min(${width},iw)':-2`, '-q:v', '3', part], { stdio: 'ignore', windowsHide: true }); p.on('close', done); p.on('error', () => done(-1)); });
    if (code !== 0 || !fs.existsSync(part)) throw problem(500, 'No small picture could be made'); await fsp.rename(part, to);
  })).finally(() => making.delete(to)));
  await making.get(to); return to;
}
