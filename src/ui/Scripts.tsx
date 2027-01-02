// The screen Scripts: every story of the show from the folder storyboard/, to read word for word.
// One without a video opens on the page where the video can be made (#/story); the others open here.
import { useEffect, useRef, useState } from 'react';
import { say } from '../store';
import { Paged } from './Pager';
import { Icon } from './bits';
import { type Film } from './Episodes';
import { api, Failed } from './Instagram';
import { go } from './route';
import { NewScript } from './NewScript';
import { Scenes } from './Studio';
import { Face, type Board } from './Work';

interface Entry { id: string; title: string; number: number | null; state: 'draft' | 'waiting' | 'made' }
type Short = Omit<Board, 'scenes'>;
interface Props { id?: string; films: Film[]; boards: Short[]; jobs: { id: string; title: string }[]; fresh: () => void }
const filmOf = (films: Film[], n: number | null) => n == null ? undefined : films.find(f => f.number === n), open = (e: { id: string; state: Entry['state'] }) => go(e.state === 'waiting' ? 'story' : 'scripts', e.id);
const GROUPS: [Entry['state'], string, string][] = [['waiting', 'Waiting for a video', 'Read one, and let the video be made when you like it.'], ['draft', 'Drafts', 'Stories by the agent that have no yes from you.'], ['made', 'Scripts with a video', '']];

export function Scripts(p: Props) { return p.id === 'new' ? <NewScript fresh={p.fresh} /> : p.id ? <Reader key={p.id} {...p} id={p.id} /> : <All {...p} />; }

function All({ films, boards, fresh }: Props) {
  const [list, setList] = useState<Entry[] | null>(null), [error, setError] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null);
  const load = () => { setError(''); api<Entry[]>('stories').then(setList, e => setError(e.message)); }; useEffect(load, []);
  const take = async (files: File[]) => {
    setBad(''); setBusy(true); const no: string[] = [], got: { id: string; known: boolean }[] = [];
    for (const f of files) try {
      if (!/\.(md|markdown|txt)$/i.test(f.name)) throw new Error('only .md and .txt files can be read. In Word, use Save As and choose Plain Text (UTF-8)'); if (f.size > 1e6) throw new Error('this file is too large to be a story');
      got.push(await api('studio', 'POST', { name: f.name, text: await f.text() }));
    } catch (e) { no.push(`${f.name}: ${(e as Error).message}`); }
    setBusy(false); if (no.length) setBad(no.join('. ') + '.'); const added = got.filter(g => !g.known).length; if (got.length) say(!added ? got.length > 1 ? 'These scripts were here already.' : 'This script was here already.' : added > 1 ? `${added} scripts are added.` : 'The script is added.');
    if (added) { load(); fresh(); }
  };
  const card = (e: Entry) => {
    const f = filmOf(films, e.number), b = boards.find(x => x.id === e.id), cast = b?.cast.filter(c => c !== 'narrator').slice(0, 4);
    return <li key={e.id}><button onClick={() => open(e)}>{f ? <img className="stub" src={`/api/finished/${encodeURIComponent(f.file)}/poster?${Math.round(f.modified)}`} alt="" loading="lazy" /> : cast?.length ? <span className="castpic stub" data-n={cast.length} aria-hidden="true">{cast.map(c => <Face key={c} who={c} />)}</span> : <i className="stub"><Icon n="write" /></i>}
      <span><small>{e.number ? `Episode ${e.number}` : e.state === 'made' ? 'YouTube special' : e.state === 'draft' ? 'Draft' : 'No video yet'}</small><b>{e.title}</b>{(f?.english || b?.learn) && <small>{f?.english ?? b!.learn}</small>}</span></button></li>;
  };
  return <div className="start"><header className="whead"><div><h1>Scripts</h1><p>Every story of the show, scene by scene and word for word.</p></div><div className="two2"><button className="primary" title="Write a story scene by scene" onClick={() => go('scripts', 'new')}><Icon n="write" /> New script</button><button disabled={busy} title="One or more storyboards as .md or .txt files" onClick={() => pick.current!.click()}><Icon n="upload" /> {busy ? 'Adding…' : 'Add scripts'}</button><input ref={pick} type="file" multiple hidden accept=".md,.markdown,.txt,text/markdown,text/plain" aria-label="Script files" onChange={e => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) void take(l); }} /></div></header>
    {bad && <p className="error" role="alert">{bad}</p>}
    {error ? <Failed text={error} again={load} /> : !list ? <p className="none" role="status">Opening the scripts…</p> : !list.length ? <p className="none">There are no scripts yet. Add one, or let the agent write a story.</p>
      : GROUPS.map(([k, name, about]) => { const l = list.filter(e => e.state === k); return l.length > 0 && <section key={k}><h2>{name} <small>{l.length}</small></h2>{about && <p className="hint">{about}</p>}<Paged id={'scripts-' + k} name={name} list={l} size={12}>{part => <ul className="folk scripts">{part.map(card)}</ul>}</Paged></section>; })}
  </div>;
}

function Reader({ id, films, jobs }: Props & { id: string }) {
  const [b, setB] = useState<Board | null>(null), [error, setError] = useState(''), load = () => { setError(''); api<Board>('studio/' + encodeURIComponent(id)).then(setB, e => setError(e.message)); }; useEffect(load, []);
  const back = <button type="button" className="link" onClick={() => go('scripts')}><Icon n="left" s={14} /> All scripts</button>;
  if (!b) return error ? <div className="start">{back}<Failed text={error} again={load} /></div> : <p className="none" role="status">Opening the script…</p>;
  const film = filmOf(films, b.number), job = b.draft ? jobs.find(j => j.title === b.title) : undefined;
  return <div className="work"><header className="whead"><div>{back}<h1>{b.title}</h1><p>{b.story || b.learn}</p></div></header><div className="split">{b.scenes.length ? <Scenes board={b} /> : <p className="missed">No scenes could be read from this file. If Toonloom was updated just now, restart it once and open the script again.</p>}
    <aside className="decide"><h2>{b.number ? `Episode ${b.number}` : b.draft ? 'Draft' : 'Script'}</h2>{b.draft && <p>You have not said yes to this story yet, so no video is made of it.</p>}
      <dl><div><dt>Length of the script</dt><dd>{b.scenes.length} scenes, {b.lines} spoken lines</dd></div>{b.learn && <div><dt>Children learn</dt><dd>{b.learn}</dd></div>}{b.home && <div><dt>To try at home</dt><dd>{b.home}</dd></div>}<div><dt>File</dt><dd className="path">{b.file}</dd></div></dl>
      {film && <button className="primary" onClick={() => go('episodes', film.file)}><Icon n="play" /> Watch the video</button>}{job && <button className="primary" onClick={() => go('work', job.id)}>Go to this story <Icon n="right" /></button>}{!film && !b.draft && !b.made && b.number == null && /special/i.test(b.file) && <p className="hint">This film is on YouTube only, not among the finished episodes.</p>}</aside></div></div>;
}
