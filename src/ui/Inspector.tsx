// The details of whatever is selected. Every kind of thing has its own panel in ./inspect.
import { THINGS } from '../../shared/catalog.mjs';
import type { ActionKey, Project } from '../engine/types';
import { findActor, findClip, findScene, findShot, findThing, remove, useStore, type Selection } from '../store';
import { Icon, IconButton, Splitter } from './bits';
import { actionName, actionPic, facePic, isFlat, nameOf, placePic, setName, thingPic } from './editing';
import { ActorDetails } from './inspect/Actor';
import { ClipDetails } from './inspect/Clip';
import { CueDetails } from './inspect/Cue';
import { ProjectDetails } from './inspect/Project';
import { SceneDetails } from './inspect/Scene';
import { ShotDetails } from './inspect/Shot';
import { SoundDetails } from './inspect/Sound';
import { ThingDetails } from './inspect/Thing';
import { arrange, showPanel, START, useArrangement } from './layout';

interface Head { title: string; kind: string; pic?: string; icon?: string; body: React.ReactNode }
/** Null when it is not there any more, for instance after an undo. */
function describe(p: Project, sel: NonNullable<Selection>): Head | null {
  const id = sel.id, sceneNo = (sceneId: string) => `scene ${p.scenes.findIndex(s => s.id === sceneId) + 1}`;
  if (sel.kind === 'clip') { const f = findClip(p, id); return f ? { title: actionName(f.clip.action as ActionKey), kind: `${nameOf(f.actor.char)}, action in ${sceneNo(f.scene.id)}`, pic: actionPic(f.clip.action, f.actor.char, isFlat(f.actor.char)), body: <ClipDetails id={id} /> } : null; }
  if (sel.kind === 'actor') { const f = findActor(p, id); return f ? { title: nameOf(f.actor.char), kind: `Character in ${sceneNo(f.scene.id)}`, pic: facePic(f.actor.char), body: <ActorDetails id={id} /> } : null; }
  if (sel.kind === 'thing') { const f = findThing(p, id); return f ? { title: THINGS[f.thing.kind].name, kind: `Thing in ${sceneNo(f.scene.id)}`, pic: thingPic(f.thing.kind), body: <ThingDetails id={id} /> } : null; }
  if (sel.kind === 'shot') { const f = findShot(p, id); return f ? { title: 'Camera shot', kind: `Camera in ${sceneNo(f.scene.id)}`, icon: 'camera', body: <ShotDetails id={id} /> } : null; }
  if (sel.kind === 'cue') return p.cues.some(c => c.id === id) ? { title: 'Subtitle', kind: 'Words on the picture', icon: 'subtitle', body: <CueDetails id={id} /> } : null;
  if (sel.kind === 'audio') { const a = p.audio.find(q => q.id === id); return a ? { title: a.name, kind: 'Song or voice', icon: 'sound', body: <SoundDetails id={id} /> } : null; }
  const s = findScene(p, id); return s ? { title: `Scene ${p.scenes.indexOf(s) + 1}`, kind: setName(s.set), pic: placePic(s.set), body: <SceneDetails id={id} /> } : null;
}
export function Inspector({ write }: { write: () => void }) {
  const sel = useStore(s => s.sel), p = useStore(s => s.project), { ins, narrow, phone } = useArrangement();
  if (!ins) return <aside className="inspector shut" aria-label="Details"><IconButton n="closeright" label="Open the details" onClick={() => showPanel('ins', true)} /></aside>;
  const it = sel && describe(p, sel);
  return <aside className="inspector" aria-label="Details">
    <div className="phead">{it?.pic ? <img src={it.pic} alt="" /> : <i className="badge"><Icon n={it?.icon ?? 'details'} /></i>}<h2 title={it?.title}>{it?.title ?? 'Details'}<small>{it?.kind ?? 'Nothing is selected'}</small></h2>{!phone && <IconButton n="closeright" label="Close the details" onClick={() => showPanel('ins', false)} />}</div>
    <div className="scroll" key={sel ? sel.kind + sel.id : ''}>{it ? it.body : <ProjectDetails write={write} />}</div>
    {it && <div className="pfoot"><button className="danger wide" title="Delete" onClick={() => remove()}><Icon n="trash" />{sel!.kind === 'actor' || sel!.kind === 'thing' ? 'Take out of this scene' : 'Delete'}</button></div>}
    {!narrow && <Splitter side="left" label="Width of the details" min={232} max={() => Math.min(480, innerWidth * 0.3)} set={insW => arrange({ insW })} reset={() => arrange({ insW: START.insW })} />}
  </aside>;
}
