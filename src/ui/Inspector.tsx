import { ACTIONS, ANGLES, canDo, CHARACTERS, FRAMINGS, HEIGHTS, MOODS, MOVES, SETS } from '../../shared/catalog.mjs';
import type { ActionClip, ActionKey, AudioClip, Scene, Shot, Spot } from '../engine/types';
import { shown } from '../engine/evaluate';
import { castOf, edit, findActor, findClip, findScene, findShot, moveScene, remove, set, setDestination, setSceneDuration, useStore } from '../store';
import { Choice, Field, Icon, Seconds } from './bits';

const C = CHARACTERS as any, names = (o: any) => Object.fromEntries(Object.entries(o).map(([k, v]: any) => [k, v.name ?? v]));
const spotName = (s: Scene, q?: Spot) => Object.entries((SETS as any)[s.set].spots).find(([, p]: any) => q && Math.hypot(p.x - q.x, p.z - q.z) < 0.02)?.[0] ?? 'custom';
const spotOptions = (s: Scene, q?: Spot) => ({ ...(spotName(s, q) === 'custom' ? { custom: q ? 'A spot you chose' : 'Stay in place' } : {}), ...names((SETS as any)[s.set].spots) });
const faces = (s: Scene, self: string, auto: string) => ({ ...(auto ? { '': auto } : {}), camera: 'The audience', left: 'Left', right: 'Right', away: 'Away', ...Object.fromEntries(shown(s).actors.filter(a => a.id !== self).map(a => [a.id, C[a.char].name])) });
const PickButton = ({ kind, id }: { kind: 'to' | 'at'; id: string }) => <button className="wide" onClick={() => { set({ pick: { kind, id }, framing: false }); }}><Icon n="target" /> Choose on the picture</button>;

const KEYS = [['Space', 'Play or pause'], ['← →', 'One frame back or on'], ['Ctrl Z', 'Undo'], ['Ctrl Y', 'Redo'], ['Delete', 'Delete what is selected']];
export function Inspector() {
  const sel = useStore(s => s.sel), p = useStore(s => s.project);
  let body = <div className="empty"><p>Click a character, or anything on the timeline, to change it here.</p><h3>Shortcuts</h3><dl>{KEYS.map(([k, v]) => <div key={k}><dt>{v}</dt><dd><kbd>{k}</kbd></dd></div>)}</dl></div>, title = 'Details', face = '';
  if (sel?.kind === 'clip') {
    const f = findClip(p, sel.id); if (f) {
      const { scene, actor, clip } = f, d = (ACTIONS as any)[clip.action], key = clip.id, up = (fn: (c: ActionClip) => void) => edit(q => fn(findClip(q, key)!.clip)); title = `${C[actor.char].name}: ${d.name}`; face = actor.char;
      const after = actor.clips.filter(c => c.start > clip.start).sort((a, b) => a.start - b.start)[0];
      body = <>
        <Choice<ActionKey> label="Action" value={clip.action} options={names(Object.fromEntries(Object.entries(ACTIONS).filter(([k]) => canDo(k, actor.char) || k === clip.action)))} onChange={v => up(c => { c.action = v; if (!(ACTIONS as any)[v].travels) c.to = undefined; })} />
        {d.travels && <><Choice label="Go to" value={spotName(scene, clip.to)} options={spotOptions(scene, clip.to)} onChange={v => { const q = (SETS as any)[scene.set].spots[v]; if (q) setDestination(clip.id, { x: q.x, z: q.z }); }} /><PickButton kind="to" id={clip.id} /></>}
        {!(d.travels && clip.to) && <Choice label="Turn towards" value={clip.face ?? ''} options={faces(scene, actor.id, 'Automatic')} onChange={v => up(c => { c.face = v || undefined; })} />}
        <Choice label="Mood" value={clip.mood ?? ''} options={{ '': 'As the action', ...MOODS }} onChange={v => up(c => { c.mood = (v || undefined) as any; })} />
        <Seconds label="Length in seconds" value={clip.duration} min={0.3} hint={after ? 'Stops at the next action' : undefined} onChange={v => up(c => { c.duration = Math.min(v, (after?.start ?? scene.duration) - c.start); })} />
      </>;
    }
  } else if (sel?.kind === 'actor') {
    const f = findActor(p, sel.id); if (f) { title = C[f.actor.char].name; face = f.actor.char; const key = sel.id; body = <>
      <Choice label="Starts at" value={spotName(f.scene, f.actor.at)} options={spotOptions(f.scene, f.actor.at)} onChange={v => { const q = (SETS as any)[f.scene.set].spots[v]; if (q) edit(z => { findActor(z, key)!.actor.at = { x: q.x, z: q.z }; }); }} />
      <PickButton kind="at" id={key} />
      <Choice label="Starts facing" value={f.actor.face} options={faces(f.scene, key, '')} onChange={v => edit(z => { findActor(z, key)!.actor.face = v; })} /></>; }
  } else if (sel?.kind === 'shot') {
    const f = findShot(p, sel.id); if (f) { const key = sel.id, s = f.shot, up = (fn: (c: Shot) => void) => edit(q => fn(findShot(q, key)!.shot)); title = 'Camera shot'; const everyone = s.framing === 'wide' || s.framing === 'group';
      body = s.custom ? <><p>You framed this shot by hand.</p><button className="wide" onClick={() => up(c => { c.custom = undefined; })}>Go back to automatic framing</button></> : <>
        <Choice label="Show" value={s.framing} options={FRAMINGS} onChange={v => up(c => { c.framing = v as any; const one = v === 'full' || v === 'medium' || v === 'close'; if (one && c.target === 'all' && shown(f.scene).actors[0]) c.target = shown(f.scene).actors[0].id; })} />
        {!everyone && <Choice label="Of" value={s.target} options={{ ...Object.fromEntries(shown(f.scene).actors.map(a => [a.id, C[a.char].name])), all: 'Everyone' }} onChange={v => up(c => { c.target = v; })} />}
        <Choice label="From" value={s.angle} options={names(ANGLES)} onChange={v => up(c => { c.angle = v as any; })} />
        <Choice label="Height" value={s.height} options={HEIGHTS} onChange={v => up(c => { c.height = v as any; })} />
        <Choice label="Movement" value={s.move} options={MOVES} onChange={v => up(c => { c.move = v as any; })} /></>; }
  } else if (sel?.kind === 'cue') {
    const c = p.cues.find(q => q.id === sel.id); if (c) { title = 'Subtitle'; const key = c.id; body = <>
      <Field label="Words"><textarea autoFocus={!c.text} rows={3} value={c.text} placeholder="ഇവിടെ എഴുതുക" onChange={e => edit(q => { q.cues.find(x => x.id === key)!.text = e.target.value; }, 'text' + key)} /></Field>
      <Seconds label="Length in seconds" value={c.end - c.start} min={0.3} onChange={v => edit(q => { const x = q.cues.find(z => z.id === key)!, next = q.cues.filter(z => z.start > x.start).sort((a, b) => a.start - b.start)[0]; x.end = Math.min(x.start + v, next?.start ?? 1e9); })} /></>; }
  } else if (sel?.kind === 'audio') {
    const a = p.audio.find(q => q.id === sel.id); if (a) { title = 'Sound'; const key = a.id, up = (fn: (x: AudioClip) => void, k = '') => edit(q => fn(q.audio.find(x => x.id === key)!), k); body = <>
      <p className="file">{a.name}</p>
      <Field label={`Volume ${Math.round(a.volume * 100)}%`}><input type="range" min={0} max={1.5} step={0.05} value={a.volume} onChange={e => up(x => { x.volume = Number(e.target.value); }, 'vol' + key)} /></Field>
      <fieldset><legend>Whose mouth follows this sound?</legend>{castOf(p).map(k => <label key={k} className="check"><input type="checkbox" checked={a.mouths.includes(k)} onChange={e => up(x => { x.mouths = e.target.checked ? [...x.mouths, k] : x.mouths.filter(m => m !== k); })} />{C[k].name}</label>)}</fieldset></>; }
  } else if (sel?.kind === 'scene') {
    const s = findScene(p, sel.id); if (s) { const i = p.scenes.indexOf(s); title = `Scene ${i + 1}`; body = <>
      <Seconds label="Length in seconds" value={s.duration} min={1} hint="Never shorter than its actions" onChange={v => setSceneDuration(s.id, v)} />
      {i > 0 && <label className="check"><input type="checkbox" checked={s.fade} onChange={e => edit(q => { findScene(q, s.id)!.fade = e.target.checked; })} />Fade in from the scene before</label>}
      <div className="pair"><button disabled={!i} onClick={() => moveScene(s.id, -1)}><Icon n="left" /> Earlier</button><button disabled={i === p.scenes.length - 1} onClick={() => moveScene(s.id, 1)}>Later <Icon n="right" /></button></div></>; }
  }
  return <aside className="inspector" aria-label="Details"><h2>{face && <img src={`/thumbs/who-${face}.jpg`} alt="" />}{title}</h2><div className="scroll">{body}
    {sel && <button className="danger" onClick={() => remove()}><Icon n="trash" /> {sel.kind === 'actor' ? 'Take out of this scene' : 'Delete'}</button>}</div></aside>;
}
