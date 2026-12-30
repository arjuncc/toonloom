// Grandpa Fish (the old vala), the golden pebble and the stirred-up water: where they are and what they do. Nothing is drawn here (see sets/fish.ts and
// sets/pond.ts), and every moment can be worked out by itself. After film of real catfish: he glides level with a slow sway of the tail; to turn, the head goes
// first and the body follows in a bow; to look at the ground the nose goes down and the tail up. He is old, so everything is slow and calm.
import { thingOf } from './brook';
import { along } from './toys';
import { spotAt } from './places';
import { clamp, lerp, smooth, type Scene, type Thing } from './types';
import type { Mouth } from './visemes';

const { sin, cos, PI, abs, max, min } = Math;
/** The word cues and sounds use for him. */
export const FISH = 'grandpafish';
export type V3 = [number, number, number];
/** yaw, pitch: which way each part of the body points, s from 0 (snout) to 1 (root of the tail). finL, finR: where his side fins point, as [forwards, up, outwards]. */
export interface FishPose { yaw: (s: number) => number; pitch: (s: number) => number; roll: number; tail: number; lid: number; squint: number; smile: number; brow: number; sad: number; lookX: number; lookY: number; mouth: Mouth; finL: V3; finR: V3 }
/** What he can do, as the settings panel offers it. */
export const FISHY = { greet: 'Wave a fin', tell: 'Tell a story', wait: 'Wait, slowly!', laugh: 'Laugh', nod: 'Nod', look: 'Look down', nudge: 'Push the pebble', circle: 'Swim in a small circle', surprise: 'Get a surprise', shy: 'Feel shy', sleep: 'Sleep' } as const;
export type Fishy = keyof typeof FISHY;
export const fishOf = (scene: Scene) => thingOf(scene, 'grandpafish');
/** How long he is, in cat-lengths. */
export const FISH_LONG = 2.1;

const SIDEWAYS = 1.08; // how far he turns when he swims to the left or right: not quite from the side, so that his face is seen
const REST: V3 = [-0.86, -0.34, 0.42];
/** Where his middle is, without the small ups and downs. */
function place(q: Thing, t: number): V3 { return (q.fly?.length ? along(q.fly, t) : [q.x, q.high ?? 0, q.z]) as V3; }
const acts = (q: Thing, t: number) => (q.acts ?? []).filter(a => t >= a[0] && t < a[0] + a[1]).map(([start, sec, what]) => { const u = t - start; return { what, u, sec, k: smooth(u / 0.5) * smooth((sec - u) / 0.5) }; });
/** Which way he wants to look at this moment: 0 towards us, positive to the left. */
function wish(q: Thing, t: number): number {
  const a = place(q, t - 0.15), b = place(q, t + 0.15), v = (b[0] - a[0]) / 0.3, looks = q.looks, said = looks?.length ? [...looks].reverse().find(l => t >= l[0])?.[1] ?? looks[0][1] : undefined, still = said === 'camera' ? 0 : said === 'left' ? 0.8 : said === 'right' ? -0.8 : q.flip ? -0.62 : 0.62;
  return abs(v) > 0.12 && said !== 'camera' ? (v < 0 ? SIDEWAYS : -SIDEWAYS) : still;
}
/** The same, turned to slowly. */
function heading(q: Thing, t: number) { let s = 0, w = 0; for (let i = -7; i <= 7; i++) { const g = Math.exp(-((i / 4) ** 2)); s += g * wish(q, t + i * 0.09); w += g; } const c = q.acts?.find(a => a[2] === 'circle' && t > a[0] - 1); return s / w + (c ? 2 * PI * smooth((t - c[0]) / c[1]) : 0); }

export interface FishNow { x: number; y: number; z: number; size: number; pose: FishPose; fast: number }
const SHUT: Mouth = { open: 0, round: 0, wide: 0, teeth: 0, tongue: 0 };
/** mouth, says: his words, worked out by whoever draws him. */
export function fishAt(scene: Scene, t: number, mouth: Mouth = SHUT, says = 0): FishNow | undefined {
  const q = fishOf(scene); if (!q || t < (q.from ?? -1e9) || t >= (q.until ?? 1e9)) return; let [x, y, z] = place(q, t); const a = place(q, t - 0.15), b = place(q, t + 0.15), fast = clamp(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3 / 1.1, 0, 1), rise = clamp((b[1] - a[1]) / 0.3, -0.8, 0.8) * 0.55, now = acts(q, t), of = (w: Fishy) => now.find(o => o.what === w), K = (w: Fishy) => of(w)?.k ?? 0;
  const ring = of('circle'); let round = 0; if (ring) { const u = smooth(ring.u / ring.sec) * 2 * PI, side = q.flip ? -1 : 1; x += 0.62 * side * sin(u) * -1; z += 0.5 * (cos(u) - 1); y += 0.05 * sin(u * 2); round = ring.k; }
  y += 0.028 * sin(t * 1.25); const go = lerp(0.42, 1, max(fast, round)), w = t * lerp(1.9, 3.1, max(fast, round) > 0.4 ? 1 : 0), beat = (hz: number, at = 0) => sin((t + at) * hz * 2 * PI);
  const laugh = K('laugh'), h = abs(beat(1.9)) * laugh, tell = max(K('tell'), says * 0.8), wait = K('wait'), greet = K('greet'), nudge = K('nudge'), look = K('look'), shy = K('shy'), wow = K('surprise'), sleep = K('sleep'), nod = K('nod');
  const up = 0.3 * tell + 0.34 * greet + 0.36 * laugh + 0.3 * wait + 0.42 * wow + 0.2 * shy, head = rise - 0.55 * nudge - 0.42 * look + 0.1 * laugh + 0.05 * sin(t * 2.4) * tell + 0.12 * beat(0.9) * nod - 0.2 * shy - 0.12 * sleep + 0.06 * wow; // up: his chest lifts and the tail hangs, as when he talks on the sheets
  const pose: FishPose = {
    yaw: s => heading(q, t - 0.62 * s) + 0.34 * go * s * s * sin(w - s * 2.6) + (s < 0.2 ? 0.05 * sin(t * 0.7) : 0),
    pitch: s => lerp(head, rise + up * 1.9 - 0.62 * nudge - 0.4 * look, smooth((s - 0.08) / 0.26)) - up * 2.1 * smooth((s - 0.55) / 0.45), // chest up, tail level again: the bow of the talking sheets
    roll: 0.03 * sin(t * 0.9) + 0.05 * laugh * beat(1.9), tail: 0.5 * go * sin(w - 3.1),
    lid: max(sleep, -0.9 * wow, 0), squint: laugh, smile: clamp(0.5 + 0.4 * laugh + 0.3 * greet - 0.5 * wow, 0, 1), brow: 0.9 * wow + 0.35 * greet + 0.25 * tell * (0.5 + 0.5 * sin(t * 1.7)) - 0.1 * wait, sad: 0.5 * shy,
    lookX: 0.25 * sin(t * 0.6) * (1 - max(nudge, look)), lookY: -0.8 * max(look, nudge) - 0.4 * shy, mouth, finL: REST, finR: REST };
  if (wow) pose.lid = -0.9 * wow; if (laugh > 0.05 && mouth.open < 0.1) pose.mouth = { ...mouth, open: 0.45 * laugh + 0.3 * h, wide: 0.3 }; if (wow > 0.05 && mouth.open < 0.1) pose.mouth = { ...mouth, open: 0.5 * wow, round: wow };
  const row = 0.2 * sin(t * 1.9) * go, to = (v: V3, e: V3, k: number): V3 => [lerp(v[0], e[0], k), lerp(v[1], e[1], k), lerp(v[2], e[2], k)], front = heading(q, t) > 0 ? 'finL' : 'finR', far = front === 'finR' ? 'finL' : 'finR';
  // near: the fin on our side when he looks left or right; the other one shows in front of his chest
  let near: V3 = [REST[0], REST[1] + row, REST[2]], off: V3 = [REST[0], REST[1] + row, REST[2]]; const j = 0.12 * sin(t * 2.6);
  off = to(off, [0.62, 0.1 + j, 0.62], tell); near = to(near, [-0.35, -0.5 - j, 0.5], tell); off = to(off, [0.5, 0.72 + 0.32 * beat(1.25), 0.55], greet); off = to(off, [0.62, 0.5 + 0.04 * sin(t * 2), 0.5], wait); near = to(near, [0.2, 0.05, 0.75], wait * 0.7); near = to(near, [0.5, -0.45 + 0.1 * h, 0.2], laugh); off = to(off, [0.5, -0.4, 0.25], laugh); off = to(off, [0.75, 0.35, 0.2], shy); near = to(near, [0, 0.35, 0.95], wow); off = to(off, [0, 0.35, 0.95], wow);
  pose[far] = off; pose[front] = near; return { x, y, z, size: q.size ?? 1, pose, fast };
}
/** The point of his snout: what he pushes with. */
export function snoutAt(f: FishNow): V3 { const k = (f.size * FISH_LONG) / 455, y = f.pose.yaw(0.1), p = f.pose.pitch(0.1); return [f.x - sin(y) * cos(p) * 115 * k, f.y + sin(p) * 115 * k, f.z + cos(y) * cos(p) * 115 * k]; }

// ------------------------------------------------------------------ the golden pebble
const picks = (scene: Scene) => scene.actors.flatMap(a => a.clips.filter(c => c.action === 'pickup').map(c => ({ a, c }))).sort((p, q) => p.c.start - q.c.start);
/** Does Minnu hold it now? */
export const gemTaken = (scene: Scene, t: number) => picks(scene).some(({ c }) => t >= c.start + (c.held ? 0 : 0.85) && t < c.start + c.duration + 0.15); // the paw lets go a moment after the movement has ended
/** From the point of his snout to the middle of the pebble when they touch. */
const TOUCH = 0.16;
export interface Stone { x: number; y: number; z: number; size: number; shine: number; turn: number }
export function stoneAt(scene: Scene, t: number): Stone | undefined { const q = thingOf(scene, 'goldpebble'); if (!q || t < (q.from ?? -1e9) || t >= (q.until ?? 1e9)) return; let [x, y, z] = place(q, t); const x0 = q.fly?.length ? q.fly[0][1] : q.x;
  const f = fishOf(scene); for (const [a, sec, what] of f?.acts ?? []) if (what === 'nudge' && t > a + 0.5) { // while he nudges, his mouth pushes it along
    const end = min(t, a + sec - 0.3), at = (u: number) => { const n = fishAt(scene, u); if (!n) return; const [sx, sy, sz] = snoutAt(n); return sy < 0.5 && abs(sz - z) < 1 ? { sx, way: Math.sign(sx - n.x) } : undefined; };
    for (let u = a + 0.5; ; u = min(end, u + 0.1)) { const n = at(u); if (n) { const to = n.sx + n.way * TOUCH; if (n.way > 0 ? to > x && to < x + 0.5 : to < x && to > x - 0.5) x = to; } if (u >= end) break; } }
  for (const { a, c } of picks(scene)) if (t >= c.start + c.duration) { const p = spotAt(a, scene, c.start), s = c.face === 'left' ? -1 : c.face === 'right' ? 1 : Math.sign(x - p.x) || 1; [x, y, z] = [p.x + 0.74 * s, 0, p.z + 0.12]; } // she has put it down in front of her
  return { x, y, z, size: q.size ?? 1, shine: 0.75 + 0.25 * sin(t * 2.6), turn: (x0 - x) * -3.2 }; }

// ------------------------------------------------------------------ the stirred-up water
/** murk: how cloudy it is (0 clear, 1 nothing can be seen through it); rings: how much the surface still moves. */
export function stirAt(scene: Scene, t: number): { x: number; z: number; murk: number; rings: { x: number; age: number; strong: number }[] } | undefined {
  const q = thingOf(scene, 'ripples'); if (!q) return; const s = q.stir ?? { start: 0.5, sec: 6 }, a = s.start ?? 0, clear = s.clear ?? 3, u = t - a, murk = (s.from ?? 0) > 0 && u < 0 ? s.from! : u < 0 ? 0 : max(smooth(u / 1.2), (s.from ?? 0)) * (1 - smooth((u - s.sec) / clear));
  const rings: { x: number; age: number; strong: number }[] = []; for (const [at, dx, strong] of q.splashes ?? [[a, 0, 1], [a + 0.7, 0.25, 0.7], [a + 1.6, -0.2, 0.8], [a + 2.6, 0.1, 0.5]] as [number, number, number][]) if (t >= at && t < at + 4.2) rings.push({ x: dx, age: t - at, strong });
  return { x: q.x, z: q.z, murk, rings };
}
/** What `face` can name here. */
export function pondSpot(scene: Scene, what: string, t: number): { x: number; y: number; z: number } | undefined {
  const bank = scene.set === 'shore', q = what === FISH ? fishAt(scene, t) : what === 'goldpebble' ? stoneAt(scene, t) : undefined, r = q ?? thingOf(scene, 'ripples'); if (!r) return; const y = 'y' in r ? r.y : 0;
  return bank && r.z < -0.6 ? { x: r.x, y: y + (what === FISH ? 0.95 : 0.35), z: 0.5 } : { x: r.x, y: y + 0.1, z: r.z }; // from the bank they look across to it, not away from us
}
export const PONDS = [FISH, 'goldpebble', 'ripples'];
