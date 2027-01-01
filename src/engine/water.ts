// Drawing with water on a flat stone (Episode 18): what a water picture is made of, and how far each of its lines is
// drawn or dried at a given second. Drawn by sets/water.ts.
import { clamp, type Scene, type Thing } from './types';
import { picOf } from './orchard';

export type Shape = 'fish' | 'chikku';
type Q = [number, number];
/** One line of a picture. x from -1 to 1, y up (away from us on the stone), as it is seen. fill: a light damp patch inside; dot: a filled spot. */
export interface Line { part: string; p: Q[]; w?: number; fill?: boolean; dot?: number }
const { sin, cos, PI } = Math;
/** A smooth line through the points. */
const smoothed = (p: Q[], shut = false, n = 10): Q[] => {
  const at = (i: number) => p[shut ? (i + p.length) % p.length : Math.max(0, Math.min(p.length - 1, i))], out: Q[] = [];
  for (let i = 0; i < p.length - (shut ? 0 : 1); i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  out.push(at(shut ? 0 : p.length - 1)); return out;
};
const round = (x: number, y: number, rx: number, ry: number, from = 0, to = 2 * PI, n = 40): Q[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + cos(a) * rx, y + sin(a) * ry]; });

/** A fish, its head to the right. The parts are listed in the order in which they are drawn. */
const FISH: Line[] = [
  { part: 'body', p: smoothed([[-0.52, 0.02], [-0.24, 0.32], [0.18, 0.44], [0.64, 0.33], [0.98, 0.01], [0.64, -0.31], [0.18, -0.42], [-0.24, -0.3], [-0.52, -0.02]]), fill: true },
  { part: 'eye', p: round(0.62, 0.12, 0.07, 0.07), dot: 0.085 },
  { part: 'mouth', p: smoothed([[0.93, -0.07], [0.8, -0.1], [0.72, -0.06]]), w: 0.72 },
  { part: 'mouth', p: smoothed([[0.42, 0.31], [0.29, 0.02], [0.42, -0.3]]), w: 0.8 },
  { part: 'scales', p: smoothed([[-0.02, 0.2], [-0.12, 0.07], [-0.02, -0.06]]), w: 0.6 },
  { part: 'scales', p: smoothed([[-0.24, 0.12], [-0.33, 0], [-0.24, -0.12]]), w: 0.6 },
  { part: 'fin', p: smoothed([[-0.04, 0.4], [0.0, 0.66], [0.2, 0.62], [0.4, 0.39]]), w: 0.85 },
  { part: 'fins', p: smoothed([[0.02, -0.39], [0.01, -0.62], [0.2, -0.58], [0.38, -0.37]]), w: 0.85 },
  { part: 'tail', p: smoothed([[-0.52, 0.02], [-0.76, 0.24], [-1.04, 0.46], [-0.94, 0.16], [-0.86, 0.0], [-0.94, -0.16], [-1.04, -0.46], [-0.76, -0.24], [-0.52, -0.02]]), fill: true },
];
/** Chikku as a child draws him: a round head, a little body and a very big curly tail behind. */
const CHIKKU: Line[] = [
  { part: 'head', p: round(0.47, 0.27, 0.3, 0.29), fill: true },
  { part: 'ears', p: smoothed([[0.27, 0.48], [0.24, 0.74], [0.42, 0.57]]) }, { part: 'ears', p: smoothed([[0.56, 0.57], [0.7, 0.75], [0.72, 0.46]]) },
  { part: 'face', p: round(0.55, 0.33, 0.04, 0.045), dot: 0.065 }, { part: 'face', p: round(0.75, 0.22, 0.03, 0.03), dot: 0.05 }, { part: 'face', p: smoothed([[0.53, 0.14], [0.64, 0.08], [0.73, 0.14]]), w: 0.65 },
  { part: 'body', p: smoothed([[0.3, 0.02], [0.12, -0.22], [0.1, -0.5], [0.3, -0.64], [0.55, -0.6], [0.68, -0.4], [0.66, -0.12], [0.58, 0.02]]), fill: true },
  { part: 'arms', p: smoothed([[0.46, -0.16], [0.68, -0.24], [0.82, -0.18], [0.72, -0.34], [0.5, -0.34]]), w: 0.75 },
  { part: 'feet', p: round(0.28, -0.69, 0.14, 0.07), w: 0.75 }, { part: 'feet', p: round(0.62, -0.69, 0.14, 0.07), w: 0.75 },
  { part: 'tail', p: smoothed([[0.08, -0.52], [-0.3, -0.72], [-0.74, -0.62], [-1.04, -0.2], [-1.02, 0.34], [-0.76, 0.7], [-0.38, 0.78], [-0.12, 0.6], [-0.14, 0.38], [-0.34, 0.31], [-0.48, 0.42], [-0.6, 0.25], [-0.55, -0.05], [-0.36, -0.2], [-0.08, -0.3], [0.1, -0.26]]), fill: true },
  { part: 'tail', p: smoothed([[-0.16, -0.47], [-0.58, -0.42], [-0.8, -0.1], [-0.82, 0.28], [-0.62, 0.52], [-0.38, 0.57]]), w: 0.7 },
];
export const SHAPES: Record<Shape, Line[]> = { fish: FISH, chikku: CHIKKU };
/** The order in which the parts dry: the thinnest first. */
const DRIES: Record<Shape, string[]> = { fish: ['tail', 'fins', 'fin', 'scales', 'mouth', 'body', 'eye'], chikku: ['tail', 'arms', 'feet', 'ears', 'face', 'body', 'head'] };
/** Half as wide as it is drawn at size 1, and half as high, as seen; in cat-lengths. */
export const HALF = 0.66, HIGH = 0.5;
export const partsOf = (s: Shape) => [...new Set(SHAPES[s].map(l => l.part))];

const length = (l: Line) => l.p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - l.p[i - 1][0], q[1] - l.p[i - 1][1]) : 0), 0);
/** For each line: how much of it is there (drawn, 0 to 1) and how far it has dried (0 to 1). t: the second of the scene. */
export function wetAt(q: Thing, t: number): { line: Line; drawn: number; dried: number }[] {
  const shape = (q.shape ?? 'fish') as Shape, lines = SHAPES[shape], events = [...(q.water ?? [])].sort((a, b) => a[0] - b[0]);
  const state = lines.map(l => ({ line: l, drawn: 1, dried: 0 }));
  // a part that is drawn in this scene is not there before
  for (const [, , how, parts] of events) if (how === 'draw') for (const s of state) if (!parts || parts.includes(s.line.part)) { if (!events.some(e => e[2] === 'dry' && (!e[3] || e[3].includes(s.line.part)) && e[0] < events.find(f => f[2] === 'draw' && (!f[3] || f[3].includes(s.line.part)))![0])) s.drawn = 0; }
  for (const [start, sec, how, parts] of events) {
    if (t < start) break;
    const meant = state.filter(s => !parts || parts.includes(s.line.part));
    if (how === 'draw') { // one line after the other, each as long as it needs
      const long = meant.map(s => Math.max(0.25, length(s.line))), all = long.reduce((a, b) => a + b, 0); let from = 0;
      meant.forEach((s, i) => { const to = from + (long[i] / all) * sec, k = clamp((t - start - from) / Math.max(0.01, to - from), 0, 1); if (k > 0) { s.drawn = k; s.dried = 0; } else if (s.dried >= 1) s.drawn = 0; from = to; });
    } else { // the parts dry one after the other, overlapping: the tail goes first
      const order = DRIES[shape].filter(p => meant.some(s => s.line.part === p)), n = order.length, each = n > 1 ? sec * 0.46 : sec, step = n > 1 ? (sec - each) / (n - 1) : 0;
      for (const s of meant) { const i = order.indexOf(s.line.part); s.dried = Math.max(s.dried, clamp((t - start - i * step) / each, 0, 1)); }
    }
  }
  return state;
}
/** Where the line that is being drawn is now, as it is seen: for a drop at its tip. */
export function tipOf(l: Line, drawn: number): Q {
  const all = length(l) * drawn; let run = 0;
  for (let i = 1; i < l.p.length; i++) { const d = Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1]); if (run + d >= all) { const k = d ? (all - run) / d : 0; return [l.p[i - 1][0] + (l.p[i][0] - l.p[i - 1][0]) * k, l.p[i - 1][1] + (l.p[i][1] - l.p[i - 1][1]) * k]; } run += d; }
  return l.p[l.p.length - 1];
}

// ------------------------------------------------------------------ the paw that draws, and the paw that dips
/** Where a friend's near front paw has to be: how far ahead of its middle and how high above the ground it stands on (below 0: nearer to us), in cat-lengths. */
export interface Reach { ahead: number; up: number }
interface Stand { x: number; z: number; dir: number }
/** The same spot of the picture, seen from somebody who stands at another depth. Only in the places that are one picture. */
function seenFrom(scene: Scene, x: number, y: number, z: number, b: Stand): Reach | undefined {
  const p = picOf(scene.set); if (!p) return; const eye = (p.floor - p.sky) / p.s, f = (p.far - b.z) / (p.far - z); return { ahead: (x * f - b.x) * b.dir, up: eye - (eye - y) * f };
}
/** The wet end of the line that is being drawn, from the middle of the picture; held at its ends a little before and after. */
function penOf(q: Thing, t: number): Q | undefined {
  const e = (q.water ?? []).filter(w => w[2] === 'draw').map(w => ({ w, off: Math.max(w[0] - t, t - w[0] - w[1], 0) })).sort((a, b) => a.off - b.off)[0]; if (!e || e.off > 0.8) return;
  const at = clamp(t, e.w[0] + 0.004, e.w[0] + e.w[1] - 0.004), now = wetAt(q, at).filter(s => s.drawn > 0 && s.drawn < 1).pop(); if (!now) return;
  const [x, y] = tipOf(now.line, now.drawn), k = HALF * (q.size ?? 1); return [x * k * (q.flip ? -1 : 1), y * k * ((q.shape ?? 'fish') === 'fish' ? 0.8 : 1)];
}
/** The paw goes where the line grows. It is smoothed a little, so that it swings over from one line to the next. */
export function drawsAt(scene: Scene, t: number, b: Stand): Reach | undefined {
  let best: Reach | undefined, far = 1.9;
  for (const q of scene.things ?? []) if (q.kind === 'waterpic') {
    const pens = [-0.1, -0.05, 0, 0.05, 0.1].map(d => penOf(q, t + d)).filter((v): v is Q => Boolean(v)); if (!pens.length) continue;
    const p = picOf(scene.set); if (!p) return; const x = q.x + pens.reduce((a, v) => a + v[0], 0) / pens.length, y = pens.reduce((a, v) => a + v[1], 0) / pens.length, r = seenFrom(scene, x, y, q.z, b); if (r && Math.abs(r.ahead) < far) { best = r; far = Math.abs(r.ahead); }
  }
  return best;
}
/** The bowl of water a friend dips its paw into: the nearest one on the side it looks to, and where its water is. */
export function dipsInto(scene: Scene, b: Stand): (Reach & { bowl: Thing }) | undefined {
  let best: (Reach & { bowl: Thing }) | undefined;
  for (const q of scene.things ?? []) if (q.kind === 'waterbowl') { const r = seenFrom(scene, q.x, 0.278 * (q.size ?? 1), q.z, b); if (r && r.ahead > 0.1 && r.ahead < 1.6 && Math.abs(r.up) < 0.5 && (!best || r.ahead < best.ahead)) best = { ...r, bowl: q }; }
  return best;
}
