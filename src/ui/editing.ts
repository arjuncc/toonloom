// What several parts of the screen do with a project: the timeline by dragging, the details
// by typing, the library by clicking. Everything goes through edit() in store.ts.
import { ACTIONS, canDo, CHARACTERS, KINDS, SETS, THINGS } from '../../shared/catalog.mjs';
import { uploadSound } from '../engine/audio';
import { shown } from '../engine/evaluate';
import { SUN } from '../engine/light';
import { totalDuration, uid, type ActionKey, type AudioClip, type CharKey, type Scene, type SetKey, type ThingKey } from '../engine/types';
import { addAction, addActor, edit, findActor, findClip, findScene, findShot, get, here, kindOf, r2, say, sceneStart, set, singerOf, useStore } from '../store';
import { arrange } from './layout';
import { seek, startFraming } from './playback';

// ---------------------------------------------------------------- pictures on the buttons
const OWN = new Set(['mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan']); // friends with their own pictures on the buttons
export const facePic = (k: string) => `/thumbs/who-${k}.jpg`;
export const placePic = (k: SetKey) => `/thumbs/set-${k}.jpg`;
export const thingPic = (k: ThingKey) => `/thumbs/2d/thing-${k}.jpg`;
export const actionPic = (k: ActionKey, doer: CharKey | undefined, flat: boolean) => `/thumbs/${doer && OWN.has(doer) ? doer + '/' : flat ? '2d/' : ''}act-${k}.jpg`;
export const isFlat = (k: CharKey) => CHARACTERS[k].kind === '2d';
export const nameOf = (k: string) => (CHARACTERS as any)[k]?.name as string;
export const colourOf = (k: string) => (CHARACTERS as any)[k]?.color as string;
export const setName = (k: SetKey) => (SETS as any)[k].name as string;
export const actionName = (k: ActionKey) => (ACTIONS as any)[k].name as string;

// ---------------------------------------------------------------- the scene the playhead is in
/** That scene, and the friend a new action goes to: whoever is selected, otherwise the first one there. */
export function useNow() {
  const id = useStore(() => here().scene.id), project = useStore(s => s.project), sel = useStore(s => s.sel), scene = shown(findScene(project, id)!);
  const active = (sel?.kind === 'actor' ? findActor(project, sel.id)?.actor.char : sel?.kind === 'clip' ? findClip(project, sel.id)?.actor.char : undefined) ?? scene.actors[0]?.char;
  const doer = scene.actors.some(a => a.char === active) ? active : scene.actors[0]?.char;
  return { project, sel, scene, doer, index: project.scenes.findIndex(s => s.id === id), flat: isFlat(doer ?? KINDS[kindOf(project)].lead as CharKey) };
}
/** Selects a scene and brings the playhead into it. */
export function showScene(id: string) { const { project: p, time: t } = get(), s = findScene(p, id); if (!s) return; const a = sceneStart(p, id); if (t < a || t >= a + s.duration) seek(a + 0.01); set({ sel: { kind: 'scene', id }, pick: null }); }
/** Moves a scene to another place. Everybody comes along, to a spot that exists there. */
export const setPlace = (sceneId: string, k: SetKey) => edit(p => { const s = findScene(p, sceneId)!, b = (SETS as any)[k].bounds, fit = (q: { x: number; z: number }) => ({ x: Math.min(b.x[1], Math.max(b.x[0], q.x)), z: Math.min(b.z[1], Math.max(k === 'treehouse' ? 1 : b.z[0], q.z)) }); s.set = k; for (const a of s.actors) { a.at = fit(a.at); for (const c of a.clips) if (c.to) c.to = fit(c.to); } for (const q of s.things ?? []) Object.assign(q, fit(q)); for (const q of s.shots) q.custom = undefined; });
/** The things that can be put into this scene. toy: to play with; the others are to hide behind. */
export const thingsFor = (scene: Scene, toy: boolean) => (Object.keys(THINGS) as ThingKey[]).filter(k => Boolean((THINGS as any)[k].toy) === toy && !(THINGS as any)[k].old && (k !== 'sunbeams' || SUN[scene.set]) && (!(THINGS as any)[k].set || (THINGS as any)[k].set === scene.set) && (!(THINGS as any)[k].sets || (THINGS as any)[k].sets.includes(scene.set)));

// ---------------------------------------------------------------- moving things in time
export type Grip = 'move' | 'l' | 'r';
/** Applies a distance in seconds, measured from where it was when this was made. Edits with the same key undo together. */
export type Mover = (grip: Grip, dt: number, key?: string) => void;
export const lim = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
const near = <T extends { id: string; start: number }>(list: T[], id: string) => { const s = [...list].sort((a, b) => a.start - b.start), i = s.findIndex(x => x.id === id); return { prev: s[i - 1], next: s[i + 1] }; };
export function clipMover(id: string): Mover {
  const f = findClip(get().project, id)!, c0 = f.clip, { prev, next } = near(f.actor.clips, id), lo = prev ? prev.start + prev.duration : 0, hi = next ? next.start : f.scene.duration;
  return (mode, dt, key) => edit(p => { const c = findClip(p, id)!.clip;
    if (mode === 'move') c.start = r2(lim(c0.start + dt, lo, hi - c0.duration)); else if (mode === 'r') c.duration = r2(lim(c0.duration + dt, 0.3, hi - c0.start)); else { c.start = r2(lim(c0.start + dt, lo, c0.start + c0.duration - 0.3)); c.duration = r2(c0.start + c0.duration - c.start); } }, key);
}
export function cueMover(id: string): Mover {
  const p0 = get().project, c0 = p0.cues.find(c => c.id === id)!, { prev, next } = near(p0.cues, id), lo = prev?.end ?? 0, hi = next?.start ?? totalDuration(p0), len = c0.end - c0.start;
  return (mode, dt, key) => edit(p => { const c = p.cues.find(q => q.id === id)!; if (mode === 'move') { c.start = r2(lim(c0.start + dt, lo, hi - len)); c.end = c.start + len; } else if (mode === 'r') c.end = r2(lim(c0.end + dt, c0.start + 0.3, hi)); else c.start = r2(lim(c0.start + dt, lo, c0.end - 0.3)); }, key);
}
export function soundMover(id: string): Mover {
  const a0 = get().project.audio.find(a => a.id === id)!;
  return (mode, dt, key) => edit(p => { const a = p.audio.find(q => q.id === id)!;
    if (mode === 'move') a.start = r2(Math.max(0, a0.start + dt)); else if (mode === 'r') a.duration = lim(a0.duration + dt, 0.2, a0.length - a0.offset);
    else { const d = lim(dt, Math.max(-a0.offset, -a0.start), a0.duration - 0.2); a.start = a0.start + d; a.offset = a0.offset + d; a.duration = a0.duration - d; } }, key);
}
/** The first shot of a scene always starts with it, so there is nothing to move: null. */
export function shotMover(id: string): Mover | null {
  const f = findShot(get().project, id)!, { prev, next } = near(f.scene.shots, id); if (!prev) return null;
  return (_, dt, key) => edit(p => { findShot(p, id)!.shot.start = r2(lim(f.shot.start + dt, prev.start + 0.3, (next?.start ?? f.scene.duration) - 0.3)); }, key);
}
/** Goes to what this shot really shows, and lets the picture be dragged. */
export function frameShot(id: string) {
  const { project } = get(), f = findShot(project, id); if (!f) return; const { scene: s, shot: q } = f, at = sceneStart(project, s.id) + q.start;
  const next = s.shots.filter(x => x.start > q.start).sort((a, b) => a.start - b.start)[0], end = sceneStart(project, s.id) + (next?.start ?? s.duration), t = get().time;
  if (t < at || t >= end) seek(at + Math.min(0.05, (end - at) / 2)); startFraming();
}

// ---------------------------------------------------------------- adding
/** An action dropped on a friend's track: it begins there, or after what is there already. */
export function dropAction(action: ActionKey, char: CharKey, t: number) {
  seek(t); const { scene } = here();
  if (!canDo(action, char, scene.set)) return say(`${nameOf(char)} cannot do “${actionName(action)}” here`, true);
  if (!scene.actors.some(a => a.char === char)) addActor(char);
  addAction(action, char);
}
export async function addSound(f?: File) {
  if (!f) return; arrange({ adding: true });
  try { const { asset, sound } = await uploadSound(f), d = sound.buffer.duration, a: AudioClip = { id: uid(), name: f.name, asset, start: r2(Math.min(get().time, totalDuration(get().project) - 0.5)), offset: 0, duration: d, length: d, volume: 1, mouths: [singerOf(get().project)] }; edit(q => { q.audio.push(a); }); set({ sel: { kind: 'audio', id: a.id } }); const over = a.start + d - totalDuration(get().project); say(over > 0.5 ? `Sound added. It is ${over.toFixed(0)} seconds longer than the animation, so the end is cut off.` : `Sound added. ${nameOf(a.mouths[0])}’s mouth follows it.`); }
  catch (e) { say((e as Error).message, true); }
  arrange({ adding: false });
}
