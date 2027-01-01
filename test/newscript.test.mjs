// npm test. Writes only into a folder of its own, never into storyboard/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-script-')); process.env.TOONLOOM_DATA = path.join(dir, 'data');
const { compose, create, times } = await import('../newscript.mjs'), { readStory } = await import('../show.mjs'); after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
const S = { title: 'മിന്നുവിന്റെ പട്ടം', english: "Minnu's Kite", story: 'A kite flies\naway.', learn: 'Waiting helps.', home: 'Fold a paper kite.', scenes: [
  { title: 'The kite', visual: '- Minnu holds a kite.\n\nMittu **runs**.', lines: [{ who: 'minnu', text: 'ഹായ്! "പട്ടം"!' }, { who: 'mittu', text: "I'm here!" }, { who: 'kunju', text: '  ' }] }, { title: '', visual: '', lines: [] }, { title: '', visual: 'The wind blows.', lines: [{ who: 'malu', text: 'പതുക്കെ...' }] }] };

test('what was typed comes out again', () => {
  const r = readStory(compose(S)); assert.equal(r.title, S.title); assert.equal(r.story, 'A kite flies away.'); assert.equal(r.learn, 'Waiting helps.'); assert.equal(r.home, 'Fold a paper kite.'); assert.equal(r.scenes.length, 2); assert.equal(r.scenes[0].visual, 'Minnu holds a kite. Mittu runs.');
  assert.deepEqual(r.scenes[0].lines, [{ who: 'Minnu', text: 'ഹായ്! ’പട്ടം’!' }, { who: 'Mittu', text: "I'm here!" }]); assert.deepEqual([r.scenes[0].from, r.scenes[1].to], [0, 60]); assert.equal(r.scenes[0].to, r.scenes[1].from); assert.match(compose(S), /-   \*\*Malu:\*\* /); assert.doesNotMatch(compose(S), /\*\*(Kunju|July):/);
});
test('a file of its own, and nothing is written over', async () => { const a = await create(S, dir), b = await create({ ...S, story: 'Another' }, dir), c = await create({ ...S, english: '' }, dir); assert.equal(a.id, 'minnu_mittu_Minnu_s_Kite_vertical_storyboard'); assert.equal(b.id, a.id + '_2'); assert.match(c.id, /^minnu_mittu_my_script_\d{4}_\d\d_\d\d_vertical_storyboard$/); assert.equal((await create(S, dir)).known, true); });
test('says what is missing', async () => {
  const bad = (o, r) => assert.rejects(create({ ...S, ...o }, dir), r); await bad({ title: ' ' }, /title/); await bad({ scenes: [] }, /one scene/); await bad({ scenes: [{ title: 'x', lines: [] }] }, /Nobody says/); await bad({ scenes: [{ lines: [{ who: 'kathu', text: 'ഹായ്' }] }] }, /choose who/); await bad({ scenes: [{ lines: [{ who: 'minnu', text: 'Hi (laughs)' }] }] }, /signs/); await bad({ scenes: 'x' }, /one scene/);
});
test('a long story gets more than a minute', () => { const t = times(Array.from({ length: 8 }, () => ({ lines: Array.from({ length: 6 }, () => ({ text: 'ഇതാ ഒരു കുഞ്ഞു ശംഖ് കിട്ടി' })) }))); assert.ok(t.at(-1)[1] > 60); assert.ok(t.every(([a, b], i) => b > a && (!i || t[i - 1][1] === a))); });
