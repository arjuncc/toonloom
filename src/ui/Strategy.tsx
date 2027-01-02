// The page Strategy: what to work on, and what to post in the next days (strategy.mjs works it out).
import { useEffect, useRef, useState } from 'react';
import { Paged } from './Pager';
import { Icon } from './bits';
import { api, Copy, Failed, when, type Go } from './Instagram';
import { Problem, ServiceError, type Trouble } from './Trouble';

type N = number | null;
interface Side { name: string; posts: number; views: N; skipped: N; done: N }
interface Made { file: string; number: number; title: string; story: string | null; kind: string; posted: { by: string; state: string; link: string | null; at: string | null } | null }
interface Reel { id: string; title: string; at: string; link: string | null; picture: string | null }
interface Plan {
  instagram: 'on' | 'off' | 'error'; trouble: { text: string; detail: string | null; card?: Trouble } | null; sample: boolean; stale: boolean; readAt: number; unknown: Reel[]; enough: number; ready: number; least: string; latest: Reel | null;
  known: { posts: number; young: number; tangled: boolean; compare: { what: string; sides: [Side, Side]; sure: boolean }[] };
  goals: { title: string; why: string; todo: string[] }[];
  plan: { times: 'known' | 'testing'; morning: number; evening: number; step: number; days: { at: string; file: string; ask: string; title: string; number: number; kind: string; caption: string }[] };
  made: Made[]; waiting: { id: string; title: string; story: string; kind: string; draft: boolean; begun: boolean }[]; asks: Record<string, { name: string }>;
  kinds: { id: string; name: string; about: string; posted: number; ready: number; waiting: number; views: N; counted: number }[];
}
const clock = (m: number) => new Date(2000, 0, 1, 0, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), whole = (v: N) => v == null ? '–' : Math.round(v).toLocaleString('en-IN');

export function Strategy({ go }: { go: Go }) {
  const [s, setS] = useState<Plan | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [behind, setBehind] = useState(false), turn = useRef(0);
  /** The numbers of last time come at once. When they are old, Instagram is asked meanwhile, and only the newest answer counts. */
  const read = async (fresh = false) => {
    const mine = ++turn.current, here = () => turn.current === mine; setBusy(true); setBehind(false);
    try {
      const last = fresh ? null : await api<Plan | { nothing: true }>('strategy?kept'); if (!here()) return;
      if (last && !('nothing' in last)) { setS(last); setError(''); if (!last.stale) return; setBusy(false); setBehind(true); }
      const now = await api<Plan>('strategy' + (fresh ? '?fresh' : '')); if (here()) { setS(now); setError(''); }
    } catch (e) { if (here()) setError((e as Error).message); } finally { if (here()) { setBusy(false); setBehind(false); } }
  };
  useEffect(() => { void read(); return () => { turn.current++; }; }, []);
  const mark = async (file: string, on: boolean, reel?: Reel) => { try { await api('posted', 'PUT', { file, on, reel }); await read(); } catch (e) { setError((e as Error).message); } };
  if (!s) return error ? <Failed text={error} again={() => void read()} /> : <p className="none" role="status">Looking at your videos and numbers… Only the first time this takes a few seconds.</p>;
  const kind = (id: string) => s.kinds.find(k => k.id === id)!.name, free = s.made.filter(v => !v.posted || v.posted.state === 'elsewhere'), stock = s.ready * s.plan.step;
  return <div className="sall flat" aria-busy={busy} data-busy={busy || undefined}>
    {s.instagram !== 'off' && <p className="none" role="status">Numbers of {when(s.readAt)}.{behind && ' Reading newer ones from Instagram…'}</p>}
    {error && <Problem text={error} />}
    {s.sample && <p className="missed" role="note"><b>Sample numbers.</b> This is a test: the numbers here are made up and do not come from Instagram.</p>}
    {s.instagram === 'off' && <p className="missed">Instagram is not connected, so this page knows only your stories and videos. The page Statistics says how to connect it.</p>}
    {s.trouble?.card ? <ServiceError t={s.trouble.card} /> : s.trouble && <p className="missed" role="alert">{s.trouble.text}{s.trouble.detail && <small className="fine">{s.trouble.detail}</small>}</p>}
    {s.unknown.length > 0 && <section className="missed"><b>{s.unknown.length === 1 ? 'Which video is this reel?' : `Which videos are these ${s.unknown.length} reels?`}</b> {s.unknown.length === 1 ? 'It was' : 'They were'} not posted with Toonloom. When you say it here, the plan does not suggest that video again.
      <Paged id="strategy-unknown" name="Reels to name" list={s.unknown} size={6}>{part => <ul className="which">{part.map(r => <li key={r.id}><span>{r.link ? <a href={r.link} target="_blank" rel="noreferrer">{r.title || 'Reel without words'}</a> : r.title || 'Reel without words'}<small>{when(r.at)}</small></span><select aria-label="Which video is it?" value="" disabled={busy} onChange={e => void mark(e.target.value === '-' ? '' : e.target.value, true, r)}><option value="" disabled>Choose the video…</option>{free.map(v => <option key={v.file} value={v.file}>{v.number}. {v.title}</option>)}<option value="-">None of these</option></select></li>)}</ul>}</Paged></section>}

    <section><h3>What to work on now</h3><ol className="goals">{s.goals.map((g, i) => <li key={g.title} data-first={i === 0 || undefined}><h4>{g.title}</h4><p>{g.why}</p><ul>{g.todo.map(t => <li key={t}>{t}</li>)}</ul></li>)}</ol>{!s.goals.length && <p className="none">Nothing stands out. Keep the pace.</p>}</section>

    <section><div className="shead"><h3>What to post next</h3><span className="space" /><button disabled={busy || behind} title="Ask Instagram again" onClick={() => void read(true)}><Icon n="redo" />{busy || behind ? 'Reading…' : 'Refresh'}</button></div>
      {s.plan.days.length ? <><p className="none">{s.plan.times === 'testing' ? `A test: ${clock(s.plan.morning)} and ${clock(s.plan.evening)} in turn, until each has ${s.enough} posts. Then this page picks the better one.` : 'At the time of day that has brought more views so far.'} You have {s.ready} finished {s.ready === 1 ? 'video' : 'videos'} left{stock > 1 && `, enough for about ${stock} days`}. This is only a suggestion: a video goes out only when you post or plan it. Days that have a plan already are left out.</p>
        <ol className="days">{s.plan.days.map((d, i) => <li key={d.file}><time dateTime={d.at}>{when(d.at)}</time><div><b>{d.number}. {d.title}</b><small>{kind(d.kind)} · {s.asks[d.ask].name.toLowerCase()} in the caption</small></div><Copy text={d.caption}>Copy caption</Copy><button className={i ? undefined : 'primary'} onClick={() => go({ page: 'post', file: d.file, caption: d.caption, at: d.at })}>Post or plan…</button></li>)}</ol>
        <p className="none">Have you planned posts somewhere else already, for example in the Instagram app? Then do not post the same video here too.</p></>
        : <p className="none">Every finished video is on Instagram. Time for a new story.</p>}
    </section>

    <section><h3>What the numbers say so far</h3>
      {s.known.compare.length ? <><div className="stable"><table><thead><tr><th scope="col">Compared</th><th scope="col">Reels</th><th scope="col">Views, the middle one</th><th scope="col">Skipped in 3 seconds</th><th scope="col">Shares + saves per 1,000</th></tr></thead><tbody>{s.known.compare.flatMap(c => c.sides.map(x => <tr key={c.what + x.name}><th scope="row">{c.what}: {x.name}</th><td>{x.posts}</td><td>{whole(x.views)}</td><td>{x.skipped == null ? '–' : Math.round(x.skipped) + '%'}</td><td>{x.done == null ? '–' : x.done.toFixed(1)}</td></tr>))}</tbody></table></div>
        <p className="none">{s.known.tangled ? 'The same reels stand on the same side in both, so nobody can tell yet which of the two made the difference. ' : ''}{s.known.compare.some(c => !c.sure) && `Too early to be sure: that takes at least ${s.enough} reels on each side.`}</p></>
        : <p className="none">There is nothing to compare yet. That takes reels at different times of the day, or some with and some without words.</p>}
      {s.known.young > 0 && <p className="none">{s.known.young === 1 ? 'One reel is' : `${s.known.young} reels are`} less than a day old and not counted yet.</p>}
    </section>

    <section><h3>The three kinds of stories <small>a mix of all three keeps the show fresh</small></h3><ul className="goals">{s.kinds.map(k => <li key={k.id}><h4>{k.name}</h4><p>{k.about}</p><dl><div><dt>On Instagram</dt><dd>{k.posted}</dd></div><div><dt>Ready to post</dt><dd>{k.ready}</dd></div><div><dt>Stories without a video</dt><dd>{k.waiting}</dd></div>{k.counted > 0 && <div><dt>Views, the middle one of {k.counted}</dt><dd>{whole(k.views)}</dd></div>}</dl></li>)}</ul><p className="none">There is least left of “{kind(s.least)}”, so the next new story could be one of those.</p></section>

    {s.waiting.length > 0 && <section><h3>Stories without a video</h3><Paged id="strategy-waiting" name="Stories without a video" list={s.waiting} size={10}>{part => <ul className="days">{part.map(w => <li key={w.id}><div><b>{w.title}{w.draft ? <i className="tag">Draft</i> : w.begun && <i className="tag">Begun</i>}</b><small>{w.story || kind(w.kind)}</small></div><button onClick={() => go({ page: 'assess', story: w.id })}>Assess</button></li>)}</ul>}</Paged></section>}

    <section><h3>All episodes <small>tick what is on Instagram already, also when it was posted from somewhere else</small></h3><Paged id="strategy-episodes" name="All episodes" list={s.made} size={18}>{part => <ul className="ticks">{part.map(v => <li key={v.file}><label className="check"><input type="checkbox" disabled={busy || v.posted?.state === 'planned' || (v.posted?.by === 'app' && v.posted.state === 'posted')} checked={v.posted?.state === 'posted'} onChange={e => void mark(v.file, e.target.checked)} /><span>{v.number}. {v.title}</span></label>{v.posted?.state === 'planned' ? <small>planned{v.posted.at && ` for ${when(v.posted.at)}`}</small> : v.posted?.state === 'elsewhere' ? <small>planned in the Instagram app</small> : v.posted?.state === 'sending' ? <small>not certain: look on Instagram</small> : v.posted?.link && <a href={v.posted.link} target="_blank" rel="noreferrer">Open</a>}</li>)}</ul>}</Paged></section>
  </div>;
}
