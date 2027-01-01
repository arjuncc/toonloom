// npm test. Toonloom together with the real twin (../toonloom-twin), a pretended Instagram and a
// pretended bucket. NOTHING IS POSTED ANYWHERE. Without the folder of the twin these tests are left out.
// With TWIN_JOINED=1 it uses the twin of Cadence instead (../cadence-twin), which has Toonloom's twin as a part.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, test as it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pretendPosting } from './posting-sample.mjs';

const JOINED = Boolean(process.env.TWIN_JOINED), TWIN = path.join(path.dirname(fileURLToPath(import.meta.url)), JOINED ? '../../cadence-twin' : '../../toonloom-twin'), there = fs.existsSync(path.join(TWIN, JOINED ? 'src/toonloom/index.js' : 'src/server.mjs')), test = (name, fn) => it(name, { skip: !there && 'the twin is not here' }, fn);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-plan-')); process.env.TOONLOOM_DATA = dir;
const { post, posting, cancel } = await import('../posting.mjs'), t = await import('../twin.mjs'), show = await import('../show.mjs'), { strategy } = await import('../strategy.mjs');
const FILE = 'minnu-episode-90-test-title-at-end.mp4', OTHER = 'minnu-episode-91-test-title-at-end.mp4', KEY = 'test-key-0123456789-0123456789-0123456789', WORDS = 'മിന്നുവും മിട്ടുവും മഴയത്ത്', list = path.join(dir, 'instagram-posts.json'), rest = ms => new Promise(d => setTimeout(d, ms));
const kept = () => fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : [], soon = (ms = 3600e3) => new Date(Date.now() + ms).toISOString(), bucketList = () => JSON.parse(fs.readFileSync(path.join(dir, 'bucket.json'), 'utf8'));
let ig, twin, data, port = 0;
async function start() {
  twin = spawn(process.execPath, [JOINED ? 'src/server.js' : 'src/server.mjs'], { cwd: TWIN, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: String(port), DATA_DIR: data, API_KEY: KEY, IG_TEST_HOST: ig.host, MAX_TRIES: '2', ...(JOINED && { API_KEY: 'cadence-' + KEY, IG_USER_ID: '1', IG_GRAPH_HOST: 'http://127.0.0.1:9', R2_ENDPOINT: 'http://127.0.0.1:9', R2_BUCKET: 'b', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's', R2_PUBLIC_BASE_URL: 'https://cdn.test', TOONLOOM_API_KEY: KEY, TOONLOOM_TEST_HOST: ig.host, TOONLOOM_MAX_TRIES: '2' }) }, stdio: ['ignore', 'pipe', 'inherit'] });
  port = await new Promise(ok => twin.stdout.on('data', d => { const p = /(?:"what":"|"msg":"cadence twin )listening","port":(\d+)/.exec(d); if (p) ok(Number(p[1])); })); process.env.TWIN_URL = 'http://127.0.0.1:' + port + (JOINED ? '/toonloom' : '');
}
const stop = () => new Promise(d => { if (!twin || twin.exitCode != null || twin.signalCode) return d(); twin.once('exit', d); twin.kill('SIGKILL'); });
const end = async () => { for (let i = 0; i < 800; i++) { const s = await posting(); if (s.job.state !== 'working') { await rest(20); return s.job; } await rest(25); } throw new Error('never ended'); };
const plan = async (o = {}) => { await post({ file: FILE, caption: WORDS, at: soon(), ...o }); return end(); }, until = async state => { for (let i = 0; i < 200; i++) { const s = await t.planned(); if (s.plans[0]?.state === state) return s; await rest(30); } assert.fail('never ' + state); };
before(async () => {
  if (!there) return; fs.mkdirSync(path.join(dir, 'exports'), { recursive: true }); ig = await pretendPosting(); Object.assign(process.env, ig.env, { TWIN_API_KEY: KEY }); delete process.env.IG_USER_ID;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=orange:s=270x480:d=4:r=10', '-f', 'lavfi', '-i', 'sine=d=4', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', path.join(dir, 'exports', FILE)]); assert.equal(r.status, 0, 'ffmpeg is needed'); fs.copyFileSync(path.join(dir, 'exports', FILE), path.join(dir, 'exports', OTHER));
});
beforeEach(async () => { if (!there) return; ig.set('normal'); ig.log.length = ig.live.length = 0; ig.files.clear(); fs.rmSync(list, { force: true }); fs.rmSync(path.join(dir, 'bucket.json'), { force: true }); data = fs.mkdtempSync(path.join(dir, 'twin-')); await start(); });
afterEach(stop); after(() => { ig?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('planned: the video waits in the bucket, nothing is posted, and the story is taken', async () => {
  const j = await plan({ cover: 1.5 }); assert.equal(j.state, 'done', j.text); assert.deepEqual(ig.log, ['PUT']); assert.equal(ig.files.size, 1);
  const [k] = kept(); assert.equal(k.state, 'planned'); assert.equal(k.unsure, undefined); assert.ok(!JSON.stringify(await posting()).includes(k.key)); assert.ok(!JSON.stringify(await t.planned()).match(/IGAA|test-key/));
  await assert.rejects(post({ file: FILE, caption: WORDS }), /planned already/); await assert.rejects(show.markPosted(FILE, true), /planned/); await assert.rejects(show.markPosted(FILE, false), /planned/);
  const s = await strategy(); assert.equal(s.made.find(v => v.file === FILE).posted.state, 'planned'); assert.deepEqual(s.plan.days.map(d => d.file), [OTHER]); assert.ok(s.plan.days.every(d => new Date(d.at).toDateString() !== new Date(k.at).toDateString()));
});
test('the time has come: posted by the twin, written down here, and the bucket is empty', async () => {
  await plan({ cover: 1.5, ai: true }); const id = kept()[0].plan; await t.hurry(id); await until('posted'); const [k] = kept();
  assert.equal(k.state, 'posted'); assert.equal(k.link, ig.live[0].permalink); assert.equal(ig.live.length, 1); assert.equal(ig.live[0].box.thumb_offset, '1500'); assert.equal(ig.live[0].box.caption, WORDS); assert.equal(ig.files.size, 0); assert.deepEqual(bucketList(), []);
  await assert.rejects(post({ file: FILE, caption: WORDS }), /on Instagram already/); await assert.rejects(post({ file: FILE, caption: WORDS, at: soon() }), /on Instagram already/);
});
test('changed and taken away: nothing is posted, the video is deleted, and it can be planned again', async () => {
  await plan(); const id = kept()[0].plan, at = soon(7200e3); await t.change(id, { at, caption: WORDS + ' 2' }); assert.equal(kept()[0].at, at); assert.equal((await t.planned()).plans[0].caption, WORDS + ' 2');
  await t.remove(id); assert.deepEqual(kept(), []); assert.equal(ig.files.size, 0); assert.equal((await plan()).state, 'done'); assert.equal(ig.live.length, 0);
});
test('taken away on the twin’s own page: Toonloom learns of it, the story is free and the video deleted', async () => {
  await plan(); await fetch(`${process.env.TWIN_URL}/plans/${kept()[0].plan}`, { method: 'DELETE', headers: { authorization: 'Bearer ' + KEY } }); assert.equal(ig.files.size, 1);
  await t.planned(); assert.deepEqual(kept(), []); assert.equal(ig.files.size, 0); assert.equal((await plan()).state, 'done'); assert.equal(ig.live.length, 0);
});
test('the twin is off: nothing goes into the bucket; posting at once still works', async () => { await stop(); const j = await plan(); assert.equal(j.state, 'failed'); assert.match(j.text, /did not answer/); assert.deepEqual(ig.log, []); assert.deepEqual(kept(), []); assert.match((await t.planned()).trouble, /did not answer/); await post({ file: FILE, caption: WORDS }); assert.equal((await end()).state, 'done'); });
test('the answer is lost on the way: still counted as planned, until the twin says how it is', async () => {
  const real = globalThis.fetch; let arrives = true; globalThis.fetch = async (u, o) => { if (o?.method !== 'PUT' || !String(u).includes('/plans/')) return real(u, o); if (arrives) await real(u, o); throw new Error('lost'); };
  try {
    let j = await plan(); assert.equal(j.state, 'failed'); assert.match(j.text, /not certain/); assert.equal(kept()[0].unsure, true); assert.equal(ig.files.size, 1); await assert.rejects(post({ file: FILE, caption: WORDS }), /planned already/);
    await t.planned(); assert.equal(kept()[0].unsure, undefined); assert.equal(ig.files.size, 1); // it had arrived
    arrives = false; j = await plan({ file: OTHER }); assert.equal(j.state, 'failed'); await t.planned(); assert.deepEqual(kept().map(p => p.file), [FILE]); assert.equal(ig.files.size, 1); // it had not
  } finally { globalThis.fetch = real; }
});
test('Instagram does not want it: free again here, with the reason there', async () => { await plan(); ig.set('badvideo'); await t.hurry(kept()[0].plan); const s = await until('failed'); assert.match(s.plans[0].note, /wrong format/); assert.deepEqual(kept(), []); assert.equal(ig.files.size, 0); ig.set('normal'); assert.equal((await plan()).state, 'done'); });
test('the twin lost its list: said here, and not planned again by itself', async () => { await plan(); await stop(); data = fs.mkdtempSync(path.join(dir, 'twin-')); await start(); assert.equal((await t.planned()).here[0].lost, true); await assert.rejects(post({ file: FILE, caption: WORDS }), /planned already/); await t.remove(kept()[0].plan); assert.deepEqual(kept(), []); });
test('never a clear answer: here it counts as not certain, and posting at once looks first', async () => {
  const f = path.join(data, JOINED ? 'toonloom' : '', 'plans.json'); await plan(); await stop(); const l = JSON.parse(fs.readFileSync(f)), box = await (await fetch(`${ig.host}/v27.0/1/media`, { method: 'POST', body: new URLSearchParams({ video_url: l[0].url, caption: WORDS }) })).json();
  Object.assign(l[0], { state: 'unclear', container: box.id, sent: new Date().toISOString() }); fs.writeFileSync(f, JSON.stringify(l)); await start(); await t.planned(); assert.equal(kept()[0].state, 'sending'); assert.equal(kept()[0].container, box.id);
  await assert.rejects(post({ file: FILE, caption: WORDS, at: soon() }), /without a clear answer/); await fetch(`${ig.host}/v27.0/1/media_publish`, { method: 'POST', body: new URLSearchParams({ creation_id: box.id }) }); ig.log.length = 0;
  await post({ file: FILE, caption: WORDS }); assert.equal((await end()).state, 'done'); assert.equal(ig.live.length, 1); assert.ok(!ig.log.includes('publish'));
});
test('stopped before it is handed over', async () => { await post({ file: FILE, caption: WORDS, at: soon() }); await cancel(); assert.equal((await end()).state, 'stopped'); await t.planned(); assert.deepEqual(kept(), []); assert.equal(ig.files.size, 0); });
test('wrong times, no words, no key, no closed way', async () => {
  await assert.rejects(post({ file: FILE, caption: WORDS, at: soon(60e3) }), /10 minutes/); await assert.rejects(post({ file: FILE, caption: WORDS, at: soon(90 * 864e5) }), /60 days/); await assert.rejects(post({ file: FILE, caption: WORDS, at: 'soon' }), /day and a time/); await assert.rejects(post({ file: FILE, caption: '', at: soon() }), /caption/);
  const url = process.env.TWIN_URL; process.env.TWIN_URL = 'http://example.com'; assert.deepEqual(t.twin().wrong, ['TWIN_URL']); process.env.TWIN_URL = ''; await assert.rejects(post({ file: FILE, caption: WORDS, at: soon() }), /not set up/); process.env.TWIN_URL = url;
  process.env.TWIN_API_KEY = KEY.replace('test', 'rest'); assert.match((await t.planned()).trouble, /key/); process.env.TWIN_API_KEY = KEY;
});
