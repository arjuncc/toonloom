// The screen Backgrounds and assets: the places of the cartoons, the creator's background pictures, the sheets
// with things, and every thing that is drawn in the app already. One can look and search; nothing is changed here.
import { useEffect, useRef, useState } from 'react';
import { SETS, THINGS } from '../../shared/catalog.mjs';
import { keepPage, Paged } from './Pager';
import { Icon } from './bits';
import { placePic, thingPic } from './editing';
import { api, Failed } from './Instagram';
import { go } from './route';
import type { SetKey, ThingKey } from '../engine/types';

interface Answer { places: string[]; backgrounds: string[]; sheets: { file: string; title: string | null; things: string[] }[] }
type Group = 'places' | 'backgrounds' | 'sheets';
/** `file`: null for a place that is drawn by the app and has no big picture. */
interface Pic { group: Group; id: string; name: string; about: string; file: string | null; things: string[]; path: string | null }

const FOLDER: Record<Group, string> = { places: 'public/art', backgrounds: 'ref-img/backgrounds', sheets: 'ref-img/asset-imges' };
const MADE: Record<string, SetKey> = { bridge: 'river', mangotree: 'mango', river: 'shore', underwater: 'underwater' }, ART: Partial<Record<SetKey, string>> = { mango: 'mango-garden.jpg' }, NAMED: Record<string, string> = { mangotree: 'Mango tree' };
const bare = (file: string) => file.replace(/\.\w+$/, ''), plain = (file: string) => { const s = bare(file).replace(/[_-]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const src = (p: Pic, size: 'small' | 'large' | 'file') => p.file ? `/api/pictures/${p.group}/${size}/${encodeURIComponent(p.file)}` : placePic(p.id as SetKey);
const GROUPS: [Group, string, string][] = [['places', 'Backgrounds in the app', 'The places where the cartoons happen.'], ['backgrounds', 'Your background pictures', 'The pictures you gave, from which places were made.'], ['sheets', 'Your asset sheets', 'New things are drawn after these. Open one to see everything on it.']];

function all(a: Answer): Pic[] {
  const pic = (group: Group, id: string, name: string, about: string, file: string | null, things: string[] = []): Pic => ({ group, id, name, about, file, things, path: file && `${FOLDER[group]}/${file}` });
  return [
    ...(Object.entries(SETS) as [SetKey, { kind: string; name: string; about: string }][]).filter(([, s]) => s.kind === '2d').map(([k, s]) => { const f = ART[k] ?? k + '.jpg'; return pic('places', k, s.name, s.about.charAt(0).toUpperCase() + s.about.slice(1), a.places.includes(f) ? f : null); }),
    ...a.backgrounds.map(f => { const k = MADE[bare(f)]; return pic('backgrounds', f, NAMED[bare(f)] ?? plain(f), k ? `Made into the place ${SETS[k].name}` : 'No place is made from it yet', f); }),
    ...a.sheets.map(s => pic('sheets', s.file, s.title ?? plain(s.file), s.things.length ? `${s.things.length} things` : 'Nobody has written down yet what is on it', s.file, s.things)),
  ];
}
const DRAWN = (Object.entries(THINGS) as [ThingKey, { name: string }][]).map(([id, t]) => ({ id, name: t.name }));

const PER = 12;
export function Assets({ group, id }: { group?: string; id?: string }) {
  const [a, setA] = useState<Answer | null>(null), [error, setError] = useState(''), [q, setQ] = useState(''), from = useRef<string | null>(null);
  const load = () => { setError(''); api<Answer>('pictures').then(setA, e => setError(e.message === 'Not found' ? 'Toonloom was updated and does not know this screen yet. Restart it, then open it again.' : e.message)); }; useEffect(load, []);
  useEffect(() => { if (id) { from.current = `${group}/${id}`; return; } if (!from.current) return; const k = from.current, t = setTimeout(() => document.querySelector<HTMLElement>(`.pics [data-id="${CSS.escape(k)}"]`)?.focus()); return () => clearTimeout(t); }, [id]); // back to the picture one came from
  const w = q.trim().toLowerCase(), has = (s: string) => s.toLowerCase().includes(w), fits = (p: Pic) => !w || has(p.name) || has(p.about) || p.things.some(has);
  useEffect(() => { if (a && id && group) keepPage(`assets-${group}-${w}`, all(a).filter(p => p.group === group && fits(p)).findIndex(p => p.id === id), PER); }, [a, group, id]);
  const pics = a ? all(a) : [], here = pics.filter(p => p.group === group), at = id ? here.findIndex(p => p.id === id) : -1;
  if (at >= 0) return <One key={id} p={here[at]} before={here[at - 1]} after={here[at + 1]} q={q.trim()} />;
  const things = DRAWN.filter(t => !w || has(t.name)), shown = pics.filter(fits), none = w && !shown.length && !things.length;
  return <div className="start"><header className="whead"><div><h1>Backgrounds and assets</h1><p>Every place, picture and thing there is for the cartoons.</p></div><label className="seek"><Icon n="search" /><input type="search" value={q} placeholder="Search, for example kite" aria-label="Search backgrounds and assets" onChange={e => setQ(e.target.value)} /></label></header>
    {id && a && <p className="missed" role="alert">This picture is not there any more.</p>}
    {error ? <Failed text={error} again={load} /> : !a ? <p className="none" role="status">Opening the pictures…</p> : <>
      {none && <p className="none" role="status">Nothing here is called “{q.trim()}”.</p>}
      {GROUPS.map(([k, name, about]) => { const l = shown.filter(p => p.group === k); return l.length > 0 && <section key={k}><h2>{name} <small>{l.length}</small></h2><p className="hint">{about}</p><Paged id={`assets-${k}-${w}`} name={name} list={l} size={PER}>{part => <ul className="pics">{part.map(p => { const hit = w ? p.things.filter(has) : []; return <li key={p.id}><a data-id={`${k}/${p.id}`} href={`#/assets/${k}/${encodeURIComponent(p.id)}`}><img src={src(p, 'small')} alt="" loading="lazy" /><b>{p.name}</b><small>{hit.length ? hit.join(', ') : p.about}</small></a></li>; })}</ul>}</Paged></section>; })}
      {things.length > 0 && <section><h2>Things in the app <small>{things.length}</small></h2><p className="hint">Already drawn, and ready for a scene. In the editor they are under Things.</p><Paged id={'assets-things-' + w} name="Things in the app" list={things} size={18}>{part => <ul className="pics little">{part.map(t => <li key={t.id}><Thing {...t} /></li>)}</ul>}</Paged></section>}
    </>}
  </div>;
}
/** Some new things have no button picture yet. */
function Thing({ id, name }: { id: ThingKey; name: string }) { const [no, setNo] = useState(false); return <div>{no ? <i className="nopic">No picture yet</i> : <img src={thingPic(id)} alt="" loading="lazy" onError={() => setNo(true)} />}<b>{name}</b></div>; }

function One({ p, before, after, q }: { p: Pic; before?: Pic; after?: Pic; q: string }) {
  const title = useRef<HTMLHeadingElement>(null), open = (x?: Pic) => x && go('assets', x.group, x.id), hit = (t: string) => Boolean(q) && t.toLowerCase().includes(q.toLowerCase()); useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return <div className="onepic" onKeyDown={e => { if (e.key === 'ArrowLeft') open(before); if (e.key === 'ArrowRight') open(after); }}>
    <header className="whead"><div><button type="button" className="link" onClick={() => go('assets')}><Icon n="left" s={14} /> All backgrounds and assets</button><h1 ref={title} tabIndex={-1}>{p.name}</h1><p>{p.about}</p></div><div className="turn"><button type="button" disabled={!before} onClick={() => open(before)}><Icon n="left" /> Previous</button><button type="button" disabled={!after} onClick={() => open(after)}>Next <Icon n="right" /></button></div></header>
    <img className="big" src={src(p, 'large')} alt={p.name} />
    {p.things.length > 0 && <section><h2>On this sheet <small>{p.things.length}</small></h2><ul className="onsheet">{p.things.map((t, i) => <li key={i} data-hit={hit(t) || undefined}>{t}</li>)}</ul></section>}
    <footer>{p.file && <a className="button" href={src(p, 'file')} target="_blank" rel="noreferrer">Open in full size</a>}<small>{p.path ? <>File: <code>{p.path}</code></> : 'The app draws this place itself, so there is no big picture of it.'}</small></footer>
  </div>;
}
