// npm test. The page Assets; its own folder for the pictures, and no picture is made smaller.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-pics-')), sheets = path.join(dir, 'asset-imges'); process.env.TOONLOOM_DATA = path.join(dir, 'data'); process.env.TOONLOOM_REFS = dir;
fs.mkdirSync(sheets); for (const f of ['Gemini_Generated_Image_6daefed8aa3dad06 (2).png', 'new one.png', 'words.txt']) fs.writeFileSync(path.join(sheets, f), 'x'); fs.writeFileSync(path.join(dir, 'secret.png'), 'x');
const { pictureOf, pictures, sheetNotes } = await import('../pictures.mjs'); after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

test('the notes say what is on a sheet', () => {
  const n = sheetNotes('`6d` = `Gem_Image_aa`, `cc` = `..._bb`; "-" is the file without one.\n\n| Sheet | What |\n|---|---|\n| `6d (1)` back yard | saw, **jar (big, old)**, kite |\n| `cc -` tools | phone |\n| `zz -` unknown | x |\n| Tub | Episode 14 | new |');
  assert.deepEqual(n, { 'Gem_Image_aa (1)': { title: 'Back yard', things: ['saw', 'jar (big, old)', 'kite'] }, Gem_Image_bb: { title: 'Tools', things: ['phone'] } });
});
test('every sheet of the real notes is understood', () => { const n = Object.values(sheetNotes(fs.readFileSync(new URL('../.claude/skills/minnu-episode/references/assets.md', import.meta.url), 'utf8'))); assert.ok(n.length >= 11); assert.ok(n.every(s => s.things.length > 10)); });
test('a sheet without notes is shown too, other files are not', async () => { const p = await pictures(); assert.deepEqual(p.sheets.map(s => s.title), ['Festival and market', null]); assert.ok(p.places.includes('river.jpg')); assert.deepEqual(p.backgrounds, []); });
test('only pictures out of these folders', async () => {
  assert.equal(await pictureOf('sheets', 'file', 'new one.png'), path.join(sheets, 'new one.png'));
  for (const a of [['sheets', 'file', '../secret.png'], ['sheets', 'file', 'words.txt'], ['sheets', 'huge', 'new one.png'], ['__proto__', 'file', 'x'], ['sheets', 'constructor', 'new one.png'], ['sheets', 'file', undefined]]) await assert.rejects(pictureOf(...a), /not there/);
});
