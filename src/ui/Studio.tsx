// The AI studio, the first screen of the app: say what the next episode is about, and the Minnu Mittu agent
// makes it in the background. The editor lies behind it and stays as it is (see App.tsx).
import { useEffect, useRef, useState } from 'react';
import { SETS } from '../../shared/catalog.mjs';
import { say } from '../store';
import { Paged } from './Pager';
import { Assets } from './Assets';
import { Icon } from './bits';
import { Art, Flow, Logo, useLook } from './Brand';
import { Calendar } from './Calendar';
import { Characters } from './Characters';
import { Episodes, type Film } from './Episodes';
import { api, Failed, Instagram } from './Instagram';
import { go, go as openRoute, useRoute } from './route';
import { Scripts } from './Scripts';
import { YouTube } from './YouTube';
import { Face, Making, Work, type Board, type Job, type Page, type State } from './Work';

interface Home { films: Film[]; boards: Omit<Board, 'scenes'>[]; kinds: { id: string; name: string; about: string }[] }
export const HEAD: Record<State, string> = { working: 'Working', story: 'Story ready', question: 'Has a question', later: 'Waiting', finished: 'Finished', said: 'Answered', stopped: 'Stopped', failed: 'Broken off', error: 'Service error' };
const CAST = [['minnu', 'Minnu'], ['mittu', 'Mittu'], ['kunju', 'Kunju'], ['chikku', 'Chikku'], ['malu', 'Malu'], ['july', 'July']] as const, long = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const PLACES = Object.values(SETS as Record<string, { kind: string; name: string }>).filter(s => s.kind === '2d').map(s => s.name), THEME: Record<string, string> = { nature: 'lens', play: 'ball', heart: 'heart' };
const MOST = 15000; // letters an idea may have; the server takes 20,000 with everything around it
const mine = (s: State) => s === 'story' || s === 'question' || s === 'error';

export function Studio({ editor }: { editor: (project?: string) => void }) {
  const [at, one, two] = useRoute(), home_ = !['work', 'story', 'making', 'episodes', 'scripts', 'characters', 'assets', 'instagram', 'youtube', 'calendar'].includes(at), episodes = (file?: string) => go('episodes', file);
  const [page, setPage] = useState<Page | null>(null), [home, setHome] = useState<Home | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), asked = useRef(0), main = useRef<HTMLElement>(null);
  const id = at === 'work' ? one : null, old = (m: string) => m === 'Not found' ? 'Toonloom was updated. Restart it once, then the studio works.' : m;
  const read = () => { const n = ++asked.current; return api<Page>('agent' + (id ? '/' + id : '')).then(p => { if (n === asked.current) { setPage(p); setError(''); } }, e => { if (n === asked.current) setError(old(e.message)); }); };
  const readHome = () => api<Home>('studio').then(setHome, e => setError(old(e.message)));
  useEffect(() => { void read(); return () => { asked.current++; }; }, [id]); useEffect(() => { main.current?.scrollTo(0, 0); }, [at, one]);
  const busyJobs = page?.jobs.filter(j => j.state === 'working') ?? [], working = busyJobs[0] ?? null, side = Boolean(page?.side), film = busyJobs.find(j => j.only !== 'story') ?? null, tale = busyJobs.find(j => j.only === 'story') ?? null, pace = working ? 2500 : page?.elsewhere ? 8000 : 15000;
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) void read(); }, pace); return () => clearInterval(t); }, [pace, id]);
  const states = page?.jobs.map(j => j.state).join(); useEffect(() => { void readHome(); }, [home_, states]);
  const tell = async (text: string, to?: string, only?: 'story') => { setBusy(true); try { const p = await api<Page>('agent', 'POST', { text, id: to, only }); asked.current++; setPage(p); go('work', p.job!.id); return true; } catch (e) { say((e as Error).message, true); return false; } finally { setBusy(false); } };
  const stop = async (job: string) => { setBusy(true); try { const p = await api<Page>('agent/stop', 'POST', { id: job }); asked.current++; setPage(p); } catch (e) { say((e as Error).message, true); } setBusy(false); };
  const job = id && page?.job?.id === id ? page.job : null, waiting = page?.jobs.find(j => mine(j.state)) ?? null, other = page?.elsewhere ?? null;
  /** Beside a video only a story can go on, and only one at a time. */
  const turnOf = (j: Job) => { const taken = Boolean(film && film.id !== j.id), aside = taken && side && j.stage === 'story'; return { aside, blocked: aside ? Boolean(tale && tale.id !== j.id) : taken }; };
  const [dark, switchLook] = useLook();
  return <div className="studio" data-look={dark ? 'dark' : 'light'}>
    <aside className="side">
      <div className="logo"><Logo dark={dark} /></div>
      <button className="primary" aria-current={home_ ? 'page' : undefined} onClick={() => { go(); setTimeout(() => document.getElementById('idea')?.focus()); }}><Art n="clapper" s={24} /><span>New episode</span></button>
      <nav aria-label="Studio"><button className="quiet" aria-label="Episodes" title="Watch the finished episodes" aria-current={at === 'episodes' ? 'page' : undefined} onClick={() => episodes()}><Art n="clapper" s={26} /><span>Episodes</span>{home && <small className="count">{home.films.filter(f => f.number).length}</small>}</button><button className="quiet" aria-label="Scripts" title="Read every story of the show, and add your own" aria-current={at === 'scripts' || at === 'story' ? 'page' : undefined} onClick={() => go('scripts')}><Art n="script" s={26} /><span>Scripts</span></button><button className="quiet" aria-label="Characters" title="Who is in the show, and new characters with pictures and motion references" aria-current={at === 'characters' ? 'page' : undefined} onClick={() => go('characters')}><Face who="minnu" /><span>Characters</span></button><button className="quiet" aria-label="Backgrounds and assets" title="Every background, and the pictures of things for the cartoons" aria-current={at === 'assets' ? 'page' : undefined} onClick={() => go('assets')}><Art n="picture" s={26} /><span>Assets</span></button><button className="quiet" aria-label="Instagram" title="Plan, assess, post, and see how the show is doing" aria-current={at === 'instagram' ? 'page' : undefined} onClick={() => go('instagram')}><Art n="camera" s={26} /><span>Instagram</span></button><button className="quiet" aria-label="YouTube" title="Upload a video to the channel, now or at a planned time" aria-current={at === 'youtube' ? 'page' : undefined} onClick={() => go('youtube')}><Art n="tube" s={26} /><span>YouTube</span></button><button className="quiet" aria-label="Calendar" title="What goes out on which day, on Instagram and YouTube" aria-current={at === 'calendar' ? 'page' : undefined} onClick={() => go('calendar')}><Art n="calendar" s={26} /><span>Calendar</span></button></nav>
      {(other || Boolean(page?.jobs.length)) && <section className="works"><h2>In the studio</h2><ul>
        {other && <li><button className="quiet" aria-current={at === 'making' ? 'page' : undefined} onClick={() => go('making')}><i className="lamp" data-state="working" /><span><b>{other.progress.name ?? other.name}</b><small>Made in Claude Code</small></span></button></li>}
        {[...page?.jobs ?? []].sort((a, b) => Number(b.state === 'working') - Number(a.state === 'working')).map(j => <li key={j.id}><button className="quiet" aria-current={id === j.id ? 'page' : undefined} onClick={() => go('work', j.id)}><i className="lamp" data-state={j.state} /><span><b>{j.title}</b><small>{j.state === 'working' && j.only === 'story' ? 'Writing the story' : HEAD[j.state]}</small></span></button></li>)}</ul></section>}
      <span className="space" />
      <button className="quiet lookswitch" role="switch" aria-checked={dark} aria-label="Dark mode" title={dark ? 'Back to the light look' : 'Dark look, easier on the eyes in the evening'} onClick={switchLook}><Icon n="moon" s={20} /><span>Dark mode</span><i className="knob" /></button>
      <button className="toeditor" aria-label="Open the editor" title="The editor with its timeline, characters and camera" onClick={() => editor()}><span>Open the editor</span><Art n="pencil" s={22} /></button>
    </aside>
    <main ref={main} className="stagefloor">
      {error && !['episodes', 'characters', 'assets', 'instagram', 'youtube', 'calendar'].includes(at) && (page || home) && <p className="missed" role="alert">{error}</p>}
      {at === 'episodes' ? <Episodes now={one} act={two} /> : at === 'scripts' ? home ? <Scripts id={one} films={home.films} boards={home.boards} jobs={page?.jobs ?? []} fresh={() => void readHome()} /> : error ? <Failed text={error} again={() => void readHome()} /> : <p className="none" role="status">Opening the scripts…</p> : at === 'characters' ? <Characters id={one} /> : at === 'assets' ? <Assets group={one} id={two} /> : at === 'instagram' ? <Instagram page={one} about={two} /> : at === 'youtube' ? <YouTube key={two} page={one} about={two} /> : at === 'calendar' ? <Calendar day={one} /> : home_ ? !page || !home ? error ? <Failed text={error} again={() => { setError(''); void read(); void readHome(); }} /> : <p className="none" role="status">Opening the studio…</p>
        : <div className="start">
          <Flow now={1} />
          {waiting && <button className="callout" data-state={waiting.state} onClick={() => go('work', waiting.id)}><i className="lamp" data-state={waiting.state} /><span><b>{waiting.state === 'error' ? `Service error: ${waiting.trouble ?? 'a service failed'}` : waiting.state === 'story' ? 'A story is ready for you' : 'The agent has a question for you'}</b>{waiting.title}</span><Icon n="right" /></button>}
          <Composer kinds={home.kinds} ready={page.ready} busy={busy} working={side ? tale : working} film={side && !tale ? film : null} open={j => go('work', j)} go={t => tell(t, undefined, 'story')} />
          {home.boards.length > 0 && <section><h2>Stories waiting for a video <Art n="popcorn" s={26} /></h2><Paged id="home-stories" name="Stories waiting for a video" list={home.boards} size={6}>{part => <ul className="tales">{part.map(b => <Tale key={b.id} b={b} />)}</ul>}</Paged></section>}
          {home.films.length > 0 && <section><div className="shead"><h2>Finished episodes</h2><span className="space" /><button className="link" aria-label="See all finished videos" onClick={() => episodes()}>See all <Icon n="right" /></button></div><Strip films={home.films.slice(0, 10)} open={episodes} /></section>}
        </div>
        : at === 'story' ? <Ready key={one} id={one} busy={busy} working={Boolean(film)} ready={page?.ready ?? false} other={Boolean(other)} make={b => void tell(`Make the video of the storyboard ${b.file}.`)} />
          : at === 'making' ? other ? <Making title={other.progress.name ?? other.name} p={other.progress} at={other.at} episodes={episodes} /> : <p className="none">Nothing is being made in Claude Code just now.</p>
            : job ? <Work key={job.id} job={job} busy={busy} {...turnOf(job)} other={other?.progress.name ?? null} tell={t => tell(t, job.id, turnOf(job).aside ? 'story' : undefined)} stop={() => void stop(job.id)} editor={editor} episodes={episodes} /> : error ? <Failed text={error} again={() => void read()} /> : <p className="none" role="status">Opening…</p>}
    </main>
  </div>;
}

/** A story without a video. The button opens the story first: the voices cost credits, so nothing is made before the creator has read it. */
function Tale({ b }: { b: Omit<Board, 'scenes'> }) {
  const cast = b.cast.filter(c => c !== 'narrator').slice(0, 4);
  return <li className="tale"><span className="castpic" data-n={cast.length} role="img" aria-label={`With ${cast.map(c => c[0].toUpperCase() + c.slice(1)).join(', ')}`}>{cast.map(c => <Face key={c} who={c} />)}</span><div><header><h3>{b.title}</h3><span className="tag">Pending</span></header><p>{b.learn || b.story}</p><button onClick={() => go('story', b.id)}><Art n="clapper" /> Read and make video</button></div></li>;
}
/** The newest episodes as a strip of film. The arrows are there only when there is more on that side. */
function Strip({ films, open }: { films: Film[]; open: (file: string) => void }) {
  const row = useRef<HTMLUListElement>(null), [more, setMore] = useState({ left: false, right: false }), look = () => { const e = row.current; if (e) setMore({ left: e.scrollLeft > 4, right: e.scrollLeft + e.clientWidth < e.scrollWidth - 4 }); };
  useEffect(() => { look(); const o = new ResizeObserver(look); o.observe(row.current!); return () => o.disconnect(); }, [films.length]);
  const turn = (to: number) => row.current!.scrollBy({ left: to * row.current!.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return <div className="strip4"><ul ref={row} className="reelrow" onScroll={look}>{films.map(f => <li key={f.file}><button onClick={() => open(f.file)} aria-label={`Play ${f.number ? `Episode ${f.number}: ` : ''}${f.title ?? f.english}, ${long(f.seconds)}`}><span className="cell"><span className="poster"><img src={`/api/finished/${encodeURIComponent(f.file)}/poster?${Math.round(f.modified)}`} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} /><u><Icon n="play" s={17} /></u><i>{long(f.seconds)}</i></span></span><small>{f.number ? `Episode ${f.number}` : 'Other video'}</small><b>{f.title ?? f.english}</b></button></li>)}</ul>
    {more.left && <button className="arrow" data-side="left" aria-label="Newer episodes" onClick={() => turn(-1)}><Icon n="left" s={20} /></button>}{more.right && <button className="arrow" data-side="right" aria-label="Older episodes" onClick={() => turn(1)}><Icon n="right" s={20} /></button>}</div>;
}

const TIP = 'toonloom.tip.story', kept = () => { try { return localStorage.getItem(TIP) === 'off'; } catch { return false; } };
function Composer({ kinds, ready, busy, working, film, open, go }: { kinds: Home['kinds']; ready: boolean; busy: boolean; working: { id: string; title: string } | null; film: { id: string; title: string } | null; open: (job: string) => void; go: (text: string) => Promise<boolean> }) {
  const pick = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), [note, setNote] = useState<{ bad: boolean; text: string } | null>(null), [reading, setReading] = useState(false);
  const [idea, setIdea] = useState(''), [who, setWho] = useState<string[]>([]), [kind, setKind] = useState<string | null>(null), off = busy || !ready || Boolean(working), k = kinds.find(x => x.id === kind);
  const box = useRef<HTMLTextAreaElement>(null), [more, setMore] = useState(false), [place, setPlace] = useState(''), [learn, setLearn] = useState(''), [tip, setTip] = useState(() => !kept()), set = [place, learn.trim()].filter(Boolean).length;
  const extra = [who.length ? `In it: ${CAST.filter(([c]) => who.includes(c)).map(([, n]) => n).join(', ')}.` : '', k ? `What it is about: ${k.name} (${k.about}).` : '', place ? `Where it happens: ${place}, a place that is in the app.` : '', learn.trim() ? `What children should learn from it: ${learn.trim()}` : ''].filter(Boolean);
  const send = (text: string) => void go([text, ...extra].join('\n'));
  /** A storyboard opens as story cards. Any other text becomes the idea, and the agent writes the storyboard from it. */
  const take = async (f?: File) => {
    if (!f || reading) return; setNote(null); setReading(true);
    try {
      if (!/\.(md|markdown|txt)$/i.test(f.name)) throw new Error('Only .md and .txt files can be read. In Word, use Save As and choose Plain Text (UTF-8).'); if (f.size > 1e6) throw new Error('This file is too large to be a story.');
      const text = (await f.text()).replace(/^\uFEFF/, ''); if (!text.trim()) throw new Error('This file is empty.'); if (/[\ufffd\0]/.test(text)) throw new Error('The letters in this file cannot be read. Save it as UTF-8 and try again.');
      if (/^#{2,4} .*?scene\s*\d+/im.test(text)) { const r = await api<{ id: string; known: boolean }>('studio', 'POST', { name: f.name, text }); say(r.known ? 'This storyboard was here already.' : 'Your storyboard is here.'); openRoute('story', r.id); return; }
      if (text.trim().length > MOST) throw new Error(`This file has no scene headings like “## Scene 1”, and as an idea it is too long (${MOST.toLocaleString('en-US')} letters at most).`);
      if (idea.trim() && idea.trim() !== text.trim()) throw new Error('This file has no scene headings like “## Scene 1”. To use it as the idea, empty the box first.');
      setIdea(text.trim()); setNote({ bad: false, text: 'This file has no scene headings, so it is used as the idea. Press Write the story: the agent makes the scenes from it and shows them to you.' });
    } catch (e) { setNote({ bad: true, text: (e as Error).message }); } finally { setReading(false); }
  };
  return <form className="composer" onSubmit={e => { e.preventDefault(); if (off) return; if (!idea.trim()) { setNote({ bad: false, text: 'Write your idea first. One sentence is enough. Or press Surprise me.' }); box.current!.focus(); return; } send(`Make a new episode. Begin with a new story from this idea: ${idea.trim()}`); }}>
    <div className="ask3"><h1>What happens in the next episode?</h1><Art n="sparkles" s={44} /></div>
    <div className="ideabox" data-over={over || undefined} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
      <label className="sr" htmlFor="idea">Your idea</label><div className="lines"><textarea ref={box} id="idea" rows={2} maxLength={MOST} value={idea} onChange={e => { setIdea(e.target.value); if (note && !note.bad) setNote(null); }} placeholder="Mittu finds a shiny shell and hears the sea in it… English or Malayalam" onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form!.requestSubmit(); }} /></div><small className="letters">{idea.length.toLocaleString('en-US')} / {MOST.toLocaleString('en-US')}</small>
      <div className="picks"><h2 id="whoin">Who is in this story?</h2><div role="group" aria-labelledby="whoin">{CAST.map(([c, n]) => <button type="button" key={c} className="actor" data-first={c === 'malu' || undefined} title={c === 'malu' || c === 'july' ? 'Not a main character: joins when the story needs a grown-up' : undefined} aria-pressed={who.includes(c)} onClick={() => setWho(w => w.includes(c) ? w.filter(x => x !== c) : [...w, c])}><Face who={c} /><span>{n}</span></button>)}</div>
        <div role="group" aria-label="What it is about">{kinds.map(x => <button type="button" key={x.id} className="theme" data-kind={x.id} title={x.about} aria-pressed={kind === x.id} onClick={() => setKind(kind === x.id ? null : x.id)}><Art n={THEME[x.id] ?? 'sparkles'} s={18} />{x.name}</button>)}<button type="button" className="theme" data-kind="more" aria-expanded={more} aria-controls="storyset" onClick={() => setMore(!more)}><Icon n="details" />Story settings{set > 0 && ` (${set})`}<Icon n="down" s={14} /></button></div>
        {more && <div id="storyset" className="storyset"><label><span>Where does it happen?</span><select value={place} onChange={e => setPlace(e.target.value)}><option value="">Wherever it fits</option>{PLACES.map(p => <option key={p}>{p}</option>)}</select></label><label><span>What should children learn?</span><input type="text" maxLength={200} value={learn} onChange={e => setLearn(e.target.value)} placeholder="Waiting for your turn" /></label></div>}</div>
      {note && <p className={note.bad ? 'error' : 'hint'} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
      <div className="send"><button type="button" disabled={reading} title="A story or storyboard of your own, as an .md or .txt file. You can also drop it here" onClick={() => pick.current!.click()}><Icon n="upload" /> Upload storyboard</button><input ref={pick} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden aria-label="Storyboard file" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void take(f); }} /><button type="button" className="sunny" disabled={off} title="The agent thinks of the idea itself. Your friends and settings above still count" onClick={() => send('Make a new episode. Begin with a new story; think of the idea yourself.')}><Art n="dice" /> Surprise me</button><button className="primary" disabled={off}><Art n="rocket" /> Write the story</button></div>
    </div>
    {tip && <p className="tipline"><Art n="bulb" /><span>You see the whole story first. The video is made only after your yes!</span><button type="button" className="icon" aria-label="Hide this tip" title="Hide this tip" onClick={() => { setTip(false); try { localStorage.setItem(TIP, 'off'); } catch { /* it comes back next time */ } }}><Icon n="close" s={14} /></button></p>}
    {working ? <p className="missed">The agent is busy with “{working.title}”. It writes one story at a time. <button type="button" className="link" onClick={() => open(working.id)}>Watch it work</button></p> : film && ready ? <p className="none">The video of “{film.title}” is being made. You can have a new story written meanwhile. <button type="button" className="link" onClick={() => open(film.id)}>Watch the video</button></p> : !ready && <p className="missed">Claude Code was not found on this computer. Install it and sign in once, then open Toonloom again.</p>}
  </form>;
}

/** A storyboard that already exists: read it, then let the video be made. */
function Ready({ id, make, busy, working, ready, other }: { id: string; make: (b: Board) => void; busy: boolean; working: boolean; ready: boolean; other: boolean }) {
  const [b, setB] = useState<Board | null>(null), [error, setError] = useState(''), load = () => { setError(''); api<Board>('studio/' + encodeURIComponent(id)).then(setB, e => setError(e.message)); }; useEffect(load, []);
  if (!b) return error ? <Failed text={error} again={load} /> : <p className="none" role="status">Opening the story…</p>;
  const guests = b.cast.filter(c => c !== 'narrator' && !CAST.some(([k]) => k === c)).map(c => c[0].toUpperCase() + c.slice(1));
  return <div className="work"><Flow now={2} /><header className="whead"><div><button type="button" className="link" onClick={() => openRoute('scripts')}><Icon n="left" s={14} /> All scripts</button><h1>{b.title}</h1><p>{b.story || b.learn}</p></div></header><div className="split"><Scenes board={b} />
    <aside className="decide"><h2>Make this video?</h2><p>The agent records the voices, builds the scenes, has the video checked, and writes the texts for posting.</p><dl><div><dt>Voices</dt><dd>{b.lines} lines, about {(Math.round(b.lines * 1.25) * 100).toLocaleString('en-US')} ElevenLabs credits</dd></div>{b.learn && <div><dt>Children learn</dt><dd>{b.learn}</dd></div>}</dl>
      {b.made && <p className="missed">There is a finished video of Episode {b.number} already. This makes a new one.</p>}
      {!b.lines && <p className="missed">No spoken lines were found in this file. A line should look like **Minnu:** “ഹായ്!”</p>}
      {guests.length > 0 && <p className="missed">{guests.join(', ')} {guests.length > 1 ? 'also speak' : 'also speaks'} here, but {guests.length > 1 ? 'are' : 'is'} not one of the usual characters. The agent asks you before it makes anything with {guests.length > 1 ? 'them' : 'this character'}.</p>}
      {other && <p className="missed">Another episode is being made in Claude Code. The agent will wait until that one is done.</p>}
      <button className="primary" disabled={busy || working || !ready} onClick={() => make(b)}><Icon n="video" /> Make the video</button>{working && <small>The agent is busy with another episode just now.</small>}</aside></div></div>;
}

/** The story as it will be told: one card a scene, every line word for word. */
export function Scenes({ board }: { board: Board }) {
  const t = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return <ol className="scenes">{board.scenes.map(s => <li key={s.n}><header><i>{s.n}</i><h3>{s.title}</h3>{s.from != null && s.to != null && <small>{t(s.from)} to {t(s.to)}</small>}</header>{s.visual && <p>{s.visual}</p>}<ul>{s.lines.map((l, i) => <li key={i}><Face who={l.who.toLowerCase()} /><span><small>{l.who}</small><q>{l.text}</q></span></li>)}</ul></li>)}</ol>;
}

/** Says once, wherever one is in the app, that the agent stopped and wants something. */
export function useAgent(quiet: boolean) {
  const [state, setState] = useState<State | null>(null), before = useRef(new Map<string, string>()), still = useRef(quiet); still.current = quiet;
  useEffect(() => {
    let on = true, t = 0; const look = async () => {
      const r = await fetch('/api/agent/brief').catch(() => null); if (!on || r?.status === 404) return; // 404: an older Toonloom is still running
      const b: { id: string | null; state: State | null; turn: number; jobs?: { id: string; state: State; turn: number }[] } | null = r?.ok ? await r.json().catch(() => null) : null; if (!on) return;
      if (b) { for (const j of b.jobs ?? (b.id && b.state ? [{ id: b.id, state: b.state, turn: b.turn }] : [])) { if (before.current.get(j.id) === `${j.turn} working` && j.state !== 'working' && !still.current) say(`Minnu Mittu agent: ${HEAD[j.state].toLowerCase()}. Open the AI studio to see it.`, j.state === 'failed' || j.state === 'error'); before.current.set(j.id, `${j.turn} ${j.state}`); } setState(b.state); }
      t = window.setTimeout(look, 8000);
    }; void look(); return () => { on = false; clearTimeout(t); };
  }, []);
  return state;
}
