// The little water channel, the leaves that block it, the flower bed that waits for the water, the drops on the path and Minnaminni the butterfly:
// where they are and what they do. Nothing is drawn here (see sets/brook.ts), and every moment can be worked out by itself.
import { spotAt } from './places';
import { along } from './toys';
import { clamp, lerp, smooth, type ActionClip, type Actor, type Scene, type Thing } from './types';

const { sin, cos, abs, sign, PI, max, exp } = Math;
const chance = (n: number) => { const x = sin(n * 57.3 + 1.9) * 43758.5; return x - Math.floor(x); };
export const thingOf = (scene: Scene, kind: Thing['kind']) => scene.things?.find(q => q.kind === kind);

// ------------------------------------------------------------------ the channel
/** How far a channel reaches to the right of where it was put, if nothing else is said, and how wide it is. */
export const LONG = 7, BROAD = 1.4;
/** level: how much water (0: dry, 0.25: a trickle, 1: full); head: to the right of this place there is water. The water comes from the right, where the river is. */
export function flowAt(q: Thing, t: number): { level: number; head: number } {
  const f = q.flow, end = q.x + (q.long ?? LONG) + 1; if (!f) return { level: 0, head: end }; let level = f.level, head = f.head ?? (f.run ? end : q.x - 1);
  if (f.run) { const u = clamp((t - (f.run.start ?? 0)) / f.run.sec, 0, 1); head = lerp(head, f.run.to ?? q.x - 1, u * 0.8 + 0.2 * smooth(u)); }
  if (f.rise) level = lerp(level, f.rise.to, smooth((t - (f.rise.start ?? 0)) / f.rise.sec));
  return { level, head };
}

// ------------------------------------------------------------------ the flowers
/** How far the flowers hang their heads: 1 thirsty, 0 fresh. Each of the seven wakes up a little after the one next to the water. */
export function droopAt(q: Thing, t: number, i = 0): number { const w = q.wake, from = q.wilt ?? 0; if (!w) return from; const u = ((t - (w.start ?? 0)) / w.sec) * 1.7 - i * 0.115, k = smooth(u); return lerp(from, 0, k) - 0.1 * sin(PI * clamp((u - 0.8) / 0.6, 0, 1)) * (from > 0.3 ? 1 : 0); }

// ------------------------------------------------------------------ the leaves and twigs in the channel
/** x, y in cat-lengths from the middle of the heap; r: how it is turned; k: 0 to 2 leaves of three colours, 3 a twig; s: how large. The first is the first to be taken away. */
export const PIECES = [
  { x: 0.02, y: 0.4, r: 0.12, k: 0, s: 0.92 }, { x: -0.36, y: 0.33, r: 0.55, k: 1, s: 0.72 }, { x: 0.34, y: 0.34, r: -0.5, k: 2, s: 0.74 }, { x: 0.05, y: 0.27, r: 0.2, k: 3, s: 1 }, { x: -0.44, y: 0.17, r: -0.2, k: 2, s: 0.86 },
  { x: 0.46, y: 0.17, r: 0.3, k: 0, s: 0.84 }, { x: -0.1, y: 0.16, r: -0.16, k: 3, s: 1.15 }, { x: 0.16, y: 0.13, r: 0.34, k: 1, s: 0.96 }, { x: -0.22, y: 0.08, r: 0.04, k: 0, s: 1 }, { x: 0.2, y: 0.05, r: -0.08, k: 2, s: 0.98 },
];
/** Seconds after "Clear a leaf away" begins until the leaf is held, until it is thrown, and until it has landed. */
export const GRAB = 0.62, THROW = 1.12, LANDED = 1.85;
/** Where the paw, the beak or the hands are then: how far ahead, and how high. */
const HOLD: Record<string, [number, number]> = { kunju: [0.4, 0.5], chikku: [0.45, 0.66] };
export const CLEAR = (c: ActionClip) => c.action === 'clear' && !c.stuck;
export interface Piece { i: number; x: number; y: number; z: number; r: number; is: 'heap' | 'held' | 'flies' | 'pile'; since: number }
/** Every leaf and twig: in the heap, in a paw, in the air, or on the tidy pile beside the channel. */
export function piecesAt(scene: Scene, q: Thing, t: number): Piece[] {
  const jobs = scene.actors.flatMap(a => a.clips.filter(c => c.action === 'clear').map(c => ({ a, c }))).sort((m, n) => m.c.start - n.c.start), done = jobs.filter(j => !j.c.stuck), gone = q.taken ?? 0, pile = q.pile ?? { x: q.x + 1.9, z: q.z - 0.95 }, size = q.size ?? 1;
  const near = (a: Actor, c: ActionClip) => { const p = spotAt(a, scene, c.start), s = sign(q.x - p.x) || 1, [ahead, up] = HOLD[a.char] ?? [0.74, 0.58]; return { x: p.x + s * ahead, y: up, z: p.z + 0.12, s }; };
  return PIECES.map((e, i) => { const turn = q.order?.includes(i) ? q.order.indexOf(i) : i;
    const lies = { x: q.x + e.x * size, y: e.y * size, z: q.z + 0.004 * (PIECES.length - i), r: e.r }, n = turn, rest = { x: pile.x + (((n * 5) % 7) / 7 - 0.43) * 1.05, y: 0.07 + 0.045 * n, z: pile.z + 0.003 * n, r: (chance(n) - 0.5) * 0.7 };
    if (turn < gone) return { i, ...rest, is: 'pile' as const, since: 99 };
    const j = done[turn - gone], u = j ? t - j.c.start : -1;
    if (!j || u < GRAB) { // it only rustles, or sticks and is pulled in vain
      const pull = jobs.find(k => k.c.stuck && t >= k.c.start && t < k.c.start + k.c.duration), first = turn === gone + (jobs.filter(k => !k.c.stuck && t >= k.c.start + GRAB).length); let dx = 0, dy = 0, r = 0;
      if (pull && first) { const v = t - pull.c.start, on = smooth((v - 0.4) / 0.2) * smooth((pull.c.duration - v) / 0.25), h = near(pull.a, pull.c), tug = max(0, sin((v - 0.55) * 2 * PI * 1.15)); dx = -h.s * 0.17 * tug * on; dy = 0.1 * tug * on; r = h.s * 0.2 * tug * on; }
      const hit = jobs.map(k => t - k.c.start - GRAB + 0.1).filter(v => v > 0 && v < 0.5)[0]; if (hit !== undefined) r += 0.05 * sin(hit * 40 + i) * exp(-hit * 7);
      return { i, x: lies.x + dx, y: lies.y + dy, z: lies.z, r: lies.r + r, is: 'heap' as const, since: 0 };
    }
    const h = near(j.a, j.c); if (u < THROW) { const k = smooth((u - GRAB) / 0.3); return { i, x: lerp(lies.x, h.x, k), y: lerp(lies.y, h.y, k) + 0.1 * sin(PI * k), z: lerp(lies.z, h.z, k), r: lerp(lies.r, 0.35 * h.s, k) + 0.05 * sin(u * 14), is: 'held' as const, since: u - GRAB }; }
    const k = clamp((u - THROW) / (LANDED - THROW), 0, 1), d = abs(rest.x - h.x), hop = k >= 1 ? 0.05 * exp(-(u - LANDED) * 8) * abs(sin((u - LANDED) * 14)) : 0; if (k >= 1) return { i, ...rest, y: rest.y + hop, is: 'pile' as const, since: u - LANDED };
    return { i, x: lerp(h.x, rest.x, k), y: lerp(h.y, rest.y, k * k) + (0.75 + 0.18 * d) * 4 * k * (1 - k) * 0.8, z: lerp(h.z, rest.z, k), r: lerp(0.35 * h.s, rest.r, k) + sin(k * PI) * 0.9 * sin(k * 7), is: 'flies' as const, since: u - THROW };
  });
}

// ------------------------------------------------------------------ Minnaminni
/** The word cues and sounds use for the butterfly. */
export const BUTTERFLY = 'minnaminni';
export interface Fly { x: number; y: number; z: number; way: number; rest: number }
/** Where the butterfly is. way: which way it is going, from -1 left to 1 right; rest: 1 when it sits on a flower. Without a way of its own it dances round its place. */
export function butterflyAt(scene: Scene, t: number): Fly | undefined {
  const q = thingOf(scene, 'butterfly'); if (!q) return;
  const at = (u: number) => (q.fly?.length ? along(q.fly, u) : [q.x + 0.75 * sin(u * 0.62) + 0.2 * sin(u * 1.9), 1.55 + 0.26 * sin(u * 1.1) + 0.12 * sin(u * 2.7), q.z + 0.15 * cos(u * 0.8)]), [x, y, z] = at(t), a = at(t - 0.2), b = at(t + 0.2), v = (b[0] - a[0]) / 0.4, all = abs(v) + abs(b[1] - a[1]) / 0.4, rest = 1 - smooth(all / 0.35);
  return { x: x + 0.03 * sin(t * 2.3) * (1 - rest), y: y + 0.055 * sin(t * 3.4) * (1 - rest * 0.85), z, way: clamp(v / 0.9, -1, 1), rest };
}
/** How far the wings are open, from 0.12 (folded) to 1. */
export const wingsAt = (f: Fly, t: number) => { const fast = 0.66 + 0.34 * sin(t * 15), slow = 0.72 + 0.28 * sin(t * 2.6); return lerp(fast, slow, smooth((f.rest - 0.4) / 0.5)); };
