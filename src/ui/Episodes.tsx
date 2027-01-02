// The screen Episodes: every finished episode out of the folder episodes/, to look at, download or post.
import { useEffect, useRef, useState } from 'react';
import { keepPage, Paged } from './Pager';
import { Icon } from './bits';
import { api, Copy, Failed, when } from './Instagram';
import { go } from './route';
import { Telegram } from './Telegram';
import type { Tube } from './YouTube';

/** See finished() in show.mjs. `post`: the name of the same video in data/exports, where the page Post takes it from. */
export interface Film { file: string; number: number | null; title: string | null; english: string; seconds: number; size: number; modified: number; width: number; height: number; post: string | null; posted: { at: string | null; link: string | null } | null; texts?: { file: string; places: { place: string; parts: { name: string; text: string }[] }[] } | null }
const long = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`, url = (f: Film) => '/api/finished/' + encodeURIComponent(f.file), day = (d: string | number) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const nameOf = (f: Film) => f.title ?? f.english, kindOf = (f: Film) => f.number ? `Episode ${f.number}` : 'Other video';

/** This story on the YouTube channel: the public one first, otherwise one that is planned or only for the creator to see. */
const tubeOf = (l: Tube[] | null | undefined, f: Film) => { const mine = l?.filter(v => v.state !== 'failed' && !v.none && (f.number != null ? v.number === f.number : v.file != null && (v.file === f.post || v.file === f.file))) ?? []; return mine.find(v => v.state === 'public') ?? mine.find(v => v.state === 'planned') ?? mine[0]; };

const PER = 12;
export function Episodes({ now, act }: { now?: string; act?: string }) {
  const [list, setList] = useState<Film[] | null>(null), [tubes, setTubes] = useState<Tube[] | null>(), [error, setError] = useState(''), from = useRef<string | null>(null), before = useRef(now);
  if (before.current !== now) { from.current = now ? null : before.current ?? null; before.current = now; }
  const load = () => { setError(''); api<Film[]>('finished').then(setList, e => setError(e.message === 'Not found' ? 'Toonloom was updated and does not know this screen yet. Restart it, then open Episodes again.' : e.message)); };
  useEffect(load, []);
  useEffect(() => { api<{ videos: Tube[] | null }>('youtube').then(y => setTubes(y.videos), () => setTubes(null)); }, []); // by itself, so that the episodes do not wait for YouTube; null: not connected, or no answer
  const film = list?.find(f => f.file === now), at = film ? list!.indexOf(film) : -1, open = (file: string) => go('episodes', file), post = (file: string) => go('instagram', 'post', file);
  useEffect(() => { if (!now && from.current) document.querySelector<HTMLElement>(`.films [data-file="${from.current}"]`)?.focus(); }, [now]); // back to the tile one came from
  const groups: [string, Film[]][] = [['Episodes', list?.filter(f => f.number) ?? []], ['Other videos', list?.filter(f => !f.number) ?? []]];
  useEffect(() => { if (film) for (const [name, l] of groups) keepPage('episodes-' + name, l.indexOf(film), PER); }, [film]); // All episodes then opens at this one
  return <div className="stats">{!film && <h1>Finished episodes</h1>}
    <div>
      {error ? <Failed text={error} again={load} /> : !list ? <p className="none" role="status">Looking for your episodes…</p> : !list.length ? <div className="splain"><h3>No finished episodes yet</h3><p>A finished episode appears here as soon as it lies in the folder <code>episodes</code>.</p></div>
        : film ? <Player key={film.file} film={film} tubes={tubes} back={() => go('episodes')} older={list[at + 1]} newer={list[at - 1]} open={f => open(f.file)} post={post} telegram={act === 'telegram'} />
          : <div className="sall flat">{groups.map(([name, l]) => l.length > 0 && <section key={name}><h3>{name} <small>{l.length}</small></h3><Paged id={'episodes-' + name} name={name} list={l} size={PER}>{part => <ul className="films">{part.map(f => { const places = [f.posted && 'On Instagram', tubeOf(tubes, f)?.state === 'public' && 'On YouTube'].filter(p => p); return <li key={f.file}><button data-file={f.file} onClick={() => open(f.file)} aria-label={`Play ${kindOf(f)}: ${nameOf(f)}, ${long(f.seconds)}${places.map(p => `, ${p}`).join('')}`}>
            <span className="poster"><img src={url(f) + '/poster?' + Math.round(f.modified)} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} /><i>{long(f.seconds)}</i>{places.length > 0 && <span className="up">{places.map(p => <i key={p as string}>{p}</i>)}</span>}</span>
            <small>{f.number ? `Episode ${f.number}` : day(f.modified)}</small><b>{nameOf(f)}</b>{f.title && <small>{f.english}</small>}</button></li>; })}</ul>}</Paged></section>)}</div>}
    </div>
  </div>;
}

function Player({ film: f, tubes, back, older, newer, open, post, telegram }: { film: Film; tubes: Tube[] | null | undefined; back: () => void; older?: Film; newer?: Film; open: (f: Film) => void; post: (file: string) => void; telegram: boolean }) {
  const [broken, setBroken] = useState(false), first = useRef<HTMLButtonElement>(null), tube = tubeOf(tubes, f); useEffect(() => first.current?.focus(), []);
  return <div className="watch" data-shape={f.width > f.height ? 'wide' : 'tall'}>
    <video src={url(f)} poster={url(f) + '/poster?' + Math.round(f.modified)} controls autoPlay playsInline onError={() => setBroken(true)} />
    <div className="about">
      <button ref={first} onClick={back}><Icon n="left" /> All episodes</button>
      <div><small>{kindOf(f)}</small><h3>{nameOf(f)}</h3>{f.title && <p>{f.english}</p>}</div>
      {broken && <p className="missed" role="alert">This video cannot be played. Is the file still in the folder <code>episodes</code>?</p>}
      <dl><div><dt>Length</dt><dd>{long(f.seconds)}</dd></div><div><dt>Finished</dt><dd>{day(f.modified)}</dd></div><div><dt>Size</dt><dd>{(f.size / 1e6).toFixed(0)} MB, {f.width} × {f.height}</dd></div><div><dt>Instagram</dt><dd>{f.posted ? <>Posted{f.posted.at && ` on ${day(f.posted.at)}`}{f.posted.link && <>. <a href={f.posted.link} target="_blank" rel="noreferrer">Open it</a></>}</> : 'Not posted yet'}</dd></div>{tubes !== null && <div><dt>YouTube</dt><dd>{!tubes ? 'Looking…' : !tube ? 'Not posted yet' : tube.state === 'public' ? <>Posted{tube.at && ` on ${day(tube.at)}`}. <a href={tube.link} target="_blank" rel="noreferrer">Open it</a></> : tube.state === 'planned' ? `Planned for ${when(tube.at!)}` : tube.state === 'unlisted' ? 'Uploaded, only people with the link can see it' : 'Uploaded, only you can see it'}</dd></div>}<div><dt>File</dt><dd><code>episodes/{f.file}</code></dd></div></dl>
      <div className="dfoot"><a className="button primary" href={url(f) + '?download'} download><Icon n="save" /> Download</a>{f.post && !f.posted && <button onClick={() => post(f.post!)}>Post on Instagram…</button>}{f.post && <button onClick={() => go('youtube', 'upload', f.post!)}>Upload to YouTube…</button>}{!telegram && <button onClick={() => go('episodes', f.file, 'telegram')}><Icon n="send" /> Send to Telegram…</button>}</div>
      {telegram && <Telegram film={f} close={() => go('episodes', f.file)} />}
      {f.texts ? <Texts t={f.texts} /> : f.texts === null && f.number && <section className="ptexts"><h4>Texts for posting</h4><p className="none">There are none for this episode yet.</p></section>}
      <nav aria-label="Other episodes">{older && <button onClick={() => open(older)}><Icon n="left" /> {nameOf(older)}</button>}{newer && <button onClick={() => open(newer)}>{nameOf(newer)} <Icon n="right" /></button>}</nav>
    </div>
  </div>;
}

/** The descriptions, titles and tags of this episode, each to copy with one click. */
function Texts({ t }: { t: NonNullable<Film['texts']> }) {
  const [at, setAt] = useState(0), p = t.places[at] ?? t.places[0];
  return <section className="ptexts"><h4>Texts for posting</h4>
    <div className="switch" role="group" aria-label="For which place?">{t.places.map((x, i) => <button key={x.place} aria-pressed={x === p} onClick={() => setAt(i)}>{x.place}</button>)}</div>
    {p.parts.map((x, i) => <div key={p.place + i} className="ptext"><header><b>{x.name}</b><Copy text={x.text}>{`Copy ${x.name.toLowerCase()}`}</Copy></header><p>{x.text}</p></div>)}
    <small>From <code>{t.file}</code>. Change a text there, and it changes here too.</small></section>;
}
