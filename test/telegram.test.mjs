// npm test. Sends only to a pretended Telegram on this computer, and a small video of the folder episodes/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pretend } from './telegram-sample.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-telegram-')), { server, seen } = pretend(), TOKEN = '12345:sample-token-for-the-tests'; process.env.TOONLOOM_DATA = dir;
await new Promise(r => server.listen(0, '127.0.0.1', r)); Object.assign(process.env, { TELEGRAM_TEST_HOST: `http://127.0.0.1:${server.address().port}`, TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '' });
const { MOST, sendFilm, squeeze, state, stopSending } = await import('../telegram.mjs'), { finished } = await import('../show.mjs');
after(() => { server.close(); server.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
let film; before(async () => { film = (await finished()).filter(f => f.size < MOST).sort((a, b) => a.size - b.size)[0]; });
const end = async () => { for (let i = 0; i < 200; i++) { const s = await state(); if (s.job.state !== 'working') return s; await new Promise(r => setTimeout(r, 50)); } throw new Error('never came'); };

test('says what is missing, and finds the chat', async () => {
  let s = await state(); assert.deepEqual(s.missing, ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID']); assert.equal(s.found, null); process.env.TELEGRAM_BOT_TOKEN = TOKEN;
  s = await state(); assert.deepEqual(s.missing, ['TELEGRAM_CHAT_ID']); assert.deepEqual(s.found, [{ id: '777', name: 'Sample' }, { id: '-100123456', name: 'Sample group' }]); await assert.rejects(sendFilm({ file: film.file }), /not connected/); process.env.TELEGRAM_CHAT_ID = 'my chat'; assert.deepEqual((await state()).wrong, ['TELEGRAM_CHAT_ID']); process.env.TELEGRAM_CHAT_ID = '777';
});
test('sends the video with its text, and remembers it', async () => {
  assert.equal((await state()).chat, 'Sample Chat'); assert.equal(seen.got.length, 0); await sendFilm({ file: film.file, text: ' ഹായ് ' }); await assert.rejects(sendFilm({ file: film.file }), /Another video/); const s = await end();
  assert.equal(s.job.state, 'done', s.job.text); assert.equal(seen.got.length, 1); assert.deepEqual([seen.got[0].chat, seen.got[0].caption, seen.got[0].name, seen.got[0].size], ['777', 'ഹായ്', film.file, film.size]); assert.ok(s.sent[film.file]); assert.doesNotMatch(JSON.stringify(s), /sample-token/);
});
test('an error of Telegram is a card that says what to do', async () => {
  for (const [mode, kind] of [['key', 'key'], ['chat', 'setup'], ['blocked', 'permission'], ['wait', 'busy'], ['cut', 'offline']]) { seen.mode = mode; await sendFilm({ file: film.file }); const { job } = await end(); assert.equal(job.state, 'failed'); assert.equal(job.trouble.kind, kind, mode); assert.equal(job.trouble.service, 'telegram'); } seen.mode = 'ok';
});
test('can be stopped, and wrong input', async () => {
  seen.mode = 'slow'; await sendFilm({ file: film.file }); await new Promise(r => setTimeout(r, 200)); await stopSending(); assert.equal((await end()).job.state, 'stopped'); seen.mode = 'ok';
  await assert.rejects(sendFilm({ file: '../.env' }), /not there/); await assert.rejects(sendFilm({ file: film.file, text: 'x'.repeat(1025) }), /too long/);
});
test('how small a large video becomes', () => { const a = squeeze(70, 1080, 1920); assert.ok(a.rate > 4.5e6 && a.scale === null); assert.equal(squeeze(300, 1920, 1080).scale, '-2:720'); assert.equal(squeeze(3600, 1920, 1080), null); });
