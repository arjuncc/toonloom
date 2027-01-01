// npm test. Uploads only to a pretended YouTube on this computer (youtube-sample.mjs).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { pretend } from './youtube-sample.mjs';
import { pretendPosting } from './posting-sample.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-youtube-')); process.env.TOONLOOM_DATA = dir;
const yt = await pretend(), ig = await pretendPosting(); Object.assign(process.env, ig.env, yt.env); for (const k of ['IG_USER_ID', 'TWIN_URL', 'TWIN_API_KEY']) process.env[k] = ''; delete process.env.YT_CLIENT_ID;
const { change, match, signedIn, signIn, signOut, state, stop, upload, weigh, words } = await import('../youtube.mjs'), { calendar } = await import('../calendar.mjs');
const FILE = 'minnu-episode-90-test-title-at-end.mp4', WIDE = 'minnu-episode-90-wide.mp4', full = f => path.join(dir, 'exports', f), posts = path.join(dir, 'youtube-posts.json'), kept = () => fs.existsSync(posts) ? JSON.parse(fs.readFileSync(posts, 'utf8')) : [], soon = (h = 24) => new Date(Date.now() + h * 3600e3).toISOString(), O = { file: FILE, title: 'മഴ | Minnu & Mittu', description: 'ഒരു കഥ', tags: 'minnu and mittu, കഥ', show: 'private' };
const end = async () => { for (let i = 0; i < 600; i++) { const s = await state({ brief: true }); if (s.job.state !== 'working') { await new Promise(r => setTimeout(r, 10)); return s.job; } await new Promise(r => setTimeout(r, 20)); } throw new Error('never ended'); };
const login = async () => { const { url } = signIn(5180, 'localhost:5180'), r = await fetch(url, { redirect: 'manual' }), back = new URL(r.headers.get('location')); assert.equal(back.origin + back.pathname, 'http://127.0.0.1:5180/api/youtube/back'); return signedIn(back.searchParams); };
before(() => {
  fs.mkdirSync(path.join(dir, 'exports'), { recursive: true });
  for (const [f, size] of [[FILE, '270x480'], [WIDE, '480x270']]) { const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `testsrc2=s=${size}:d=4:r=25`, '-f', 'lavfi', '-i', 'sine=d=4', '-shortest', '-c:v', 'libx264', '-b:v', '4M', '-minrate', '4M', '-maxrate', '4M', '-bufsize', '4M', '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', full(f)]); assert.equal(r.status, 0, 'ffmpeg is needed'); assert.ok(fs.statSync(full(f)).size > 4 * 256 * 1024, 'large enough for several pieces'); }
});
beforeEach(() => { Object.assign(yt.seen, { mode: 'ok', videos: [], covers: [], cuts: 0 }); yt.seen.log.length = 0; fs.rmSync(posts, { force: true }); });
after(() => { yt.close(); ig.close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
const clean = async () => { await new Promise(r => setTimeout(r, 0)); yt.seen.videos = []; fs.rmSync(posts, { force: true }); await signOut(); await login(); }; // nothing remembered from the test before

test('says what is missing, and signs in only when it was asked from here', async () => {
  let s = await state(); assert.deepEqual(s.missing, ['YT_CLIENT_ID']); assert.throws(() => signIn(5180, 'x'), /not in the file/); process.env.YT_CLIENT_ID = 'nonsense'; assert.deepEqual((await state()).wrong, ['YT_CLIENT_ID']); process.env.YT_CLIENT_ID = yt.env.YT_CLIENT_ID;
  assert.equal((await state()).signedIn, false); await assert.rejects(upload(O), /not connected/); assert.equal(await signedIn(new URLSearchParams({ state: 'x', code: 'y' })), null);
  signIn(5180, 'localhost:5180'); await signedIn(new URLSearchParams({ state: 'wrong', code: 'y' })); assert.equal((await state()).signedIn, false);
  yt.seen.mode = 'denied'; await login(); assert.match((await state()).why, /did not allow/); yt.seen.mode = 'noscope'; await login(); s = await state(); assert.equal(s.trouble.kind, 'permission'); assert.equal(s.signedIn, false); yt.seen.mode = 'nochannel'; await login(); assert.match((await state()).why, /no YouTube channel/);
  yt.seen.mode = 'ok'; assert.equal(await login(), 'http://localhost:5180/#/youtube'); s = await state(); assert.equal(s.signedIn, true); assert.equal(s.channel.title, 'Minnu & Mittu (sample)'); assert.deepEqual(s.videos, []); assert.doesNotMatch(JSON.stringify(s), /ya29|1\/\/sample|GOCSPX/);
});
test('private at first: every byte arrives, with its texts and made for kids', async () => {
  await clean(); await upload({ ...O, cover: 1.5 }); await assert.rejects(upload(O), /Another video/); const j = await end(); assert.equal(j.state, 'done', j.text); assert.equal(j.note, null);
  const v = yt.seen.videos[0]; assert.equal(v.sum, crypto.createHash('sha256').update(fs.readFileSync(full(FILE))).digest('hex')); assert.ok(yt.seen.log.filter(x => x === 'piece').length > 2); assert.equal(v.status.privacyStatus, 'private'); assert.equal(v.status.publishAt, undefined); assert.equal(v.status.selfDeclaredMadeForKids, true); assert.equal(v.status.containsSyntheticMedia, false); assert.deepEqual(v.snippet.tags, ['minnu and mittu', 'കഥ']); assert.equal(v.snippet.title, O.title); assert.equal(v.paid.hasPaidProductPlacement, false);
  assert.deepEqual(yt.seen.covers, [{ id: v.id, type: 'image/jpeg', jpeg: true }]); assert.match(j.link, /\/shorts\//);
  const s = await state(); assert.equal(s.videos[0].state, 'private'); assert.equal(s.videos[0].file, FILE); assert.equal(s.videos[0].kind, 'short'); assert.doesNotMatch(JSON.stringify(s), /session/);
  await upload({ ...O, title: 'Other' }); assert.match((await end()).text, /already/); await upload({ ...O, file: WIDE }); assert.equal((await end()).state, 'done', 'the same story as a wide film'); assert.equal(yt.seen.videos.length, 2); assert.match((await state()).job.link, /watch\?v=/);
});
test('planned: lies there privately with its time; the time can be changed without losing the rest', async () => {
  await clean(); const at = soon(); await upload({ ...O, show: 'later', at }); assert.equal((await end()).state, 'done'); const v = () => yt.seen.videos[0]; assert.equal(v().status.privacyStatus, 'private'); assert.equal(v().status.publishAt, at);
  let s = await state(); assert.equal(s.videos[0].state, 'planned'); assert.equal(s.videos[0].at, at); const id = v().id, next = soon(48);
  s = await change({ id, show: 'later', at: next }); assert.equal(v().status.publishAt, next); assert.equal(v().status.embeddable, true); assert.equal(v().status.publicStatsViewable, true); assert.equal(v().status.selfDeclaredMadeForKids, true); assert.equal(s.videos[0].at, next);
  await assert.rejects(change({ id, show: 'later', at: new Date().toISOString() }), /10 minutes/); s = await change({ id, show: 'private' }); assert.equal(v().status.publishAt, undefined); assert.equal(s.videos[0].state, 'private');
  s = await change({ id, show: 'public' }); assert.equal(v().status.privacyStatus, 'public'); assert.equal(s.videos[0].state, 'public'); await assert.rejects(change({ id, show: 'private' }), /public already/);
});
test('the connection breaks: goes on where it stopped, once', async () => {
  await clean(); Object.assign(yt.seen, { mode: 'cut', cuts: 3 }); await upload(O); assert.equal((await end()).state, 'done'); assert.equal(yt.seen.videos.length, 1); assert.equal(yt.seen.log.filter(x => x === 'begin').length, 1); assert.equal(yt.seen.videos[0].sum, crypto.createHash('sha256').update(fs.readFileSync(full(FILE))).digest('hex'));
  await clean(); yt.seen.log.length = 0; Object.assign(yt.seen, { mode: 'cut', cuts: 99 }); await upload(O); let j = await end(); assert.equal(j.state, 'failed'); assert.match(j.text, /goes on where it stopped/); assert.equal(kept()[0].state, 'sending'); assert.deepEqual((await state()).open, [FILE]);
  yt.seen.mode = 'ok'; await upload(O); j = await end(); assert.equal(j.state, 'done', j.text); assert.equal(yt.seen.log.filter(x => x === 'begin').length, 1); assert.equal(yt.seen.videos[0].sum, crypto.createHash('sha256').update(fs.readFileSync(full(FILE))).digest('hex')); assert.deepEqual((await state()).open, []);
});
test('it arrived, but the answer got lost: not uploaded twice', async () => { await clean(); yt.seen.mode = 'lost'; await upload(O); const j = await end(); assert.equal(j.state, 'done', j.text); assert.equal(yt.seen.videos.length, 1); });
test('public, but YouTube keeps it private: says so', async () => { await clean(); yt.seen.mode = 'forced'; await upload({ ...O, show: 'public' }); const j = await end(); assert.match(j.note, /kept this video private/); assert.equal(j.show, 'private'); });
test('Stop in the middle leaves nothing', async () => { await clean(); yt.seen.mode = 'slow'; await upload(O); await new Promise(r => setTimeout(r, 600)); await stop(); const j = await end(); assert.equal(j.state, 'stopped'); assert.match(j.text, /Nothing was put/); assert.equal(yt.seen.videos.length, 0); assert.deepEqual(kept(), []); });
test('errors are cards that say what to do', async () => {
  for (const [mode, kind, title] of [['quota', 'busy', /limit for today/], ['off', 'setup', /set up/]]) { await clean(); yt.seen.mode = mode; await new Promise(r => setTimeout(r, 3100)); const s = await state({ fresh: true }); assert.equal(s.trouble.kind, kind, mode); assert.equal(s.trouble.service, 'youtube'); assert.match(s.trouble.title, title); yt.seen.mode = 'ok'; }
  await clean(); yt.seen.tokens.clear(); yt.seen.mode = 'expired'; await upload(O); const j = await end(); assert.equal(j.trouble.title, 'Sign in with Google again'); assert.doesNotMatch(JSON.stringify(j), /ya29|GOCSPX/);
});
test('a video uploaded by hand is found by its title, or matched by the creator', async () => {
  const at = new Date(Date.now() - 864e5).toISOString(); await clean(); yt.seen.videos = [{ id: 'byHand00001', snippet: { title: 'Something else', publishedAt: at }, status: { privacyStatus: 'public', uploadStatus: 'processed' }, contentDetails: { duration: 'PT1M10S' }, statistics: { viewCount: '12' } }]; await new Promise(r => setTimeout(r, 3100));
  let s = await state({ fresh: true }); assert.equal(s.videos[0].file, null); assert.equal(s.videos[0].seconds, 70); assert.equal(s.videos[0].views, 12); await upload({ ...O, title: 'SOMETHING ELSE! #shorts' }); assert.match((await end()).text, /with this title/);
  s = await match({ id: 'byHand00001', file: FILE }); assert.equal(s.videos[0].file, FILE); await upload(O); assert.match((await end()).text, /already/); s = await match({ id: 'byHand00001' }); assert.equal(s.videos[0].none, true); await upload(O); assert.equal((await end()).state, 'done'); await assert.rejects(match({ id: yt.seen.videos[0].id }), /itself/);
});
test('wrong input never gets as far as YouTube', async () => {
  for (const [o, why] of [[{ file: '../.env' }, /not there/], [{ title: ' ' }, /title/], [{ title: 'x'.repeat(101) }, /100/], [{ title: 'a < b' }, /signs/], [{ description: 'x'.repeat(5001) }, /5000/], [{ tags: 'x'.repeat(501) }, /500/], [{ show: undefined }, /who may see/], [{ show: 'later' }, /day and a time/], [{ show: 'later', at: new Date().toISOString() }, /10 minutes/], [{ cover: 99 }, /cover/]]) await assert.rejects(upload({ ...O, ...o }), why);
  assert.equal(yt.seen.log.length, 0); assert.equal(weigh(['ab', 'a b']), 2 + 1 + 5); assert.equal((await words(FILE)).kind, 'short');
});
test('the calendar shows both, also when one of them is missing', async () => {
  await clean(); const at = soon(); await upload({ ...O, show: 'later', at }); await end(); const day = '2026-12-31T04:30:00.000Z'; fs.writeFileSync(path.join(dir, 'instagram-posts.json'), JSON.stringify([{ file: 'minnu-episode-91-x.mp4', state: 'posted', id: '1', link: null, at: day, by: 'hand' }, { file: 'minnu-episode-92-y.mp4', state: 'posted', id: null, at: null, by: 'hand' }]));
  let c = await calendar(); assert.deepEqual(c.items.map(i => [i.where, i.at, i.state, i.can]), [['instagram', day, 'out', false], ['youtube', at, 'planned', true]]); assert.equal(c.youtube.ready, true); assert.equal(c.instagram.ready, false);
  await signOut(); c = await calendar(); assert.deepEqual(c.items.map(i => i.where), ['instagram']); assert.equal(c.youtube.ready, false);
});
