// Posts a finished video on Instagram as a Reel: into the bucket, from there Instagram fetches it,
// then it goes public. The steps and the care against posting twice follow Cadence (core/publish.ts).
// Every post begins with a press of the button. With a time (`at`) the video is only put into the bucket
// and given to the twin (twin.mjs), which posts it then.
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { ask, IgError, settings } from './instagram.mjs';
import { bucket, isPublic, takeAway, upload } from './bucket.mjs';
import { changePosted, EXPORTS, measure, numberOf, posted, problem, same, stories, VIDEO } from './show.mjs';
import { awake, give, reserve, twin } from './twin.mjs';
import { troubleOf } from './service.mjs';

const MOST = 300e6; // Instagram takes no larger Reel
const SOON = 10 * 60e3, FAR = 60 * 864e5; // how near and how far a planned time may be
export const LONGEST_CAPTION = 2200, MOST_TAGS = 30;
let job = null, busy = false; // one at a time

const FIX = { permission: 'The access token may not post. Make a new one that also has the permission instagram_content_publish (in older apps instagram_business_content_publish).', limit: 'Instagram does not take more posts just now. Try again later.' };
const said = e => e instanceof IgError ? `${FIX[e.reason] ?? e.message}${e.detail ? ` Instagram says: ${e.detail}` : ''}` : e.status ? e.message : 'Something went wrong in Toonloom itself. Look at its window for details.';

/** What the page needs to know: is everything set up, and what is happening now. */
export async function posting() {
  let instagram = 'on', why = null, sample = false; try { const s = settings(); if (!s) instagram = 'off'; else sample = s.pretend; } catch (e) { instagram = 'error'; why = e.detail ?? e.message; }
  const b = bucket(); return { instagram, why, sample, bucket: { ready: b.ready, name: b.name, missing: b.missing ?? [], wrong: b.wrong ?? [] }, twin: twin().ready, job: job && { ...job, stop: undefined }, posted: (await posted()).map(({ key, ...p }) => p) };
}

export async function post({ file, caption = '', cover = 0, feed = true, ai = false, at = null }) {
  if (busy) throw problem(409, 'Another video is being posted. Wait until it is done.');
  busy = true; // before the first wait, so that a double click cannot start two
  try {
    if (!VIDEO.test(file ?? '')) throw problem(400, 'Choose a video first');
    if (typeof caption !== 'string' || caption.length > LONGEST_CAPTION) throw problem(400, `The caption can have ${LONGEST_CAPTION} characters at most`);
    if ((caption.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).length > MOST_TAGS) throw problem(400, `Instagram takes ${MOST_TAGS} hashtags at most`);
    const v = await measure(file); if (!v) throw problem(404, 'This video is not there, or it is not finished');
    if (v.seconds < 3 || v.seconds > 900) throw problem(400, 'A Reel must be between 3 seconds and 15 minutes long');
    if (v.size > MOST) throw problem(400, `The video has ${Math.round(v.size / 1e6)} MB; Instagram takes 300 MB at most. Export it in a smaller size.`);
    if (!Number.isFinite(cover) || cover < 0 || cover > v.seconds) throw problem(400, 'The cover must lie inside the video');
    const before = (await posted()).filter(p => same(p.file, file));
    if (before.some(p => p.state === 'posted')) throw problem(409, 'This story is on Instagram already');
    if (before.some(p => p.state === 'elsewhere')) throw problem(409, 'You planned this story in the Instagram app. From here it would appear twice.');
    if (before.some(p => p.state === 'planned')) throw problem(409, 'This story is planned already. On the page Planned you can post it at once, or take the plan away.');
    if (at != null) {
      const t = Date.parse(at); if (typeof at !== 'string' || !Number.isFinite(t)) throw problem(400, 'Choose a day and a time');
      if (t < Date.now() + SOON) throw problem(400, 'Choose a time at least 10 minutes from now'); if (t > Date.now() + FAR) throw problem(400, 'Choose a time within the next 60 days');
      if (caption.replace(/\s+/g, '').length < 10) throw problem(400, 'A planned reel needs a caption: with it the publisher recognises the reel and never posts it twice');
      if (before.some(p => p.state === 'sending')) throw problem(409, 'The last try of this story ended without a clear answer. Look on Instagram first; then tick it on the page Strategy, or post it now, which checks first.');
      if (!twin().ready) throw problem(400, 'The publisher is not set up yet. The page Planned says how.');
    }
    let s; try { s = settings(); } catch (e) { throw problem(400, e.detail ?? e.message); } if (!s) throw problem(400, 'Instagram is not connected yet. The page Statistics says how.');
    const b = bucket(); if (!b.ready) throw problem(400, 'The bucket is not set up yet');
    const stop = new AbortController(); job = { file, state: 'working', step: 'check', since: Date.now(), size: v.size, text: null, link: null, at: at == null ? null : new Date(at).toISOString(), stop };
    void (at == null ? run : later)(job, s, b, v, { caption: caption.trim(), cover, feed: Boolean(feed), ai: Boolean(ai) }, stop.signal).finally(() => { busy = false; });
  } catch (e) { busy = false; throw e; }
  return posting();
}
/** Possible until the moment the post goes public. */
export async function cancel() { if (job?.state === 'working') { if (job.step === 'publish') throw problem(409, 'It is going public just now and cannot be stopped any more'); if (job.step === 'hand') throw problem(409, 'It is being handed over just now. You can take the plan away on the page Planned.'); job.stop.abort(); } return posting(); }

const wait = (ms, signal) => new Promise((done, no) => { if (signal.aborted) return no(signal.reason); const t = setTimeout(done, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });
const step = (j, name) => { if (j.stop.signal.aborted) throw j.stop.signal.reason; j.step = name; };
const remember = (file, entry) => changePosted(l => [...l.filter(p => !same(p.file, file)), { file, ...entry }]);
const forget = file => changePosted(l => l.filter(p => !(same(p.file, file) && p.state === 'sending')));
/** The reel that came out of a container which went public although the answer got lost. */
async function findPost(s, sent) { const a = await ask(s, `${s.user || 'me'}/media`, { fields: 'id,permalink,timestamp', limit: '10' }); return (a.data ?? []).find(m => Date.parse(m.timestamp) >= sent - 60e3) ?? null; }

/** Into the bucket, under a name nobody can guess. */
async function store(j, b, v, signal, key) {
  const url = await upload(b, key, await fsp.readFile(path.join(EXPORTS, j.file)), 'video/mp4', AbortSignal.any([signal, AbortSignal.timeout(20 * 60e3)]));
  if (!await isPublic(url, v.size, signal)) throw problem(502, 'The video is in the bucket, but nobody can open it from outside. Switch on public access for the bucket, and check S3_PUBLIC_BASE_URL in .env.');
  return url;
}
const place = file => `minnu-mittu/${crypto.randomBytes(12).toString('hex')}/${file}`;
/** Gives the reel to the twin. The video stays in the bucket until the twin has posted it (twin.mjs deletes it then). */
async function later(j, s, b, v, o, signal) {
  let over = null;
  try {
    await awake(); step(j, 'upload'); const key = place(j.file); over = await reserve(key); const url = await store(j, b, v, signal, key), n = numberOf(j.file);
    const title = (n && (await stories()).find(x => x.number === n)?.title) || j.file.replace(/\.mp4$/i, '').replace(/-title-at-end$/i, '').replace(/-/g, ' '); step(j, 'hand');
    await give(crypto.randomBytes(12).toString('hex'), j.file, key, { story: n ? `episode-${n}` : j.file, title: n ? `${n}. ${title}` : title, url, at: j.at, caption: o.caption, cover: Math.round(o.cover * 1000), feed: o.feed, ai: o.ai });
    j.state = 'done';
  } catch (e) {
    if (signal.aborted) { j.state = 'stopped'; j.text = 'Stopped. Nothing was planned.'; } else { if (!e.status) console.error(e); j.state = 'failed'; j.text = said(e); j.trouble = troubleOf(e); }
  } finally { over?.(); }
}

async function run(j, s, b, v, o, signal) {
  const pause = s.pretend ? 50 : 10e3; let key = null, public_ = false;
  const finished = async (id, link, at) => { await remember(j.file, { state: 'posted', id, link, at: new Date(at).toISOString(), by: 'app' }); j.state = 'done'; j.link = link; };
  try {
    const me = s.user || String((await ask(s, 'me', { fields: 'user_id' })).user_id);
    // A post from before whose end nobody knows: first look whether it went public after all.
    const open = (await posted()).find(p => p.state === 'sending' && same(p.file, j.file));
    if (open) {
      const was = await ask(s, open.container, { fields: 'status_code' }).then(a => a.status_code, e => { if (e.reason !== 'other') throw e; return 'EXPIRED'; });
      if (was === 'PUBLISHED') { const m = await findPost(s, Date.parse(open.at)); return await finished(m?.id ?? null, m?.permalink ?? null, m?.timestamp ?? open.at); }
      await forget(j.file);
    }
    const q = (await ask(s, `${me}/content_publishing_limit`, { fields: 'quota_usage,config' })).data?.[0]; if (q && q.quota_usage >= (q.config?.quota_total ?? 50)) throw problem(429, 'Instagram’s limit of posts for one day is reached. Try again tomorrow.');

    step(j, 'upload'); key = place(j.file); const url = await store(j, b, v, signal, key);

    step(j, 'prepare');
    const { id: container } = await ask(s, `${me}/media`, { media_type: 'REELS', video_url: url, caption: o.caption, share_to_feed: String(o.feed), thumb_offset: String(Math.round(o.cover * 1000)), ...(o.ai ? { is_ai_generated: 'true' } : {}) }, 'POST');
    for (const until = Date.now() + 15 * 60e3; ;) {
      const a = await ask(s, container, { fields: 'status_code,status' }).catch(e => { if (e.reason === 'offline' || e.reason === 'busy') return {}; throw e; });
      if (a.status_code === 'FINISHED') break;
      if (a.status_code === 'ERROR' || a.status_code === 'EXPIRED') throw problem(502, `Instagram could not use the video.${a.status ? ` It says: ${String(a.status).slice(0, 200)}` : ''}`);
      if (Date.now() > until) throw problem(504, 'Instagram did not finish preparing the video within 15 minutes. Nothing was posted. Try again later.');
      await wait(pause, signal);
    }

    step(j, 'publish'); const sent = Date.now();
    await remember(j.file, { state: 'sending', container, at: new Date(sent).toISOString(), by: 'app' }); // written down first: should the app stop now, the next try looks before it posts
    let id = null;
    try { id = (await ask(s, `${me}/media_publish`, { creation_id: container }, 'POST')).id; }
    catch (e) {
      // No clear answer: it may be public or not. Ask instead of trying again.
      let now = null; for (let i = 0; i < 4 && now == null; i++) { await new Promise(d => setTimeout(d, pause)); now = await ask(s, container, { fields: 'status_code' }).then(a => a.status_code, () => null); }
      if (now === 'PUBLISHED') id = (await findPost(s, sent).catch(() => null))?.id ?? '';
      else if (now != null && !['offline', 'busy'].includes(e.reason)) { await forget(j.file); throw e; }
      else throw problem(502, 'Instagram gave no clear answer, so it is not certain whether the video was posted. Look on Instagram first. When you press the button again, Toonloom checks before it posts.');
    }
    public_ = true; const m = id ? await ask(s, id, { fields: 'permalink' }).catch(() => ({})) : {};
    await finished(id || null, /^https:\/\/www\.instagram\.com\//.test(m.permalink) ? m.permalink : null, sent);
  } catch (e) {
    if (signal.aborted) { j.state = 'stopped'; j.text = 'Stopped. Nothing was posted.'; }
    else { if (!(e instanceof IgError) && !e.status) console.error(e); j.state = 'failed'; j.text = public_ ? 'The video is on Instagram, but Toonloom could not write that down. Tick it as posted on the page Strategy.' : said(e); j.trouble = public_ ? null : troubleOf(e); }
  } finally { if (key) await takeAway(b, key).catch(() => {}); } // Instagram has its own copy by now
}
