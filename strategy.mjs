// The page Strategy: what to work on, what to post in the next days, and what the numbers say so
// far. Everything is worked out from the show's own numbers and files, without AI. Where there are
// too few posts to know something, it says so instead of guessing.
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { KEEP, settings, statistics } from './instagram.mjs';
import { DATA, episodes, kinds, numberOf, posted, readJson, ROOT, same, stories, videos, writeJson } from './show.mjs';

const HOUR = 3600e3, DAY = 24 * HOUR, ENOUGH = 5; // so many posts on both sides before a difference counts
const YOUNG = DAY; // a post is still collecting its views on the first day
export const median = list => { const l = list.filter(v => v != null).sort((a, b) => a - b), m = l.length >> 1; return l.length ? (l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2) : null; };
const sum = (list, k) => list.reduce((n, p) => n + (p[k] ?? 0), 0);

/** The one thing a caption asks for. In turn, so that it does not become a habit nobody reads. */
export const ASKS = {
  send: { name: 'Ask to send it on', text: 'കുഞ്ഞുങ്ങളുള്ള കൂട്ടുകാർക്ക് ഇത് അയച്ചുകൊടുക്കൂ.' },
  save: { name: 'Ask to save it', text: 'അടുത്ത തവണ കുഞ്ഞിനെ കാണിക്കാൻ ഇത് സേവ് ചെയ്തോളൂ.' },
  answer: { name: 'Ask a question', text: 'ഇതിൽ കുഞ്ഞിന് ഏറ്റവും ഇഷ്ടപ്പെട്ടത് ആരെയാ? കമന്റിൽ പറയൂ.' },
};
const TAGS = '#MinnuAndMittu #MalayalamCartoon #KidsStory';

/** Two groups of posts side by side. `sure` only when both have enough posts. */
function versus(what, list, names, test) {
  const g = [list.filter(p => test(p) === true), list.filter(p => test(p) === false)]; if (!g[0].length || !g[1].length) return null;
  const side = (l, name) => ({ name, posts: l.length, views: median(l.map(p => p.views)), skipped: median(l.map(p => p.skipped)), done: sum(l, 'reach') ? (sum(l, 'shares') + sum(l, 'saves')) / sum(l, 'reach') * 1000 : null });
  return { what, split: g[0].map(p => p.id).join(), sides: [side(g[0], names[0]), side(g[1], names[1])], sure: g.every(l => l.length >= ENOUGH) };
}
const early = p => new Date(p.at).getHours() < 14;

export function learn(posts, now) {
  const ripe = posts.filter(p => p.views != null && now - Date.parse(p.at) >= YOUNG), reels = ripe.filter(p => p.reel);
  const reach = sum(ripe, 'reach'), best = [...ripe].sort((a, b) => b.views - a.views)[0] ?? null;
  const compare = [
    versus('The caption', ripe, ['with words', 'without words'], p => Boolean(p.title)),
    versus('Time of day', ripe, ['before 2 pm', 'after 2 pm'], early),
  ].filter(Boolean);
  // When the same reels stand on the same side in both, nobody can tell which of the two made the difference.
  const tangled = compare.length === 2 && compare[0].split === compare[1].split;
  return { posts: ripe.length, young: posts.length - ripe.length, skipped: median(reels.map(p => p.skipped)), watched: median(reels.map(p => p.watched)), reach, comments: sum(ripe, 'comments'), passed: sum(ripe, 'shares') + sum(ripe, 'saves'), best, tangled, compare: compare.map(({ split, ...c }) => ({ ...c, sure: c.sure && !tangled })) };
}

/** What to work on, the most important first. Every point stands on a number of the show itself. */
export function goals(l, account) {
  const out = [];
  if (!l.posts) return [{ title: 'Post the first reels', why: 'There are no numbers yet to learn from.', todo: ['Post about once a day for one or two weeks, always with words in the caption.', 'Then look here again.'] }];
  if (l.skipped != null && l.skipped >= 40) out.push({ title: 'Make the first 3 seconds stronger', why: `Of 100 people, about ${Math.round(l.skipped)} swipe on within the first 3 seconds (the middle one of your reels).`, todo: ['Begin in the middle of something: a sound, a question, a surprise. No slow opening shot.', 'Let somebody speak or move at once, close to the camera.', 'The page Assessment writes openings for a story.'] });
  if (l.reach && l.passed / l.reach < 0.01) out.push({ title: 'Give parents a reason to send or save', why: `${l.passed} saves and shares from ${l.reach.toLocaleString('en-IN')} people reached. Instagram shows a reel to more people when it is sent on.`, todo: ['End the caption with one clear request, not three.', 'Add a small thing to do at home. That is what parents save.'] });
  if (l.comments / l.posts < 1) out.push({ title: 'Start a conversation', why: l.comments ? `Only ${l.comments} comments on ${l.posts} reels.` : `No comments yet on ${l.posts} reels.`, todo: ['Ask something a child can answer in one word: a colour, a name, who it was.', 'Answer every comment on the first day.'] });
  if (account?.followers != null && account.followers < 100) out.push({ title: 'Reach 100 followers', why: `There are ${account.followers} now. From 100 on, Instagram also tells who they are and when they are online.`, todo: ['Say in the caption that a new story comes, and when.', 'Post at a steady pace: the plan below.'] });
  return out.slice(0, 3);
}

const at = (day, minutes) => { const d = new Date(day); d.setHours(0, minutes, 0, 0); return d; };
/** The videos that wait, one after the other: never two of the same kind in a row when there is another. */
export function mixed(list, last) {
  const left = [...list], out = [], many = k => left.filter(v => v.kind === k).length;
  while (left.length) { const next = left.filter(v => v.kind !== last).sort((a, b) => many(b.kind) - many(a.kind))[0] ?? left[0]; left.splice(left.indexOf(next), 1); out.push(next); last = next.kind; } // the kind with the most first, so that none piles up at the end
  return out;
}
/** At what time: the usual one and an evening one in turn, until both have enough posts to compare. */
export function plan(ready, posts, now, last, taken = []) {
  const recent = posts.slice(0, 5).map(p => new Date(p.at)), usual = recent.length ? median(recent.map(d => d.getHours() * 60 + d.getMinutes())) : 10 * 60, morning = usual < 14 * 60 ? Math.round(usual / 15) * 15 : 10 * 60, evening = usual >= 14 * 60 ? Math.round(usual / 15) * 15 : 19 * 60;
  const known = posts.filter(p => p.views != null && now - Date.parse(p.at) >= YOUNG), a = known.filter(early), b = known.filter(p => !early(p)), decided = a.length >= ENOUGH && b.length >= ENOUGH, better = median(a.map(p => p.views)) >= median(b.map(p => p.views)) ? morning : evening;
  const step = ready.length >= 5 ? 1 : ready.length >= 3 ? 2 : 3, today = new Date(now), busy = posts.some(p => new Date(p.at).toDateString() === today.toDateString()), out = [], full = new Set(taken.map(t => new Date(t).toDateString()));
  let turn = a.length <= b.length ? 0 : 1; const asks = Object.keys(ASKS);
  const order = mixed(ready, last);
  for (let d = 0; d < 8 + full.size && out.length < Math.min(7, order.length); d += step) {
    const day = new Date(today); day.setDate(day.getDate() + d); if (full.has(day.toDateString())) { d += 1 - step; continue; } // something is planned for this day already
    let time = at(day, decided ? better : turn % 2 ? evening : morning);
    if (d === 0) { if (busy || now > at(day, evening).getTime()) { d += 1 - step; continue; } if (now > time.getTime()) time = at(day, evening); }
    out.push({ at: time.toISOString(), file: order[out.length].file, ask: asks[out.length % asks.length] }); turn = time.getHours() < 14 ? 1 : 0;
  }
  return { days: out, times: decided ? 'known' : 'testing', morning, evening, step };
}

/** Words to begin with: the text of posts/<video>.md when there is one, otherwise the title and one request. */
export async function captionFor(video, story, ask = 'send') {
  for (const name of [video.file.replace(/\.mp4$/i, ''), video.file.replace(/-title-at-end\.mp4$/i, '')]) try {
    const t = (await fsp.readFile(path.join(ROOT, 'posts', name + '.md'), 'utf8')).replace(/\r\n?/g, '\n'), found = /^## Instagram[\s\S]*?```text\n([\s\S]*?)\n```/m.exec(t)?.[1].trim(); if (found) return found;
  } catch { /* no texts written for it */ }
  return story ? `${story.title}\n\n${ASKS[ask].text}\n\n${TAGS}` : '';
}

/** For the page Post: words to begin with, and the captions of the assessment when there is one. */
export async function wordsFor(file) {
  const n = numberOf(file), s = n == null ? null : (await stories()).find(b => b.number === n) ?? null, kept = s && await readJson(path.join(DATA, 'assessments', s.id + '.json'), null);
  return { title: s?.title ?? null, caption: await captionFor({ file }, s), ideas: kept?.review?.captions ?? [], comment: kept?.review?.engagement?.pinned ?? null };
}
/** The numbers of the posts. Instagram needs many seconds for them, so the last ones stay in a file: `kept` gives those at once (or null), without asking. */
export async function numbers(fresh = false, kept = false) {
  const LAST = path.join(DATA, 'instagram-numbers.json'); let s = null; try { s = settings(); } catch { /* statistics() says what is wrong */ }
  const key = s && crypto.createHash('sha256').update(s.base + s.user + s.token).digest('hex').slice(0, 16), file = s && await readJson(LAST, null).catch(() => null), last = file?.key === key ? file?.numbers : null; // never those of another account
  if (kept) return last ? { ...last, stale: Date.now() - last.readAt > KEEP } : null;
  const a = await statistics(90, fresh, true);
  if (a.state === 'on' && !a.missing && a.readAt !== last?.readAt) await writeJson(LAST, { key, numbers: a }).catch(() => {}); // only for speed: without the file it is asked again
  return a.state === 'error' && last ? { ...last, ...a } : a; // with an error, the last numbers are still better than none
}
export async function strategy(fresh = false, now = Date.now(), kept = false) {
  const a = await numbers(fresh, kept); if (!a) return { nothing: true };
  const [all, boards, done] = await Promise.all([videos(), stories(), posted()]);
  const on = Boolean(a.posts), posts = on ? a.posts : [], storyOf = n => n == null ? null : boards.find(b => b.number === n) ?? null;
  const made = episodes(all).map(v => { const s = storyOf(v.number), p = done.find(p => same(p.file, v.file)); return { file: v.file, number: v.number, seconds: v.seconds, title: s?.title ?? v.file, story: s?.id ?? null, kind: s?.kind ?? 'heart', posted: p ? { by: p.by, state: p.state, link: p.link, id: p.id, at: p.at } : null }; });
  const ready = made.filter(v => !v.posted), known = learn(posts, now), last = made.filter(v => v.posted).at(-1)?.kind, p = plan(ready, posts, now, last, done.filter(p => p.state === 'planned').map(p => p.at));
  const days = await Promise.all(p.days.map(async d => { const v = ready.find(v => v.file === d.file); return { ...d, title: v.title, number: v.number, kind: v.kind, caption: await captionFor(v, storyOf(v.number), d.ask) }; }));
  const waiting = boards.filter(b => !b.special && !made.some(v => v.number != null && v.number === b.number)).map(b => ({ id: b.id, title: b.title, story: b.story, kind: b.kind, draft: b.draft, begun: b.number != null }));
  const mix = Object.entries(kinds).map(([id, k]) => { const mine = made.filter(v => v.kind === id), ids = new Set(mine.map(v => v.posted?.id).filter(Boolean)), out = posts.filter(q => ids.has(q.id) && q.views != null && now - Date.parse(q.at) >= YOUNG); return { id, ...k, posted: mine.filter(v => v.posted).length, ready: mine.filter(v => !v.posted).length, waiting: waiting.filter(w => w.kind === id).length, views: median(out.map(q => q.views)), counted: out.length }; });
  // Reels that nobody has said yet which video they are: such a video could be posted a second time by mistake.
  const unknown = posts.filter(p => p.reel && !done.some(d => d.id === p.id)).map(({ id, title, at, link, picture }) => ({ id, title, at, link, picture }));
  return { unknown, instagram: a.state, trouble: a.state === 'error' ? { text: a.text, detail: a.detail, card: a.trouble } : on ? a.missing : null, stale: Boolean(a.stale), sample: on && a.sample, readAt: on ? a.readAt : now, account: on ? { username: a.account.username, followers: a.account.followers } : null,
    known, goals: goals(known, on ? a.account : null), plan: { ...p, days }, ready: ready.length, made, waiting, kinds: mix, least: [...mix].sort((x, y) => x.ready + x.waiting - y.ready - y.waiting)[0].id, latest: posts[0] ?? null, asks: ASKS, enough: ENOUGH };
}
