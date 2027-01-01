// Puts a finished video on the show's YouTube channel: now, at a planned time, or only for the creator to see.
// The video goes straight from this computer to YouTube, without the bucket. A planned one lies there as a private
// video, and YouTube itself makes it public at its time; so neither this computer nor the twin has to be on then.
// Nothing is uploaded or made public before the creator presses the button. The keys of Google and the sign-in
// stay in this file and in data/: no page and no message ever gets them.
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { serviceProblem, troubleOf } from './service.mjs';
import { DATA, EXPORTS, measure, numberOf, problem, readJson, ROOT, stories, textsFor, VIDEO, writeJson } from './show.mjs';

const NAMES = ['YT_CLIENT_ID', 'YT_CLIENT_SECRET'], TOKEN = path.join(DATA, 'youtube-signin.json'), POSTS = path.join(DATA, 'youtube-posts.json'), WORK = path.join(DATA, 'youtube');
// One permission for everything here: upload, read the own videos, and change the time of a planned one. Uploading alone would have a smaller one, but could not do the other two.
const SCOPE = 'https://www.googleapis.com/auth/youtube', CATEGORY = '1'; // Film & Animation
const KEEP = 60e3, SOON = 10 * 60e3, FAR = 365 * 864e5, SHORT = 180, MOST_LOOKED = 200;
export const TITLE = 100, DESCRIPTION = 5000, TAGS = 500;
const testing = () => process.env.YT_TEST_HOST, piece = () => testing() ? 256 * 1024 : 8 * 1024 * 1024; // YouTube takes pieces of a multiple of 256 KB

// ---------------------------------------------------------------- the keys in .env
/** Read again each time, as the other keys. Gives the names of what is missing, never a value. */
function setup() {
  const test = testing(); let file = {}; if (!test) try { file = parseEnv(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { /* .env is optional */ }
  const [id, secret] = NAMES.map(n => (file[n] || process.env[n] || '').trim()), missing = NAMES.filter((n, i) => ![id, secret][i]);
  const wrong = [id && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(id) && NAMES[0], secret && !/^[\w-]{10,}$/.test(secret) && NAMES[1]].filter(Boolean);
  return { ready: !missing.length && !wrong.length, missing, wrong, id, secret, page: test ?? 'https://accounts.google.com', token: test ?? 'https://oauth2.googleapis.com', api: test ?? 'https://www.googleapis.com' };
}

// ---------------------------------------------------------------- what Google answers when it says no
const AGAIN = ['Press “Sign in with Google” on the page YouTube.'], RENEWED = 'It is renewed at midnight in California, which is early afternoon in India.';
const REASONS = {
  quotaExceeded: ['busy', 'The daily limit of your Google project is used up.', { title: 'YouTube’s limit for today is reached', steps: [RENEWED] }], dailyLimitExceeded: 'quotaExceeded',
  uploadLimitExceeded: ['busy', 'The channel has uploaded as many videos as YouTube takes for now.', { title: 'YouTube takes no more videos today', steps: ['Try again tomorrow.'] }],
  rateLimitExceeded: ['busy', 'YouTube got too many requests at once.'], uploadRateLimitExceeded: 'rateLimitExceeded', userRateLimitExceeded: 'rateLimitExceeded',
  accessNotConfigured: ['setup', 'The YouTube service is not switched on in your Google project.', { steps: ['Open the Google Cloud console, search for “YouTube Data API v3”, and press Enable.', 'Wait a few minutes, then try again.'] }], SERVICE_DISABLED: 'accessNotConfigured',
  youtubeSignupRequired: ['setup', 'This Google account has no YouTube channel.', { steps: ['Sign in with the account to which the channel belongs.'] }],
  insufficientPermissions: ['permission', 'Toonloom was not allowed to manage the videos.', { steps: ['Sign in again, and leave the tick at the YouTube permission.'] }], ACCESS_TOKEN_SCOPE_INSUFFICIENT: 'insufficientPermissions',
  invalidTitle: ['other', 'YouTube does not take this title.'], invalidDescription: ['other', 'YouTube does not take this description.'], invalidTags: ['other', 'YouTube does not take these tags.'], invalidPublishAt: ['other', 'YouTube does not take this time.'],
  videoNotFound: ['other', 'YouTube does not know this video any more.'],
};
const offline = (text = 'YouTube could not be reached. Check the internet connection, then try again.') => serviceProblem('youtube', 'offline', 502, text, { steps: [] });
const signAgain = more => serviceProblem('youtube', 'key', 502, 'The sign-in with Google is not valid any more.', { title: 'Sign in with Google again', steps: AGAIN, ...more });
function refused(status, a) {
  const e = a?.error ?? {}, code = e.errors?.[0]?.reason ?? e.details?.find?.(d => d.reason)?.reason ?? e.status ?? null, more = { status, code, message: e.message };
  for (const c of [e.details?.find?.(d => d.reason)?.reason, code]) { const r = typeof REASONS[c] === 'string' ? REASONS[REASONS[c]] : REASONS[c]; if (r) return serviceProblem('youtube', r[0], 502, r[1], { ...more, ...r[2] }); }
  if (status === 401) return signAgain(more);
  return status === 403 ? serviceProblem('youtube', 'permission', 502, 'YouTube does not allow this for your channel.', { ...more, steps: ['Look into YouTube Studio whether there is a message for the channel.'] }) : serviceProblem('youtube', status >= 500 || status === 429 ? 'busy' : 'other', 502, status >= 500 ? 'YouTube has a problem of its own just now.' : 'YouTube did not take this.', more);
}

// ---------------------------------------------------------------- the sign-in
// Google sends the browser back to this computer with a code; only Toonloom can turn it into a sign-in, because only it knows the verifier.
let asking = null, signError = null, pass = null, passing = null;
const random = n => crypto.randomBytes(n).toString('base64url');
async function tokens(s, form) {
  let r, a; try { r = await fetch(s.token + '/token', { method: 'POST', body: new URLSearchParams({ client_id: s.id, client_secret: s.secret, ...form }), signal: AbortSignal.timeout(20e3) }); a = await r.json(); } catch { throw offline('Google could not be reached. Check the internet connection, then try again.'); }
  if (r.ok && a.access_token) return a; const more = { status: r.status, code: a?.error, message: a?.error_description };
  if (a?.error === 'invalid_grant') throw signAgain(more);
  if (['invalid_client', 'unauthorized_client', 'deleted_client'].includes(a?.error)) throw serviceProblem('youtube', 'key', 502, 'Google does not know the key of this app.', { ...more, steps: [`Copy the client ID and the client secret from the Google Cloud console again, into the file .env as ${NAMES.join(' and ')}.`] });
  throw serviceProblem('youtube', r.status >= 500 ? 'busy' : 'other', 502, 'Google did not accept the sign-in.', more);
}
/** The address at Google where the creator signs in. `host`: under which name the page is open now, to come back to it. */
export function signIn(port, host) {
  const s = setup(); if (!s.ready) throw problem(400, 'The key for YouTube is not in the file .env yet.');
  const verifier = random(48), state = random(24), back = `http://127.0.0.1:${port}/api/youtube/back`; asking = { state, verifier, back, host, until: Date.now() + 15 * 60e3 }; signError = null;
  return { url: `${s.page}/o/oauth2/v2/auth?` + new URLSearchParams({ client_id: s.id, redirect_uri: back, response_type: 'code', scope: SCOPE, state, code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent' }) };
}
/** Google sends the creator here. Gives the page to go on to; what went wrong is shown there. */
export async function signedIn(q) {
  const a = asking, to = `http://${a?.host ?? '127.0.0.1'}/#/youtube`;
  if (!a || q.get('state') !== a.state || Date.now() > a.until) return a ? to : null; // not asked from here, or much too late
  asking = null;
  try {
    if (q.get('error')) throw problem(400, q.get('error') === 'access_denied' ? 'You did not allow it, so nothing was connected.' : 'Google broke the sign-in off.');
    const s = setup(), t = await tokens(s, { grant_type: 'authorization_code', code: q.get('code') ?? '', code_verifier: a.verifier, redirect_uri: a.back });
    if (!String(t.scope ?? '').split(' ').includes(SCOPE)) throw refused(403, { error: { errors: [{ reason: 'insufficientPermissions' }] } }); // the tick can be taken away at Google
    if (!t.refresh_token) throw problem(502, 'Google gave no lasting sign-in. Please sign in once more.');
    pass = { token: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 }; seen = null; const c = await channelOf(s); await writeJson(TOKEN, { refresh: t.refresh_token, channel: c, at: new Date().toISOString() });
  } catch (e) { pass = null; if (!e.status) console.error(e); signError = e.status ? { why: e.message, trouble: troubleOf(e) } : { why: 'Something went wrong in Toonloom itself. Look at its window for details.', trouble: null }; }
  return to;
}
export async function signOut() {
  if (busy) throw problem(409, 'A video is being uploaded. Wait until it is done.'); const s = setup(), t = await readJson(TOKEN, null); pass = seen = signError = null; await fsp.rm(TOKEN, { force: true });
  if (t) await fetch(s.token + '/revoke', { method: 'POST', body: new URLSearchParams({ token: t.refresh }), signal: AbortSignal.timeout(10e3) }).catch(() => {}); return state();
}
/** The short-lived key for the requests; Google gives a new one for the sign-in every hour. */
async function access(s, renew = false) {
  if (!renew && pass && pass.until > Date.now()) return pass.token;
  return passing ??= (async () => { const t = await readJson(TOKEN, null); if (!t) throw problem(400, 'YouTube is not connected yet. Sign in first.'); const a = await tokens(s, { grant_type: 'refresh_token', refresh_token: t.refresh }); pass = { token: a.access_token, until: Date.now() + (a.expires_in - 120) * 1000 }; return pass.token; })().finally(() => { passing = null; });
}
async function ask(s, method, where, params, body, signal = AbortSignal.timeout(30e3), headers = {}) {
  for (let second = false; ; second = true) {
    const token = await access(s, second); let r, a; const data = body == null || Buffer.isBuffer(body) ? body : JSON.stringify(body);
    try { r = await fetch(`${s.api}/${where}?${new URLSearchParams(params)}`, { method, body: data, signal, headers: { authorization: 'Bearer ' + token, ...(data ? { 'content-type': 'application/json; charset=UTF-8' } : {}), ...headers } }); a = await r.json().catch(() => null); } catch (e) { if (signal.reason?.name === 'AbortError') throw e; throw offline(); }
    if (r.ok) return { a, r }; if (r.status === 401 && !second && a?.error?.errors?.[0]?.reason !== 'youtubeSignupRequired') continue; throw refused(r.status, a);
  }
}

// ---------------------------------------------------------------- what is on the channel
// data/youtube-posts.json: { file, kind, state: 'uploaded' | 'sending' | 'other', id, channel, at, show, title, sent, by: 'app' | 'hand', session, hash }.
// It only remembers which video is which; what has become of a video YouTube knows best. 'other' is a video that is none of ours.
const records = () => readJson(POSTS, []); let writing = Promise.resolve(), seen = null, looking = null;
const keep = fn => (writing = writing.catch(() => {}).then(async () => { const l = fn(await records()); await writeJson(POSTS, l); return l; }));
/** A Short is upright or square and 3 minutes at most; YouTube decides it the same way. One story may be there as both. */
export const kindOf = v => v.width <= v.height && v.seconds <= SHORT ? 'short' : 'film';
const plain = t => String(t ?? '').normalize('NFC').toLowerCase().replace(/#\w+/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, ''), malayalam = t => String(t ?? '').replace(/[^\u0D00-\u0D7F]/g, '');
const lasts = t => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(t ?? ''); return m ? (m[1] ?? 0) * 86400 + (m[2] ?? 0) * 3600 + (m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0; };
async function channelOf(s) {
  const { a } = await ask(s, 'GET', 'youtube/v3/channels', { part: 'snippet,contentDetails', mine: 'true' }), c = a?.items?.[0]; if (!c) throw refused(401, { error: { errors: [{ reason: 'youtubeSignupRequired' }] } });
  return { id: c.id, title: c.snippet?.title ?? 'Your channel', uploads: c.contentDetails?.relatedPlaylists?.uploads ?? null };
}
const WHY = { copyright: 'because of a copyright', duplicate: 'because the same video is there already', length: 'because it is too long', inappropriate: 'because of its rules for content', termsOfUse: 'because of its terms', claim: 'because of a claim' };
/** One video as the pages need it. `r`: what we know about it ourselves. */
function view(v, r, boards) {
  const st = v.status ?? {}, n = v.statistics ?? {}, title = v.snippet?.title ?? r?.title ?? '', seconds = lasts(v.contentDetails?.duration), lost = ['failed', 'rejected', 'deleted'].includes(st.uploadStatus), count = x => x == null ? null : Number(x);
  const due = st.publishAt ?? (r?.show === 'later' && st.privacyStatus === 'private' ? r.at : null), planned = !lost && st.privacyStatus === 'private' && due && Date.parse(due) > Date.now() - 15 * 60e3; // YouTube may need some minutes at the hour
  const m = malayalam(title), guess = r || m.length < 4 ? null : boards.filter(b => b.number && malayalam(b.title).length >= 4 && m.includes(malayalam(b.title))).sort((a, b) => b.title.length - a.title.length)[0];
  const kind = r?.kind ?? (seconds && seconds <= SHORT ? 'short' : 'film');
  return { id: v.id, title, state: lost ? 'failed' : planned ? 'planned' : st.privacyStatus ?? 'private', at: planned ? due : v.snippet?.publishedAt ?? r?.sent ?? null, seconds, kind, views: count(n.viewCount), likes: count(n.likeCount), comments: count(n.commentCount), kids: st.madeForKids ?? st.selfDeclaredMadeForKids ?? null,
    why: lost ? `YouTube did not take this video${WHY[st.rejectionReason] ? ', ' + WHY[st.rejectionReason] : st.failureReason ? ': the file could not be read' : ''}.` : null, file: r?.file || null, number: r ? numberOf(r.file) : guess?.number ?? null, none: r?.state === 'other', sure: Boolean(r), link: kind === 'short' ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}` };
}
async function read(s) {
  const c = await channelOf(s), ids = []; let next = '';
  if (c.uploads) do {
    const a = await ask(s, 'GET', 'youtube/v3/playlistItems', { part: 'contentDetails', playlistId: c.uploads, maxResults: '50', ...(next ? { pageToken: next } : {}) }).then(x => x.a, e => { if (troubleOf(e)?.status === 404) return null; throw e; }); // a channel without a video has no list yet
    ids.push(...(a?.items ?? []).map(i => i.contentDetails?.videoId).filter(Boolean)); next = a?.nextPageToken ?? '';
  } while (next && ids.length < MOST_LOOKED);
  const mine = (await records()).filter(r => r.id && r.channel === c.id), all = [...new Set([...mine.map(r => r.id), ...ids])], raw = [];
  for (let i = 0; i < all.length; i += 50) raw.push(...((await ask(s, 'GET', 'youtube/v3/videos', { part: 'snippet,status,contentDetails,statistics', id: all.slice(i, i + 50).join(), maxResults: '50' })).a?.items ?? []));
  // Deleted on YouTube: the story is free again. Just after an upload YouTube may not know the video everywhere yet, so the first hour does not count.
  const gone = mine.filter(r => !raw.some(v => v.id === r.id) && Date.now() - Date.parse(r.sent ?? 0) > 3600e3).map(r => r.id); if (gone.length) await keep(l => l.filter(r => !gone.includes(r.id)));
  return { at: Date.now(), channel: c, raw, more: Boolean(next) };
}
const look = async (s, fresh = false) => { if (seen && Date.now() - seen.at < (fresh ? 3e3 : KEEP)) return seen; return looking ??= read(s).then(x => seen = x).finally(() => { looking = null; }); };
async function list(x) { const [rs, boards] = await Promise.all([records(), stories()]); return x.raw.map(v => view(v, rs.find(r => r.id === v.id), boards)).sort((a, b) => Date.parse(b.at ?? 0) - Date.parse(a.at ?? 0)); }
/** Puts a changed video into what was read, because YouTube itself needs a moment before it tells the new state. */
const learn = v => { if (!seen) return; const old = seen.raw.find(x => x.id === v.id); seen.raw = [{ ...old, ...v, status: { ...old?.status, publishAt: undefined, ...v.status } }, ...seen.raw.filter(x => x !== old)]; };

/** What the pages show. `brief`: only how far an upload is, without asking YouTube. */
export async function state({ fresh = false, brief = false } = {}) {
  const s = setup(), t = s.ready ? await readJson(TOKEN, null) : null, base = { ready: s.ready, missing: s.missing, wrong: s.wrong, sample: Boolean(testing()), signedIn: Boolean(t), channel: t ? { id: t.channel.id, title: t.channel.title } : null, why: signError?.why ?? null, trouble: signError?.trouble ?? null, job: job && { ...job, stop: undefined }, open: [], videos: null, more: false };
  const open = (await records()).filter(r => r.state === 'sending' && !(busy && job?.file === r.file)).map(r => r.file); if (!t || brief) return { ...base, open };
  try { const x = await look(s, fresh); return { ...base, open, channel: { id: x.channel.id, title: x.channel.title }, videos: await list(x), more: x.more }; }
  catch (e) { if (!e.status) throw e; return { ...base, open, why: e.message, trouble: troubleOf(e), videos: seen ? await list(seen) : null }; }
}
/** Which of the channel's videos this one is, if it is there already. */
const there = (videos, v) => videos.find(x => x.state !== 'failed' && !x.none && (x.file === v.file || (v.number != null && x.number === v.number && x.kind === kindOf(v))));
/** Title, description and tags out of posts/, as minnu-post wrote them for this kind of video. */
export async function words(file) {
  const v = VIDEO.test(file ?? '') ? await measure(file) : null; if (!v) throw problem(404, 'This video is not there, or it is not finished');
  const kind = kindOf(v), t = await textsFor(file), of = (place, part) => t?.places.find(p => p.place.toLowerCase() === place)?.parts.find(p => p.name.toLowerCase() === part)?.text ?? '', from = kind === 'short' ? 'youtube shorts' : 'youtube';
  return { file, kind, from: t?.file ?? null, title: of(from, 'title'), description: of(from, 'description'), tags: of(from, 'tags') || of('youtube', 'tags') };
}

// ---------------------------------------------------------------- uploading
let job = null, busy = false; // one at a time
const letters = t => [...t].length, splitTags = t => [...new Set(String(t ?? '').split(/[,\n]/).map(x => x.trim().replace(/^#/, '')).filter(Boolean))];
/** How YouTube counts tags: with the commas between them, and with quotation marks around one that has a space. */
export const weigh = tags => tags.reduce((n, t) => n + letters(t) + (/\s/.test(t) ? 2 : 0), Math.max(0, tags.length - 1));
function time(at) { const t = Date.parse(at); if (typeof at !== 'string' || !Number.isFinite(t)) throw problem(400, 'Choose a day and a time'); if (t < Date.now() + SOON) throw problem(400, 'Choose a time at least 10 minutes from now'); if (t > Date.now() + FAR) throw problem(400, 'Choose a time within the next year'); return new Date(t).toISOString(); }
/** `show`: 'private' only for the creator, 'public' at once, 'later' at the time `at`. `cover`: the second of the video to take as its picture, or null. */
export async function upload({ file, title = '', description = '', tags = '', show, at = null, kids = true, ai = false, cover = null }) {
  if (busy) throw problem(409, 'Another video is being uploaded. Wait until it is done.'); busy = true; // before the first wait, so that a double click cannot start two
  try {
    const v = VIDEO.test(file ?? '') ? await measure(file) : null; if (!v) throw problem(404, 'This video is not there, or it is not finished');
    const o = { title: String(title).trim(), description: String(description).trim(), tags: splitTags(tags), show, at: null, kids: Boolean(kids), ai: Boolean(ai) };
    if (!['private', 'public', 'later'].includes(show)) throw problem(400, 'Choose who may see the video'); if (show === 'later') o.at = time(at);
    if (!o.title) throw problem(400, 'The video needs a title'); if (letters(o.title) > TITLE) throw problem(400, `The title can have ${TITLE} characters at most`); if (letters(o.description) > DESCRIPTION) throw problem(400, `The description can have ${DESCRIPTION} characters at most`);
    if (/[<>]/.test(o.title + o.description)) throw problem(400, 'YouTube does not take the signs < and > in a title or a description'); if (weigh(o.tags) > TAGS) throw problem(400, `The tags are too long: YouTube takes ${TAGS} characters in all`);
    if (cover != null && (!Number.isFinite(cover) || cover < 0 || cover > v.seconds)) throw problem(400, 'The cover must lie inside the video');
    const s = setup(); if (!s.ready) throw problem(400, 'The key for YouTube is not in the file .env yet.'); if (!await readJson(TOKEN, null)) throw problem(400, 'YouTube is not connected yet. Sign in first.');
    job = { file, title: o.title, kind: kindOf(v), state: 'working', step: 'check', size: v.size, sent: 0, show, at: o.at, text: null, note: null, link: null, trouble: null, stop: new AbortController() }; void run(job, s, v, o, cover).finally(() => { busy = false; });
  } catch (e) { busy = false; throw e; }
  return state({ brief: true });
}
export async function stop() { if (job?.state === 'working') job.stop.abort(); return state({ brief: true }); }
const wait = (ms, signal) => new Promise((done, no) => { if (signal.aborted) return no(signal.reason); const off = () => { clearTimeout(t); no(signal.reason); }, t = setTimeout(() => { signal.removeEventListener('abort', off); done(); }, testing() ? Math.min(ms, 20) : ms); signal.addEventListener('abort', off, { once: true }); });
const forget = file => keep(l => l.filter(r => !(r.state === 'sending' && r.file === file)));

/** Tells YouTube about the video and gets the address to which it goes. Written down at once: with it nobody uploads twice after a break. */
async function begin(s, v, o, signal, hash) {
  const body = { snippet: { title: o.title, description: o.description, tags: o.tags, categoryId: CATEGORY, defaultLanguage: 'ml', defaultAudioLanguage: 'ml' }, status: { privacyStatus: o.show === 'public' ? 'public' : 'private', ...(o.at ? { publishAt: o.at } : {}), selfDeclaredMadeForKids: o.kids, containsSyntheticMedia: o.ai, embeddable: true, publicStatsViewable: true, license: 'youtube' }, paidProductPlacementDetails: { hasPaidProductPlacement: false } };
  const { r } = await ask(s, 'POST', 'upload/youtube/v3/videos', { uploadType: 'resumable', part: 'snippet,status,paidProductPlacementDetails' }, body, AbortSignal.any([signal, AbortSignal.timeout(60e3)]), { 'x-upload-content-length': String(v.size), 'x-upload-content-type': 'video/mp4' });
  const session = r.headers.get('location'); if (!right(s, session)) throw serviceProblem('youtube', 'other', 502, 'YouTube did not say where to send the video.');
  await keep(l => [...l.filter(x => !(x.state === 'sending' && x.file === v.file)), { file: v.file, kind: kindOf(v), state: 'sending', id: null, title: o.title, show: o.show, at: o.at, sent: new Date().toISOString(), by: 'app', session, hash }]); return session;
}
/** The key travels along, so the address must be one of Google's. */
const right = (s, url) => { try { const u = new URL(url); return u.origin === new URL(s.api).origin || (u.protocol === 'https:' && u.hostname.endsWith('.googleapis.com')); } catch { return false; } };
/** How far is this upload? { video } when it is through, { next } the first byte still missing, {} when YouTube does not know it any more. */
async function progress(s, session, size, second = false) {
  if (!right(s, session)) return {}; let r; try { r = await fetch(session, { method: 'PUT', redirect: 'manual', headers: { authorization: 'Bearer ' + await access(s), 'content-range': `bytes */${size}` }, signal: AbortSignal.timeout(30e3) }); } catch (e) { if (e.status) throw e; throw offline(); }
  if (r.status === 308) return { next: after(r) }; if (r.ok) { const video = await r.json().catch(() => null); if (video?.id) return { video }; } if (r.status === 401 && !second) { await access(s, true); return progress(s, session, size, true); } if (r.status >= 500 || r.ok) throw offline(); if ([401, 403, 429].includes(r.status)) throw refused(r.status, await r.json().catch(() => null)); return {};
}
const after = r => { const m = /-(\d+)$/.exec(r.headers.get('range') ?? ''); return m ? Number(m[1]) + 1 : 0; };
const broke = () => offline('The connection to YouTube broke off. Upload this video again: it goes on where it stopped, and never appears twice.');
/** Sends the file in pieces. A piece that gets lost is sent again. */
async function send(j, s, session, v, from, signal) {
  const f = await fsp.open(path.join(EXPORTS, v.file)); let at = from, bad = 0; j.sent = at;
  try {
    for (;;) {
      if (signal.aborted) throw signal.reason; const size = Math.min(piece(), v.size - at), part = Buffer.allocUnsafe(size); let r = null; if ((await f.read(part, 0, size, at)).bytesRead !== size) throw problem(409, 'The video was changed while it was being uploaded. Try again.');
      const token = await access(s);
      try { r = await fetch(session, { method: 'PUT', redirect: 'manual', body: part, headers: { authorization: 'Bearer ' + token, 'content-type': 'video/mp4', 'content-range': `bytes ${at}-${at + size - 1}/${v.size}` }, signal: AbortSignal.any([signal, AbortSignal.timeout(10 * 60e3)]) }); if (r.ok) { const video = await r.json(); if (video?.id) { j.sent = v.size; return video; } } } catch { if (signal.aborted) throw signal.reason; r = null; }
      if (r?.status === 308) { const next = after(r); if (next > at) bad = 0; else if (++bad > 6) throw broke(); at = j.sent = next; continue; }
      if (r?.status === 401) await access(s, true); else if (r?.status === 404 || r?.status === 410) return null; else if (r && !r.ok && r.status < 500 && r.status !== 429) throw refused(r.status, await r.json().catch(() => null));
      if (++bad > 6) throw broke(); await wait(1000 * 2 ** bad, signal);
      const p = await progress(s, session, v.size).catch(e => { if (troubleOf(e)?.kind !== 'offline') throw e; return null; }); if (p?.video) return p.video; if (p && p.next == null) return null; if (p) at = j.sent = p.next;
    }
  } finally { await f.close(); }
}
/** It is on YouTube: written down, and looked at whether it came out as it was wanted. */
async function arrived(j, s, v, o, video) {
  const c = (await look(s).catch(() => null))?.channel ?? (await readJson(TOKEN, null))?.channel, got = video.status?.privacyStatus;
  await keep(l => [...l.filter(r => r.file !== v.file && r.id !== video.id), { file: v.file, kind: kindOf(v), state: 'uploaded', id: video.id, channel: c?.id ?? null, title: o.title, show: o.show, at: o.at, sent: new Date().toISOString(), by: 'app' }]); learn(video);
  j.link = kindOf(v) === 'short' ? `https://www.youtube.com/shorts/${video.id}` : `https://www.youtube.com/watch?v=${video.id}`; j.id = video.id; j.show = o.show; j.at = o.at;
  if (o.show === 'public' && got && got !== 'public') { j.note = 'YouTube has kept this video private for now. Look into YouTube Studio for the reason.'; j.show = 'private'; }
}
async function run(j, s, v, o, cover) {
  const signal = j.stop.signal, hash = crypto.createHash('sha256').update(JSON.stringify([o, v.size, v.modified])).digest('hex'); let session = null, video = null, from = 0, old = null;
  try {
    const open = (await records()).find(r => r.state === 'sending' && r.file === v.file);
    if (open) { const p = await progress(s, open.session, v.size); if (p.video) { video = p.video; old = open; } else if (p.next != null && open.hash === hash) { session = open.session; from = p.next; } } // otherwise it never became a video, and a new one begins
    if (!video) {
      const videos = await list(await look(s, true)), here = there(videos, v); if (here) throw problem(409, `This story is on your channel already${here.state === 'planned' ? ', planned' : ''}: “${here.title}”. If that is another video, say so on the page “On the channel”.`);
      const twin = videos.find(x => x.state !== 'failed' && plain(x.title) === plain(o.title) && x.kind === kindOf(v)); if (twin && !session) throw problem(409, 'A video with this title is on your channel already. Look there first, or choose another title.');
      if (signal.aborted) throw signal.reason; session ??= await begin(s, v, o, signal, hash); j.step = 'upload'; video = await send(j, s, session, v, from, signal);
      if (!video) { await forget(v.file); throw problem(502, 'YouTube does not know this upload any more. Look into YouTube Studio whether the video is there. If not, upload it again.'); }
    }
    await arrived(j, s, v, old ? { ...o, title: old.title, show: old.show, at: old.at } : o, video); if (old) j.note = 'The last upload had arrived after all, so nothing was sent again. The video has the title and the time you chose then.';
    if (cover != null) { j.step = 'cover'; try { await setCover(s, video.id, v, cover, signal); } catch (e) { if (!e.status && !signal.aborted) console.error(e); j.note = [j.note, 'The video is there, but without the cover you chose. You can set it in YouTube Studio.', e.status ? e.message : ''].filter(Boolean).join(' '); } }
    j.state = 'done';
  } catch (e) {
    if (signal.aborted) {
      const p = session ? await progress(s, session, v.size).catch(() => null) : {};
      if (p?.video) { await arrived(j, s, v, o, p.video); j.state = 'done'; j.note = 'It was through already when you pressed Stop.'; } else { if (p && session) await forget(v.file); j.state = 'stopped'; j.text = p ? 'Stopped. Nothing was put on YouTube.' : 'Stopped. YouTube did not answer any more, so look into YouTube Studio whether the video arrived.'; }
    } else { const t = troubleOf(e); if (!e.status) console.error(e); else if (session && t && t.kind !== 'offline' && t.kind !== 'busy' && t.kind !== 'key') await forget(v.file); j.state = 'failed'; j.text = e.status ? e.message : 'Something went wrong in Toonloom itself. Look at its window for details.'; j.trouble = t; }
  }
}
/** For a Short YouTube takes a cover only when it has finished preparing the video. */
async function setCover(s, id, v, at, signal) {
  await fsp.mkdir(WORK, { recursive: true }); const to = path.join(WORK, `${id}.jpg`);
  try {
    await new Promise((ok, no) => execFile('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.min(at, Math.max(0, v.seconds - .1))), '-i', path.join(EXPORTS, v.file), '-frames:v', '1', '-q:v', '2', to], { windowsHide: true, timeout: 30e3 }, e => e ? no(problem(500, 'The picture could not be drawn.')) : ok()));
    if (kindOf(v) === 'short') for (let i = 0; ; i++) { const p = (await ask(s, 'GET', 'youtube/v3/videos', { part: 'processingDetails', id })).a?.items?.[0]?.processingDetails?.processingStatus; if (p === 'succeeded') break; if (i >= 60 || p === 'failed' || p === 'terminated') throw problem(502, 'YouTube was not ready with the video in time.'); await wait(10e3, signal); }
    await ask(s, 'POST', 'upload/youtube/v3/thumbnails/set', { videoId: id, uploadType: 'media' }, await fsp.readFile(to), AbortSignal.any([signal, AbortSignal.timeout(120e3)]), { 'content-type': 'image/jpeg' });
  } finally { await fsp.rm(to, { force: true }).catch(() => {}); }
}

// ---------------------------------------------------------------- changing what is there
const ID = /^[\w-]{6,20}$/;
/** For a video that is not public yet: another time, public at once, or no time any more. */
export async function change({ id, show, at = null }) {
  if (!ID.test(id ?? '')) throw problem(400, 'This video is not known'); if (!['private', 'public', 'later'].includes(show)) throw problem(400, 'Choose who may see the video'); const due = show === 'later' ? time(at) : null, s = setup(); if (!s.ready) throw problem(400, 'The key for YouTube is not in the file .env yet.');
  const was = (await ask(s, 'GET', 'youtube/v3/videos', { part: 'status', id })).a?.items?.[0]; if (!was) throw problem(404, 'YouTube does not know this video any more.'); if (was.status.privacyStatus === 'public') { seen = null; throw problem(409, 'This video is public already.'); }
  const { embeddable = true, publicStatsViewable = true, license = 'youtube', selfDeclaredMadeForKids, containsSyntheticMedia } = was.status; // what is left out here YouTube would set back
  const { a } = await ask(s, 'PUT', 'youtube/v3/videos', { part: 'status' }, { id, status: { privacyStatus: show === 'public' ? 'public' : 'private', ...(due ? { publishAt: due } : {}), embeddable, publicStatsViewable, license, ...(selfDeclaredMadeForKids == null ? {} : { selfDeclaredMadeForKids }), ...(containsSyntheticMedia == null ? {} : { containsSyntheticMedia }) } });
  await keep(l => l.map(r => r.id === id ? { ...r, show, at: due } : r)); const old = seen?.raw.find(x => x.id === id); learn({ id, status: { ...a?.status, ...(due ? { publishAt: due } : {}) }, ...(show === 'public' && old ? { snippet: { ...old.snippet, publishedAt: new Date().toISOString() } } : {}) }); return state();
}
/** Said by the creator: this video on the channel is that file, or (without a file) none of ours. */
export async function match({ id, file = null }) {
  const s = setup(), v = file ? VIDEO.test(file) ? await measure(file) : null : null; if (!ID.test(id ?? '')) throw problem(400, 'This video is not known'); if (file && !v) throw problem(404, 'This video is not there'); if (!s.ready) throw problem(400, 'The key for YouTube is not in the file .env yet.');
  const x = await look(s), raw = x.raw.find(r => r.id === id); if (!raw) throw problem(404, 'This video is not on the channel'); if ((await records()).some(r => r.id === id && r.by === 'app')) throw problem(409, 'Toonloom uploaded this video itself, so it knows which one it is.');
  await keep(l => [...l.filter(r => r.id !== id), { file: file ?? '', kind: v ? kindOf(v) : 'film', state: file ? 'uploaded' : 'other', id, channel: x.channel.id, title: raw.snippet?.title ?? '', show: null, at: null, sent: raw.snippet?.publishedAt ?? null, by: 'hand' }]); return state();
}
