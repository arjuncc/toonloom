// The page Calendar: everything that is planned or already out, on Instagram and on YouTube, in one list with its time.
// It asks the twin (twin.mjs) and YouTube (youtube.mjs). When one of them does not answer, the other is still shown.
import { planned } from './twin.mjs';
import { numberOf, posted, same, stories } from './show.mjs';
import { troubleOf } from './service.mjs';
import { state } from './youtube.mjs';

const plainName = f => f.replace(/\.mp4$/i, '').replace(/-title-at-end$/i, '').replace(/^minnu-(?:episode|short)-\d+-/i, '').replace(/-/g, ' ');
/** { where, id, file, title, number, at, state: 'planned' | 'out' | 'trouble', note, link, can }; `can`: its time can be changed here. */
export async function calendar(fresh = false) {
  const safe = p => p.catch(e => { if (!e.status) console.error(e); return { error: e.status ? e.message : 'Something went wrong in Toonloom itself. Look at its window for details.', card: troubleOf(e) }; });
  const [ig, yt, boards] = await Promise.all([safe(planned()), safe(state({ fresh })), stories()]), done = await posted(), items = []; // `posted` after the twin: its answer is written down there
  const nameOf = (file, otherwise) => { const n = numberOf(file ?? ''); return boards.find(b => n && b.number === n)?.title ?? otherwise ?? (file ? plainName(file) : 'Another reel'); };
  const add = (where, x) => { if (Number.isFinite(Date.parse(x.at ?? ''))) items.push({ where, file: null, number: null, note: null, link: null, can: false, ...x, at: new Date(x.at).toISOString() }); };
  for (const p of ig.plans ?? []) {
    const base = { id: p.id, file: p.file, number: numberOf(p.file), title: nameOf(p.file, p.title), at: p.at, note: p.note || null };
    if (p.state === 'waiting') add('instagram', { ...base, state: 'planned', can: !p.hurry }); else if (p.state === 'posting') add('instagram', { ...base, state: 'planned' });
    else if (['failed', 'missed', 'unclear'].includes(p.state) && !done.some(d => d.state !== 'sending' && same(d.file, p.file))) add('instagram', { ...base, state: 'trouble', note: p.note || 'It was not posted.' });
  }
  for (const h of ig.here ?? []) if (!(ig.plans ?? []).some(p => p.id === h.plan)) add('instagram', { id: h.plan, file: h.file, number: numberOf(h.file), title: nameOf(h.file), at: h.at, state: h.lost ? 'trouble' : 'planned', note: h.lost ? 'The publisher does not know this plan any more.' : 'The publisher has not confirmed this yet.' });
  for (const p of done) if (['posted', 'other'].includes(p.state)) add('instagram', { id: p.id ?? p.file, file: p.file || null, number: numberOf(p.file ?? ''), title: nameOf(p.file), at: p.at, state: 'out', link: p.link });
  for (const v of yt.videos ?? []) if (v.state === 'planned' || v.state === 'public') add('youtube', { id: v.id, file: v.file, number: v.number, title: boards.find(b => v.number && b.number === v.number)?.title ?? v.title, at: v.at, state: v.state === 'planned' ? 'planned' : 'out', link: v.link, can: v.state === 'planned', kind: v.kind });
  return { items: items.sort((a, b) => Date.parse(a.at) - Date.parse(b.at)),
    instagram: { ready: Boolean(ig.ready), why: ig.error ?? ig.trouble ?? null, trouble: ig.card ?? ig.problem ?? null },
    youtube: { ready: Boolean(yt.ready && yt.signedIn), why: yt.error ?? (yt.signedIn ? yt.why : null) ?? null, trouble: yt.card ?? (yt.signedIn ? yt.trouble : null) ?? null, more: Boolean(yt.more) } };
}
