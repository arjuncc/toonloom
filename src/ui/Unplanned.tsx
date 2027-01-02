// The part "Not planned yet" of the page Calendar: every finished episode that has no time on Instagram or on YouTube so far.
import { useEffect, useState } from 'react';
import type { Film } from './Episodes';
import { api, planReel } from './Instagram';
import { Paged } from './Pager';
import { SOON } from './Planned';
import { go } from './route';
import { planVideo, type Tube } from './YouTube';

type Where = 'instagram' | 'youtube';
interface Entry { file: string; state: string }
interface Row { film: Film; note: string | null; mine: boolean } // mine: it lies on YouTube already, only for the creator to see
const numberOf = (file: string) => Number(/^minnu-(?:episode|short)-0*(\d+)-/i.exec(file)?.[1] ?? 0) || null;
const dayName = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), same = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** `items`: what the calendar shows. `day`: the chosen day. */
export function Unplanned({ items, day, youtube }: { items: { where: Where; at: string; state: string }[]; day: Date; youtube: boolean }) {
  const [films, setFilms] = useState<Film[] | null>(null), [posts, setPosts] = useState<Entry[] | null>(null), [tubes, setTubes] = useState<Tube[] | null>(null), [bad, setBad] = useState(false);
  const read = () => { setBad(false); const no = () => setBad(true); api<Film[]>('finished').then(setFilms, no); api<{ posted: Entry[] }>('post').then(p => setPosts(p.posted), no); if (youtube) api<{ videos: Tube[] | null }>('youtube').then(y => setTubes(y.videos), no); };
  useEffect(read, [items, youtube]); // with every new answer of the calendar
  const episodes = films?.filter(f => f.number && f.post).sort((a, b) => a.number! - b.number!) ?? [], away = posts?.filter(p => p.state === 'elsewhere').map(p => numberOf(p.file)).filter(n => n != null).sort((a, b) => a! - b!) ?? [];
  const reels: Row[] | null = films && posts && episodes.flatMap((film): Row[] => { const p = posts.find(p => p.file && numberOf(p.file) === film.number); return !p ? [{ film, note: null, mine: false }] : p.state === 'sending' ? [{ film, note: 'The last try has no clear end. Look on Instagram first.', mine: false }] : []; });
  const shorts: Row[] | null = films && tubes && episodes.flatMap((film): Row[] => { const v = tubes.find(v => v.state !== 'failed' && !v.none && v.number === film.number); return !v ? [{ film, note: null, mine: false }] : v.state === 'private' ? [{ film, note: 'Uploaded, only you can see it', mine: true }] : []; });
  /** Ten o'clock on the first day without a post there, from the chosen day on. */
  const free = (where: Where) => {
    const mine = items.filter(i => i.where === where && i.state !== 'trouble').map(i => new Date(i.at)), now = new Date(), d = new Date(Math.max(day.getTime(), now.getTime()));
    if (where === 'instagram' && away.length && same(d, now)) { const last = Math.max(0, ...mine.map(Number)); if (last > d.getTime()) d.setTime(last); } // the days of the Instagram app are not known here, so rather after everything that is
    d.setHours(10, 0, 0, 0); while (d.getTime() < Date.now() + SOON || mine.some(m => same(m, d))) d.setDate(d.getDate() + 1); return d;
  };
  const part = (where: Where, title: string, list: Row[] | null, done: string) => { const at = free(where); return <section aria-label={`${title}, not planned yet`}><h3>{title} <small>{list?.length ?? ''}</small></h3>
    {!list ? bad ? <p className="none">This could not be read. <button className="link" onClick={read}>Try again</button></p> : <p className="none" role="status">Looking…</p> : !list.length ? <p className="none">{done}</p>
      : <Paged id={'unplanned-' + where} name={`${title}, not planned yet`} list={list} size={4}>{rows => <ul>{rows.map(({ film: f, note, mine }) => <li key={f.file}><img src={`/api/finished/${encodeURIComponent(f.file)}/poster?${Math.round(f.modified)}`} alt="" loading="lazy" />
        <span><small>Episode {f.number}</small><b>{f.title ?? f.english}</b>{note && <small className="warnline">{note}</small>}</span>
        <button aria-label={`Plan Episode ${f.number} on ${where === 'youtube' ? 'YouTube' : 'Instagram'}`} onClick={() => mine ? go('youtube', 'videos') : where === 'youtube' ? planVideo(at.toISOString(), f.post!) : planReel(at.toISOString(), f.post!)}>{mine ? 'Set a time…' : `Plan for ${dayName(at)}…`}</button></li>)}</ul>}</Paged>}
    {where === 'instagram' && away.length > 0 && <p className="none">Planned in the Instagram app: {away.length > 1 ? 'Episodes' : 'Episode'} {away.join(', ')}. Their days are not known here, so check there before you choose a day.</p>}</section>; };
  return <section><h2>Not planned yet</h2><div className="unplanned">{part('instagram', 'Reels', reels, 'Every finished episode is planned or on Instagram.')}{youtube ? part('youtube', 'Shorts', shorts, 'Every finished episode is planned or on YouTube.') : <section><h3>Shorts</h3><p className="none">This can be seen when YouTube is connected.</p></section>}</div></section>;
}
