// The river (ref-img/backgrounds/bridge.png): where things are in the picture, how high the bridge is, and what the little boat is doing.
// Nothing is drawn here. Like the mango garden the whole place is one picture seen from one spot; the friends stand on the grass right of the bridge, and the water is in front of them.
import { clamp, lerp, smooth, type ActionClip, type Actor, type Scene, type Spot } from './types';
import type { Pic } from './orchard';

const { sin, max, hypot, PI } = Math;
/** The picture without the boat, which is a thing of its own: see Pic in orchard.ts. */
export const RIVER: Pic = { w: 2530, h: 1512, x: 2150, floor: 927, sky: 618, s: 128, far: 10 };
const EYE = (RIVER.floor - RIVER.sky) / RIVER.s;
/** The water lies this much lower than the grass. In front of BANK the grass ends. */
export const WATER = -0.35, BANK = 1.45;

// ------------------------------------------------------------------ the bridge
/** The middle of the planks, in dots of the picture, and dots per cat-length there: near the camera it is larger. */
const DECK = [[860, 1142], [987, 1063], [1213, 977], [1373, 940], [1560, 925], [1760, 942]].map(([px, py]) => { const k = 224 - 0.1 * (px - 860); return { x: (px - RIVER.x) / k, y: EYE - (py - RIVER.sky) / k, z: 10 - (RIVER.s * RIVER.far) / k }; });
export const DECK_NEAR: Spot = { x: DECK[0].x, z: DECK[0].z }, DECK_END: Spot = { x: DECK[DECK.length - 1].x, z: DECK[DECK.length - 1].z };
const along = (x: number, v: 'y' | 'z') => { if (x <= DECK[0].x) return DECK[0][v]; for (let i = 1; i < DECK.length; i++) if (x < DECK[i].x) return lerp(DECK[i - 1][v], DECK[i][v], (x - DECK[i - 1].x) / (DECK[i].x - DECK[i - 1].x)); return DECK[DECK.length - 1][v]; };
export const deckHeight = (x: number) => (x >= DECK_END.x ? 0 : max(0, along(x, 'y'))), deckZ = (x: number) => along(x, 'z');

// ------------------------------------------------------------------ the boat
/** Seconds after "Push the boat with the leaf" begins until the leaf touches it, and after "Put a flower in the boat" until the flower leaves the paw. */
export const NUDGE = 1.0, LETGO = 0.95, DROP = 0.42;
/** Where the boat lies against the bank. */
export const MOOR: Spot = { x: 0.8, z: 2.63 };
/** And where it floats, out by the lotus flowers, when it has to be fetched. */
export const AFLOAT: Spot = { x: -0.62, z: 4.0 };
export interface Boat { x: number; y: number; z: number; tilt: number; turn: number; speed: number }
/** Where the boat is: it lies where it was put until the water or a leaf moves it, and it always rocks a little. */
export function boatAt(scene: Scene, t: number): Boat | undefined {
  const q = scene.things?.find(k => k.kind === 'boat'); if (!q) return; let at: Spot = { x: q.x, z: q.z }, turn = 0, speed = 0, knock = 0;
  const all = [...(q.roll ? [q.roll, ...(q.roll.then ?? [])] : []).map(r => ({ start: r.start ?? 0, to: r.to, sec: r.sec, even: r.even })), ...scene.actors.flatMap(a => a.clips.filter(c => c.action === 'guide').map(c => ({ start: c.start + (c.held ? 0.5 : NUDGE), to: c.ball?.to ?? MOOR, sec: c.ball?.sec, even: c.ball?.even })))].sort((a, b) => a.start - b.start);
  for (let i = 0; i < all.length && all[i].start <= t; i++) {
    const r = all[i], d = hypot(r.to.x - at.x, r.to.z - at.z), T = r.sec ?? 1 + d / 0.55, u = clamp((t - r.start) / T, 0, 1), stop = all[i + 1] ? clamp((all[i + 1].start - r.start) / T, 0, 1) : 1, way = (v: number) => (r.even === 'all' ? v : r.even === 'out' ? lerp(v * v, smooth(v), 0.45) : smooth(v)), k = way(Math.min(u, stop));
    if (i === all.length - 1 || all[i + 1].start > t) { turn = sin(PI * u) * Math.sign(r.to.x - at.x) * (d > 0.3 ? 1 : 0); speed = u < 1 ? (d / T) * sin(PI * u) : 0; const v = t - r.start - T; if (v > 0 && v < 2.5 && Math.abs(r.to.z - MOOR.z) < 0.35) knock = Math.exp(-v * 2.2) * sin(v * 11) * 0.06; } // it bumps softly against the bank
    at = { x: lerp(at.x, r.to.x, k), z: lerp(at.z, r.to.z, k) };
  }
  return { x: at.x, z: at.z, y: WATER + 0.016 * sin(t * 1.9) + 0.008 * sin(t * 3.1 + 1), tilt: 0.022 * sin(t * 1.4 + 0.6) + 0.012 * sin(t * 2.6) + knock - 0.03 * turn, turn, speed };
}
/** The flower for the boat: in the paw of whoever brings it, on its way down (k from 0 to 1), or in the boat. */
export interface Bloom { is: 'paw' | 'falls' | 'boat'; by?: Actor; clip?: ActionClip; k: number }
export function bloomAt(scene: Scene, t: number): Bloom | undefined {
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'flower') { const u = t - c.start; if (u >= 0 && u < LETGO) return { is: 'paw', by: a, clip: c, k: smooth((u - 0.2) / 0.15) }; if (u >= LETGO && u < LETGO + DROP) return { is: 'falls', by: a, clip: c, k: (u - LETGO) / DROP }; if (u >= LETGO + DROP) return { is: 'boat', k: u - LETGO - DROP }; }
  return scene.things?.some(q => q.kind === 'boat' && q.flower) ? { is: 'boat', k: 9 } : undefined;
}
/** The long leaf lies on the grass until somebody picks it up. */
export const LIFT = 0.5; // and lies there again when the work is done
export const leafTaken = (scene: Scene, t: number) => scene.actors.some(a => { const c = a.clips.filter(q => (q.action === 'longleaf' && t >= q.start + LIFT) || (q.action === 'guide' && t >= q.start)).pop(); return Boolean(c) && !(c!.action === 'guide' && t >= c!.start + c!.duration); });
