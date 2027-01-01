// Reads the numbers of the show's Instagram account. Only the server talks to Instagram, so
// the access token never reaches the browser, and it is never written into a message either.
// The requests, metrics and calculations follow the Cadence app (packages/instagram, core).
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import { troubleOf } from './service.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '.env');
const HOUR = 3600e3, DAY = 24 * HOUR;
export const KEEP = 10 * 60e3;     // answers are kept in memory this long
const PAUSE = 30e3;         // "Refresh" asks Instagram again at most this often
const MOST_POSTS = 120;     // every post costs two requests
const MOST_DAYS = 30;       // Instagram adds up the account over 30 days at most
const FEW = 100;            // below this many followers Instagram tells nothing about them

const FIX = {
  setup: 'Check the Instagram lines in the file .env.',
  token: 'Instagram does not accept the access token any more. A token runs out after about 60 days. Make a new one and put it into the file .env, after IG_ACCESS_TOKEN=.',
  permission: 'The access token may not read the statistics. Make a new one with the permissions instagram_basic and instagram_manage_insights (in older apps instagram_business_basic and instagram_business_manage_insights).',
  limit: 'Instagram has had too many questions from this app. Wait about an hour, then try again.',
  offline: 'Instagram could not be reached. Check the internet connection, then try again.',
  busy: 'Instagram has a problem of its own just now. Try again in a few minutes.',
  other: 'Instagram gave an answer that Toonloom does not know.',
};
export class IgError extends Error { constructor(reason, detail, subcode) { super(FIX[reason]); this.reason = reason; this.detail = detail; this.subcode = subcode; } }
/** Meta sometimes repeats the token in its message ("Malformed access token ..."). */
export const clean = (text, token) => String(text ?? '').replaceAll(token || '\0', '(token)').replace(/\b(EAA|IG)[A-Za-z0-9_-]{16,}/g, '(token)').slice(0, 300);

function reasonOf({ status, code, subcode, type }) {
  if (code === 190 || code === 102 || subcode === 463 || subcode === 467 || (type === 'OAuthException' && status === 401)) return 'token';
  if ([4, 17, 32, 341, 613, 80002].includes(code)) return 'limit';
  if (code === 10 || (code >= 200 && code < 300)) return 'permission';
  if (code === 1 || code === 2 || status >= 500) return 'busy';
  return 'other';
}

// ---------------------------------------------------------------- the settings in .env
/** Read again each time, so that a new token works without restarting the app. */
export function settings() {
  // For tests only: a pretended Instagram on this computer. The screen then says that the numbers are made up.
  const pretend = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.exec(process.env.IG_TEST_HOST ?? '')?.[0];
  let file = {}; if (!pretend) try { file = parseEnv(fs.readFileSync(FILE, 'utf8')); } catch { /* .env is optional */ }
  const read = name => (file[name] || process.env[name] || '').trim();
  const token = read('IG_ACCESS_TOKEN'), user = read('IG_USER_ID'), version = read('IG_GRAPH_VERSION') || 'v27.0';
  if (!token) return null;
  if (!/^(EAA|IG)[A-Za-z0-9_-]{20,}$/.test(token)) throw new IgError('setup', 'What stands after IG_ACCESS_TOKEN= does not look like an Instagram access token. It should begin with IGAA or EAA and have no spaces.');
  if (user && !/^\d{5,25}$/.test(user)) throw new IgError('setup', 'IG_USER_ID should be only digits.');
  if (!/^v\d+\.\d+$/.test(version)) throw new IgError('setup', 'IG_GRAPH_VERSION should look like v27.0.');
  const facebook = token.startsWith('EAA'); // tokens made with a Facebook login live on another address
  if (facebook && !user) throw new IgError('setup', 'A token that begins with EAA also needs IG_USER_ID, the number shown under the user name where the token was made.');
  return { token, user, facebook, pretend: Boolean(pretend), base: `${pretend ?? (facebook ? 'https://graph.facebook.com' : 'https://graph.instagram.com')}/${version}/` };
}

// ---------------------------------------------------------------- asking Instagram
export async function ask(s, where, params, method = 'GET') {
  const url = new URL(where, s.base); const post = method === 'POST', to = post ? new URLSearchParams() : url.searchParams; for (const [k, v] of Object.entries(params)) to.set(k, v);
  let r, a;
  // The token goes into a header and never into the address, where it could end up in a log.
  try { r = await fetch(url, { method, body: post ? to : undefined, headers: { authorization: `Bearer ${s.token}` }, redirect: 'error', signal: AbortSignal.timeout(post ? 90e3 : 30e3) }); }
  catch { throw new IgError('offline'); }
  try { a = await r.json(); } catch { a = null; }
  if (r.ok && a && !a.error) return a;
  const e = a?.error ?? {};
  throw new IgError(reasonOf({ status: r.status, code: e.code, subcode: e.error_subcode, type: e.type }), clean(e.error_user_msg || e.message || r.statusText, s.token), e.error_subcode);
}
/** One round of reading: the same question is asked only once, and all numbers belong to the same moment. */
function round(s) {
  const answers = new Map();
  return { s, at: Date.now(), get(where, params = {}) {
    const key = where + JSON.stringify(params); if (!answers.has(key)) { const p = ask(s, where, params); answers.set(key, p);
      p.catch(e => { if (e.reason !== 'other') answers.delete(key); }); // a plain no stays a no
    }
    return answers.get(key);
  } };
}
let now = null;
function current(s, fresh) {
  const age = now ? Date.now() - now.at : Infinity;
  if (!now || now.s.token !== s.token || now.s.base !== s.base || now.s.user !== s.user || age > KEEP || (fresh && age > PAUSE)) now = round(s);
  return now;
}
/** Some at a time, in order. */
export async function each(list, fn, many = 6) {
  const out = new Array(list.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(many, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k]); } }));
  return out;
}

const valueOf = (rows, name) => { const d = rows.find(r => r.name === name), v = d?.total_value?.value ?? d?.values?.[0]?.value; return typeof v === 'number' && Number.isFinite(v) ? v : null; };
/** Several numbers at once. One that Instagram does not know for this post spoils the whole answer, so then each is asked for alone. */
async function insights(r, id, metrics, params = {}) {
  let rows;
  try { rows = (await r.get(`${id}/insights`, { metric: metrics.join(','), ...params })).data ?? []; }
  catch (e) {
    if (e.subcode === 2108006) return Object.fromEntries(metrics.map(m => [m, null])); // posted before the account was a professional one: there are no numbers
    if (e.reason !== 'other' || metrics.length < 2) throw e;
    rows = (await Promise.all(metrics.map(m => r.get(`${id}/insights`, { metric: m, ...params }).then(a => a.data ?? [], x => { if (x.reason !== 'other') throw x; return []; })))).flat();
    if (!rows.length) throw e;
  }
  return Object.fromEntries(metrics.map(m => [m, valueOf(rows, m)])); // null: Instagram has no number, which is not the same as 0
}

async function profile(r) {
  const { s } = r, a = await r.get(s.facebook ? s.user : 'me', { fields: s.facebook ? 'id,username,name,profile_picture_url,followers_count' : 'user_id,username,name,profile_picture_url,followers_count' });
  return { id: String(a.user_id ?? a.id), username: String(a.username ?? ''), name: a.name ?? '', picture: a.profile_picture_url ?? null, followers: a.followers_count ?? null };
}
/** The posts since a moment, the newest first. */
async function posts(r, id, since) {
  const base = 'id,permalink,timestamp,media_type,thumbnail_url,media_url,like_count,comments_count'; let fields = base + ',caption', after = '', list = [], more = true;
  while (more && list.length < MOST_POSTS) {
    const page = () => r.get(`${id}/media`, { fields, limit: 50, ...(after ? { after } : {}) });
    const a = await page().catch(e => { if (e.reason !== 'other' || fields === base) throw e; fields = base; return page(); }); // Meta promises the caption only for the Facebook login
    list.push(...(a.data ?? [])); after = a.paging?.cursors?.after; more = Boolean(after && a.paging?.next && a.data?.length && Date.parse(a.data.at(-1).timestamp) >= since);
  }
  const found = list.filter(m => Date.parse(m.timestamp) >= since);
  return { list: found.slice(0, MOST_POSTS), cut: found.length > MOST_POSTS || more };
}

// ---------------------------------------------------------------- calculations, as in Cadence
/** Posts are ranked by shares and saves for 1,000 people reached, not by views. With few people it is drawn towards the usual, so that one share among 20 people does not win. */
const rank = m => m.reach == null || m.shares == null || m.saves == null ? null : (m.shares + m.saves + 1) / (Math.max(m.reach, 130) + 200) * 1000;
const perThousand = m => m.reach > 0 && m.shares != null && m.saves != null ? (m.shares + m.saves) / m.reach * 1000 : null;
/** Saves count 3, shares 2, likes 1, for 100 people reached. */
const score = list => { const l = list.filter(m => m.reach > 0 && m.saves != null && m.shares != null && m.likes != null), sum = k => l.reduce((n, m) => n + m[k], 0); return l.length ? (sum('saves') * 3 + sum('shares') * 2 + sum('likes')) / sum('reach') * 100 : null; };
const add = (list, k) => { const l = list.map(m => m[k]).filter(v => v != null); return l.length ? l.reduce((a, b) => a + b, 0) : null; };
export const totals = list => ({ posts: list.length, ...Object.fromEntries(['views', 'reach', 'likes', 'comments', 'shares', 'saves'].map(k => [k, add(list, k)])), score: score(list) });

const localDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const seconds = t => Math.floor(t / 1000);

// ---------------------------------------------------------------- everything the screen shows
async function read(days, fresh, brief) {
  const s = settings(); if (!s) return { state: 'off' };
  const r = current(s, fresh), me = await profile(r), start = r.at - days * DAY, total = { period: 'day', metric_type: 'total_value' };
  const compare = days <= MOST_DAYS, { list, cut } = await posts(r, me.id, compare ? start - days * DAY : start);
  // Without one of the numbers the others are still shown. A token that no longer works stops everything; after "too many questions" nothing more is asked.
  let missing = null, stop = null;
  const attempt = async fn => { if (stop) return null; try { return await fn(); } catch (e) { if (!(e instanceof IgError) || e.reason === 'token') throw e; if (['limit', 'permission', 'offline'].includes(e.reason)) { stop ??= e; missing = e; } else missing ??= e; return null; } };

  const old = m => Date.parse(m.timestamp) < start;
  const rows = await each(list, async m => {
    const reel = m.media_type === 'VIDEO';
    const [n, w] = await Promise.all([
      attempt(() => insights(r, m.id, ['views', 'reach', 'likes', 'comments', 'shares', 'saved'])),
      reel && !old(m) ? attempt(() => insights(r, m.id, ['ig_reels_avg_watch_time', 'reels_skip_rate'])) : null,
    ]);
    const p = { id: String(m.id), reel, title: (m.caption ?? '').split('\n').map(t => t.trim()).find(Boolean)?.slice(0, 160) ?? '', at: m.timestamp, link: /^https:\/\/www\.instagram\.com\//.test(m.permalink) ? m.permalink : null, picture: (reel ? m.thumbnail_url : m.media_url) ?? null,
      views: n?.views ?? null, reach: n?.reach ?? null, likes: n?.likes ?? m.like_count ?? null, comments: n?.comments ?? m.comments_count ?? null, shares: n?.shares ?? null, saves: n?.saved ?? null, watched: w?.ig_reels_avg_watch_time ?? null, skipped: w?.reels_skip_rate ?? null, old: old(m) };
    return { ...p, perThousand: perThousand(p), rank: rank(p) };
  });

  if (brief) { const { id: _, ...account } = me; return { state: 'on', sample: s.pretend, readAt: r.at, account, posts: rows.filter(p => !p.old).map(({ old, ...p }) => p), missing: missing && { reason: missing.reason, text: missing.message, detail: missing.detail || null } }; }

  // The account itself: also what people saw of older posts, and everybody counted once.
  const whole = days <= MOST_DAYS ? await attempt(() => insights(r, me.id, ['views', 'reach'], { ...total, since: seconds(r.at) - (days - 1) * 86400, until: seconds(r.at) })) : null;
  const midnight = new Date(r.at); midnight.setHours(0, 0, 0, 0);
  const dates = Array.from({ length: Math.min(days, MOST_DAYS) }, (_, i, n = Math.min(days, MOST_DAYS) - i) => { const a = new Date(midnight), b = new Date(midnight); a.setDate(a.getDate() - n); b.setDate(b.getDate() - n + 1); return [a, b]; });
  const daily = await each(dates, async ([a, b]) => ({ date: localDay(a), views: null, reach: null, ...await attempt(() => insights(r, me.id, ['views', 'reach'], { ...total, since: seconds(a), until: seconds(b) })) }));

  // About the followers, which Instagram only tells from 100 followers on.
  let gained = null, audience = null;
  if (me.followers >= FEW) {
    const parts = async (metric, params) => { const a = await r.get(`${me.id}/insights`, { metric, metric_type: 'total_value', ...params }); return (a.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? []).map(x => [String(x.dimension_values?.[0]), Number(x.value) || 0]); };
    if (days <= MOST_DAYS) { const f = await attempt(() => parts('follows_and_unfollows', { period: 'day', breakdown: 'follow_type', since: seconds(start), until: seconds(r.at) })); if (f?.length) { const of = Object.fromEntries(f); gained = { came: of.FOLLOWER ?? 0, left: of.NON_FOLLOWER ?? 0 }; } }
    const [age, country, city] = await Promise.all(['age', 'country', 'city'].map(breakdown => attempt(() => parts('follower_demographics', { period: 'lifetime', timeframe: 'this_month', breakdown }))));
    const most = l => { const sum = (l ?? []).reduce((n, [, v]) => n + v, 0); return sum ? l.map(([name, n]) => ({ name, share: n / sum * 100 })) : []; };
    audience = { age: most(age).sort((a, b) => a.name.localeCompare(b.name)), country: most(country).sort((a, b) => b.share - a.share).slice(0, 6), city: most(city).sort((a, b) => b.share - a.share).slice(0, 6) };
  }

  const inside = rows.filter(p => !p.old), before = rows.filter(p => p.old), { id: _, ...account } = me;
  return { state: 'on', sample: s.pretend, days, readAt: r.at, account: { ...account, gained, views: whole?.views ?? null, reach: whole?.reach ?? null }, few: me.followers != null && me.followers < FEW,
    totals: totals(inside), previous: compare && !cut && before.length ? totals(before) : null, daily, posts: inside.map(({ old, ...p }) => p), audience, cut: cut ? list.length : null, missing: missing && { reason: missing.reason, text: missing.message, detail: missing.detail || null } };
}

/** What the statistics screen gets. A problem with Instagram is an answer too, in words that say what to do. */
export async function statistics(days = 30, fresh = false, brief = false) { // brief: only the posts and the followers, without the 30 questions about single days
  try { return await read(days, fresh, brief); }
  catch (e) { if (!(e instanceof IgError)) throw e; return { state: 'error', reason: e.reason, text: e.message, detail: e.detail || null, trouble: troubleOf(e) }; }
}
