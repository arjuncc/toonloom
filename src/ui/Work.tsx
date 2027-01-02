// One episode in the studio: the story to say yes to, the making of it step by step, and the result.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './bits';
import { Flow } from './Brand';
import { Copy, when } from './Instagram';
import { go as openRoute } from './route';
import { Scenes } from './Studio';
import { ServiceError, type Trouble } from './Trouble';

export type State = 'working' | 'story' | 'question' | 'later' | 'finished' | 'said' | 'stopped' | 'failed' | 'error';
export interface Board { id: string; file: string; title: string; number: number | null; draft: boolean; kind: string; learn: string; home: string; story: string; lines: number; cast: string[]; made?: boolean; scenes: { n: number; title: string; visual: string; from: number | null; to: number | null; lines: { who: string; text: string }[] }[] }
type Part = 'story' | 'voices' | 'scenes' | 'check' | 'title' | 'texts';
export interface Progress { short: string; id: string | null; name: string | null; number: number | null; done: Record<Part, boolean>; verdict: 'PASS' | 'FAIL' | null; draft: string | null; film: string | null; editable: boolean }
interface Turn { text: string; at: number; answer: { state: State; about: string; text: string } | null; refused: number; failed: string | null; stopped: boolean }
export interface Job { id: string; title: string; begun: number; state: State; stage: 'story' | 'video' | 'texts'; turns: Turn[]; steps: { n: number; text: string; kind: 'says' | 'does'; helper: boolean }[]; count: number; sign: number | null; /** no more than the story in this turn, so it may run beside a video */ only?: 'story' | null; board: Board | null; progress: Progress | null; /** a service that failed; then the state is `error` */ trouble?: Trouble | null }
export interface Page { job: Job | null; jobs: { id: string; title: string; state: State; trouble?: string | null; only?: 'story' | null; at: number }[]; elsewhere: { name: string; at: number; progress: Progress } | null; ready: boolean; /** a story can be written beside a video; missing in an older Toonloom that still runs */ side?: boolean }

const PARTS: [Part, string][] = [['voices', 'Voices'], ['scenes', 'Scenes'], ['check', 'Check'], ['title', 'Title'], ['texts', 'Texts']], KNOWN = ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan'];
const ago = (ms: number) => { const m = Math.floor(ms / 60e3); return m < 1 ? 'less than a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const Face = ({ who }: { who: string }) => KNOWN.includes(who) ? <span className="face1" aria-hidden="true" data-who={who} title={who[0].toUpperCase() + who.slice(1)}><img src={`/thumbs/who-${who}.jpg`} alt="" /></span> : <i className="face1" aria-hidden="true">{(who[0] ?? '?').toUpperCase()}</i>;

/** How far step 3, the building, is. Read from the files of the episode, so it shows only what is really there. */
function Parts({ done, verdict, turn, stuck }: { done: Record<Part, boolean>; verdict: Progress['verdict']; turn?: boolean; stuck?: boolean }) {
  const now = PARTS.find(([k]) => !done[k])?.[0];
  return <ol className="parts" aria-label="Progress of the cartoon">{PARTS.map(([k, n]) => { const s = done[k] ? 'done' : k === now ? 'now' : 'todo'; return <li key={k} data-state={s === 'now' && stuck ? 'stuck' : s} aria-current={s === 'now' ? 'step' : undefined}><i>{s === 'done' && <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>}</i><span>{n}<small>{s === 'done' ? 'Done' : s === 'todo' ? 'Later' : stuck ? 'Stopped by an error' : turn ? 'Your turn' : k === 'check' && verdict === 'FAIL' ? 'Being corrected' : 'Now'}</small></span></li>; })}</ol>;
}
/** The picture beside the work: the finished film, or the last draft that was looked at. */
function Monitor({ p, episodes }: { p: Progress | null; episodes: (file?: string) => void }) {
  const src = p?.film ? '/api/finished/' + encodeURIComponent(p.film) : p?.draft ? '/api/exports/' + encodeURIComponent(p.draft) : null;
  return <figure className="monitor">{src ? <video key={src} src={src + '#t=3'} controls playsInline preload="metadata" /> : <div className="blank"><Icon n="video" s={28} /><p>The first draft of the video appears here.</p></div>}
    {p?.film ? <figcaption><button className="link" onClick={() => episodes(p.film!)}>Show it in Episodes</button></figcaption> : p?.draft && <figcaption>{p.verdict === 'PASS' ? 'This draft passed the check. The title is still missing.' : 'A draft with faults that are being corrected. Do not post it.'}</figcaption>}</figure>;
}

/** An episode that Claude Code makes outside the studio: it can only be watched here. */
export function Making({ title, p, at, episodes }: { title: string; p: Progress; at: number; episodes: (file?: string) => void }) {
  return <div className="work"><Flow now={p.film ? 4 : 3} /><header className="whead"><div><h1>{title}</h1><p>{p.number && `Episode ${p.number}. `}Made in Claude Code, last change {ago(Date.now() - at)} ago. You can watch it here; your answers belong in Claude Code.</p></div></header><Parts done={p.done} verdict={p.verdict} /><div className="split solo"><Monitor p={p} episodes={episodes} /></div></div>;
}

/** `blocked`: nothing can be answered now. `aside`: another video is in the making, so only the story can go on. */
export function Work({ job, busy, blocked, aside, other, tell, stop, editor, episodes }: { job: Job; busy: boolean; blocked: boolean; aside: boolean; other: string | null; tell: (text: string) => Promise<boolean>; stop: () => void; editor: (project?: string) => void; episodes: (file?: string) => void }) {
  const last = job.turns.at(-1)!, p = job.progress, story = job.state === 'story', working = job.state === 'working', done = p?.done ?? { story: job.stage !== 'story', voices: false, scenes: false, check: false, title: false, texts: false };
  const line = working ? `Working for ${ago(Date.now() - last.at)}.${job.sign && Date.now() - job.sign > 4 * 60e3 ? ` Nothing new for ${ago(Date.now() - job.sign)}; saving or checking a video can take that long.` : ' You can close this page, it goes on.'}` : story ? 'Read the story, then decide.' : job.state === 'finished' ? job.stage === 'story' && !p ? 'The story is finished. Its video is not made yet.' : 'Finished.' : job.state === 'later' ? 'The agent is waiting; there is nothing to decide.' : job.state === 'error' ? 'A service failed, so the agent had to stop. What was made is still there.' : job.state === 'question' ? 'The agent needs your answer.' : job.state === 'stopped' ? 'You stopped the agent. What it made is still there.' : job.state === 'failed' ? 'The work was broken off. What was made is still there.' : 'The agent has answered.';
  const [sure, setSure] = useState(false);
  const asks = !working && !(job.state === 'finished');
  const begun = job.stage !== 'story' || working && /^(Make the video of|Yes, make the video)/.test(last.text), step = job.state === 'finished' ? p || begun ? 4 : 2 : begun ? 3 : story ? 2 : 1;
  return <div className="work">
    <Flow now={step} />
    <header className="whead"><div><h1>{job.title}</h1><p role="status">{line}</p></div>{working && (sure ? <div className="sure" role="alert"><span>Stop the agent? What it made stays.</span><button className="danger" disabled={busy} autoFocus onClick={() => { setSure(false); stop(); }}>Yes, stop</button><button onClick={() => setSure(false)}>No</button></div> : <button disabled={busy} onClick={() => setSure(true)}>Stop</button>)}{job.state === 'finished' && p?.editable && <button onClick={() => editor(p.id!)}><Icon n="scene" /> Open in the editor</button>}</header>
    {step === 3 && <Parts done={done} verdict={p?.verdict ?? null} turn={job.state === 'question'} stuck={job.state === 'error'} />}
    <div className="split" data-one={working && job.stage === 'story' || undefined}>
      <div className="column">
        {job.trouble && <ServiceError t={job.trouble} busy={busy || blocked} again={() => void tell(`I have looked after the problem with ${job.trouble!.name}. Try again, and go on from where you stopped.`)} />}
        {last.failed && !job.trouble && <p className="missed" role="alert">{last.failed}</p>}
        {working && <Steps job={job} />}
        {story && job.board ? <Scenes board={job.board} /> : last.answer && (job.trouble ? <details open><summary>What the agent says about it</summary><article><Words text={last.answer.text} /></article></details> : <article><Words text={last.answer.text} /></article>)}
        {last.refused > 0 && <p className="none">{last.refused} {last.refused === 1 ? 'step was' : 'steps were'} not allowed by Claude Code’s safety check.</p>}
        {working && job.board && <details><summary>The story</summary><Scenes board={job.board} /></details>}
        {!working && job.steps.length > 0 && <details><summary>What the agent did</summary><Steps job={job} /></details>}
        <details><summary>The whole conversation</summary><ol className="before">{job.turns.map((t, i) => <li key={i}><small>You, {when(t.at)}</small><p>{t.text}</p>{t.answer && <><small>Agent</small><Words text={t.answer.text} /></>}</li>)}</ol></details>
      </div>
      <div className="aside">{asks && <Decide job={job} busy={busy || blocked} blocked={blocked} aside={aside} other={other} tell={tell} />}{!(story || job.stage === 'story') && <Monitor p={p} episodes={episodes} />}{job.state === 'finished' && <Decide job={job} busy={busy || blocked} blocked={blocked} aside={aside} other={null} tell={tell} />}</div>
    </div>
  </div>;
}

/** What the creator says next. The yes to a story is always pressed or written here, never assumed. */
function Decide({ job, busy, blocked, aside, other, tell }: { job: Job; busy: boolean; blocked: boolean; aside: boolean; other: string | null; tell: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState(''), story = job.state === 'story', notes = story && job.board ? notesOf(job.turns.at(-1)!.answer!.text) : '', go = (t: string) => void tell(t).then(ok => { if (ok) setText(''); });
  const title = story ? 'Do you like this story?' : job.state === 'question' ? job.turns.at(-1)?.answer?.about || 'Your answer' : job.state === 'finished' ? 'Something to change?' : job.state === 'said' ? 'Your answer' : job.state === 'error' ? 'Or do something else' : 'Go on?';
  return <aside className="decide"><h2>{title}</h2>
    {notes && <div className="notes"><Words text={notes} /></div>}
    {job.state === 'finished' && job.stage === 'story' && !job.progress && job.board && !job.board.draft && <button className="primary" onClick={() => openRoute('story', job.board!.id)}><Icon n="video" /> Go to its video</button>}
    {story && aside && !blocked && <p className="missed">Another video is being made just now. If you like this story, keep it: it then waits under “Stories waiting for a video”, and you start its video when the other one is done.</p>}
    {story && other && !aside && <p className="missed">“{other}” is being made in Claude Code just now. The agent waits with this video until that one is done.</p>}
    {story && <>{aside ? <button className="primary" disabled={busy} onClick={() => go('Yes, I like this story. Keep it; its video comes later.')}><Icon n="save" /> Yes, keep it for later</button> : <button className="primary" disabled={busy} onClick={() => go('Yes, make the video')}><Icon n="video" /> Yes, make the video</button>}<button disabled={busy} onClick={() => go('I don’t like this story. Write a really different one.')}>Write a different story</button></>}
    {(job.state === 'later' || job.state === 'stopped' || job.state === 'failed') && <button className="primary" disabled={busy} onClick={() => go('Go on from where you stopped.')}>Go on</button>}
    <form onSubmit={e => { e.preventDefault(); if (text.trim() && !busy) go(text); }}><label htmlFor="answer">{story ? 'Or say what should change' : 'Write to the agent'}</label><textarea id="answer" rows={3} maxLength={19000} value={text} onChange={e => setText(e.target.value)} placeholder={story ? 'Kunju should find it, not Minnu' : 'In English or Malayalam'} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form!.requestSubmit(); }} /><button disabled={busy || !text.trim()}>Send</button></form>
    {blocked && <small>The agent is busy with another episode. You can answer when that one is done.</small>}</aside>;
}
/** What the agent says besides the scenes, which already stand on their cards: what it costs, what is new to draw. */
function notesOf(text: string) {
  let on = true, begun = false; const out: string[] = [];
  for (const l of text.split('\n')) { const mark = /^\s*(#{1,6}\s|\*\*)/.test(l), scene = /^[\s#*_]*Scene\s*\d/i.test(l); if (scene) { on = false; begun = true; } else if (mark) on = begun; if (on && begun) out.push(l); }
  return begun ? out.join('\n').trim() : '';
}

function Steps({ job }: { job: Job }) {
  const ref = useRef<HTMLOListElement>(null), low = useRef(true); useEffect(() => { const e = ref.current; if (e && low.current) e.scrollTop = e.scrollHeight; }, [job.count]); // follows, unless one scrolled up to read
  return <ol ref={ref} className="asteps" tabIndex={0} aria-label="What the agent is doing" onScroll={e => { const t = e.currentTarget; low.current = t.scrollHeight - t.scrollTop - t.clientHeight < 30; }}>{!job.steps.length && <li>The agent is starting…</li>}{job.steps.map(s => <li key={s.n} data-kind={s.kind} data-helper={s.helper || undefined}>{s.text}{s.helper && <small> (checking agent or helper)</small>}</li>)}</ol>;
}

/** The little of Markdown that the agent writes: headings, lists, bold, code. Everything else stays as it is. */
function Words({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] => s.split(/(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((p, i) => p.startsWith('**') && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') && p.length > 2 ? <code key={i}>{p.slice(1, -1)}</code> : /^\[.+\]\(/.test(p) ? <code key={i}>{/^\[([^\]]+)\]/.exec(p)![1]}</code> : p);
  const out: ReactNode[] = [], lines = text.replace(/\r/g, '').split('\n'); let list: ReactNode[] = [];
  const shut = () => { if (list.length) out.push(<ul key={out.length}>{list}</ul>); list = []; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim(), fence = /^(`{3,}|~{3,})/.exec(l), item = /^(?:[-*+]|(\d+[.)]))\s+(.*)$/.exec(l), head = /^#{1,6}\s+(.*)$/.exec(l);
    if (fence) { shut(); const code: string[] = []; while (++i < lines.length && !lines[i].trim().startsWith(fence[1])) code.push(lines[i]); const t = code.join('\n'); out.push(<div key={out.length} className="posttext"><pre>{t}</pre><Copy text={t} /></div>); }
    else if (item) list.push(<li key={list.length}>{item[1] && item[1] + ' '}{inline(item[2])}</li>); else { shut(); if (head) out.push(<h3 key={out.length}>{inline(head[1])}</h3>); else if (/^([-*_])\1{2,}$/.test(l)) out.push(<hr key={out.length} />); else if (l) out.push(<p key={out.length}>{inline(l)}</p>); }
  }
  shut(); return <div className="words">{out}</div>;
}
