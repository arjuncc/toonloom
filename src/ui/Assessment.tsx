// The page Assessment: how well a story will hold people, and new openings and ideas for it.
// The quick look costs nothing. Only the button asks Claude; the answer is kept (assessment.mjs).
import { useEffect, useRef, useState } from 'react';
import { Icon } from './bits';
import { api, Copy, Failed, when, type Go } from './Instagram';
import { Problem } from './Trouble';

interface Entry { id: string; title: string; number: number | null; state: 'draft' | 'waiting' | 'made'; assessed: boolean }
interface Two { malayalam: string; english: string }
interface Review {
  verdict: string; parts: { part: string; points: number; why: string }[]; strong: string[]; change: { scene: number; problem: string; idea: string }[];
  hooks: { who: string; line: string; english: string; picture: string; screen: string; why: string }[]; captions: { text: string; english: string }[]; engagement: Record<string, Two>;
}
interface Story { id: string; title: string; kind: string; learn: string; story: string; video: string | null; quick: { good: boolean | null; name: string; text: string }[]; parts: Record<string, string>; review: Review | null; at: number | null; changed: boolean; busy: boolean }
const GROUPS: [Entry['state'], string][] = [['draft', 'Drafts'], ['waiting', 'Stories without a video'], ['made', 'Finished episodes']];
const IDEAS: [string, string][] = [['question', 'A question for the comments'], ['send', 'A reason to send it on'], ['save', 'A reason to save it'], ['home', 'To try at home'], ['story', 'For an Instagram Story'], ['pinned', 'First comment, to pin']];

export function Assessment({ go, first }: { go: Go; first?: string }) {
  const [list, setList] = useState<Entry[] | null>(null), [id, setId] = useState(first ?? ''), [s, setS] = useState<Story | null>(null), [error, setError] = useState(''), [asking, setAsking] = useState<Record<string, number>>({}), now = useRef(id); now.current = id;
  const read = (which: string) => api<Story>('stories/' + encodeURIComponent(which)).then(x => { if (now.current === which) setS(x); return x; });
  useEffect(() => { api<Entry[]>('stories').then(l => { setList(l); setId(i => l.some(x => x.id === i) ? i : l[0]?.id ?? ''); }).catch(e => setError(e.message)); }, []);
  useEffect(() => { if (!id) return; setS(null); setError(''); read(id).then(x => { if (x.busy) void ask(x.id); }).catch(e => setError(e.message)); }, [id]);
  const ask = async (which: string) => {
    setAsking(a => ({ ...a, [which]: a[which] ?? Date.now() })); if (now.current === which) setError('');
    try { const x = await api<Story>('stories/' + encodeURIComponent(which), 'POST'); if (now.current === which) setS(x); setList(l => l && l.map(e => e.id === which ? { ...e, assessed: true } : e)); } catch (e) { if (now.current === which) setError((e as Error).message); }
    setAsking(({ [which]: _, ...a }) => a);
  };
  if (!list) return error ? <Failed text={error} /> : <p className="none" role="status">Reading the stories…</p>;
  if (!list.length) return <p className="none">There are no storyboards in the folder <code>storyboard</code> yet.</p>;
  const r = s?.review, since = asking[id];
  return <div className="sall flat">
    <label className="pickone"><span>Story</span><select value={id} onChange={e => setId(e.target.value)}>{GROUPS.map(([k, name]) => { const l = list.filter(e => e.state === k); return l.length > 0 && <optgroup key={k} label={name}>{l.map(e => <option key={e.id} value={e.id}>{e.number ? `${e.number}. ` : ''}{e.title}{e.assessed ? ' (assessed)' : ''}</option>)}</optgroup>; })}</select></label>
    {error && <Problem text={error} />}
    {!s ? !error && <p className="none" role="status">Reading the story…</p> : <>
      <section><h3>{s.title} <small>{s.kind}</small></h3><p>{s.story}</p>{s.learn && <p className="none">{s.learn}</p>}</section>
      <section><h3>A quick look <small>counted by Toonloom, costs nothing</small></h3><ul className="quick">{s.quick.map(q => <li key={q.name} data-good={q.good ?? undefined}><i aria-label={q.good == null ? 'To know' : q.good ? 'Good' : 'Look at this'}>{q.good == null ? '·' : q.good ? '✓' : '!'}</i><b>{q.name}</b><span>{q.text}</span></li>)}</ul></section>
      {since ? <section className="splain" role="status"><h3>Claude is reading the story…</h3><progress /><p className="none">This usually takes about a minute. You can look at other stories meanwhile, or close the window: the answer is kept.</p></section>
        : !r ? <section className="splain"><h3>Review, hooks and ideas</h3><p>Claude reads the whole story with your Instagram numbers in mind. You get a review scene by scene, five openings for the first 3 seconds, two captions, and ideas for comments, saves and shares. The story itself is not changed.</p><button className="primary" onClick={() => void ask(id)}><Icon n="write" /> Write hooks and ideas</button><p className="none">This uses your Claude plan, once for each story. The answer is kept.</p></section>
          : <>
            {s.changed && <p className="missed ask"><span>The story was changed after this review.</span><button onClick={() => void ask(id)}>Review it again</button></p>}
            <section><h3>The review <small>Claude’s opinion{s.at && `, ${when(s.at)}`}</small></h3><p className="verdict">{r.verdict}</p>
              <ul className="points">{r.parts.map(p => <li key={p.part}><b>{s.parts[p.part] ?? p.part}</b><i role="img" aria-label={`${p.points} of 5`}>{[1, 2, 3, 4, 5].map(n => <u key={n} data-on={n <= p.points || undefined} />)}</i><span>{p.why}</span></li>)}</ul></section>
            <div className="pair"><section><h3>Strong</h3><ul className="dots">{r.strong.map(t => <li key={t}>{t}</li>)}</ul></section><section><h3>Could be better</h3><ul className="dots">{r.change.map((c, i) => <li key={i}><b>Scene {c.scene}.</b> {c.problem}<p>{c.idea}</p></li>)}</ul></section></div>
            <section><h3>Five hooks <small>openings for the first 3 seconds{s.video && '; this film is finished, so use them in the cover, the caption or the next cut'}</small></h3><ol className="hooks">{r.hooks.map((h, i) => <li key={i}><div className="shead"><b className="line">{h.who}: “{h.line}”</b><span className="space" /><Copy text={h.line} /></div><small>{h.english}</small><p>{h.picture}</p><p>On the picture: <b>{h.screen}</b></p><p className="none">{h.why}</p></li>)}</ol></section>
            <section><h3>Captions</h3><div className="pair">{r.captions.map((c, i) => <div key={i} className="caption"><pre>{c.text}</pre><small>{c.english}</small><div className="dfoot"><Copy text={c.text} />{s.video && <button onClick={() => go({ page: 'post', file: s.video!, caption: c.text })}>Use in a post</button>}</div></div>)}</div></section>
            <section><h3>To get answers, saves and shares</h3><ul className="hooks">{IDEAS.map(([k, name]) => r.engagement[k] && <li key={k}><div className="shead"><h4>{name}</h4><span className="space" /><Copy text={r.engagement[k].malayalam} /></div><p>{r.engagement[k].malayalam}</p><small>{r.engagement[k].english}</small></li>)}</ul></section>
            {!s.changed && <p className="none">Not what you were looking for? <button className="link" onClick={() => void ask(id)}>Ask for new ideas</button> (this replaces the ones above).</p>}
          </>}
    </>}
  </div>;
}
