// Paru the butterfly, the caterpillar, its leafy plant, the chrysalis and the new butterfly that comes out of it: where they are and what they do.
// Nothing is drawn here (see sets/life.ts), and every moment can be worked out by itself.
import { FLOATLOOKS, floatSpot } from './float';
import { SHINES, shineSpot } from './shine';
import { along } from './toys';
import { butterflyAt, thingOf, type Fly } from './brook';
import { clamp, lerp, smooth, type Scene, type Thing } from './types';

const { sin, cos, abs, max, min } = Math;
/** The word cues and sounds use for Paru. */
export const PARU = 'paru';
export const LIFE = ['leafplant', 'caterpillar', 'chrysalis', 'newbutterfly', 'paru'] as const;

// ------------------------------------------------------------------ the plant
/** Places on the plant, in cat-lengths from its foot: the big leaf from the stem to its tip, and where the chrysalis hangs from the twig. */
export const LEAF = { from: [-0.05, 0.86], mid: [-0.62, 1.12], tip: [-1.34, 0.9] } as const, HANG = [0.68, 1.72] as const;
/** A point on the big leaf: u 0 at the stem, 1 at the tip. */
export function onLeaf(u: number) { const { from: a, mid: b, tip: c } = LEAF, v = 1 - u; return { x: v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], y: v * v * a[1] + 2 * v * u * b[1] + u * u * c[1], slope: Math.atan2(2 * v * (b[1] - a[1]) + 2 * u * (c[1] - b[1]), 2 * v * (b[0] - a[0]) + 2 * u * (c[0] - b[0])) }; }
/** How much of the leaf's tip is eaten, 0 to 1. */
export const eatenAt = (q: Thing, t: number) => { const e = q.eat; return e ? lerp(q.eaten ?? 0, e.to ?? 1, clamp((t - (e.start ?? 0)) / e.sec, 0, 1)) : q.eaten ?? 0; };
const here = (q: Thing, t: number) => t >= (q.from ?? -1e9) && t < (q.until ?? 1e9);
const near = (scene: Scene, q: Thing) => { const p = thingOf(scene, 'leafplant'); return p && abs(p.x - q.x) < 2.5 ? p : undefined; };

// ------------------------------------------------------------------ the caterpillar
export interface Worm { x: number; y: number; z: number; turn: number; size: number; going: number; way: number; munch: number }
/** Where the caterpillar's middle is, on the leaf or on the ground. going: how far it has crept, for its steps; way: how fast; munch: 1 while it eats. */
export function wormAt(scene: Scene, t: number): Worm | undefined {
  const q = thingOf(scene, 'caterpillar'); if (!q || !here(q, t)) return; const p = near(scene, q), k = p?.size ?? 1, path = q.crawl ?? (p ? [[0, 0.55]] as [number, number][] : [[0, 0]] as [number, number][]);
  const at = (s: number) => { if (s <= path[0][0]) return path[0][1]; for (let i = 1; i < path.length; i++) if (s < path[i][0]) return lerp(path[i - 1][1], path[i][1], smooth((s - path[i - 1][0]) / (path[i][0] - path[i - 1][0]))); return path[path.length - 1][1]; };
  const u = at(t), fast = clamp(abs(at(t + 0.1) - at(t - 0.1)) * 70, 0, 1), size = (q.size ?? 1) * (p ? k : 1), eats = p?.eat ? smooth((t - (p.eat.start ?? 0)) / 0.3) * smooth(((p.eat.start ?? 0) + p.eat.sec - t) / 0.3) : 0, way = fast * (1 - 0.7 * eats);
  if (p) { const l = onLeaf(u), s = p.flip ? -1 : 1; return { x: p.x + l.x * k * s, y: l.y * k, z: p.z, turn: l.slope, size, going: u * 14, way, munch: eats }; }
  return { x: q.x - u, y: 0, z: q.z, turn: Math.PI, size, going: u * 14, way, munch: 0 };
}

// ------------------------------------------------------------------ the chrysalis
export const CASE = { tall: 0.56, wide: 0.3 };
/** open: 0 closed, 1 split and empty; rock: how it moves before that; glow: the light in the split. x, y: where it hangs from. */
export function caseAt(scene: Scene, t: number) {
  const q = thingOf(scene, 'chrysalis'); if (!q || !here(q, t)) return; const p = near(scene, q), k = (p?.size ?? 1) * (q.size ?? 1), s = p?.flip ? -1 : 1, h = q.hatch, u = h ? clamp((t - (h.start ?? 0)) / h.sec, 0, 1) : q.empty ? 1 : 0, busy = h ? smooth(u / 0.12) * (1 - smooth((u - 0.5) / 0.2)) : 0;
  return { x: p ? p.x + HANG[0] * (p.size ?? 1) * s : q.x, y: p ? HANG[1] * (p.size ?? 1) : 1.72 * k, z: p ? p.z : q.z, size: k, u, crack: smooth((u - 0.08) / 0.32), open: smooth((u - 0.38) / 0.24), rock: 0.018 * sin(t * 1.3) + 0.07 * busy * sin(t * 7.5) * (0.5 + 0.5 * sin(t * 1.9)), glow: busy };
}

// ------------------------------------------------------------------ the new butterfly
export interface Young extends Fly { out: number; spread: number; hangs: number; size: number }
/** How far below the twig the new butterfly's middle hangs, holding on to the empty case. */
export const HOLDS = 0.82, YOUNG = 0.78;
/** out: 0 still inside, 1 quite out; spread: how far the soft wings have opened; hangs: 1 while it holds on to the case. */
export function youngAt(scene: Scene, t: number): Young | undefined {
  const q = thingOf(scene, 'newbutterfly'); if (!q) return; const c = caseAt(scene, t), size = YOUNG * (q.size ?? 1), w = q.spread, spread = w ? smooth((t - (w.start ?? 0)) / w.sec) : q.soft ? 0 : 1;
  if (c && !(q.fly?.length)) { const out = c.u >= 1 && !thingOf(scene, 'chrysalis')!.hatch ? 1 : smooth((c.u - 0.42) / 0.55), r = sin(c.rock) * 0.5; return { x: c.x + r * HOLDS * c.size, y: c.y - lerp(0.33, HOLDS, out) * c.size, z: c.z + 0.02, way: 0, rest: 1, out, spread, hangs: 1, size: size * lerp(0.62, 1, out) * c.size }; }
  const f = flight(q, t), first = q.fly?.[0], hold = c && first ? 1 - smooth((t - first[0]) / 0.5) : 0; return { ...f, out: 1, spread, hangs: hold, size };
}
export function flight(q: Thing, t: number): Fly {
  const at = (u: number) => (q.fly?.length ? along(q.fly, u) : [q.x + 0.75 * sin(u * 0.62) + 0.2 * sin(u * 1.9), 1.55 + 0.26 * sin(u * 1.1) + 0.12 * sin(u * 2.7), q.z + 0.15 * cos(u * 0.8)]), [x, y, z] = at(t), a = at(t - 0.2), b = at(t + 0.2), v = (b[0] - a[0]) / 0.4, all = abs(v) + abs(b[1] - a[1]) / 0.4, rest = 1 - smooth(all / 0.35);
  return { x: x + 0.03 * sin(t * 2.3) * (1 - rest), y: y + 0.055 * sin(t * 3.4) * (1 - rest * 0.85), z, way: clamp(v / 0.9, -1, 1), rest };
}
/** Paru. When she stays in one place she hovers, and looks to the left, or to the right if she is turned round. */
export function paruAt(scene: Scene, t: number): Fly | undefined { const q = thingOf(scene, 'paru'); return q && flight(q, t); }
/** How far the wings are open, 0.12 (shut) to 1. sits: 1 when it sits or hangs quietly and only opens and shuts them slowly. */
export const beat = (f: Fly, t: number, sits: number) => { const fast = 0.7 + 0.3 * sin(t * 15), hover = 0.76 + 0.24 * sin(t * 9), slow = 0.7 + 0.3 * sin(t * 2.4); return lerp(lerp(fast, hover, f.rest), slow, sits); };

/** Where the firefly is. Without a way of its own it hovers about, or sits still if it sits or hides behind leaves. */
export function fireflyAt(scene: Scene, t: number): (Fly & { q: Thing }) | undefined { const q = thingOf(scene, 'firefly'); if (!q) return; const y = q.high ?? 1.1; return { ...(q.fly?.length || !(q.sits || q.hid || q.leaf) ? flight(q, t) : { x: q.x, y, z: q.z, way: 0, rest: 1 }), q }; }

/** What `face` can name here, as a point to look at. */
export function lifeSpot(scene: Scene, what: string | undefined, t: number): { x: number; y: number; z: number } | undefined {
  if (what && SHINES.includes(what)) return shineSpot(scene, what, t);
  if (what && FLOATLOOKS.includes(what)) return floatSpot(scene, what, t);
  if (what === 'butterfly') return butterflyAt(scene, t); if (what === 'paru') return paruAt(scene, t); if (what === 'firefly') return fireflyAt(scene, t);
  if (what === 'newbutterfly') return youngAt(scene, t); if (what !== 'plant') return; const sown = scene.things?.find(o => o.kind === 'beanbed'); if (sown) return { x: sown.x, y: 0.42 * (sown.size ?? 1), z: sown.z };
  const c = caseAt(scene, t); if (c) return { x: c.x, y: c.y - 0.3, z: c.z }; const w = wormAt(scene, t); if (w) return { x: w.x, y: w.y + 0.2, z: w.z }; const p = thingOf(scene, 'leafplant'); if (!p) { const m = scene.things?.find(o => o.kind === 'touchmenot' && o.flower) ?? thingOf(scene, 'touchmenot'); return m && { x: m.x, y: 0.5 * (m.size ?? 1), z: m.z }; } return { x: p.x + LEAF.mid[0], y: 1, z: p.z };
}
export const LOOKS = [...FLOATLOOKS, 'butterfly', 'paru', 'newbutterfly', 'plant', 'firefly', 'shiny', 'lightspot'];

// ------------------------------------------------------------------ days go by
export interface Hour { night: number; gold: number; up: number; moon: number }
/** Weather "the days go by": one evening, night and morning for about every 2.4 seconds. night, gold: how much of each light; up: the sun's way over the sky; moon: the same for the moon. */
export function hourAt(scene: Scene, t: number): Hour | undefined {
  if (scene.weather !== 'dayspass') return; const days = max(1, Math.round(scene.duration / 2.4)), f = clamp(t / scene.duration, 0, 1) * days, u = f - Math.floor(min(f, days - 1e-6)); // each begins and ends at noon
  const night = smooth((u - 0.26) / 0.16) * (1 - smooth((u - 0.6) / 0.16)), gold = smooth((u - 0.08) / 0.18) * (1 - smooth((u - 0.32) / 0.14)) + smooth((u - 0.58) / 0.12) * (1 - smooth((u - 0.76) / 0.2));
  return { night, gold: clamp(gold, 0, 1), up: u < 0.5 ? 0.5 + u * 1.5 : (u - 1) * 1.5 + 0.5, moon: (u - 0.28) / 0.46 };
}
