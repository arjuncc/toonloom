import { ACTIONS, ANGLES, canDo, CHARACTERS, FRAMINGS, HEIGHTS, MOODS, MOVES, SETS, SKIES, THINGS, WEATHER } from '../../shared/catalog.mjs';
import { yard, type ActionClip, type ActionKey, type AudioClip, type Scene, type Shot, type Spot } from '../engine/types';
import { shown } from '../engine/evaluate';
import { writtenSpot } from '../engine/places';
import { castOf, edit, findActor, findClip, findScene, findShot, findThing, moveScene, remove, set, setDestination, setSceneDuration, useStore } from '../store';
import { Choice, Field, Icon, Seconds } from './bits';

const C = CHARACTERS as any, names = (o: any) => Object.fromEntries(Object.entries(o).map(([k, v]: any) => [k, v.name ?? v]));
const spotName = (s: Scene, q?: Spot) => Object.entries((SETS as any)[s.set].spots).find(([, p]: any) => q && Math.hypot(p.x - q.x, p.z - q.z) < 0.02)?.[0] ?? 'custom';
const spotOptions = (s: Scene, q?: Spot) => ({ ...(spotName(s, q) === 'custom' ? { custom: q ? 'A spot you chose' : 'Stay in place' } : {}), ...names((SETS as any)[s.set].spots) });
const faces = (s: Scene, self: string, auto: string) => ({ ...(auto ? { '': auto } : {}), camera: 'The audience', left: 'Left', right: 'Right', away: 'Away', sky: 'Up at the sky', ...(s.set === 'mango' ? { mango: 'The mango' } : {}), ...(s.things?.some(q => q.kind === 'ball') ? { ball: 'The ball' } : {}), ...(s.things?.some(q => q.kind === 'boat') ? { boat: 'The boat' } : {}), ...(s.things?.some(q => q.kind === 'butterfly') ? { butterfly: 'The butterfly' } : {}), ...(s.bubbles || s.things?.some(q => q.kind === 'bubbles' || q.kind === 'bubblekit') ? { bubble: 'The bubbles' } : {}), ...Object.fromEntries(shown(s).actors.filter(a => a.id !== self).map(a => [a.id, C[a.char].name])) });
const PickButton = ({ kind, id }: { kind: 'to' | 'at' | 'spot'; id: string }) => <button className="wide" onClick={() => { set({ pick: { kind, id }, framing: false }); }}><Icon n="target" /> Choose on the picture</button>;

const KEYS = [['Space', 'Play or pause'], ['← →', 'One frame back or on'], ['Ctrl Z', 'Undo'], ['Ctrl Y', 'Redo'], ['Delete', 'Delete what is selected']];
export function Inspector() {
  const sel = useStore(s => s.sel), p = useStore(s => s.project);
  let body = <div className="empty"><p>Click a character, or anything on the timeline, to change it here.</p><h3>Shortcuts</h3><dl>{KEYS.map(([k, v]) => <div key={k}><dt>{v}</dt><dd><kbd>{k}</kbd></dd></div>)}</dl></div>, title = 'Details', face = '';
  if (sel?.kind === 'clip') {
    const f = findClip(p, sel.id); if (f) {
      const { scene, actor, clip } = f, d = (ACTIONS as any)[clip.action], key = clip.id, up = (fn: (c: ActionClip) => void) => edit(q => fn(findClip(q, key)!.clip)); title = `${C[actor.char].name}: ${d.name}`; face = actor.char;
      const after = actor.clips.filter(c => c.start > clip.start).sort((a, b) => a.start - b.start)[0];
      body = <>
        <Choice<ActionKey> label="Action" value={clip.action} options={names(Object.fromEntries(Object.entries(ACTIONS).filter(([k]) => canDo(k, actor.char, scene.set) || k === clip.action)))} onChange={v => up(c => { c.action = v; if (!(ACTIONS as any)[v].travels) c.to = undefined; })} />
        {d.travels && <><Choice label="Go to" value={spotName(scene, clip.to)} options={spotOptions(scene, clip.to)} onChange={v => { const q = (SETS as any)[scene.set].spots[v]; if (q) setDestination(clip.id, { x: q.x, z: q.z }); }} /><PickButton kind="to" id={clip.id} /></>}
        {!(d.travels && clip.to) && <Choice label="Turn towards" value={clip.face ?? ''} options={faces(scene, actor.id, 'Automatic')} onChange={v => up(c => { c.face = v || undefined; })} />}
        {clip.action === 'kick' && <Choice label="The ball rolls to" value={clip.ball?.to ? 'keep' : ''} options={{ '': 'As far as it goes', ...(clip.ball?.to ? { keep: 'The spot you chose' } : {}), ...Object.fromEntries(shown(scene).actors.filter(a => a.id !== actor.id).map(a => [a.id, C[a.char].name])) }} onChange={v => { if (v === 'keep') return; const o = scene.actors.find(a => a.id === v), at = o && writtenSpot(o, clip.start + 2), me = writtenSpot(actor, clip.start); up(c => { c.ball = at ? { ...c.ball, to: { x: at.x - Math.sign(at.x - me.x || 1) * (o!.char === 'kunju' ? 0.62 : 0.95), z: at.z } } : undefined; }); }} />}
        <Choice label="Mood" value={clip.mood ?? ''} options={{ '': 'As the action', ...MOODS }} onChange={v => up(c => { c.mood = (v || undefined) as any; })} />
        <Seconds label="Length in seconds" value={clip.duration} min={0.3} hint={after ? 'Stops at the next action' : undefined} onChange={v => up(c => { c.duration = Math.min(v, (after?.start ?? scene.duration) - c.start); })} />
      </>;
    }
  } else if (sel?.kind === 'actor') {
    const f = findActor(p, sel.id); if (f) { title = C[f.actor.char].name; face = f.actor.char; const key = sel.id; body = <>
      <Choice label="Starts at" value={spotName(f.scene, f.actor.at)} options={spotOptions(f.scene, f.actor.at)} onChange={v => { const q = (SETS as any)[f.scene.set].spots[v]; if (q) edit(z => { findActor(z, key)!.actor.at = { x: q.x, z: q.z }; }); }} />
      <PickButton kind="at" id={key} />
      <Choice label="Starts facing" value={f.actor.face} options={faces(f.scene, key, '')} onChange={v => edit(z => { findActor(z, key)!.actor.face = v; })} /></>; }
  } else if (sel?.kind === 'thing') {
    const f = findThing(p, sel.id); if (f) { const key = sel.id, d = THINGS[f.thing.kind]; title = d.name; body = <>
      <Choice label="Stands at" value={spotName(f.scene, f.thing)} options={spotOptions(f.scene, f.thing)} onChange={v => { const q = (SETS as any)[f.scene.set].spots[v]; if (q) edit(z => { Object.assign(findThing(z, key)!.thing, { x: q.x, z: q.z }); }); }} />
      <PickButton kind="spot" id={key} />
      {f.thing.kind === 'channel' && <><Choice label="Water" value={!f.thing.flow || !(f.thing.flow.level || f.thing.flow.rise) ? 'dry' : f.thing.flow.run ? 'comes' : f.thing.flow.level < 0.45 ? 'little' : 'full'} options={{ dry: 'Dry', little: 'A little water', full: 'Full of water', comes: 'The water comes in this scene' }} onChange={v => edit(z => { findThing(z, key)!.thing.flow = v === 'dry' ? undefined : v === 'little' ? { level: 0.25 } : v === 'full' ? { level: 0.85 } : { level: 0.6, run: { start: 0.5, sec: Math.max(2, f.scene.duration - 1.5) } }; })} /><Seconds label="How long it is, in cat-lengths" value={f.thing.long ?? 7} min={2} onChange={v => edit(z => { findThing(z, key)!.thing.long = v; })} /></>}
      {f.thing.kind === 'flowerbed' && <Choice label="The flowers" value={f.thing.wake ? 'wake' : f.thing.wilt ? 'thirsty' : 'fresh'} options={{ fresh: 'Fresh', thirsty: 'Thirsty', wake: 'They wake up in this scene' }} onChange={v => edit(z => { const o = findThing(z, key)!.thing; o.wilt = v === 'fresh' ? 0 : 0.9; o.wake = v === 'wake' ? { start: 0.5, sec: Math.max(2, f.scene.duration - 1) } : undefined; })} />}
      <label className="check"><input type="checkbox" checked={Boolean(f.thing.flip)} onChange={e => edit(z => { findThing(z, key)!.thing.flip = e.target.checked || undefined; })} />Turned the other way round</label>
      {(d as any).toy ? <p>{({ ball: 'Give a friend who stands next to it the action “Push the ball”, and it rolls. “Stop the ball” holds it.', bubblekit: 'Put Minnu a step to the side of it and give her the action “Blow bubbles”.', bubbles: 'They float up all the time. A friend can “Try to catch a bubble”.', puddle: 'Put a friend into it and give them the action “Splash in the puddle”.', boat: 'It floats and rocks by itself. Chikku can bring it to the bank with “Push the boat with the leaf”, and Minnu can “Put a flower in the boat”.', channel: 'It is dry until water flows into it. Choose below how much water there is.', leafheap: 'Lay it on the channel. Give a friend who stands beside it the action “Clear a leaf away”: each time one leaf goes onto a tidy pile.', flowerbed: 'The flowers can be fresh, or thirsty until the water comes.', drops: 'Small drops that show the way to the water.', butterfly: 'It flies round its place. In a subtitle you can choose it under “Who says it”.', longleaf: 'Put Chikku next to it and give him the action “Pick up the long leaf”.' } as Record<string, string>)[f.thing.kind]}</p> : <p>A friend who stands further back is hidden by it.{d.leafy && ' Give that friend the action “Shake the bush” and it shakes.'}</p>}</>; }
  } else if (sel?.kind === 'shot') {
    const f = findShot(p, sel.id); if (f) { const key = sel.id, s = f.shot, up = (fn: (c: Shot) => void) => edit(q => fn(findShot(q, key)!.shot)); title = 'Camera shot'; const everyone = s.framing === 'wide' || s.framing === 'group';
      body = s.custom ? <><p>You framed this shot by hand.</p><button className="wide" onClick={() => up(c => { c.custom = undefined; })}>Go back to automatic framing</button></> : <>
        <Choice label="Show" value={s.framing} options={FRAMINGS} onChange={v => up(c => { c.framing = v as any; const one = v === 'full' || v === 'medium' || v === 'close'; if (one && c.target === 'all' && shown(f.scene).actors[0]) c.target = shown(f.scene).actors[0].id; })} />
        {!everyone && <Choice label="Of" value={s.target} options={{ ...Object.fromEntries(shown(f.scene).actors.map(a => [a.id, C[a.char].name])), all: 'Everyone', ...(f.scene.set === 'mango' ? { mango: 'The mango' } : {}) }} onChange={v => up(c => { c.target = v; })} />}
        <Choice label="From" value={s.angle} options={names(ANGLES)} onChange={v => up(c => { c.angle = v as any; })} />
        <Choice label="Height" value={s.height} options={HEIGHTS} onChange={v => up(c => { c.height = v as any; })} />
        <Choice label="Movement" value={s.move} options={MOVES} onChange={v => up(c => { c.move = v as any; })} /></>; }
  } else if (sel?.kind === 'cue') {
    const c = p.cues.find(q => q.id === sel.id); if (c) { title = 'Subtitle'; const key = c.id; body = <>
      <Field label="Words" hint={p.hideSubtitles && 'Subtitles are turned off, so these words are not on the picture. Mouths still follow them.'}><textarea autoFocus={!c.text} rows={3} value={c.text} placeholder="ഇവിടെ എഴുതുക" onChange={e => edit(q => { q.cues.find(x => x.id === key)!.text = e.target.value; }, 'text' + key)} /></Field>
      <Choice label="Who says it" value={c.who ?? ''} options={{ '': 'Work it out', narrator: 'The storyteller', ...(p.scenes.some(s => s.things?.some(q => q.kind === 'butterfly')) ? { minnaminni: 'Minnaminni the butterfly' } : {}), ...Object.fromEntries(castOf(p).map(k => [k, C[k].name])) }} onChange={v => edit(q => { q.cues.find(x => x.id === key)!.who = (v || undefined) as any; })} />
      <Seconds label="Length in seconds" value={c.end - c.start} min={0.3} onChange={v => edit(q => { const x = q.cues.find(z => z.id === key)!, next = q.cues.filter(z => z.start > x.start).sort((a, b) => a.start - b.start)[0]; x.end = Math.min(x.start + v, next?.start ?? 1e9); })} /></>; }
  } else if (sel?.kind === 'audio') {
    const a = p.audio.find(q => q.id === sel.id); if (a) { title = 'Sound'; const key = a.id, up = (fn: (x: AudioClip) => void, k = '') => edit(q => fn(q.audio.find(x => x.id === key)!), k); body = <>
      <p className="file">{a.name}</p>
      <Field label={`Volume ${Math.round(a.volume * 100)}%`}><input type="range" min={0} max={1.5} step={0.05} value={a.volume} onChange={e => up(x => { x.volume = Number(e.target.value); }, 'vol' + key)} /></Field>
      <fieldset><legend>Whose mouth follows this sound?</legend>{castOf(p).map(k => <label key={k} className="check"><input type="checkbox" checked={a.mouths.includes(k)} onChange={e => up(x => { x.mouths = e.target.checked ? [...x.mouths, k] : x.mouths.filter(m => m !== k); })} />{C[k].name}</label>)}</fieldset></>; }
  } else if (sel?.kind === 'scene') {
    const s = findScene(p, sel.id); if (s) { const i = p.scenes.indexOf(s); title = `Scene ${i + 1}`; body = <>
      <Seconds label="Length in seconds" value={s.duration} min={1} hint="Never shorter than its actions" onChange={v => setSceneDuration(s.id, v)} />
      {s.set === 'mango' && <Choice label="The mango at the start" value={s.mango ?? 'tree'} options={{ tree: 'On the tree', grass: 'On the grass', cut: 'Cut into pieces', none: 'Not there' }} onChange={v => edit(q => { findScene(q, s.id)!.mango = v as any; })} />}
      {yard(s.set) && <Choice label="Weather" value={s.weather ?? 'sun'} options={s.set === 'mango' ? WEATHER : Object.fromEntries(SKIES.map(k => [k, (WEATHER as any)[k]]))} onChange={v => edit(q => { findScene(q, s.id)!.weather = v === 'sun' ? undefined : v as any; })} />}
      <label className="check"><input type="checkbox" checked={Boolean(s.placed)} onChange={e => edit(q => { findScene(q, s.id)!.placed = e.target.checked || undefined; })} />Friends stay exactly where I put them</label>
      <label className="check"><input type="checkbox" checked={Boolean(s.dream)} onChange={e => edit(q => { findScene(q, s.id)!.dream = e.target.checked || undefined; })} />A memory, with a soft white edge</label>
      <Field label="Large letters on the picture"><input value={s.title?.text ?? ''} placeholder="Minnu & Mittu" onChange={e => edit(q => { const z = findScene(q, s.id)!; z.title = e.target.value ? { text: e.target.value, start: z.title?.start ?? 0.5 } : undefined; }, 'title' + s.id)} /></Field>
      {i > 0 && <label className="check"><input type="checkbox" checked={s.fade} onChange={e => edit(q => { findScene(q, s.id)!.fade = e.target.checked; })} />Fade in from the scene before</label>}
      <div className="pair"><button disabled={!i} onClick={() => moveScene(s.id, -1)}><Icon n="left" /> Earlier</button><button disabled={i === p.scenes.length - 1} onClick={() => moveScene(s.id, 1)}>Later <Icon n="right" /></button></div></>; }
  }
  return <aside className="inspector" aria-label="Details"><h2>{face && <img src={`/thumbs/who-${face}.jpg`} alt="" />}{title}</h2><div className="scroll">{body}
    {sel && <button className="danger" onClick={() => remove()}><Icon n="trash" /> {sel.kind === 'actor' || sel.kind === 'thing' ? 'Take out of this scene' : 'Delete'}</button>}</div></aside>;
}
