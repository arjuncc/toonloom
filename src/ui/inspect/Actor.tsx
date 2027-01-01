import { edit, findActor, sceneStart, set, useStore } from '../../store';
import { Choice, clock, Icon, Section } from '../bits';
import { actionName, actionPic, isFlat } from '../editing';
import { openTab } from '../layout';
import { seek } from '../playback';
import { faces, PickButton, Position, spotName, spotOptions, spotsOf } from './common';

export function ActorDetails({ id }: { id: string }) {
  const p = useStore(s => s.project), { scene, actor } = findActor(p, id)!, t0 = sceneStart(p, scene.id), clips = [...actor.clips].sort((a, b) => a.start - b.start);
  const now = useStore(s => { const t = s.time - t0; return actor.clips.find(c => t >= c.start && t < c.start + c.duration)?.id; });
  return <>
    <Section title="Position">
      <Choice label="Starts at" value={spotName(scene, actor.at)} options={spotOptions(scene, actor.at)} onChange={v => { const q = spotsOf(scene)[v]; if (q) edit(z => { findActor(z, id)!.actor.at = { x: q.x, z: q.z }; }); }} />
      <Position scene={scene} at={actor.at} move={to => edit(z => { findActor(z, id)!.actor.at = to; })} />
      <PickButton kind="at" id={id} />
      <Choice label="Starts facing" value={actor.face} options={faces(scene, id, '')} onChange={v => edit(z => { findActor(z, id)!.actor.face = v; })} />
    </Section>
    <Section title="Actions in this scene" count={clips.length}>
      {clips.length > 0 && <ul className="list">{clips.map(c => <li key={c.id}><button data-now={now === c.id || undefined} title="Select this action" onClick={() => { if (now !== c.id) seek(t0 + c.start + 0.02); set({ sel: { kind: 'clip', id: c.id } }); }}><img src={actionPic(c.action, actor.char, isFlat(actor.char))} alt="" /><span><b>{actionName(c.action)}</b><small>{now === c.id && <em>Now · </em>}{clock(t0 + c.start)} · {Number(c.duration.toFixed(2))} s</small></span></button></li>)}</ul>}
      {!clips.length && <p className="none">No action yet, so this friend just stands there.</p>}
      <button className="wide" onClick={() => openTab('actions')}><Icon n="plus" />Add an action</button>
    </Section>
  </>;
}
