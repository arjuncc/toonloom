// "Send to Telegram" on the page of an episode: a bot of the creator sends the video into one chat, set in .env.
// One video at a time. Nothing is sent before the creator presses Send, and only ever to that chat.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { smaller } from './pictures.mjs';
import { serviceProblem, troubleOf } from './service.mjs';
import { DATA, EPISODES, finished, poster, problem, readJson, ROOT, writeJson } from './show.mjs';

const NAMES = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'], SENT = path.join(DATA, 'telegram.json'), WORK = path.join(DATA, 'telegram');
export const MOST = 49.9e6, LETTERS = 1024; // what Telegram takes from a bot: 50 MB, and so many letters under a video
/** Read again each time, as the other keys. Gives the names of what is missing, never a value. */
function setup() {
  const test = process.env.TELEGRAM_TEST_HOST; let file = {}; if (!test) try { file = parseEnv(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { /* .env is optional */ }
  const [token, chat] = NAMES.map(n => (file[n] || process.env[n] || '').trim()), missing = NAMES.filter((n, i) => ![token, chat][i]), wrong = [token && !/^\d{5,}:[\w-]{20,}$/.test(token) && NAMES[0], chat && !/^(-?\d{3,}|@\w{4,})$/.test(chat) && NAMES[1]].filter(Boolean);
  return { ready: !wrong.length && !missing.length, missing, wrong, token, chat, host: test || 'https://api.telegram.org' };
}
async function ask(s, method, body, signal) {
  let r, a; try { r = await fetch(`${s.host}/bot${s.token}/${method}`, { method: 'POST', body, signal, ...(typeof body === 'string' ? { headers: { 'content-type': 'application/json' } } : {}) }); a = await r.json(); }
  catch (e) { if (signal?.reason?.name === 'AbortError') throw e; throw serviceProblem('telegram', 'offline', 502, method === 'sendVideo' ? 'The connection to Telegram broke off. Look into the chat before you send again: the video may have arrived.' : 'Telegram could not be reached. Check the internet connection, then try again.', { steps: [] }); }
  if (r.ok && a?.ok) return a.result; const says = a?.description ?? r.statusText, more = { status: r.status, message: says };
  if (r.status === 401 || r.status === 404) throw serviceProblem('telegram', 'key', 502, 'Telegram does not know this bot token.', { ...more, steps: [`Copy the token from BotFather again, and put it into the file .env as ${NAMES[0]}.`] });
  if (/chat not found/i.test(says)) throw serviceProblem('telegram', 'setup', 502, 'The bot does not find the chat.', { ...more, steps: ['Open your bot in Telegram and press Start, or add the bot to your group.', `Check the number after ${NAMES[1]} in the file .env.`] });
  if (r.status === 403) throw serviceProblem('telegram', 'permission', 502, 'The bot may not write into this chat.', { ...more, steps: ['Open the bot in Telegram and press Start again, or allow it to post in your group or channel.'] });
  if (r.status === 413) throw serviceProblem('telegram', 'other', 502, 'The video is too large for Telegram.', more);
  throw serviceProblem('telegram', r.status === 429 || r.status >= 500 ? 'busy' : 'other', 502, r.status === 429 ? `Telegram asks to wait ${a?.parameters?.retry_after ?? 60} seconds.` : 'Telegram did not take the video.', more);
}
let known = { key: '', name: '' }, job = null, busy = false;
/** Whose chat it is, in words, so that the creator sees where the video goes. */
async function chatName(s) {
  const key = s.token + s.chat; if (known.key === key) return known.name; const c = await ask(s, 'getChat', JSON.stringify({ chat_id: s.chat }), AbortSignal.timeout(15e3));
  known = { key, name: nameOf(c) }; return known.name;
}
const nameOf = c => c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || (c.username ? '@' + c.username : 'your chat');
/** Who wrote to the bot lately: so the creator finds the number of the own chat. Only looks; the messages stay for whoever else reads them. */
async function writers(s) { const l = await ask(s, 'getUpdates', JSON.stringify({ limit: 100, timeout: 0 }), AbortSignal.timeout(15e3)), all = l.map(u => (u.message ?? u.channel_post ?? u.my_chat_member)?.chat).filter(Boolean); return [...new Map(all.map(c => [String(c.id), nameOf(c)])).entries()].map(([id, name]) => ({ id, name })); }
/** What the page shows. The chat is asked for only when somebody looks. */
export async function state() {
  const s = setup(); let chat = null, trouble = null, why = null, found = null; if (s.ready && job?.state !== 'working') try { chat = await chatName(s); } catch (e) { trouble = troubleOf(e); why = e.message; }
  else if (s.token && !s.wrong.length && !s.ready) try { found = await writers(s); } catch (e) { trouble = troubleOf(e); why = e.message; }
  return { ready: s.ready, missing: s.missing, wrong: s.wrong, chat: chat ?? (s.ready && known.key === s.token + s.chat ? known.name : null), found, why, trouble, most: MOST, letters: LETTERS, job: job && { ...job, stop: undefined }, sent: await readJson(SENT, {}) };
}
/** How a video too large for a bot becomes small enough: the rate for the picture, and a smaller picture when that is little. Null: too long. */
export function squeeze(seconds, width, height) {
  const rate = Math.floor(45e6 * 8 / seconds - 160e3); if (rate < 350e3) return null;
  const side = rate < 1.5e6 ? 720 : 1080; return { rate, scale: Math.min(width, height) > side ? width < height ? `${side}:-2` : `-2:${side}` : null };
}
async function shrink(v, signal) {
  const q = squeeze(v.seconds, v.width, v.height); if (!q) throw problem(400, 'This video is too long for Telegram: a bot may send 50 MB at most. Download it, and send it from Telegram yourself.');
  await fsp.mkdir(WORK, { recursive: true }); const to = path.join(WORK, v.file); let err = '';
  const code = await new Promise(done => { const p = spawn('ffmpeg', ['-y', '-v', 'error', '-i', path.join(EPISODES, v.file), ...(q.scale ? ['-vf', 'scale=' + q.scale] : []), '-c:v', 'libx264', '-preset', 'fast', '-b:v', String(q.rate), '-maxrate', String(Math.round(q.rate * 1.4)), '-bufsize', String(q.rate * 2), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', to], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true, signal }); p.stderr.on('data', d => { err += d; }); p.on('close', done); p.on('error', () => done(-1)); });
  if (signal.aborted) throw signal.reason; if (code !== 0) { console.error(err.slice(-500)); throw problem(500, 'The smaller copy could not be made. Is the computer short of memory? Close some programs and try again.'); }
  if ((await fsp.stat(to)).size > MOST) throw problem(500, 'The copy is still too large for Telegram.'); return to;
}
export async function sendFilm({ file, text = '' }) {
  if (busy) throw problem(409, 'Another video is being sent. Wait until it is done.'); busy = true; // before the first wait, so that a double click cannot send two
  try {
    const s = setup(), v = (await finished()).find(f => f.file === file); if (!v) throw problem(404, 'This video is not there'); if (!s.ready) throw problem(400, 'Telegram is not connected yet.');
    const words = String(text).trim(); if (words.length > LETTERS) throw problem(400, `The text is too long: Telegram takes ${LETTERS} letters under a video.`);
    job = { file, state: 'working', step: v.size > MOST ? 'shrink' : 'send', since: Date.now(), size: v.size, text: null, trouble: null, stop: new AbortController() }; void work(s, v, words, job);
  } catch (e) { busy = false; throw e; }
  return state();
}
async function work(s, v, words, j) {
  let copy = null; const signal = j.stop.signal;
  try {
    if (j.step === 'shrink') { copy = await shrink(v, signal); j.size = (await fsp.stat(copy)).size; j.step = 'send'; }
    const f = new FormData(); for (const [k, x] of Object.entries({ chat_id: s.chat, caption: words, supports_streaming: 'true', width: v.width, height: v.height, duration: Math.round(v.seconds) })) if (x !== '') f.set(k, String(x));
    const small = await poster(v.file).then(p => smaller(p, v.width < v.height ? 180 : 320)).catch(() => null); if (small) f.set('thumbnail', await fs.openAsBlob(small, { type: 'image/jpeg' }), 'cover.jpg');
    f.set('video', await fs.openAsBlob(copy ?? path.join(EPISODES, v.file), { type: 'video/mp4' }), v.file); if (signal.aborted) throw signal.reason;
    await ask(s, 'sendVideo', f, AbortSignal.any([signal, AbortSignal.timeout(20 * 60e3)]));
    await writeJson(SENT, { ...await readJson(SENT, {}), [v.file]: new Date().toISOString() }).catch(e => console.error(e)); j.state = 'done'; // it is there, also when this could not be written down
  } catch (e) {
    if (signal.aborted) { j.state = 'stopped'; j.text = j.step === 'send' ? 'Stopped. Look into the chat: if the video was nearly through, it may have arrived.' : 'Stopped. Nothing was sent.'; }
    else { if (!e.status) console.error(e); j.state = 'failed'; j.text = e.status ? e.message : 'Something went wrong in Toonloom itself. Look at its window for details.'; j.trouble = troubleOf(e); }
  } finally { if (copy || j.step === 'shrink') await fsp.rm(path.join(WORK, v.file), { force: true }).catch(() => {}); busy = false; }
}
export async function stopSending() { if (job?.state === 'working') job.stop.abort(); return state(); }
