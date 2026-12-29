// The tails of the two mothers, after the painted sheets. Malu's has six rings with furry edges and a soft dark side; July's is a
// plume of long locks, brown at the root, tan in the middle and cream at the end. They swing as the tails of the others do.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { INK, FUR, SHADE, STRIPE, WHITE, area, dim, ink, inside, points, trace, type P, type Pen } from './flatpen';
import { chance } from './fur';

const { sin, cos, max, min, atan2, hypot, floor, PI } = Math;
/** A place on the tail: u from the root (0) to the end (1), s across it (-1 to 1), more: dots further out. */
type Place = (u: number, s: number, more?: number) => P;
function along(fine: P[], left: number[], right: number[]): Place {
  const n = fine.length - 1, of = (l: number[], u: number) => { const g = clamp(u, 0, 1) * (l.length - 1), j = min(floor(g), l.length - 2); return lerp(l[j], l[j + 1], g - j); };
  return (u, s, more = 0) => { const g = clamp(u, 0, 1) * n, i = min(floor(g), n - 1), k = g - i, a = fine[max(0, i - 2)], b = fine[min(n, i + 3)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = of(s > 0 ? right : left, u) * s + more * (s < 0 ? -1 : 1), on = u > 1 ? (u - 1) * n * 6 : 0; return [lerp(fine[i][0], fine[i + 1][0], k) - d[1] * w + d[0] * on, lerp(fine[i][1], fine[i + 1][1], k) + d[0] * w + d[1] * on]; };
}
const sharp = (p: P): P => [p[0], p[1], 1];
/** A line across the tail with a furry edge: small teeth of hair that point towards the end (deep > 0) or the root. */
const across = (at: Place, u: number, deep: number, seed: number, bow = 0.014): P[] => { const out: P[] = []; for (let i = 0; i <= 9; i++) { const s = -1.12 + (2.24 * i) / 9, b = bow * (1 - s * s), l = deep * (0.45 + 0.8 * chance(i + seed)); out.push(sharp(at(u + b, s)), sharp(at(u + b + l, s + 0.09))); } return out; };

// ---------------------------------------------------------------- Malu
const SLIM = [22.5, 22.8, 23.3, 23.5, 24, 25, 26, 25.6];
export function catTail(c: Pen, o: Pose, t: number, line: P[], w = 4.2, tuft = true) {
  const q: P[] = [line[0]]; let r = -o.tailP * 0.7, [x, y] = line[0];
  for (let i = 1; i < line.length; i++) { r += o.tailS * sin(t * 2.6 - i * 0.62) * (0.1 + i * 0.035) - o.tailC * 0.25 + (i > 3 ? o.tailF * 0.2 * (i - 3) : 0); const dx = line[i][0] - line[i - 1][0], dy = line[i][1] - line[i - 1][1]; x += dx * cos(r) - dy * sin(r); y += dx * sin(r) + dy * cos(r); q.push([x, y]); }
  const fine = points(q, 8), n = fine.length - 1, at = along(fine, SLIM, SLIM), rows = Array.from({ length: 17 }, (_, i) => i / 16), e = fine[n], f = atan2(e[1] - fine[n - 3][1], e[0] - fine[n - 3][0]);
  const end = [-1.5, -1.1, -0.7, -0.3, 0.1, 0.5, 0.9, 1.3, 1.5].map(v => [e[0] + cos(f + v) * 25.4, e[1] + sin(f + v) * 25.4] as P), L = rows.map(u => at(u, -1)), R = rows.map(u => at(u, 1)).reverse(), shape = () => { trace(c, [...L.slice(0, -1), ...end, ...R.slice(1)]); c.closePath(); };
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill('nonzero');
  inside(c, shape, () => {
    [[0.05, 0.1], [0.17, 0.235], [0.305, 0.385], [0.45, 0.535], [0.6, 0.69]].forEach(([u, v], i) => { const a = across(at, u, 0.013, i * 20), b = across(at, v, 0.02, i * 20 + 9); c.beginPath(); [...a, ...b.reverse()].forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = STRIPE; c.fill(); });
    for (let i = 0; i < 26; i++) { const u = 0.04 + 0.72 * chance(i * 3 + 2), s = -0.75 + 1.4 * chance(i * 5 + 1), l = 0.022 + 0.02 * chance(i); ink(c, [at(u, s), at(u + l * 0.5, s + 0.05), at(u + l, s + 0.02)], 1.7, 0.5, 0.5, i % 3 ? 'rgba(214,116,44,.8)' : 'rgba(255,206,140,.9)'); }
    const tip = across(at, 0.79, -0.038, 77, 0.004); // the white end, with long teeth of hair
    c.beginPath(); tip.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = 0; i <= 10; i++) { const p = at(0.79 + (0.21 * i) / 10, 1.3); c.lineTo(p[0], p[1]); } for (const v of [1.4, 0.7, 0, -0.7, -1.4]) c.lineTo(e[0] + cos(f + v) * 40, e[1] + sin(f + v) * 40); for (let i = 10; i >= 0; i--) { const p = at(0.79 + (0.21 * i) / 10, -1.3); c.lineTo(p[0], p[1]); } c.closePath(); c.fillStyle = WHITE; c.fill();
    for (const [u, s] of [[0.86, -0.3], [0.9, 0.2], [0.94, -0.1]]) ink(c, [at(u, s), at(u + 0.02, s + 0.06), at(u + 0.035, s + 0.05)], 1.7, 0.5, 0.5, 'rgb(222,196,172)');
    dim(c, () => { const hem = rows.map(u => at(u, 0.5 + 0.09 * sin(u * 23))), out = rows.map(u => at(u, 1.4)).reverse(); c.beginPath(); trace(c, [...hem, ...end.slice(5)]); trace(c, out, false, false); c.closePath(); c.fillStyle = SHADE; c.fill(); });
    c.save(); c.globalAlpha *= 0.5; ink(c, rows.slice(1, 13).map(u => at(u, -0.72)), 5, 0.3, 0.3, 'rgb(255,204,132)'); c.restore();
  });
  ink(c, [...L.slice(0, -1), ...end, ...R.slice(1)], w); if (!tuft) return;
  const a = at(0.1, 1), b = at(0.155, 1, 7), d = at(0.135, 1, -2); c.beginPath(); [a, b, d].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = FUR; c.fill(); ink(c, [a, b, d], w * 0.9, 0.2, 0.3); // a tuft near the root
}

// ---------------------------------------------------------------- July
const CURL = [-46, -64, -97, -129, -160, -193, -227, -255], STREAM = [-14, -20, -28, -38, -50, -62, -74, -84], REST = [58, 88, 128, 165, 180, 184, 184, 180], OUT = [18, 26, 31, 34, 34, 31, 26, 17, 3], IN = [22, 30, 37, 40, 38, 33, 26, 17, 3];
/** The locks on the outer side: where they grow, how far they stand out, how far they run towards the end. */
const LOCKS = [[0.07, 26, 0.13], [0.19, 33, 0.15], [0.3, 25, 0.13], [0.42, 27, 0.15], [0.55, 20, 0.14], [0.68, 15, 0.13], [0.8, 10, 0.11]];
/** Numbers as for the plume of flatpup.ts, so that it sits and moves in the same way. */
export function fluffTail(c: Pen, root: [number, number], o: Pose, t: number, lean: number, rush: number, down = 0, floor_ = 1e9, w = 4.2) {
  const mid: P[] = [root], beat = t * 13; for (let i = 0; i < 8; i++) { const wave = o.tailS * 0.3 * sin(beat - i * 0.42) * (0.55 + 0.1 * i) * (1 - 0.75 * down), a = (lerp(lerp(CURL[i], STREAM[i], rush), REST[i], down) * PI) / 180 + lean - o.tailP * 0.55 - o.tailC * 0.22 * i + wave + (i > 3 ? o.tailF * 0.12 * (i - 3) : 0); mid.push([mid[i][0] + cos(a) * 33, min(mid[i][1] + sin(a) * 33, floor_)]); }
  const at = along(points(mid, 6), IN, OUT), flow = 0.012 * sin(beat - 2) * o.tailS;
  /** One lock: from its foot out in a bow to the point, and back in. */
  const lock = ([u, l, run]: number[]): P[] => [at(u - 0.055, 0.35), at(u - 0.01, 0.98), at(u + run * 0.5, 1, l * 0.62), sharp(at(u + run + flow, 1, l)), at(u + run * 0.62, 1, l * 0.12), at(u + run * 0.42, 0.55)];
  const inner = Array.from({ length: 11 }, (_, i) => at(1 - i / 10, -1)), core: P[] = [...Array.from({ length: 11 }, (_, i) => at(i / 10, i > 8 ? 0.9 : 0.8)), sharp(at(1.05, 0)), ...inner], locks = LOCKS.map(lock), hook = [sharp(at(0.3, -1, -4)), at(0.36, -1, 4), sharp(at(0.45, -1, 10)), at(0.4, -1, -3)] as P[];
  const whole = () => { for (const p of [core, ...locks, hook]) { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); trace(c, s > 0 ? p : [...p].reverse(), true); } };
  c.beginPath(); whole(); c.strokeStyle = INK; c.lineWidth = w * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = FUR; c.fill();
  inside(c, whole, () => {
    const teeth = (from: number, to: number, s0: number, s1: number, n: number, seed: number): P[] => Array.from({ length: n }, (_, i) => { const u = lerp(from, to, i / n), s = lerp(s0, s1, i / n), v = 1 / n; return [at(u, s), sharp(at(u + (to - from) * v * 1.5 + 0.03 * chance(i + seed), lerp(s0, s1, (i + 0.55) / n) + 0.12)), sharp(at(u + (to - from) * v * 0.7, lerp(s0, s1, (i + 1) / n) + 0.02))]; }).flat();
    const patch = (from: number, to: number, s0: number, s1: number, n: number, seed: number, fill: string) => { c.beginPath(); trace(c, [at(0, 1.6), at(from * 0.6, 1.9), ...teeth(from, to, s0, s1, n, seed)]); trace(c, Array.from({ length: 8 }, (_, i) => at(to * (1 - i / 7), -1.6)), false, false); c.closePath(); c.fillStyle = fill; c.fill(); };
    dim(c, () => { c.fillStyle = FUR; c.fillRect(-4000, -4000, 9000, 9000); for (const p of locks.slice(2)) area(c, [p[0], p[1], p[2], p[3], p[4], p[5]], 'rgba(226,204,176,.4)'); });
    patch(0.17, 0.72, 1.5, -0.8, 6, 3, 'rgb(234,192,134)'); patch(0.1, 0.52, 1.3, -0.75, 5, 13, 'rgb(212,160,104)'); patch(0.02, 0.32, 1.5, -0.6, 4, 23, 'rgb(180,126,82)');
    c.beginPath(); trace(c, [at(0, -0.1), at(0.14, -0.28), at(0.28, -0.55), at(0.4, -0.78), sharp(at(0.52, -0.98))]); trace(c, Array.from({ length: 6 }, (_, i) => at(0.52 * (1 - i / 5), -1.5)), false, false); c.closePath(); c.fillStyle = 'rgba(134,86,52,.5)'; c.fill(); // the hollow side lies in the shade
    for (let i = 0; i < 34; i++) { const u = 0.03 + 0.86 * chance(i * 3 + 5), s = -0.8 + 1.7 * chance(i * 7 + 2), l = 0.05 + 0.05 * chance(i * 2), deep = u + s * 0.12; ink(c, [at(u, s), at(u + l * 0.5, s + 0.07), at(u + l, s + 0.2)], 2, 0.5, 0.5, deep < 0.17 ? (i % 2 ? 'rgb(150,100,62)' : 'rgb(208,158,108)') : deep < 0.42 ? (i % 2 ? 'rgb(196,142,88)' : 'rgb(247,220,176)') : 'rgb(222,200,174)'); }
  });
  for (const p of locks) ink(c, [p[3], p[4], p[5]], w * 0.95, 0, 0.75); // the line of a lock runs on into the fur
  return at(0.4, 0);
}
