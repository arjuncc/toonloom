// npm test. Works in a folder of its own, never in ref-img.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-refs-')), refs = path.join(dir, 'refs'); process.env.TOONLOOM_DATA = path.join(dir, 'data'); process.env.TOONLOOM_REFS = refs;
const { addFile, character, characters, create, fileOf, remove, removeFile, save } = await import('../characters.mjs');
after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), MP4 = Buffer.from('\0\0\0\x18ftypmp42', 'latin1'), link = 'https://www.youtube.com/shorts/abcdefghijk';

test('a new character with words, pictures and motion references', async () => {
  const c = await create({ name: 'Aana Kutty', ml: 'ആനക്കുട്ടി', animal: 'elephant', secret: 'x', links: [{ url: link, shows: 'walking' }, { url: 'javascript:alert(1)' }] });
  assert.equal(c.id, 'aana-kutty'); assert.equal(c.group, 'new'); assert.deepEqual(c.links, [{ url: link, shows: 'walking' }]); assert.equal(c.words.secret, undefined);
  await addFile(c.id, '../../front.png', PNG); await addFile(c.id, 'front.png', PNG); let w = await addFile(c.id, 'walk.mp4', MP4); assert.deepEqual(w.files, ['front (2).png', 'front.png'].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))); assert.deepEqual(w.videos, ['walk.mp4']); assert.equal(w.motion, 2);
  w = await save(c.id, { name: 'Other', look: 'grey' }); assert.equal(w.name, 'Aana Kutty'); assert.equal(w.words.look, 'grey'); assert.equal(w.files.length, 2);
  await assert.rejects(create({ name: 'aana kutty' }), /already/); assert.ok((await characters()).some(x => x.id === c.id));
});
test('wrong files and paths', async () => {
  await assert.rejects(addFile('aana-kutty', 'a.exe', PNG), /Use PNG/); await assert.rejects(addFile('aana-kutty', 'a.png', Buffer.from('<svg>')), /not really/); await assert.rejects(fileOf('aana-kutty', '../character.json'), /not there/); await assert.rejects(fileOf('aana-kutty', 'character.json'), /not there/); await assert.rejects(character('../x'), /not there/); await assert.rejects(addFile('nobody', 'a.png', PNG), /not there/);
  await assert.rejects(create({ name: 'ആന' }), /English letters/); for (const name of ['Minnu', 'backgrounds', 'Grandpa Fish', 'new']) await assert.rejects(create({ name }), /already/);
});
test('taken out is not gone', async () => {
  const w = await removeFile('aana-kutty', 'front.png'); assert.deepEqual(w.files, ['front (2).png']); await remove('aana-kutty'); assert.equal((await characters()).some(c => c.id === 'aana-kutty'), false); await assert.rejects(remove('minnu'), /stays/);
  const away = path.join(dir, 'data/removed-references'); assert.equal(fs.readdirSync(away).length, 2);
});
test('clothes and names for a story are kept', async () => { const w = await save('mittu', { wears: 'red collar', write: 'Mittu, pup' }); assert.equal(w.words.wears, 'red collar'); assert.equal(w.words.write, 'Mittu, pup'); });
test('everybody who is drawn has a description and a picture', async () => {
  const { PROFILES } = await import('../shared/profiles.mjs'), drawn = (await characters()).filter(c => c.group !== 'new'); assert.equal(drawn.length, Object.keys(PROFILES).length); assert.deepEqual(drawn.filter(c => c.group === 'main').map(c => c.id), ['minnu', 'mittu', 'kunju', 'chikku']);
  for (const { id } of drawn) { for (const k of ['role', 'animal', 'nature', 'look', 'wears', 'size', 'moves', 'write']) assert.ok(PROFILES[id]?.[k], `${id} ${k}`); assert.ok(fs.existsSync(new URL(`../public/characters/${id}.jpg`, import.meta.url)), id); }
});
test('who is drawn can have notes', async () => { const w = await save('minnu', { notes: 'green eyes' }); assert.equal(w.name, 'Minnu'); assert.equal(w.group, 'main'); assert.equal((await character('minnu')).words.notes, 'green eyes'); });
