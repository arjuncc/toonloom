import { SUN } from '../engine/light';
import { useState } from 'react';
import { ACTIONS, canDo, CHARACTERS, KINDS, SETS, THINGS } from '../../shared/catalog.mjs';
import { shown } from '../engine/evaluate';
import type { ActionKey, SetKey, ThingKey } from '../engine/types';
import { addAction, addActor, addThing, castOf, edit, findActor, findClip, findScene, here, kindOf, set, setsOf, useStore } from '../store';
import { Icon } from './bits';

const A = Object.entries(ACTIONS) as [ActionKey, any][], GROUPS = ['Move', 'Pose', 'Perform', 'Feel'];
export function Library({ write }: { write: () => void }) {
  return <aside className="library" aria-label="Build">
    <button className="write" onClick={write}><Icon n="write" s={18} /><span><b>Write a scene</b><small>Type or paste it, in English or Malayalam</small></span></button>
    <Build />
  </aside>;
}
/** Settings that belong to whichever scene the playhead is in. */
function Build() {
  const sceneId = useStore(() => here().scene.id), project = useStore(s => s.project), sel = useStore(s => s.sel), scene = shown(findScene(project, sceneId)!);
  const active = (sel?.kind === 'actor' ? findActor(project, sel.id)?.actor.char : sel?.kind === 'clip' ? findClip(project, sel.id)?.actor.char : undefined) ?? scene.actors[0]?.char;
  const doer = scene.actors.some(a => a.char === active) ? active : scene.actors[0]?.char;
  const flat = CHARACTERS[doer ?? KINDS[kindOf(project)].lead as 'kathu'].kind === '2d';
  const place = (k: SetKey) => k !== scene.set && edit(p => { const s = findScene(p, sceneId)!, b = (SETS as any)[k].bounds, fit = (q: { x: number; z: number }) => ({ x: Math.min(b.x[1], Math.max(b.x[0], q.x)), z: Math.min(b.z[1], Math.max(k === 'treehouse' ? 1 : b.z[0], q.z)) }); s.set = k; for (const a of s.actors) { a.at = fit(a.at); for (const c of a.clips) if (c.to) c.to = fit(c.to); } for (const q of s.things ?? []) Object.assign(q, fit(q)); for (const q of s.shots) q.custom = undefined; });
  const places = setsOf(project), [look, setLook] = useState(''), q = look.trim().toLowerCase(), name = doer ? (CHARACTERS as any)[doer].name : '';
  const acts = GROUPS.map(g => ({ g, list: A.filter(([k, a]) => a.group === g && (doer ? canDo(k, doer, scene.set) : (!a.kind || flat) && !a.only && !a.set) && (!q || a.name.toLowerCase().includes(q) || a.words.some((w: string) => w.includes(q)))) })).filter(x => x.list.length);
  return <div className="scroll">
    {places.length > 1 && <><h2>Place</h2>
      <div className="sets">{places.map(k => <button key={k} className="set" aria-pressed={scene.set === k} onClick={() => place(k)}><img src={`/thumbs/set-${k}.jpg`} alt="" />{(SETS as any)[k].name}</button>)}</div></>}
    <h2>Characters</h2>
    <div className="cast">{castOf(project).map(k => { const a = scene.actors.find(q => q.char === k), c = (CHARACTERS as any)[k];
      return <button key={k} className="who" style={{ '--c': c.color } as any} aria-pressed={doer === k && Boolean(a)} data-out={!a} title={a ? `${c.name} is in this scene` : `Add ${c.name} to this scene`} onClick={() => (a ? set({ sel: { kind: 'actor', id: a.id } }) : addActor(k))}><span className="face"><img src={`/thumbs/who-${k}.jpg`} alt="" />{!a && <i><Icon n="plus" s={14} /></i>}</span><b>{c.name}</b>{!a && <span className="sr">, add to scene</span>}</button>; })}</div>
    <h2>{doer ? `Actions for ${name}` : 'Actions'}</h2>
    <label className="find"><Icon n="search" /><input type="search" aria-label="Find an action" placeholder="Find an action" value={look} onChange={e => setLook(e.target.value)} /></label>
    {acts.map(({ g, list }) => <section key={g} aria-label={g}><h3>{g}</h3><div className="acts">{list.map(([k, a]) => <button key={k} disabled={!doer} title={doer ? `${name}: ${a.name}` : 'Add a character first'} onClick={() => addAction(k, doer)}><img src={`/thumbs/${doer && OWN.has(doer) ? doer + '/' : flat ? '2d/' : ''}act-${k}.jpg`} alt="" loading="lazy" />{a.name}</button>)}</div></section>)}
    {flat && !q && [['Things to play with', true], ['Things to hide behind', false]].map(([title, toy]) => <section key={title as string}><h2>{title}</h2><div className="acts">{(Object.keys(THINGS) as ThingKey[]).filter(k => Boolean((THINGS as any)[k].toy) === toy && !(THINGS as any)[k].old && (k !== 'sunbeams' || SUN[scene.set]) && (!(THINGS as any)[k].set || (THINGS as any)[k].set === scene.set) && (!(THINGS as any)[k].sets || (THINGS as any)[k].sets.includes(scene.set))).map(k => <button key={k} title={`Add ${THINGS[k].name.toLowerCase()} to this scene`} onClick={() => addThing(k)}><img src={`/thumbs/2d/thing-${k}.jpg`} alt="" loading="lazy" />{THINGS[k].name}</button>)}</div></section>)}
    {!acts.length && <p className="none">No action matches “{look.trim()}”.</p>}
  </div>;
}
const OWN = new Set(['mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan']); // friends with their own pictures on the buttons
