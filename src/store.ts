// The open project, what is selected, and undo. Every edit makes a new project
// object, so the drawing code never sees a half-made change.
import { create } from 'zustand';
import { ACTIONS, CHARACTERS, HOME, KINDS, SCREENS, SETS, isOn, kindOf as kindOfAny } from '../shared/catalog.mjs';
import { shown, suggestedDuration } from './engine/evaluate';
import { playGap } from './engine/script';
import { writtenSpot } from './engine/places';
import { AFLOAT, MOOR } from './engine/river';
import { emptyProject, sampleProject } from './engine/sample';
import { SHAPES, totalDuration, uid, type ActionClip, type ActionKey, type Actor, type CharKey, type Kind, type Project, type Scene, type SetKey, type Shape, type Shot, type Spot, type Thing, type ThingKey } from './engine/types';

export type Selection = { kind: 'clip' | 'shot' | 'cue' | 'audio' | 'actor' | 'scene' | 'thing'; id: string } | null;
export type Pick = { kind: 'to' | 'at' | 'spot'; id: string } | null;
interface State {
  project: Project; past: Project[]; future: Project[]; time: number; playing: boolean; sel: Selection; pick: Pick;
  framing: boolean; saved: 'saved' | 'saving' | 'unsaved' | 'failed'; note: { text: string; bad?: boolean } | null;
}
export const useStore = create<State>(() => ({ project: sampleProject(), past: [], future: [], time: 0, playing: false, sel: null, pick: null, framing: false, saved: 'saved', note: null }));
const get = useStore.getState, set = useStore.setState;

let noteTimer = 0;
export const say = (text: string, bad = false) => { clearTimeout(noteTimer); set({ note: { text, bad } }); noteTimer = window.setTimeout(() => set({ note: null }), bad ? 7000 : 3500); };

// ---------------------------------------------------------------- the two screens, 2D and 3D
export const kindOf = kindOfAny as (p: Project) => Kind;
/** The characters and places of a project's screen, and any from the other screen that an older project already uses. */
export const castOf = (p: Project) => (Object.keys(CHARACTERS) as CharKey[]).filter(k => isOn(k) && (CHARACTERS[k].kind === kindOf(p) || p.scenes.some(s => s.actors.some(a => a.char === k))));
export const setsOf = (p: Project) => (Object.keys(SETS) as SetKey[]).filter(k => SETS[k].kind === kindOf(p) || p.scenes.some(s => s.set === k));
/** Whose mouth a new sound moves: the star if they are in the story, otherwise whoever is. */
export const singerOf = (p: Project) => { const used = p.scenes.flatMap(s => s.actors.map(a => a.char)).filter(isOn), lead = KINDS[kindOf(p)].lead as CharKey; return used.includes(lead) ? lead : used[0] ?? lead; };
const parked: Partial<Record<Kind, Parked>> = {}; // the other screen's story, with its undo steps
type Parked = { project: Project; past: Project[]; future: Project[]; time: number };
let switching = false, wanted = HOME as Kind;
/** Saves this screen's story and shows the other's as it was left. With several quick clicks, the last one counts. */
export async function switchKind(kind: Kind) {
  if (!SCREENS.includes(kind)) return; wanted = kind; if (switching) return; switching = true;
  try { while (kindOf(get().project) !== wanted) if (!(await showScreen(wanted))) break; } finally { switching = false; }
}
async function showScreen(kind: Kind) {
  for (let i = 0; i < 3 && get().saved !== 'saved'; i++) await flushSave();
  if (get().saved !== 'saved') { say('This animation could not be saved, so the screen was not switched. Is the app still running?', true); return false; }
  const { project, past, future, time } = get(), back = parked[kind], id = localStorage.getItem('last-' + kind); parked[kindOf(project)] = { project, past, future, time };
  if (back) { openProject(back.project); set({ past: back.past, future: back.future, time: back.time }); return true; }
  if (id) try { await loadProject(id); return kindOf(get().project) === kind; } catch { /* it is gone, so start with the sample */ }
  openProject(sampleProject(kind), true); return true;
}
const remember = (p: Project) => { localStorage.setItem('last', p.id); localStorage.setItem('last-' + kindOf(p), p.id); };

// ---------------------------------------------------------------- saving
let saveTimer = 0;
async function saveNow() {
  const p = get().project; set({ saved: 'saving' });
  try { const r = await fetch('/api/projects/' + p.id, { method: 'PUT', body: JSON.stringify(p) }); if (!r.ok) throw 0; if (get().project === p) set({ saved: 'saved' }); remember(p); }
  catch { set({ saved: 'failed' }); }
}
const queueSave = () => { set({ saved: 'unsaved' }); clearTimeout(saveTimer); saveTimer = window.setTimeout(saveNow, 700); };
export const flushSave = async () => { clearTimeout(saveTimer); if (get().saved !== 'saved') await saveNow(); };

let lastKey = '', lastAt = 0;
/** Applies an edit. Edits with the same key in quick succession undo together. */
export function edit(fn: (p: Project) => void, key = '') {
  const s = get(), next = structuredClone(s.project); fn(next);
  const joined = key && key === lastKey && (key.startsWith('drag') || performance.now() - lastAt < 900); lastKey = key; lastAt = performance.now();
  set({ project: next, past: joined ? s.past : [...s.past.slice(-80), s.project], future: [], time: Math.min(s.time, totalDuration(next)) }); queueSave();
}
const step = (from: 'past' | 'future') => {
  const s = get(), p = s[from][s[from].length - 1]; if (!p) return; lastKey = '';
  set({ project: p, past: from === 'past' ? s.past.slice(0, -1) : [...s.past, s.project], future: from === 'past' ? [...s.future, s.project] : s.future.slice(0, -1), time: Math.min(s.time, totalDuration(p)), pick: null, sel: s.sel && exists(p, s.sel) ? s.sel : null }); queueSave();
};
export const undo = () => step('past'), redo = () => step('future');
export function openProject(q: Project, fresh = false) { const p = q.kind ? q : { ...q, kind: kindOf(q) }; delete parked[kindOf(p)]; lastKey = ''; set({ project: p, past: [], future: [], time: 0, playing: false, sel: null, pick: null, framing: false, saved: 'saved' }); if (fresh) queueSave(); else remember(p); }
export async function loadProject(id: string) { const r = await fetch('/api/projects/' + id); if (!r.ok) throw new Error('That project could not be opened'); const p = await r.json(); if (!SCREENS.includes(kindOf(p))) throw new Error(`The ${KINDS[kindOf(p)].name} screen is switched off for now`); openProject(p); }
export async function start() { for (const id of [localStorage.getItem('last'), localStorage.getItem('last-' + HOME)]) if (id) try { await loadProject(id); return; } catch { /* try the next one, then the sample */ } openProject(sampleProject(), true); }
export const newProject = async () => { await flushSave(); const { project: p } = get(); openProject({ ...emptyProject(kindOf(p)), width: p.width, height: p.height }, true); }; // a new one keeps the shape of the picture
/** Wide for YouTube, tall for Reels and Shorts. The camera finds its own framing for each. */
export const setShape = (shape: Shape) => edit(p => { Object.assign(p, SHAPES[shape]); });
export const showSubtitles = (on: boolean) => edit(p => { p.hideSubtitles = on ? undefined : true; });

// ---------------------------------------------------------------- finding things
export const findScene = (p: Project, id: string) => p.scenes.find(s => s.id === id);
export const sceneStart = (p: Project, id: string) => { let t = 0; for (const s of p.scenes) { if (s.id === id) return t; t += s.duration; } return 0; };
export function findClip(p: Project, id: string) { for (const scene of p.scenes) for (const actor of scene.actors) { const clip = actor.clips.find(c => c.id === id); if (clip) return { scene, actor, clip }; } }
export function findShot(p: Project, id: string) { for (const scene of p.scenes) { const shot = scene.shots.find(s => s.id === id); if (shot) return { scene, shot }; } }
export function findActor(p: Project, id: string) { for (const scene of p.scenes) { const actor = scene.actors.find(a => a.id === id); if (actor) return { scene, actor }; } }
export function findThing(p: Project, id: string) { for (const scene of p.scenes) { const thing = scene.things?.find(q => q.id === id); if (thing) return { scene, thing }; } }
const exists = (p: Project, s: NonNullable<Selection>) => ({ clip: () => findClip(p, s.id), shot: () => findShot(p, s.id), actor: () => findActor(p, s.id), scene: () => findScene(p, s.id), thing: () => findThing(p, s.id), cue: () => p.cues.find(c => c.id === s.id), audio: () => p.audio.find(a => a.id === s.id) })[s.kind]();
export function here() { const { project: p, time } = get(); let start = 0; for (let i = 0; i < p.scenes.length; i++) { const s = p.scenes[i]; if (time < start + s.duration - 1e-6 || i === p.scenes.length - 1) return { scene: shown(s), start, local: Math.min(time - start, s.duration) }; start += s.duration; } throw new Error('no scene'); }
export const r2 = (v: number) => Math.round(v * 20) / 20;

// ---------------------------------------------------------------- editing
/** Makes room when something runs past the end of its scene. */
const grow = (p: Project, s: Scene, end: number) => { if (end > s.duration) { const extra = Math.ceil((end + 0.5 - s.duration) * 2) / 2, after = sceneStart(p, s.id) + s.duration; s.duration += extra; shift(p, after, extra); } };
/** Sound and subtitles stay with their scene when an earlier scene changes length. */
function shift(p: Project, after: number, by: number) { for (const c of p.cues) if (c.start >= after - 1e-6) { c.start = Math.max(0, c.start + by); c.end += by; } }

export function addActor(char: CharKey) {
  // away from where the others stand now, and from where they will walk to
  const { scene } = here(), taken = scene.actors.flatMap(a => [a.at, ...a.clips.flatMap(c => c.to ?? [])]); let at = { x: 0, z: scene.set === 'treehouse' ? 1.4 : 0.5 };
  for (const x of [0, -1.4, 1.4, -2.4, 2.4]) if (!taken.some(q => Math.hypot(q.x - x, q.z - at.z) < 1)) { at = { x, z: at.z }; break; }
  const a: Actor = { id: char + '-' + uid(), char, at, face: 'camera', clips: [] };
  edit(p => { findScene(p, scene.id)!.actors.push(a); }); set({ sel: { kind: 'actor', id: a.id } });
}
export function addAction(action: ActionKey, char?: CharKey) {
  const { scene, local } = here(), s = get(), chosen = s.sel?.kind === 'actor' ? findActor(s.project, s.sel.id)?.actor : s.sel?.kind === 'clip' ? findClip(s.project, s.sel.id)?.actor : undefined;
  const actor = scene.actors.find(a => (char ? a.char === char : a.id === chosen?.id)) ?? scene.actors.find(a => a.char === chosen?.char) ?? scene.actors[0];
  if (!actor) return say('Add a character to this scene first', true);
  const list = [...actor.clips].sort((a, b) => a.start - b.start); let start = r2(local), i = list.findIndex(c => c.start + c.duration > start + 0.01);
  while (i >= 0 && list[i] && list[i].start < start + 0.35) { start = r2(list[i].start + list[i].duration); i++; } // go after whatever is already there
  if (action === 'play') { // it takes two: the nearest friend who has nothing else to do runs over and joins in
    const me = writtenSpot(actor, start), free = (o: Actor) => o.clips.every(c => c.start + c.duration <= start + 0.05 || c.start >= start + 7);
    const mate = free(actor) ? scene.actors.filter(o => o !== actor && free(o)).map(o => ({ o, at: writtenSpot(o, start) })).sort((p, q) => Math.abs(p.at.x - me.x) - Math.abs(q.at.x - me.x))[0] : undefined;
    if (mate) {
      const wide = playGap(actor.char, mate.o.char); let side = Math.sign(mate.at.x - me.x) || 1; if (Math.abs(me.x + side * wide) > 4.4) side = -side;
      const to = { x: r2(me.x + side * wide), z: me.z }, ready = Math.hypot(mate.at.x - to.x, mate.at.z - to.z) < 0.3, run = ready ? 0 : r2(suggestedDuration('run', mate.at, to, mate.o.char)), at = r2(start + run), duration = suggestedDuration('play', me), id = uid();
      edit(p => { const sc = findScene(p, scene.id)!, A = sc.actors.find(a => a.id === actor.id)!, B = sc.actors.find(a => a.id === mate.o.id)!; if (run) B.clips.push({ id: uid(), action: 'run', start, duration: run, to }); A.clips.push({ id, action, start: at, duration, face: B.id }); B.clips.push({ id: uid(), action, start: at, duration, face: A.id }); grow(p, sc, at + duration); });
      set({ sel: { kind: 'clip', id }, time: sceneStart(get().project, scene.id) + at + 0.02, playing: false }); return;
    }
  }
  const next = i >= 0 ? list[i] : undefined, from = writtenSpot(actor, start), travels = Boolean((ACTIONS as any)[action].travels) && action !== 'jump';
  const branch = (SETS as any)[scene.set].spots.branch, to = action === 'climb' && branch ? { x: branch.x, z: branch.z } : travels ? { x: from.x > 0.6 ? Math.max(from.x - 2.4, -2.6) : Math.min(from.x + 2.4, 2.6), z: from.z } : undefined;
  let duration = r2(suggestedDuration(action, from, to, actor.char)); if (next) duration = Math.max(0.4, Math.min(duration, r2(next.start - start)));
  const clip: ActionClip = { id: uid(), action, start, duration, to };
  const needs = ({ kick: 'ball', stop: 'ball', wand: 'bubblekit', blow: 'bubblekit', splash: 'puddle', catch: 'bubbles', longleaf: 'longleaf', guide: 'boat', flower: 'boat', clear: 'leafheap', pickup: 'goldpebble', listen: 'shell', inpot: 'claypot', popout: 'claypot' } as Partial<Record<ActionKey, ThingKey>>)[action], side = from.x > 2 ? -1 : 1, step = needs === 'puddle' ? 0 : needs === 'goldpebble' ? 0.5 : needs === 'bubbles' ? 1.4 : actor.char === 'kunju' ? 0.55 : needs === 'bubblekit' ? 1.05 : 1; // what the action is done with comes along, unless it is there already
  const thing = needs && !scene.things?.some(q => q.kind === needs || (needs === 'bubbles' && q.kind === 'bubblekit')) && !(needs === 'bubbles' && scene.bubbles) ? { id: uid(), kind: needs, ...(needs === 'boat' ? (action === 'guide' ? AFLOAT : MOOR) : { x: r2(from.x + side * step), z: r2(from.z + (step ? 0.05 : -0.05)) }) } : undefined; const tubby: Thing[] = action !== 'letgo' ? [] : (['tub', 'mangoleaf'] as ThingKey[]).filter(k => !scene.things?.some(q => q.kind === k)).map(kind => ({ id: uid(), kind, x: r2(from.x + side * 0.62), z: r2(from.z + 1) })); if (action === 'letgo') { const at = scene.things?.find(q => q.kind === 'tub') ?? tubby[0]; clip.face = (at?.x ?? 0) < from.x ? 'left' : 'right'; }
  if (needs === 'boat') clip.face = 'boat'; else if (thing && step) clip.face = side > 0 ? 'right' : 'left'; else if (needs === 'leafheap') clip.face = 'camera'; else if (needs === 'ball') clip.face = 'ball'; else if (needs === 'bubbles') clip.face = 'bubble';
  edit(p => { const sc = findScene(p, scene.id)!; if (thing) sc.things = [...(sc.things ?? []), thing]; if (tubby.length) sc.things = [...(sc.things ?? []), ...tubby]; sc.actors.find(a => a.id === actor.id)!.clips.push(clip); grow(p, sc, start + duration); });
  set({ sel: { kind: 'clip', id: clip.id }, time: sceneStart(get().project, scene.id) + Math.min(start + 0.02, scene.duration + 99), playing: false });
}
export function setDestination(id: string, to: Spot) {
  const f = findClip(get().project, id); if (!f) return;
  edit(p => { const { scene, actor, clip } = findClip(p, id)!; clip.to = to; const want = r2(suggestedDuration(clip.action, writtenSpot(actor, clip.start), to, actor.char)), next = actor.clips.filter(c => c.start > clip.start).sort((a, b) => a.start - b.start)[0];
    const extra = next ? clip.start + want - next.start : 0; if (extra > 0) for (const c of actor.clips) if (c.start > clip.start) c.start = r2(c.start + extra); // later actions wait their turn
    clip.duration = want; grow(p, scene, Math.max(...actor.clips.map(c => c.start + c.duration))); }, 'to' + id);
}
/** Puts a bush, a rock or something else to hide behind into the scene: in front of the chosen friend when nothing else stands there. */
export function addThing(kind: ThingKey) {
  const { scene, local } = here(), s = get(), taken = scene.things ?? [], chosen = s.sel?.kind === 'actor' ? s.sel.id : s.sel?.kind === 'clip' ? findClip(s.project, s.sel.id)?.actor.id : undefined, actor = scene.actors.find(a => a.id === chosen), me = actor && writtenSpot(actor, local);
  // the things for drawing with water find their places beside the flat stone
  const slab = taken.find(v => v.kind === 'drawstone');
  const x = [...(me ? [r2(me.x)] : []), 1.8, -1.8, 0, 3.4, -3.4, 5].find(v => !taken.some(q => Math.abs(q.x - v) < 1.2)) ?? 0, z = me && x === r2(me.x) ? r2(Math.min(me.z + 0.5, 2)) : 0.8, id = uid();
  edit(p => { const q = findScene(p, scene.id)!; q.things = [...(q.things ?? []), { id, kind, x, z, ...(kind === 'drawstone' ? { x: 0, z: 3.4 } : kind === 'waterpic' ? { x: r2((slab?.x ?? 0) + 0.1), z: r2((slab?.z ?? 3.4) + 0.12), shape: 'fish' as const, water: [[r2(local + 0.3), 2, 'draw']] as [number, number, 'draw' | 'dry'][] } : kind === 'waterbowl' ? (slab ? { x: r2(slab.x - 0.96), z: r2(slab.z + 0.4) } : { z: 2 }) : kind === 'treeshade' ? (slab ? { x: r2(slab.x + 1.7), z: r2(slab.z - 0.15) } : {}) : kind === 'sunshine' ? { x: 0, z: 0 } : kind === 'tub' ? { x: me ? x : 0, z: 2 } : kind === 'pebble' || kind === 'mangoleaf' || kind === 'coconut' ? (q => ({ x: q ? r2(q.x + (kind === 'pebble' ? -1.3 : 1.4)) : x, z: q ? q.z : 1.6 }))(taken.find(v => v.kind === 'tub')) : kind === 'flatstone' || kind === 'mound' ? { z: me && kind === 'flatstone' ? me.z : 1.6 } : kind === 'breeze' ? (w => ({ ...(w ? { x: w.x, z: w.z } : {}), gusts: [[r2(local + 0.3), 4]] as [number, number][] }))(taken.find(v => v.kind === 'pinwheel')) : kind === 'touchmenot' ? { z: 1.6, flower: true, leaves: [[r2(local + 0.5), 1, 'fold']] as [number, number, 'fold'][] } : kind === 'sunpatch' ? { z: 2.2, show: { start: r2(local), sec: 4 } } : kind === 'pinwheel' ? { z: 1.2 } : kind === 'echo' ? { x: scene.set === 'rocks' ? 3 : Math.min(x + 3, 6), z: -1.2 } : kind === 'boat' ? MOOR : kind === 'channel' ? { x: -3.5, z: 2, long: 7, flow: { level: 0.7 } } : kind === 'shiny' ? { z: 1.2 } : kind === 'paper' ? { x: 0, z: 2.5, size: 0.85 } : kind === 'paintbowl' ? { z: 2.45, hue: taken.some(v => v.kind === 'paintbowl') ? 'yellow' : 'blue' } : kind === 'firefly' ? { x: 0.8 } : kind === 'fireflies' ? { x: 0, z: -0.4 } : kind === 'grandpafish' ? (scene.set === 'underwater' ? { x: 0, z: 0, high: 1.5 } : { x: 0.25, z: -3.6, high: 0.26, size: 1.35 }) : kind === 'goldpebble' ? (scene.set === 'shore' ? { x: 0.45, z: -1.42 } : { z: 0.4 }) : kind === 'ripples' ? { x: 0.45, z: -1.7, stir: { start: r2(local + 0.3), sec: 4 } } : kind === 'butterfly' || kind === 'paru' ? { x: 0.6 } : kind === 'caterpillar' || kind === 'chrysalis' || kind === 'newbutterfly' ? (q => (q ? { x: q.x, z: q.z } : {}))(taken.find(v => v.kind === 'leafplant')) : kind === 'lifecycle' || kind === 'sunbeams' ? { show: { start: r2(local), sec: 6 } } : kind === 'flowerbed' ? { x: Math.max(-2.6, Math.min(2.6, x)), z: 0.9, wilt: 0 } : {}) }]; if (kind === 'sunbeams') q.light = 'behind'; }); set({ sel: { kind: 'thing', id } });
}
export function addShot() {
  const { scene, local } = here(), s = get(), actor = s.sel?.kind === 'actor' ? findActor(s.project, s.sel.id)?.actor : s.sel?.kind === 'clip' ? findClip(s.project, s.sel.id)?.actor : undefined;
  const near = scene.shots.find(q => Math.abs(q.start - local) < 0.3); if (near) { set({ sel: { kind: 'shot', id: near.id } }); return say('There is already a camera shot here'); }
  const shot: Shot = { id: uid(), start: r2(local), framing: actor ? 'medium' : 'group', target: actor && scene.actors.some(a => a.id === actor.id) ? actor.id : 'all', angle: 'front', height: 'eye', move: 'still' };
  edit(p => { findScene(p, scene.id)!.shots.push(shot); }); set({ sel: { kind: 'shot', id: shot.id } });
}
export function addCue() {
  const s = get(), end = totalDuration(s.project), start = r2(Math.min(s.time, end - 0.5)), next = s.project.cues.filter(c => c.start > start).sort((a, b) => a.start - b.start)[0], now = s.project.cues.find(c => c.start <= start && c.end > start);
  if (now) { set({ sel: { kind: 'cue', id: now.id } }); return say('There is already a subtitle here'); }
  const cue = { id: uid(), start, end: r2(Math.min(start + 2.5, end, next?.start ?? 1e9)), text: '' }; edit(p => { p.cues.push(cue); }); set({ sel: { kind: 'cue', id: cue.id } });
}
export function addScene() {
  const { scene } = here(), blank = emptyProject().scenes[0]; blank.set = scene.set; blank.fade = true; if (scene.things) blank.things = scene.things.map(q => ({ ...q, id: uid() }));
  blank.actors = scene.actors.map(a => ({ ...structuredClone(a), id: a.char + '-' + uid(), clips: [] })); blank.shots[0].framing = 'wide';
  const after = sceneStart(get().project, scene.id) + scene.duration;
  edit(p => { p.scenes.splice(p.scenes.findIndex(s => s.id === scene.id) + 1, 0, blank); shift(p, after, blank.duration); }); set({ sel: { kind: 'scene', id: blank.id }, time: after + 0.01 });
}
export function moveScene(id: string, by: number) {
  edit(p => { const i = p.scenes.findIndex(s => s.id === id), j = i + by; if (j < 0 || j >= p.scenes.length) return;
    const starts = new Map(p.scenes.map(s => [s.id, sceneStart(p, s.id)])), owner = p.cues.map(c => [...p.scenes].reverse().find(s => c.start >= starts.get(s.id)! - 1e-6)!.id);
    const [s] = p.scenes.splice(i, 1); p.scenes.splice(j, 0, s); p.cues.forEach((c, n) => { const d = sceneStart(p, owner[n]) - starts.get(owner[n])!; c.start += d; c.end += d; }); });
  set({ time: sceneStart(get().project, id) + 0.01 });
}
export function setSceneDuration(id: string, d: number) { edit(p => { const s = findScene(p, id)!, after = sceneStart(p, id) + s.duration, least = Math.max(1, ...s.actors.flatMap(a => a.clips.map(c => c.start + c.duration)), ...s.shots.map(q => q.start + 0.5)); const v = r2(Math.max(d, least)); shift(p, after, v - s.duration); s.duration = v; }, 'dur' + id); }
export function remove(sel: Selection = get().sel) {
  if (!sel) return; const p0 = get().project;
  if (sel.kind === 'scene' && p0.scenes.length === 1) return say('A project needs at least one scene', true);
  if (sel.kind === 'shot' && findShot(p0, sel.id)?.scene.shots.length === 1) return say('A scene needs at least one camera shot', true);
  edit(p => {
    if (sel.kind === 'clip') { const f = findClip(p, sel.id); if (f) f.actor.clips = f.actor.clips.filter(c => c.id !== sel.id); }
    if (sel.kind === 'actor') { const f = findActor(p, sel.id); if (f) { f.scene.actors = f.scene.actors.filter(a => a.id !== sel.id); for (const s of f.scene.shots) if (s.target === sel.id) s.target = 'all'; for (const a of f.scene.actors) for (const c of a.clips) if (c.face === sel.id) c.face = undefined; } }
    if (sel.kind === 'thing') { const f = findThing(p, sel.id); if (f) f.scene.things = f.scene.things!.filter(q => q.id !== sel.id); }
    if (sel.kind === 'shot') { const f = findShot(p, sel.id); if (f) f.scene.shots = f.scene.shots.filter(s => s.id !== sel.id); }
    if (sel.kind === 'cue') p.cues = p.cues.filter(c => c.id !== sel.id); if (sel.kind === 'audio') p.audio = p.audio.filter(a => a.id !== sel.id);
    if (sel.kind === 'scene') { const a = sceneStart(p, sel.id), d = findScene(p, sel.id)!.duration; p.cues = p.cues.filter(c => c.start < a - 1e-6 || c.start >= a + d - 1e-6); shift(p, a + d, -d); p.scenes = p.scenes.filter(s => s.id !== sel.id); }
  }); set({ sel: null, pick: null });
}
export { get, set };
