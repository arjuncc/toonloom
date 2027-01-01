// The twin: a small app on a server that posts the planned reels on time, also while this computer is
// off (../toonloom-twin). Toonloom gives it a reel with its time, and later asks what became of it.
// The twin knows best what is planned; data/instagram-posts.json only remembers it ('planned'), so
// that the same story is not posted from here as well.
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { bucket, takeAway } from './bucket.mjs';
import { settings } from './instagram.mjs';
import { changePosted, DATA, posted, problem, readJson, ROOT, writeJson } from './show.mjs';
import { serviceProblem } from './service.mjs';

const NAMES = ['TWIN_URL', 'TWIN_API_KEY'], KEYS = path.join(DATA, 'bucket.json'); // what was put into the bucket for the twin and must be deleted one day
/** Read again each time, as the bucket. Gives the names of what is missing, never a value. */
export function twin() {
  const test = Boolean(process.env.IG_TEST_HOST); let file = {}; if (!test) try { file = parseEnv(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { /* .env is optional */ }
  const [url, key] = NAMES.map(n => (file[n] || process.env[n] || '').trim()), missing = NAMES.filter((n, i) => ![url, key][i]); if (missing.length) return { ready: false, missing, wrong: [] };
  // The token of Instagram travels along, so the way must be a closed one; only a twin on this computer may do without.
  let fine = false; try { const u = new URL(url); fine = u.protocol === 'https:' || (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)); } catch { /* no address */ }
  const wrong = [!fine && 'TWIN_URL', key.length < 32 && 'TWIN_API_KEY'].filter(Boolean); if (wrong.length) return { ready: false, missing: [], wrong };
  return { ready: true, missing: [], wrong: [], url: url.replace(/\/+$/, ''), key };
}
const account = () => { try { const s = settings(); return s ? { token: s.token, user: s.user, version: /\/(v[\d.]+)\/$/.exec(s.base)[1] } : undefined; } catch { return undefined; } };
/** `silent`: no answer came, so nobody knows whether it arrived. */
async function ask(t, method, where, body) {
  let r, a; const lost = (words, silent = true, kind = 'offline', status) => Object.assign(serviceProblem('publisher', kind, 502, words, { status }), { silent });
  try { r = await fetch(t.url + where, { method, headers: { authorization: 'Bearer ' + t.key, 'content-type': 'application/json' }, body: body && JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(15e3) }); a = await r.json(); } catch { throw lost('The publisher on the server did not answer.'); }
  if (r.status === 401) throw lost('The publisher does not accept the key. TWIN_API_KEY in .env must be the same as API_KEY on the server (TOONLOOM_API_KEY, if it is a part of Cadence’s twin).', false, 'key', 401);
  if (r.status >= 500) throw lost(a?.error ?? 'The publisher has a problem of its own.', true, 'other', r.status);
  if (!r.ok) throw Object.assign(problem(r.status, a?.error ?? 'The publisher said no.'), { silent: false });
  if (a?.app !== 'toonloom-twin') throw lost('At TWIN_URL there is another app, not the twin of Toonloom.', false, 'setup');
  return a;
}

const working = new Set(), using = new Set(); let writing = Promise.resolve(), chain = Promise.resolve(); // plans and videos that are on their way just now
/** Writes down here what became of the plans, and deletes the videos that are not needed any more. */
const settle = plans => (chain = chain.catch(() => {}).then(async () => {
  if ((await posted()).some(p => p.state === 'planned')) await changePosted(l => l.flatMap(p => {
    if (p.state !== 'planned' || working.has(p.plan)) return [p]; const q = plans.find(x => x.id === p.plan), base = { file: p.file, by: 'app' };
    if (!q) return p.unsure ? [] : [{ ...p, lost: true }]; // never arrived; or the twin lost its list, then only a look on Instagram helps
    if (q.state === 'posted') return [{ ...base, state: 'posted', id: q.media, link: /^https:\/\/www\.instagram\.com\//.test(q.link ?? '') ? q.link : null, at: q.postedAt }];
    if (q.state === 'unclear') return [{ ...base, state: 'sending', container: q.container, at: q.sent ?? q.at }]; // "Post now" looks first how this one ended
    if (['failed', 'missed', 'removed'].includes(q.state)) return []; // free again; 'removed' also when it was taken away on the twin's own page
    const { unsure, lost, ...rest } = p; return [{ ...rest, at: q.at }];
  }));
  const keys = await readJson(KEYS, []), needed = new Set((await posted()).filter(p => p.state === 'planned').map(p => p.key)), b = bucket(); if (!b.ready) return;
  for (const k of keys) if (!needed.has(k) && !using.has(k)) try { await takeAway(b, k); await keep(l => l.filter(x => x !== k)); } catch { /* next time */ }
}));
const keep = fn => (writing = writing.catch(() => {}).then(async () => writeJson(KEYS, fn(await readJson(KEYS, [])))));
/** Before a video goes into the bucket for the twin; the returned function says that the work on it is over. */
export async function reserve(key) { using.add(key); await keep(l => [...l, key]); return () => using.delete(key); }

let last = null; // the newest answer: { plans, at }
async function told(a) { last = { plans: a.plans, at: Date.now() }; await settle(a.plans); return a.plans; }
/** For the page Planned: what is planned, and whether the twin answers. */
export async function planned() {
  const t = twin(), here = async () => (await posted()).filter(p => p.state === 'planned').map(({ key, ...p }) => p); if (!t.ready) return { ready: false, missing: t.missing, wrong: t.wrong, trouble: null, plans: [], here: await here() };
  try { const plans = await told(await ask(t, 'POST', '/contact', { account: account() })); return { ready: true, missing: [], wrong: [], trouble: null, plans, here: await here(), page: t.url }; }
  catch (e) { if (!e.status) throw e; return { ready: true, missing: [], wrong: [], trouble: e.message, problem: e.trouble ?? null, plans: last?.plans ?? [], here: await here(), page: t.url }; }
}
const ready = () => { const t = twin(); if (!t.ready) throw problem(400, 'The publisher is not set up yet. The page Planned says how.'); return t; };
/** Is it there, before a large video is sent off? */
export async function awake() { await told(await ask(ready(), 'POST', '/contact', { account: account() })); }
/** Gives a reel over. Written down here first: should no answer come, this story still counts as planned. */
export async function give(id, file, key, plan) {
  const t = ready(); working.add(id);
  try {
    await changePosted(l => [...l, { file, state: 'planned', plan: id, key, at: plan.at, by: 'app', unsure: true }]);
    for (let i = 0; ; i++) try { const a = await ask(t, 'PUT', '/plans/' + id, { account: account(), plan: { ...plan, file } }); working.delete(id); return void await told(a); }
      catch (e) {
        if (e.silent === false) { await changePosted(l => l.filter(p => p.plan !== id)); throw e; } // a clear no
        if (i === 2) throw e.silent ? problem(502, 'The publisher gave no answer, so it is not certain whether the plan arrived. Toonloom asks again by itself; look at the page Planned in a few minutes.') : e;
        await new Promise(d => setTimeout(d, process.env.IG_TEST_HOST ? 20 : 3000));
      }
  } finally { working.delete(id); }
}
const ID = /^[a-f0-9]{8,64}$/, right = id => { if (!ID.test(id ?? '')) throw problem(400, 'This plan is not known'); };
export async function change(id, { at, caption }) { right(id); await told(await ask(ready(), 'PATCH', '/plans/' + id, { at, caption })); return planned(); }
export async function hurry(id) { right(id); await told(await ask(ready(), 'POST', `/plans/${id}/now`)); return planned(); }
/** Takes a plan away, there and here. `forget`: only here, when the twin does not know it any more. */
export async function remove(id) {
  right(id); const t = ready(), a = await ask(t, 'DELETE', '/plans/' + id);
  await changePosted(l => l.filter(p => !(p.state === 'planned' && p.plan === id))); await told(a); return planned();
}
/** Now and then while Toonloom runs, so that the results and a new token travel without anybody thinking of it. */
export function watch() { const look = () => { if (twin().ready) planned().catch(e => console.error('The publisher:', e.message)); }; setTimeout(look, 5e3).unref(); setInterval(look, 10 * 60e3).unref(); }
