import { ACTIONS, canDo, CHARACTERS, MOODS } from '../../../shared/catalog.mjs';
import { shown } from '../../engine/evaluate';
import { writtenSpot } from '../../engine/places';
import type { ActionClip, ActionKey } from '../../engine/types';
import { edit, findClip, sceneStart, setDestination, useStore } from '../../store';
import { Choice, Section, Tick, Timing } from '../bits';
import { clipMover } from '../editing';
import { faces, names, PickButton, spotName, spotOptions, spotsOf } from './common';

const C = CHARACTERS as any;
export function ClipDetails({ id }: { id: string }) {
  const p = useStore(s => s.project), { scene, actor, clip } = findClip(p, id)!, d = (ACTIONS as any)[clip.action], up = (fn: (c: ActionClip) => void) => edit(q => fn(findClip(q, id)!.clip));
  const after = actor.clips.filter(c => c.start > clip.start).sort((a, b) => a.start - b.start)[0], t0 = sceneStart(p, scene.id), start = t0 + clip.start, end = start + clip.duration;
  return <>
    <Section title="Timing"><Timing start={start} end={end} setStart={v => clipMover(id)('move', v - start)} setEnd={v => clipMover(id)('r', v - end)} setLength={v => up(c => { c.duration = Math.min(v, (after?.start ?? scene.duration) - c.start); })} hint={after ? 'It stops at the next action at the latest.' : undefined} /></Section>
    <Section title="Action">
      <Choice<ActionKey> label="Action" value={clip.action} options={names(Object.fromEntries(Object.entries(ACTIONS).filter(([k]) => canDo(k, actor.char, scene.set) || k === clip.action)))} onChange={v => up(c => { c.action = v; if (!(ACTIONS as any)[v].travels) c.to = undefined; })} />
      <Choice label="Mood" value={clip.mood ?? ''} options={{ '': 'As the action', ...MOODS }} onChange={v => up(c => { c.mood = (v || undefined) as any; })} />
      {clip.action === 'point' && <Choice label="Points at something" value={clip.up ? 'up' : clip.low ? 'low' : ''} options={{ '': 'As high as the face', up: 'High up', low: 'Down at the ground' }} onChange={v => up(c => { delete c.up; delete c.low; if (v === 'up') c.up = true; if (v === 'low') c.low = true; })} />}
      {clip.action === 'nibble' && <Tick on={Boolean(clip.grain)} set={on => up(c => { c.grain = on || undefined; })}>A grain of rice, not the acorn</Tick>}
      {(clip.action === 'nibble' || clip.action === 'bury') && actor.char === 'chikku' && <Choice label="With the big bean" value={clip.bean ?? ''} options={clip.action === 'nibble' ? { '': 'No', admire: 'Holds it and looks at it' } : { '': 'No, the acorn', dig: 'Digs the hole', drop: 'Lets the bean fall in', pat: 'Earth over it, and pats it', pull: 'Reaches for the sprout', pour: 'Lets water run off a leaf' }} onChange={v => up(c => { c.bean = (v || undefined) as any; })} />}
      {clip.action === 'stand' && actor.char === 'chikku' && <Tick on={Boolean(clip.hips)} set={on => up(c => { c.hips = on || undefined; })}>Hands on the hips</Tick>}
      {clip.action === 'hide' && actor.char === 'chikku' && <Tick on={Boolean(clip.low)} set={on => up(c => { c.low = on || undefined; })}>Down on all fours</Tick>}
      {clip.action === 'look' && actor.char === 'chikku' && <Tick on={Boolean(clip.back)} set={on => up(c => { c.back = on || undefined; })}>Round at his own tail</Tick>}
      {clip.action === 'press' && <Tick on={Boolean(clip.low)} set={on => up(c => { c.low = on || undefined; })}>Into a bowl, over its rim</Tick>}
      {clip.action === 'showpaw' && <Tick on={Boolean(clip.wet)} set={on => up(c => { c.wet = on || undefined; })}>The paw is wet and drips</Tick>}
      {clip.action === 'kick' && <Choice label="Ball rolls to" value={clip.ball?.to ? 'keep' : ''} options={{ '': 'As far as it goes', ...(clip.ball?.to ? { keep: 'The spot you chose' } : {}), ...Object.fromEntries(shown(scene).actors.filter(a => a.id !== actor.id).map(a => [a.id, C[a.char].name])) }} onChange={v => { if (v === 'keep') return; const o = scene.actors.find(a => a.id === v), at = o && writtenSpot(o, clip.start + 2), me = writtenSpot(actor, clip.start); up(c => { c.ball = at ? { ...c.ball, to: { x: at.x - Math.sign(at.x - me.x || 1) * (o!.char === 'kunju' ? 0.62 : 0.95), z: at.z } } : undefined; }); }} />}
    </Section>
    <Section title={d.travels ? 'Movement' : 'Direction'}>
      {d.travels && <><Choice label="Go to" value={spotName(scene, clip.to)} options={spotOptions(scene, clip.to)} onChange={v => { const q = spotsOf(scene)[v]; if (q) setDestination(clip.id, { x: q.x, z: q.z }); }} /><PickButton kind="to" id={clip.id} /></>}
      {!(d.travels && clip.to) && <Choice label="Turn towards" value={clip.face ?? ''} options={faces(scene, actor.id, 'Automatic')} onChange={v => up(c => { c.face = v || undefined; })} />}
    </Section>
  </>;
}
