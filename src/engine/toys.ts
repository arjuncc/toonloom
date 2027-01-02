// What the ball, the bubbles and the weather do, worked out from what the friends do. Nothing is drawn here (see sets/toys.ts), and nothing is
// remembered: every moment can be worked out by itself, so playing, jumping and saving always give the same picture.
import { spotAt } from './places';
import { clamp, lerp, smooth, type ActionClip, type Actor, type Scene, type Spot } from './types';

const { sin, exp, abs, max, min, floor, hypot, sign } = Math;
const chance = (n: number) => { const x = sin(n * 91.7 + 4.3) * 43758.5; return x - floor(x); };

// ------------------------------------------------------------------ the ball
export const BALL = 0.29; // half as wide as it is
/** Seconds after "Push the ball" begins until the ball is touched. */
export const kickAt = (char: string) => (char === 'kunju' ? 0.5 : 0.55);
export interface Ball { x: number; y: number; z: number; turn: number }
const rollTime = (d: number) => 0.4 + d / 2.4;
/** Where the ball is: it lies where it was put until somebody pushes it, rolls, gets slower and stops. */
export function ballAt(scene: Scene, t: number): Ball | undefined {
  const q = scene.things?.find(k => k.kind === 'ball'); if (!q) return; let at: Spot = { x: q.x, z: q.z }, turn = 0, hop = 0;
  const all = [...(q.roll ? [q.roll, ...(q.roll.then ?? [])] : []).map(r => ({ start: r.start ?? 0, to: r.to as Spot | undefined, sec: r.sec, even: r.even, by: undefined as Actor | undefined })), ...scene.actors.flatMap(a => a.clips.filter(c => c.action === 'kick').map(c => ({ start: c.start + kickAt(a.char), to: c.ball?.to, sec: c.ball?.sec, even: c.ball?.even, by: a as Actor | undefined })))].sort((a, b) => a.start - b.start);
  for (let i = 0; i < all.length && all[i].start <= t; i++) {
    const r = all[i]; if (r.by && abs(spotAt(r.by, scene, r.start).x - at.x) > 1.9) continue; // pushes only what is near
    const end = min(t, all[i + 1]?.start ?? Infinity), side = r.by ? sign(at.x - spotAt(r.by, scene, r.start).x) || 1 : 1, to = r.to ?? { x: clamp(at.x + 2.2 * side, -6.6, 6.6), z: at.z }, d = hypot(to.x - at.x, to.z - at.z), u = clamp((end - r.start) / (r.sec ?? rollTime(d)), 0, 1);
    const slow = 1 - (1 - u) ** 2, k = r.even === 'all' ? u : r.even === 'out' ? u * u * 0.55 + u * 0.45 : slow, x = lerp(at.x, to.x, k), z = lerp(at.z, to.z, k);
    turn -= ((x - at.x) + 0.45 * (z - at.z) * (sign(to.x - at.x) || 1)) / BALL; hop = u < 1 ? 0.02 * abs(sin(u * (r.sec ?? rollTime(d)) * 7)) * (r.even ? 1 : 1 - u) : 0; at = { x, z };
  }
  return { ...at, y: BALL + 0.02 + hop, turn };
}

// ------------------------------------------------------------------ the bubble bottle and its wand
/** How far in front of Minnu the bottle stands, and where the ring of the wand is when she blows: ahead of her, and up. */
export const KIT = 1.05, RING = { ahead: 1.12, up: 0.82 };
export interface Wand { hold: number; dip: number; up: number; blow: number }
/** What the paw with the wand does. dip: the ring is in the bottle, up: at her mouth. A scene can begin or end with the wand in her paw. */
export function wandAt(c: { action: string; dip?: number }, u: number, dur: number, begun: boolean, open: boolean): Wand {
  const back = open ? 0 : smooth((u - dur + 0.62) / 0.3), off = open ? 0 : smooth((u - dur + 0.3) / 0.28), take = begun ? 1 : smooth(u / 0.4), hold = take * (1 - off);
  if (c.action === 'wand') { const up = begun ? 1 : smooth((u - 0.65) / 0.6); return { hold, dip: (begun ? 0 : 1 - up) + back, up: up * (1 - back), blow: 0 }; }
  const D = blowAfter(c, dur), into = begun ? smooth(u / 0.45) : 1, up = smooth((u - D + 0.65) / 0.55);
  return { hold, dip: max(into * (1 - up), back), up: max(1 - into, up) * (1 - back), blow: smooth((u - D) / 0.2) * (1 - smooth((u - (open ? dur + 1 : dur - 0.8)) / 0.2)) };
}
/** Seconds until she begins to blow. */
export const blowAfter = (c: { dip?: number }, dur: number) => c.dip ?? min(1.9, dur * 0.4);
const isWand = (c: ActionClip) => c.action === 'blow' || c.action === 'wand';
/** Does she hold the wand already when this begins, and does she keep it? So it is next to another part with the wand, and at the edges of a scene. */
export const wandClip = (scene: Scene, c: ActionClip) => { const end = c.start + c.duration, near = scene.actors.flatMap(a => (a.clips.includes(c) ? a.clips.filter(q => q !== c && isWand(q)) : [])); return { begun: c.start < 0.03 || near.some(q => abs(q.start + q.duration - c.start) < 0.06), open: end > scene.duration - 0.03 || near.some(q => abs(q.start - end) < 0.06) }; };
/** Is somebody holding the wand of this bottle? Then it does not stand in it. */
export const wandTaken = (scene: Scene, t: number) => scene.actors.some(a => a.clips.some(c => { if (!isWand(c) || t < c.start || t >= c.start + c.duration) return false; const { begun, open } = wandClip(scene, c); return wandAt(c, t - c.start, c.duration, begun, open).hold > 0.5; }));

// ------------------------------------------------------------------ the bubbles
/** x, y, z: its middle; r: half its width; pop: 0 while it floats, then up to 1 while it bursts. */
export interface Float { x: number; y: number; z: number; r: number; pop: number; seed: number }
export const POP = 0.4;
/** A place on a smooth line through points that each have their own time. */
export function along(p: [number, number, number, number][], t: number) {
  if (t <= p[0][0]) return p[0].slice(1); const n = p.length - 1; if (t >= p[n][0]) return p[n].slice(1); let i = 0; while (p[i + 1][0] < t) i++;
  const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n, i + 2)], L = c[0] - b[0], k = (t - b[0]) / L; return [1, 2, 3].map(j => { const m0 = i ? ((c[j] - a[j]) / (c[0] - a[0])) * L : (c[j] - b[j]) * 0.6, m1 = i < n - 1 ? ((d[j] - b[j]) / (d[0] - b[0])) * L : (c[j] - b[j]) * 0.6, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j] + (k3 - k2) * m1; });
}
export function bubblesAt(scene: Scene, t: number): Float[] {
  const out: Float[] = [], put = (x: number, y: number, z: number, r: number, age: number, life: number, seed: number) => { if (age >= 0 && age < life + POP && r > 0.004) out.push({ x, y, z, r, pop: age > life ? (age - life) / POP : 0, seed }); };
  (scene.bubbles ?? []).forEach((b, i) => { // those with a way of their own
    const first = b.path[0][0], last = b.path[b.path.length - 1][0], age = t - first, life = b.stays ? 1e6 : last - first; if (age < 0 || age > life + POP) return; const [x, y, z] = along(b.path, min(t, last)), w = smooth(age / 1.5) * (b.stays ? 1 : smooth((life - age) / 0.8));
    put(x + 0.035 * sin(t * 1.3 + i) * w, y + 0.03 * sin(t * 1.9 + i * 2) * w, z, b.r * smooth(age / (b.grow ?? 0.7)), age, life, i + 1);
  });
  scene.actors.forEach((a, n) => a.clips.forEach((c, m) => { // those that somebody blows
    if (c.action !== 'blow' || t < c.start) return; const D = blowAfter(c, c.duration), long = c.duration - D - 0.9, many = c.bubbles ?? max(1, Math.round(long / 0.55)); if (!many) return;
    const p = spotAt(a, scene, c.start), kit = scene.things?.find(q => q.kind === 'bubblekit'), dir = kit ? sign(kit.x - p.x) || 1 : c.face === 'left' ? -1 : 1;
    for (let i = 0; i < many; i++) {
      const s = i + n * 17 + m * 7 + 3, born = c.start + D + 0.1 + (i * long) / many, age = t - born, life = 4.2 + 3 * chance(s), q = max(0, age - 0.45), r = 0.12 + 0.1 * chance(s + 0.5); if (age < 0) break;
      put(p.x + dir * (RING.ahead + r * 0.6 + (0.5 + 0.7 * chance(s + 1)) * (1 - exp(-q * 0.8)) + 0.1 * q) + 0.09 * sin(q * 1.2 + s) * smooth(q), RING.up + (0.3 + 0.14 * chance(s + 2)) * q + 0.05 * sin(q * 1.8 + s) * smooth(q), p.z + 0.12 + (chance(s + 3) - 0.4) * 0.7 * (1 - exp(-q * 0.7)), r * smooth(age / 0.5), age, life, s);
    }
  }));
  for (const q of scene.things ?? []) if (q.kind === 'bubbles') for (let i = 0; i < 9; i++) { // a cloud of them, floating up all the time
    const s = i + q.x * 3.1, P = 7 + 3 * chance(s), shift = P * chance(s + 0.3), n = floor((t + shift) / P), age = t + shift - n * P, v = s + n * 5.7, life = P - POP - 0.3 - 1.6 * chance(v + 1);
    put(q.x + (chance(v) - 0.5) * 3.6 + 0.16 * sin(age * 0.9 + v), 0.35 + 0.42 * age + 0.05 * sin(age * 1.9 + v), q.z + (chance(v + 2) - 0.5) * 0.9, (0.11 + 0.12 * chance(v + 4)) * smooth(age / 0.7), age, life, v);
  }
  return out;
}
/** The bubble everybody looks at: the largest that still floats. */
export const bubbleAt = (scene: Scene, t: number) => bubblesAt(scene, t).filter(b => !b.pop).sort((a, b) => b.r - a.r)[0];

// ------------------------------------------------------------------ the weather
export interface Sky { cloud: number; rain: number; bow: number }
/** cloud: how grey the sky is, rain: how hard it rains, bow: how clear the rainbow is. All from 0 to 1. */
const GREY = 0.68;
/** How much the colours have faded: only while the garden waits for its water. */
export const paleAt = (scene: Scene, t: number) => (scene.weather === 'grey' || scene.weather === 'brightening' ? 0.34 * (skyAt(scene, t).cloud / GREY) : 0);
export function skyAt(scene: Scene, t: number): Sky {
  const f = t / scene.duration, w = scene.weather; if (!w || w === 'sun' || w === 'evening' || w === 'dayspass') return { cloud: 0, rain: 0, bow: 0 };
  if (w === 'rainsun') { const fell = (a: number, b: number) => 1 - smooth((f - a) / (b - a)), rose = (a: number, b: number) => smooth((f - a) / (b - a)); return { cloud: 0.85 * max(fell(0.18, 0.3), rose(0.36, 0.44) * fell(0.56, 0.68)), rain: 0.85 * max(fell(0.16, 0.25), rose(0.42, 0.47) * fell(0.54, 0.61)), bow: 0 }; } // rain, sun, rain, and then sun for good
  if (w === 'clouding') return { cloud: smooth(f / 0.3), rain: 0.8 * smooth((f - 0.3) / 0.45), bow: 0 };
  if (w === 'rain') return { cloud: 1, rain: lerp(0.8, 1, smooth(t / 2)), bow: 0 };
  if (w === 'clearing') return { cloud: lerp(1, 0.4, smooth((f - 0.25) / 0.65)), rain: 1 - smooth((f - 0.02) / 0.5), bow: 0 };
  if (w === 'grey') return { cloud: GREY, rain: 0, bow: 0 };
  if (w === 'brightening') return { cloud: GREY * (1 - smooth((f - 0.08) / 0.72)), rain: 0, bow: 0 };
  if (w === 'bow') return { cloud: 0, rain: 0, bow: 1 };
  if (w === 'newbow') return { cloud: 0, rain: 0, bow: smooth((t - 0.8) / 3) };
  return { cloud: 0.4 * (1 - smooth(t / 2.6)), rain: 0, bow: smooth(t / 1.9) };
}
/** Hops in a puddle: seconds from one landing to the next. */
export const HOP = 0.66;
/** The landings in a puddle, and drops shaken out of wet feathers: where, and how long ago. */
export function splashesAt(scene: Scene, t: number) {
  const out: { x: number; z: number; since: number; seed: number; size: number }[] = [];
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'splash' && t >= c.start) for (let n = floor((t - c.start) / HOP), m = 0; n > 0 && m < 2; n--, m++) { if (n * HOP > c.duration - 0.05) continue; const p = spotAt(a, scene, t); out.push({ ...p, since: t - c.start - n * HOP, seed: n * 3.1 + p.x, size: a.char === 'kunju' ? 0.6 : 1 }); }
  return out;
}
export const wet = (scene: Scene) => Boolean(scene.weather && ['clouding', 'rain', 'clearing', 'rainsun'].includes(scene.weather));
