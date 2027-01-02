// The screen Calendar (#/calendar/2027-01-15): what goes out on which day, on Instagram and on YouTube, and what is out already.
// The server puts it together (calendar.mjs). A time is changed there where the video waits: at the publisher, or at YouTube.
import { useEffect, useState } from 'react';
import { Icon } from './bits';
import { api, Failed, planReel, SyncNow } from './Instagram';
import { SOON } from './Planned';
import { go } from './route';
import { Problem, ServiceError, type Trouble } from './Trouble';
import { Unplanned } from './Unplanned';
import { planVideo, When } from './YouTube';

interface Item { where: 'instagram' | 'youtube'; id: string; file: string | null; number: number | null; title: string; at: string; state: 'planned' | 'out' | 'trouble'; note: string | null; link: string | null; can: boolean }
interface Source { ready: boolean; why: string | null; trouble: Trouble | null }
interface State { items: Item[]; instagram: Source; youtube: Source & { more: boolean } }
const BOTH = ['instagram', 'youtube'] as const, NAME = { instagram: 'Instagram', youtube: 'YouTube' }, WORD = { planned: 'Planned', out: 'Public', trouble: 'Look at this' }, TAG = { planned: undefined, out: 'posted', trouble: 'failed' };
const two = (n: number) => String(n).padStart(2, '0'), key = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, hour = (d: string) => { const t = new Date(d); return `${two(t.getHours())}:${two(t.getMinutes())}`; };
/** A day out of the address; today when there is none. */
const dayOf = (s?: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''), d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; if (d && key(d) === s) return d; const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Calendar({ day: wanted }: { day?: string }) {
  const [s, setS] = useState<State | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState<string | null>(null), [synced, setSynced] = useState<number | null>(null), day = dayOf(wanted), chosen = key(day), today = key(new Date());
  const read = (fresh = false) => { setBusy(true); return api<State>('calendar' + (fresh ? '?fresh' : '')).then(x => { setS(x); setError(''); return x; }, e => { setError(e.message === 'Not found' ? 'Toonloom was updated. Restart it once, then the calendar works.' : e.message); return null; }).finally(() => setBusy(false)); };
  useEffect(() => { void read(); const t = setInterval(() => { if (!document.hidden) void read(); }, 120e3); return () => clearInterval(t); }, []); useEffect(() => setOpen(null), [chosen]);
  if (!s) return <div className="stats"><h1>Calendar</h1>{error ? <Failed text={error} again={() => void read()} /> : <p className="none" role="status">Looking what is planned…</p>}</div>;
  /** Asks the publisher and YouTube both anew. Without the button, what YouTube said may be a few minutes old. */
  const sync = async () => { const x = await read(true); if (!x || BOTH.some(w => x[w].why || x[w].trouble)) return null; setSynced(Date.now()); return `Synced with ${BOTH.filter(w => x[w].ready).map(w => NAME[w]).join(' and ')}.`; };
  const show = (d: Date) => go('calendar', key(d)), turn = (n: number) => { const last = new Date(day.getFullYear(), day.getMonth() + n + 1, 0).getDate(); show(new Date(day.getFullYear(), day.getMonth() + n, Math.min(day.getDate(), last))); };
  const first = new Date(day.getFullYear(), day.getMonth(), 1), lead = (first.getDay() + 6) % 7, size = Math.ceil((lead + new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()) / 7) * 7, days = Array.from({ length: size }, (_, i) => new Date(day.getFullYear(), day.getMonth(), 1 - lead + i));
  const by = new Map<string, Item[]>(); for (const i of s.items) { const k = key(new Date(i.at)); by.set(k, [...(by.get(k) ?? []), i]); } const here = by.get(chosen) ?? [];
  const move = async (i: Item, at: string) => { setBusy(true); setError(''); try { if (i.where === 'instagram') await api('plans/' + i.id, 'PATCH', { at }); else await api('youtube/change', 'POST', { id: i.id, show: 'later', at }); setOpen(null); await read(); go('calendar', key(new Date(at))); } catch (e) { setError((e as Error).message); setBusy(false); } };
  /** Ten o'clock on this day; today, when that is over, in an hour. */
  const time = () => { const t = new Date(day); t.setHours(10, 0, 0, 0); return (t.getTime() > Date.now() + SOON ? t : new Date(Math.ceil((Date.now() + 3600e3) / 9e5) * 9e5)).toISOString(); }, past = chosen < today || key(new Date(time())) !== chosen;
  return <div className="stats" aria-busy={busy}><h1>Calendar</h1>
    {error && <Problem text={error} />}
    {BOTH.map(w => s[w].trouble ? <ServiceError key={w} t={s[w].trouble!} busy={busy} again={() => w === 'youtube' && s[w].trouble!.kind === 'key' ? go(w) : void read(true)} label={w === 'youtube' && s[w].trouble!.kind === 'key' ? `Open ${NAME[w]}` : 'Try again'} /> : s[w].why ? <p key={w} className="missed" role="alert"><b>{NAME[w]}:</b> {s[w].why} What you see of it here may be old. <button onClick={() => void read(true)}>Try again</button></p> : !s[w].ready && <p key={w} className="none">{w === 'youtube' ? 'YouTube is not connected yet.' : 'The publisher for planned reels is not set up yet.'} <button className="link" onClick={() => w === 'youtube' ? go('youtube') : go('instagram', 'planned')}>Set it up</button></p>)}
    <Unplanned items={s.items} day={day} youtube={s.youtube.ready} />
    <section><div className="shead"><h2 aria-live="polite">{day.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><span className="space" />{BOTH.some(w => s[w].ready) && <SyncNow at={synced} run={sync} />}<button aria-label="Month before" onClick={() => turn(-1)}><Icon n="left" /></button><button disabled={chosen === today} onClick={() => show(new Date())}>Today</button><button aria-label="Month after" onClick={() => turn(1)}><Icon n="right" /></button></div>
      <div className="month"><div className="week" aria-hidden="true">{WEEK.map(d => <span key={d}>{d}</span>)}</div>
        <ol>{days.map(d => { const k = key(d), l = by.get(k) ?? []; return <li key={k}><button data-out={d.getMonth() !== day.getMonth() || undefined} data-today={k === today || undefined} aria-current={k === today ? 'date' : undefined} aria-pressed={k === chosen} aria-label={`${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${l.length ? l.map(i => `${NAME[i.where]} ${hour(i.at)} ${i.title}, ${WORD[i.state]}`).join('; ') : 'nothing'}`} onClick={() => show(d)}>
          <b>{d.getDate()}</b>{l.slice(0, 3).map(i => <span key={i.where + i.id} className="post" data-where={i.where} data-state={i.state}><i>{i.where === 'youtube' ? 'YT' : 'IG'} <em>{hour(i.at)}</em></i><span>{i.title}</span></span>)}{l.length > 3 && <small>{l.length - 3} more</small>}</button></li>; })}</ol></div>
      <p className="none">IG is Instagram, YT is YouTube. A frame means planned, a full colour means it is out. What you planned in the Instagram app itself cannot be seen here.</p></section>
    <section aria-label="The chosen day"><div className="shead"><h2>{day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h2><span className="space" />{!past && <><button onClick={() => planReel(time())}><Icon n="plus" /> Plan a reel…</button><button onClick={() => planVideo(time())}><Icon n="plus" /> Plan a YouTube video…</button></>}</div>
      {here.length ? <ul className="days plans">{here.map(i => { const id = i.where + i.id; return <li key={id}><time dateTime={i.at}>{hour(i.at)}, {NAME[i.where]}</time><div><b>{i.number ? `${i.number}. ` : ''}{i.title}<i className="tag" data-state={TAG[i.state]}>{WORD[i.state]}</i></b>{i.note && <small className={i.state === 'trouble' ? 'warnline' : undefined}>{i.note}</small>}</div>
        <div className="acts">{i.can && <button disabled={busy} aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>Change the time…</button>}{i.state !== 'out' && <button onClick={() => i.where === 'youtube' ? go('youtube', 'videos') : go('instagram', 'planned')}>More</button>}{i.link && <a className="button" href={i.link} target="_blank" rel="noreferrer">Open</a>}</div>
        {open === id && <When first={i.at} busy={busy} close={() => setOpen(null)} save={at => void move(i, at)} />}</li>; })}</ul> : <p className="none">Nothing {past ? 'went out on this day.' : 'is planned for this day.'}</p>}</section>
  </div>;
}
