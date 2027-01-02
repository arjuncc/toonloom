// The page Planned: the reels that wait at the publisher on the server (twin.mjs, ../toonloom-twin),
// which posts them on time even while this computer is off.
import { useEffect, useState } from 'react';
import { Paged } from './Pager';
import { Icon } from './bits';
import { api, Failed, SyncNow, when, type Go } from './Instagram';
import { Problem } from './Trouble';

interface Plan { id: string; file: string; title: string; at: string; caption: string; state: 'waiting' | 'posting' | 'posted' | 'failed' | 'missed' | 'unclear' | 'removed'; hurry: boolean; again: string | null; link: string | null; postedAt: string | null; note: string }
interface Here { file: string; plan: string; at: string; unsure?: boolean; lost?: boolean }
interface State { ready: boolean; missing: string[]; wrong: string[]; trouble: string | null; plans: Plan[]; here: Here[]; page?: string }
const NAMES: Record<Plan['state'], string> = { waiting: 'Planned', posting: 'Being posted', posted: 'On Instagram', failed: 'Not posted', missed: 'Missed', unclear: 'Not certain', removed: 'Taken away' };
/** For a field of day and time: in the time of this computer. */
export const local = (d: string | number | Date) => { const t = new Date(d); return new Date(t.getTime() - t.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
export const SOON = 10 * 60e3, MOST = 2200;

export function Planned({ go }: { go: Go }) {
  const [s, setS] = useState<State | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState<{ id: string; what: 'change' | 'now' | 'remove' } | null>(null), [synced, setSynced] = useState<number | null>(null);
  const take = (x: State) => { setS(x); if (x.ready && !x.trouble) setSynced(Date.now()); return x; }; // every answer comes straight from the publisher
  const read = () => api<State>('plans').then(x => { setError(''); return take(x); }, e => { setError(e.message); return null; });
  useEffect(() => { void read(); }, []);
  const moving = s?.plans.some(p => p.state === 'posting' || p.hurry && p.state === 'waiting');
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) void read(); }, moving ? 5e3 : 60e3); return () => clearInterval(t); }, [moving]);
  if (!s) return error ? <Failed text={error} again={() => void read()} /> : <p className="none" role="status">Asking the publisher…</p>;
  if (!s.ready) return <Setup s={s} again={() => void read()} />;
  const act = async (path: string, method: string, body?: unknown) => { setBusy(true); setError(''); try { take(await api<State>('plans/' + path, method, body)); setOpen(null); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const ahead = s.plans.filter(p => p.state === 'waiting' || p.state === 'posting'), past = s.plans.filter(p => !ahead.includes(p) && p.state !== 'removed').reverse(), adrift = s.here.filter(h => !s.plans.some(p => p.id === h.plan));
  const sync = async () => { const x = await read(); if (!x?.ready || x.trouble) return null; const n = x.plans.filter(p => p.state === 'waiting' || p.state === 'posting').length; return `Synced. ${n === 0 ? 'Nothing waits' : n === 1 ? '1 reel waits' : n + ' reels wait'} at the publisher.`; };
  return <div className="sall flat" aria-busy={busy}>
    {error && <Problem text={error} />}
    {s.trouble && <p className="missed" role="alert"><b>{s.trouble}</b> What is planned there is still posted if only the connection is gone.{ahead.length > 0 && ' Below is what it said last.'} <button onClick={() => void read()}>Try again</button></p>}
    {adrift.map(h => <div className="missed" key={h.plan}><b>{h.file}</b>, {when(h.at)}: {h.lost ? 'the publisher does not know this plan any more. Look on Instagram whether the reel is there. Then take the plan away here.' : 'it is not certain yet whether this plan reached the publisher. Toonloom asks again by itself.'}{h.lost && <> <button disabled={busy} onClick={() => void act(h.plan, 'DELETE')}>Take it away</button></>}</div>)}
    <section><div className="shead"><h3>What is planned</h3><span className="space" /><SyncNow at={synced} run={sync} />{s.page && <a className="button" href={s.page} target="_blank" rel="noreferrer">Open the publisher’s page</a>}<button onClick={() => go({ page: 'post' })}><Icon n="upload" />Plan a video…</button></div>
      {ahead.length ? <><p className="none">The publisher posts these on time, also while this computer is off.</p>
        <Paged id="planned-ahead" name="What is planned" list={ahead} size={10}>{part => <ol className="days plans">{part.map(p => { const mine = open?.id === p.id ? open.what : null, idle = p.state === 'waiting' && !p.hurry, set = (what: 'change' | 'now' | 'remove') => setOpen(mine === what ? null : { id: p.id, what }); return <li key={p.id}>
          <time dateTime={p.at}>{when(p.at)}</time>
          <div><b>{p.title}{!idle && <i className="tag">{p.hurry && p.state === 'waiting' ? 'Goes out now' : NAMES[p.state]}</i>}</b><small>{p.caption.split('\n')[0]}</small>{p.note && <small className="warnline">{p.note}{p.again && ` It tries again at ${when(p.again)}.`}</small>}</div>
          {idle && <div className="acts"><button disabled={busy} aria-expanded={mine === 'change'} onClick={() => set('change')}>Change…</button><button disabled={busy} aria-expanded={mine === 'now'} onClick={() => set('now')}>Post now…</button><button disabled={busy} aria-expanded={mine === 'remove'} onClick={() => set('remove')}>Take away…</button></div>}
          {idle && mine === 'change' && <Change p={p} busy={busy} close={() => setOpen(null)} save={(at, caption) => void act(p.id, 'PATCH', { at, caption })} />}
          {idle && mine === 'now' && <div className="missed more" role="alertdialog" aria-label="Post it now?"><b>Post it now?</b> “{p.title}” becomes public on Instagram in a few minutes.<div className="dfoot"><button onClick={() => setOpen(null)}>Not yet</button><button className="primary" disabled={busy} autoFocus onClick={() => void act(p.id + '/now', 'POST')}>Yes, post it now</button></div></div>}
          {idle && mine === 'remove' && <div className="missed more" role="alertdialog" aria-label="Take the plan away?"><b>Take the plan away?</b> Then “{p.title}” is not posted. You can plan it again.<div className="dfoot"><button onClick={() => setOpen(null)}>Keep it</button><button className="primary" disabled={busy} autoFocus onClick={() => void act(p.id, 'DELETE')}>Yes, take it away</button></div></div>}
        </li>; })}</ol>}</Paged></>
        : <p className="none">Nothing is planned. Choose a video on the page Post and a time for it.</p>}
    </section>
    {past.length > 0 && <section><h3>Lately</h3><Paged id="planned-past" name="Lately" list={past} size={10}>{part => <ul className="days">{part.map(p => <li key={p.id}><time dateTime={p.postedAt ?? p.at}>{when(p.postedAt ?? p.at)}</time><div><b>{p.title}<i className="tag" data-state={p.state}>{NAMES[p.state]}</i></b>{p.note && <small className={p.state === 'posted' ? undefined : 'warnline'}>{p.note}</small>}</div>{p.link && <a className="button" href={p.link} target="_blank" rel="noreferrer">Open</a>}{(p.state === 'failed' || p.state === 'missed') && <button onClick={() => go({ page: 'post', file: p.file, caption: p.caption })}>Plan again…</button>}</li>)}</ul>}</Paged></section>}
  </div>;
}

function Change({ p, save, close, busy }: { p: Plan; save: (at: string | undefined, caption: string | undefined) => void; close: () => void; busy: boolean }) {
  const [at, setAt] = useState(local(p.at)), [caption, setCaption] = useState(p.caption), same = at === local(p.at), early = !at || (!same && new Date(at).getTime() < Date.now() + SOON);
  const wrong = early ? 'Choose a time at least 10 minutes from now.' : caption.length > MOST ? 'The caption is too long.' : caption.replace(/\s+/g, '').length < 10 ? 'A planned reel needs a caption.' : null;
  return <div className="paper more"><label className="pickone"><span>Day and time</span><input type="datetime-local" value={at} min={local(Date.now() + SOON)} onChange={e => setAt(e.target.value)} /></label>
    <label htmlFor={'c' + p.id}>Caption</label><textarea id={'c' + p.id} rows={7} value={caption} onChange={e => setCaption(e.target.value)} />
    <div className="dfoot">{wrong && <small>{wrong}</small>}<button onClick={close}>Leave it</button><button className="primary" disabled={busy || Boolean(wrong) || (same && caption === p.caption)} onClick={() => save(same ? undefined : new Date(at).toISOString(), caption === p.caption ? undefined : caption)}>Save the change</button></div></div>;
}

const Setup = ({ s, again }: { s: State; again: () => void }) => <section className="splain">
  <h3>The publisher is not set up yet</h3>
  <p>Toonloom can only post while this computer is on. The publisher is a small app of its own on a server. You give it a video and a time, and it posts the video then, even when the laptop is off. Cadence has one too; this is another one, only for Minnu &amp; Mittu.</p>
  <ol>
    <li>Put the app <code>toonloom-twin</code> (the folder beside Toonloom) on a server, for example on Railway. Its README says how.</li>
    <li>Write its address after <code>TWIN_URL=</code> in the file <code>.env</code> of Toonloom.</li>
    <li>Write its key after <code>TWIN_API_KEY=</code>. It is the same as <code>API_KEY</code> on the server.</li>
  </ol>
  <p>{s.wrong.length > 0 ? <>Not right yet: <code>{s.wrong.join(', ')}</code></> : <>Still empty: <code>{s.missing.join(', ')}</code></>}</p>
  <button onClick={again}>Check again</button>
</section>;
