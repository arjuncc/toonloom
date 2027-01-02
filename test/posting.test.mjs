// npm test. Posts only into a pretended Instagram and a pretended bucket (posting-sample.mjs).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { pretendPosting } from './posting-sample.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-test-')); process.env.TOONLOOM_DATA = dir;
const { post, posting, cancel } = await import('../posting.mjs'), { sign } = await import('../bucket.mjs'), show = await import('../show.mjs'), { goals, learn, mixed, plan, strategy } = await import('../strategy.mjs'), { quickLook } = await import('../assessment.mjs');
const FILE = 'minnu-episode-90-test-title-at-end.mp4', list = path.join(dir, 'instagram-posts.json'), kept = () => fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : [];
let ig;
const end = async () => { for (let i = 0; i < 400; i++) { const s = await posting(); if (s.job.state !== 'working') { await new Promise(d => setTimeout(d, 20)); return s.job; } await new Promise(d => setTimeout(d, 25)); } throw new Error('never ended'); };
before(async () => {
  fs.mkdirSync(path.join(dir, 'exports'), { recursive: true });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=orange:s=270x480:d=4:r=10', '-f', 'lavfi', '-i', 'sine=d=4', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', path.join(dir, 'exports', FILE)]); assert.equal(r.status, 0, 'ffmpeg is needed');
  fs.copyFileSync(path.join(dir, 'exports', FILE), path.join(dir, 'exports/minnu-short-90-test.mp4')); ig = await pretendPosting(); Object.assign(process.env, ig.env); delete process.env.IG_USER_ID;
});
beforeEach(() => { ig.set('normal'); ig.log.length = 0; ig.live.length = 0; fs.rmSync(list, { force: true }); });
after(() => { ig.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('the signature is the one from Amazon’s own example', () => {
  const h = sign({ method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', headers: { range: 'bytes=0-9' }, hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', id: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1', now: new Date('2013-05-24T00:00:00Z') });
  assert.match(h.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});
test('a video goes through the bucket to Instagram, and the bucket is empty afterwards', async () => {
  await post({ file: FILE, caption: ' മിന്നു! #MinnuAndMittu ', cover: 1.5, ai: true }); const j = await end();
  assert.equal(j.state, 'done', j.text); assert.deepEqual(ig.log, ['PUT', 'container', 'publish', 'DELETE']); assert.equal(ig.files.size, 0);
  const b = ig.live[0].box; assert.equal(b.media_type, 'REELS'); assert.equal(b.caption, 'മിന്നു! #MinnuAndMittu'); assert.equal(b.thumb_offset, '1500'); assert.equal(b.is_ai_generated, 'true'); assert.equal(b.size, fs.statSync(path.join(dir, 'exports', FILE)).size);
  assert.equal(kept()[0].state, 'posted'); assert.equal(kept()[0].link, ig.live[0].permalink); assert.ok(!JSON.stringify(await posting()).match(/IGAA|sample-secret/));
  await assert.rejects(post({ file: FILE }), /already/); await assert.rejects(post({ file: 'minnu-short-90-test.mp4' }), /already/); // the same story under another name
  await assert.rejects(show.markPosted(FILE, false), /itself/);
});
test('a double click posts once', async () => { const r = await Promise.allSettled([post({ file: FILE }), post({ file: FILE })]); assert.equal(r.filter(x => x.status === 'fulfilled').length, 1); await end(); assert.equal(ig.live.length, 1); });
test('public, but the answer got lost: found again, not posted twice', async () => { ig.set('lost'); await post({ file: FILE }); const j = await end(); assert.equal(j.state, 'done', j.text); assert.equal(ig.live.length, 1); assert.equal(kept()[0].link, ig.live[0].permalink); });
test('no clear answer: says so, and the next try looks first', async () => {
  ig.set('unclear'); await post({ file: FILE }); let j = await end(); assert.equal(j.state, 'failed'); assert.match(j.text, /not certain/); assert.equal(kept()[0].state, 'sending');
  ig.set('normal'); await fetch(`${ig.host}/v27.0/17840000000000000/media_publish`, { method: 'POST', body: new URLSearchParams({ creation_id: kept()[0].container }) }); ig.log.length = 0; // it went public after all
  await post({ file: FILE }); j = await end(); assert.equal(j.state, 'done'); assert.deepEqual(ig.log, []); assert.equal(ig.live.length, 1);
});
test('no clear answer and not public: the next try posts it', async () => { ig.set('unclear'); await post({ file: FILE }); await end(); ig.set('normal'); await post({ file: FILE }); assert.equal((await end()).state, 'done'); assert.equal(ig.live.length, 1); });
for (const [mode, words] of [['nobucket', /no bucket called/], ['notallowed', /does not let this key/], ['private', /public access/], ['badvideo', /could not use the video.*wrong format/], ['full', /limit/], ['limit', /not take more posts/]]) test(`${mode}: explained, nothing posted, may be tried again`, async () => { ig.set(mode); await post({ file: FILE }); const j = await end(); assert.equal(j.state, 'failed'); assert.match(j.text, words); assert.equal(ig.live.length, 0); assert.deepEqual(kept(), []); ig.set('normal'); await post({ file: FILE }); assert.equal((await end()).state, 'done'); });
test('stopped before it is public', async () => { await post({ file: FILE }); await cancel(); const j = await end(); assert.equal(j.state, 'stopped'); assert.equal(ig.live.length, 0); });
test('wrong input and missing settings', async () => {
  await assert.rejects(post({ file: '../.env' }), /Choose/); await assert.rejects(post({ file: 'not-there.mp4' }), /not there/); await assert.rejects(post({ file: FILE, caption: 'x'.repeat(2201) }), /2200/); await assert.rejects(post({ file: FILE, caption: '#മഴ '.repeat(31) }), /30 hashtags/); await assert.rejects(post({ file: FILE, cover: 99 }), /cover/);
  process.env.S3_BUCKET = ''; await assert.rejects(post({ file: FILE }), /bucket is not set up/); assert.deepEqual((await posting()).bucket.missing, ['S3_BUCKET']); process.env.S3_BUCKET = ig.env.S3_BUCKET;
});

const reel = (at, views, more = {}) => ({ id: String(at), reel: true, title: 'x', at: new Date(at).toISOString(), views, reach: views, likes: 1, comments: 0, shares: 0, saves: 0, skipped: 60, watched: 9000, ...more });
const now = new Date(2027, 0, 10, 12, 0).getTime(), day = n => new Date(2027, 0, 10 - n, 10, 0).getTime();
test('few posts are not called a result', () => { const l = learn([reel(day(1), 100), reel(day(2), 50, { title: '' })], now); assert.equal(l.compare.find(c => c.what === 'The caption').sure, false); assert.equal(learn([], now).posts, 0); assert.match(goals(learn([], now), null)[0].title, /first reels/); });
test('a post of today does not count yet', () => { const l = learn([reel(now - 3600e3, 5), reel(day(3), 100)], now); assert.equal(l.posts, 1); assert.equal(l.young, 1); });
test('the plan: one a day, two times in turn, kinds mixed, nothing in the past', () => {
  const v = ['play', 'play', 'nature', 'nature', 'heart', 'heart'].map((kind, i) => ({ file: i + '.mp4', kind })), p = plan(v, [reel(day(1), 10), reel(day(2), 10)], now, 'play');
  assert.equal(p.days.length, 6); assert.equal(p.times, 'testing'); assert.ok(p.days.every(d => Date.parse(d.at) > now)); assert.equal(new Set(p.days.map(d => new Date(d.at).getHours())).size, 2); assert.equal(new Set(p.days.map(d => d.file)).size, 6);
  const m = mixed(v, 'play').map(x => x.kind); assert.ok(m.every((k, i) => k !== m[i - 1])); assert.equal(plan(v, [reel(now - 3600e3, 1)], now).days.some(d => new Date(d.at).getDate() === 10), false); assert.deepEqual(plan([], [], now).days, []);
});
test('a story is read, and what can be counted is counted', () => {
  const s = show.readStory('# Minnu & Mittu --- മഴ\n\n### Scene 1 --- Rain\n\n**Time:** 00:00--00:10 (10 seconds)\n\n**Dialogue**\n\n-   **Minnu:** "ഇതെന്താ?"\n-   **Kunju:** "മഴ! മഴ!"\n\n**Audio**\n\n-   A "plop".\n\n### Learning Point\n\n**Rain is wet.**\n');
  assert.equal(s.title, 'മഴ'); assert.deepEqual(s.scenes[0].lines, [{ who: 'Minnu', text: 'ഇതെന്താ?' }, { who: 'Kunju', text: 'മഴ! മഴ!' }]); assert.equal(s.learn, 'Rain is wet.'); assert.equal(quickLook(s)[0].good, true);
});
test('the whole page, with the pretended numbers', async () => { const s = await strategy(); assert.equal(s.instagram, 'on'); assert.equal(s.sample, true); assert.equal(s.ready, 1); assert.equal(s.plan.days[0].file, FILE); assert.ok(s.goals.length); });
test('the texts for posting are read out of posts/, exactly as they stand there', async () => {
  const p = show.readTexts('# Episode 9\r\n\r\nVideo: x\r\n\r\n## Instagram\r\n\r\n### Description\r\n\r\n```text\r\n"മഴ!" 🌧\r\n\r\n## not a heading\r\n#One #Two\r\n```\r\n\r\n## YouTube\n\n### Title\n\n```text\nA | B\n```\n\n### Tags\n\n```text\n\n```\n## Notes\nnothing\n');
  assert.deepEqual(p, [{ place: 'Instagram', parts: [{ name: 'Description', text: '"മഴ!" 🌧\n\n## not a heading\n#One #Two' }] }, { place: 'YouTube', parts: [{ name: 'Title', text: 'A | B' }] }]); assert.deepEqual(show.readTexts(''), []);
  for (const f of fs.readdirSync('posts').filter(f => f.endsWith('.md'))) assert.deepEqual(show.readTexts(fs.readFileSync('posts/' + f, 'utf8')).map(p => [p.place, p.parts.map(x => x.name).join()]), [['Instagram', 'Description'], ['YouTube Shorts', 'Title,Description'], ['YouTube', 'Title,Description,Tags']], f);
});
test('a file is replaced also while it is being read', { timeout: 20e3 }, async () => {
  const f = path.join(dir, 'busy.json'), pause = n => new Promise(r => setTimeout(r, n)); let on = true; await show.writeJson(f, 0); const reader = (async () => { while (on) { await show.readJson(f, null); await pause(1); } })();
  try { for (let i = 1; i <= 60; i++) { await show.writeJson(f, i); await pause(2); } } finally { on = false; await reader; } assert.equal(await show.readJson(f), 60); assert.deepEqual(fs.readdirSync(dir).filter(n => n.startsWith('busy') && n.endsWith('.tmp')), []);
});
test('the page Strategy opens with the last numbers, without asking Instagram', async () => {
  const file = path.join(dir, 'instagram-numbers.json'), put = f => { const o = JSON.parse(fs.readFileSync(file, 'utf8')); f(o); fs.writeFileSync(file, JSON.stringify(o)); }, real = fetch; let asked = 0;
  const full = await strategy(); globalThis.fetch = (...a) => { asked++; return real(...a); };
  try {
    const k = await strategy(false, undefined, true); assert.equal(k.stale, false); assert.deepEqual(k.goals, full.goals); assert.equal(k.readAt, full.readAt); assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /IGAA/);
    put(o => { o.numbers.readAt -= 11 * 60e3; }); assert.equal((await strategy(false, undefined, true)).stale, true); assert.equal(asked, 0);
    put(o => { o.key = 'another account'; }); assert.deepEqual(await strategy(false, undefined, true), { nothing: true }); await strategy(); assert.equal((await strategy(false, undefined, true)).stale, false);
    const token = process.env.IG_ACCESS_TOKEN, host = process.env.IG_TEST_HOST; process.env.IG_TEST_HOST = 'http://127.0.0.1:9'; assert.deepEqual(await strategy(false, undefined, true), { nothing: true }); const off = await strategy(); assert.equal(off.instagram, 'error'); assert.equal(off.known.posts, 0);
    put(o => { o.key = crypto.createHash('sha256').update('http://127.0.0.1:9/v27.0/' + token).digest('hex').slice(0, 16); }); const last = await strategy(); assert.equal(last.instagram, 'error'); assert.ok(last.trouble.card); assert.deepEqual(last.known, full.known); process.env.IG_TEST_HOST = host; // no internet: the last numbers and the card
    process.env.IG_ACCESS_TOKEN = ''; assert.deepEqual(await strategy(false, undefined, true), { nothing: true }); process.env.IG_ACCESS_TOKEN = token;
  } finally { globalThis.fetch = real; }
});
test('the finished episodes: newest first, with the same video in data/exports and whether it is posted', async () => {
  const eps = path.join(dir, 'finished'); fs.mkdirSync(eps); const src = path.join(dir, 'exports', FILE);
  fs.copyFileSync(src, path.join(eps, 'minnu-episode-90-test.mp4')); fs.copyFileSync(src, path.join(eps, 'minnu-mittu-greeting.mp4')); fs.writeFileSync(path.join(eps, 'minnu-episode-91-half.mp4'), 'still being copied'); fs.writeFileSync(path.join(eps, 'notes.txt'), '');
  await show.markPosted(FILE, true); const l = await show.finished(eps);
  assert.deepEqual(l.map(f => [f.number, f.english, Boolean(f.posted)]), [[90, 'Test', true], [null, 'Greeting', false]]); assert.match(l[0].post, /^minnu-(episode|short)-90-test/); assert.equal(l[1].post, null);
  const p = await show.poster('minnu-episode-90-test.mp4', eps); assert.ok(p.startsWith(path.join(dir, 'posters')) && fs.statSync(p).size > 0); await assert.rejects(show.poster('../server.mjs', eps), /not there/);
  assert.deepEqual(await show.finished(path.join(dir, 'nowhere')), []);
});
test('planned in the Instagram app: not offered and not posted from here, until it is taken back or linked to its reel', async () => {
  await show.changePosted(() => []); await show.markElsewhere(FILE); await show.markElsewhere(FILE); let l = await show.posted(); assert.deepEqual(l.map(p => [p.file, p.state]), [[FILE, 'elsewhere']]);
  await assert.rejects(post({ file: FILE, caption: 'A caption that is long enough' }), /Instagram app/);
  await show.markPosted(FILE, false); assert.deepEqual(await show.posted(), []);
  await show.markElsewhere(FILE); await show.markPosted(FILE, true, { id: '12345678', link: 'https://www.instagram.com/reel/abc/', at: '2027-01-02T04:30:00Z' }); l = await show.posted(); assert.equal(l.length, 1); assert.equal(l[0].state, 'posted'); assert.equal(l[0].id, '12345678');
  await assert.rejects(show.markElsewhere(FILE), /already/); await show.changePosted(() => []);
});
