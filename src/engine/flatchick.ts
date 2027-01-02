// Kunju the baby chick, after the sheets in ref-img/kunju. One rounded body in real depth is drawn flat from wherever it is seen: an egg
// for the body and a ball for the head (each a stack of measured slices), with the beak, eyes, wings, tail tuft and feet standing on it.
// So front, three-quarter, side and back are the same bird, and turning round is never a flip or a squeeze.
// Lengths are the dots of the turnaround sheet: x to Kunju's left, y up from the grass, z ahead; the outline of a view is found from the slices.
//
// The numbers of a pose mean, for Kunju: fl/fr wings: x how far open (0 folded, 1 spread), y up (1 is 45 degrees), z ahead, p how the tip bends;
// bl/br feet: x, y, z from where they stand, p the toes hanging down; np the head ahead of the body, sp a longer neck, dip the head sunk into the
// body; sit: the feet stretched out ahead; lie: the body rests on the grass whichever way it is turned; side: the body turned a little to the
// audience; aim: turned halfway to the side it plays on; flop, flopS: the tufts, a moment late; tailP: the tail tuft up or down.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { GROUND, INK, K, MIDDLE, SKINS, area, dress, dim, ink, inside, trace, type P, type Pen } from './flatpen';
import { boxBack, boxFront, wool } from './flatprops';
import { skin, SKIN } from './sets/bean';
import { dab, DEEPS, hueOf, PAINTS } from './paint';

const { sin, cos, abs, max, min, hypot, atan2, sign, PI } = Math, DEG = PI / 180;
export type V3 = [number, number, number];
export interface Mat { X: V3; Y: V3; Z: V3 }
export const D = 2.9, U = K / D, LW = 6.4; // D: dots of the page for one of the sheet; U: sheet dots in one body-length
const FUR = 'rgb(254,226,117)', SHADE = 'rgb(238,190,92)', LIGHT = 'rgb(255,240,164)', PATCH = 'rgb(255,238,170)', LEG = 'rgb(243,152,52)', LEG2 = 'rgb(220,122,44)', BEAK = 'rgb(250,166,66)', BEAK2 = 'rgb(233,128,48)', SOFT = 'rgb(214,158,66)';

export const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Turned by yaw (to the right of the picture), then tipped forward by pitch, then leaned by roll. */
export function turned(yaw: number, pitch = 0, roll = 0): Mat {
  let X: V3 = [cos(yaw), 0, -sin(yaw)], Y: V3 = [0, 1, 0], Z: V3 = [sin(yaw), 0, cos(yaw)];
  const c = cos(pitch), s = sin(pitch); [Y, Z] = [plus([Y[0] * c, Y[1] * c, Y[2] * c], Z, s), plus([Z[0] * c, Z[1] * c, Z[2] * c], Y, -s)];
  const e = cos(roll), f = sin(roll); [X, Y] = [plus([X[0] * e, X[1] * e, X[2] * e], Y, f), plus([Y[0] * e, Y[1] * e, Y[2] * e], X, -f)];
  return { X, Y, Z };
}
export const at = (m: Mat, o: V3, p: V3): V3 => [o[0] + m.X[0] * p[0] + m.Y[0] * p[1] + m.Z[0] * p[2], o[1] + m.X[1] * p[0] + m.Y[1] * p[1] + m.Z[1] * p[2], o[2] + m.X[2] * p[0] + m.Y[2] * p[1] + m.Z[2] * p[2]];
export const flat = (p: V3): P => [p[0], -p[1]], area2 = (q: P[]) => q.reduce((v, p, i) => { const r = q[(i + 1) % q.length]; return v + p[0] * r[1] - r[0] * p[1]; }, 0); // its sign says which way round the points go

// ---------------------------------------------------------------- the two round bodies: height, half width, front, back
export type Slice = [number, number, number, number];
/** More slices between the measured ones, on a smooth curve. */
export const finer = (s: Slice[]) => s.slice(0, -1).flatMap((_, i) => [0, 1, 2, 3, 4, 5].map(k => { const t = k / 6, [a, b, c, d] = [s[max(0, i - 1)], s[i], s[i + 1], s[min(s.length - 1, i + 2)]]; return b.map((v, n) => (n ? max(2, 0.5 * (2 * v + (c[n] - a[n]) * t + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * t * t + (3 * v - a[n] - 3 * c[n] + d[n]) * t ** 3)) : lerp(v, c[0], t))) as Slice; })).concat([s[s.length - 1]]);
const PIVOT = 118, NECK: V3 = [0, 442 - PIVOT, 43]; // the hips, and the middle of the head from there
const BODY = finer(([[300, 70, 120, 50], [287, 100, 150, 80], [272, 118, 165, 112], [242, 135, 174, 142], [212, 144, 171, 160], [182, 147, 160, 163], [152, 143, 142, 145], [122, 132, 114, 116], [97, 112, 82, 92], [80, 86, 56, 68], [70, 52, 32, 42], [66, 16, 10, 12]] as Slice[]).map(([y, ...r]) => [y - PIVOT, ...r] as Slice));
const HEAD = finer([[160, 30, 25, 22], [145, 78, 67, 58], [130, 100, 97, 78], [105, 125, 124, 103], [80, 141, 140, 121], [50, 154, 152, 135], [20, 161, 156, 144], [-10, 164, 157, 149], [-40, 165, 154, 153], [-70, 162, 147, 150], [-90, 153, 137, 140], [-110, 134, 120, 121], [-130, 104, 94, 93], [-147, 62, 60, 56], [-157, 15, 15, 15]]);
export const slice = (s: Slice[], y: number): Slice => { let i = 0; while (i < s.length - 2 && y < s[i + 1][0]) i++; const a = s[i], b = s[i + 1], k = clamp((a[0] - y) / (a[0] - b[0] || 1), 0, 1); return a.map((v, n) => lerp(v, b[n], k)) as Slice; };
export interface Edge { p: P; y: number; az: number } // a place on the outline, how high on the body it is, and how far round from the front
/** The outline of a round body as it is seen: for each direction of the picture the slice that reaches furthest. */
export function outline(s: Slice[], m: Mat, o: V3, n = 72): Edge[] {
  const all = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI, ux = sin(a), uy = cos(a), xu = m.X[0] * ux + m.X[1] * uy, yu = m.Y[0] * ux + m.Y[1] * uy, zu = m.Z[0] * ux + m.Z[1] * uy; const reach = (q: Slice) => q[0] * yu + ((q[2] - q[3]) / 2) * zu + hypot(q[1] * xu, ((q[2] + q[3]) / 2) * zu); let best = -1e9, j = 0;
    s.forEach((q, k) => { const h = reach(q); if (h > best) { best = h; j = k; } });
    let w = s[j]; if (j > 0 && j < s.length - 1) { const u = reach(s[j - 1]), v = reach(s[j + 1]), g = u - 2 * best + v, k = g < -1e-6 ? clamp((0.5 * (u - v)) / g, -0.5, 0.5) : 0, to = s[k < 0 ? j - 1 : j + 1]; w = w.map((q, i) => lerp(q, to[i], abs(k))) as Slice; }
    const c = (w[2] - w[3]) / 2, d = (w[2] + w[3]) / 2, l = hypot(w[1] * xu, d * zu) || 1;
    const x = (w[1] * w[1] * xu) / l, z = c + (d * d * zu) / l; return { p: flat(at(m, o, [x, w[0], z])), y: w[0], az: atan2(x, z) };
  });
  return all.filter((e, i) => { const q = all[(i + n - 1) % n].p; return hypot(e.p[0] - q[0], e.p[1] - q[1]) > 2.5; });
}
/** Tufts of fluff that stick out of the outline: [height, how far out, sharp], where grow says how much of them shows. */
export function fluffy(e: Edge[], jags: [number, number, number?][], grow: (az: number) => number): P[] {
  const n = e.length, out: P[] = [], hi = jags[0][0], lo = jags[jags.length - 1][0], from = max(0, e.findIndex(q => q.y >= hi));
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n, a = e[i], b = e[(i + 1) % n], down = b.y < a.y; if (!(a.y < hi && a.y > lo) || grow(a.az) < 0.03) out.push(a.p);
    const between = jags.filter(j => (down ? j[0] <= a.y && j[0] > b.y : j[0] > a.y && j[0] <= b.y)); if (!down) between.reverse();
    for (const j of between) { const t = (j[0] - a.y) / (b.y - a.y || 1), g = grow(lerp(a.az, abs(b.az - a.az) > 3 ? a.az : b.az, t)); if (g < 0.03) continue; const l = hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) || 1, nx = (b.p[1] - a.p[1]) / l, ny = -(b.p[0] - a.p[0]) / l; out.push([lerp(a.p[0], b.p[0], t) + nx * j[1] * g, lerp(a.p[1], b.p[1], t) + ny * j[1] * g, j[2] ? 1 : 0]); }
  }
  return out;
}
/** Paints a shape softly: a darker edge at the lower right, a light one at the upper left. */
function shaded(c: Pen, path: () => void, sx = 15, sy = 17, fur = FUR) {
  c.beginPath(); path(); c.fillStyle = SHADE; c.fill();
  inside(c, path, () => { c.save(); c.translate(-sx, -sy); inside(c, path, () => { c.fillStyle = LIGHT; c.fillRect(-900, -900, 1800, 1800); c.translate(sx * 0.55, sy * 0.5); c.beginPath(); path(); c.fillStyle = fur; c.fill(); }); c.restore(); });
}
/** Draws on the skin: x to the right and y down, tangent to the body at that place. Nothing when it looks away. */
export function onSkin(c: Pen, m: Mat, p: V3, az: number, el: number, draw: (look: number) => void, least = 0.1, fade = 0.12) {
  const n: V3 = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], see = dot([m.X[2], m.Y[2], m.Z[2]], n); if (see < least) return;
  const e: V3 = [cos(az), 0, -sin(az)], f: V3 = [-sin(az) * sin(el), cos(el), -cos(az) * sin(el)], E = at(m, [0, 0, 0], e), F = at(m, [0, 0, 0], f);
  c.save(); c.globalAlpha *= smooth((see - least) / fade); c.transform(E[0], -E[1], -F[0], F[1], p[0], -p[1]); draw(see); c.restore();
}

// ---------------------------------------------------------------- feathers and wings
/** One feather or tuft: grows out of what is under it, with no line at its root. */
function feather(c: Pen, a: P, b: P, w: number, curl = 0, sharp = 0, line = LW, fur = FUR) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, q = (t: number, s: number): P => [a[0] + dx * t + nx * (s * w + curl * l * t * t), a[1] + dy * t + ny * (s * w + curl * l * t * t)];
  const edge: P[] = [q(-0.12, 0.44), q(0.4, 0.5), q(0.8, 0.4 - 0.1 * sharp), q(0.97, 0.17 - 0.07 * sharp), q(0.97, -0.17 + 0.07 * sharp), q(0.8, -0.4 + 0.1 * sharp), q(0.4, -0.5), q(-0.12, -0.44)];
  c.beginPath(); trace(c, edge, true); c.fillStyle = fur; c.fill(); inside(c, () => trace(c, edge, true), () => { c.beginPath(); trace(c, [q(0.1, -0.5), q(0.5, -0.22), q(1.1, 0), q(1.1, -0.8), q(0.1, -0.8)], true); c.fillStyle = nx > 0 ? LIGHT : SHADE; c.fill(); });
  ink(c, edge, line, 0.12, 0.12);
}
const side = (p: number[][]): V3[] => p.map(([x, y]) => [0, 672 - y - PIVOT, 265 - x]);
/** The wing folded, seen from the side and from the front, and spread; the same 21 places in each. */
const CORNER = new Set([8, 13, 17]);
const FOLD = side([[221, 404], [205, 440], [217, 476], [246, 501], [275, 514], [304, 518], [333, 514], [347, 504], [321, 498], [362, 497], [381, 486], [386, 477], [377, 467], [340, 460], [370, 459], [367, 449], [354, 438], [328, 432], [335, 427], [325, 415], [303, 407]]);
const THIN: [number, number][] = ([[84, 300], [122, 258], [138, 225], [146, 195], [147, 170], [146, 150], [150, 145], [158, 151], [169, 192], [167, 171], [174, 167], [180, 176], [183, 194], [164, 233], [177, 214], [184, 214], [186, 226], [181, 238], [174, 247], [152, 276], [92, 312]] as [number, number][]).map(([x, y]) => [x, y - PIVOT]);
const SPREAD: [number, number][] = ([[235, 410], [205, 402], [175, 393], [143, 382], [110, 366], [80, 351], [60, 346], [48, 358], [100, 419], [60, 401], [45, 407], [48, 422], [63, 441], [110, 458], [78, 462], [79, 475], [104, 489], [129, 492], [116, 501], [160, 517], [219, 493]] as [number, number][]).map(([x, y]) => { const a = x - 228, b = y - 445; return [(-0.976 * a - 0.216 * b) / 1.04, (-0.216 * a + 0.976 * b) / 1.04]; });
const SCALLOP: [number, number][][] = [[[0.52, -0.2], [0.68, -0.08], [0.64, 0.1], [0.46, 0.08]], [[0.56, 0.12], [0.66, 0.26], [0.56, 0.4], [0.4, 0.34]], [[0.48, 0.42], [0.5, 0.56], [0.36, 0.62], [0.24, 0.52]]];
export const SHOULDER: V3 = [120, 258 - PIVOT, 4];
interface Wing { pts: P[]; k: number; front: boolean; over: boolean; inner: P[][]; tip: V3 }
function wing(m: Mat, o: V3, s: number, w: { open: number; up: number; ahead: number; bend: number }): Wing {
  const k = clamp(w.open, 0, 1), out = turned(0), e = w.up * 45 * DEG, f = w.ahead * 45 * DEG; void out;
  const u: V3 = [cos(e) * cos(f), sin(e), cos(e) * sin(f)], back: V3 = [0, -1, 0]; let v = unit(plus(back, u, -dot(back, u))); const n = cross(u, v), tw = 0.32 * (1 - abs(f) * 0.6); v = plus([v[0] * cos(tw), v[1] * cos(tw), v[2] * cos(tw)], n, n[2] > 0 ? -sin(tw) : sin(tw)); // the feathers hang down and a little back
  const spread = ([a, b]: [number, number]): V3 => { const q = b - w.bend * 0.0022 * a * abs(a) * 1.2; return plus(plus(SHOULDER, u, a), v, q); };
  const normal = m.X[2] * s, thin = 1 - smooth((abs(normal) - 0.1) / 0.34), girth = (y: number, z: number) => { const q = slice(BODY, y), mid = (q[2] - q[3]) / 2, deep = (q[2] + q[3]) / 2; return q[1] * Math.sqrt(max(0.06, 1 - ((z - mid) / deep) ** 2)) + 12; };
  const U0 = at(m, [0, 0, 0], [u[0] * s, u[1], u[2]]), V0 = at(m, [0, 0, 0], [v[0] * s, v[1], v[2]]), S0 = flat(at(m, o, [SHOULDER[0] * s, SHOULDER[1], SHOULDER[2]])), ux0 = U0[0], uy0 = -U0[1], ul = hypot(ux0, uy0), less = max(0, 0.75 - ul), uu: P = [ux0 - m.Z[0] * less * 0.7, uy0 - less * clamp(sin(e) * 1.6 + 0.35, -1, 1)], un = hypot(uu[0], uu[1]), nx = -uu[1] / un, ny = uu[0] / un, want = nx * (0.5 * s * m.X[0] - 0.8 * m.Z[0]) + ny * 0.7 >= 0 ? 1 : -1, across = (V0[0] * nx - V0[1] * ny) * want, alongU = (V0[0] * uu[0] - V0[1] * uu[1]) / un, wide = max(abs(across), 0.62) * want;
  const open2 = ([a, b]: [number, number]): P => { const q = b - w.bend * 0.0022 * a * abs(a) * 1.2, k0 = alongU * 0.6; return [S0[0] + uu[0] * a + (nx * wide + (uu[0] / un) * k0) * q, S0[1] + uu[1] * a + (ny * wide + (uu[1] / un) * k0) * q]; };
  const place = (p: V3): V3 => at(m, o, [p[0] * s, p[1], p[2]]), folded = (i: number): V3 => { const p = FOLD[i]; return [girth(p[1], p[2]), p[1], p[2]]; };
  // seen from the front or the back a folded wing shows its edge
  const edge = (i: number): P => { const c0 = at(m, o, [0, THIN[i][1], -6]), wide_ = sign(m.X[0] * s || 1) * THIN[i][0]; return [c0[0] + wide_ * m.Y[1], -c0[1] + m.X[1] * s * 40]; };
  const pts = FOLD.map((_, i) => { const a = flat(place(folded(i))), b = edge(i), c = open2(SPREAD[i]), t = thin; return [lerp(lerp(a[0], b[0], t), c[0], k), lerp(lerp(a[1], b[1], t), c[1], k), CORNER.has(i) ? 1 : 0] as P; });
  const tip = place(mixV(folded(11), spread([165, 10]), k)), mid = place(mixV(folded(4), spread([95, 30]), k));
  const inner = SCALLOP.map(q => q.map(([a, b]) => { const g = open2([a * 178, b * 100 + 12]), h: V3 = [0, lerp(268, 172, a * 0.35 + 0.18 + b * -0.5 + 0.28) - PIVOT, 44 - a * 158 + b * 18], j = flat(place([girth(h[1], h[2]) + 3, h[1], h[2]])); return [lerp(j[0], g[0], k), lerp(j[1], g[1], k)] as P; }));
  return { pts, k, front: k > 0.3 ? mid[2] - o[2] > -14 : normal > 0.3, over: k > 0.3 && tip[2] - o[2] > 118, inner: thin > 0.5 && k < 0.4 ? [] : inner, tip };
}
function drawWing(c: Pen, w: Wing) {
  const path = () => trace(c, w.pts, true); shaded(c, path, 7, 11); // no line where it joins the shoulder
  inside(c, path, () => { for (const q of w.inner) ink(c, q, 3.4, 0.4, 0.4, SOFT); });
  const p = w.pts.map(q => [q[0], q[1]] as P), part = (a: number, b: number, from: number, to: number) => ink(c, p.slice(a, b + 1), LW, from, to); part(0, 8, 0.35, 0.18); part(8, 13, 0.25, 0.2); part(13, 17, 0.25, 0.25); part(17, 20, 0.3, 0.4);
}

// ---------------------------------------------------------------- legs and feet
const TILT = 0.36, TOES: [number, number][] = [[58, 86], [6, 96], [-46, 84], [182, 40]]; // degrees from straight ahead, and length
interface Leg { hip: V3; top: V3; hock: V3; foot: V3; tip: V3[]; front: boolean }
const low = (p: V3): P => [p[0], -p[1] + p[2] * TILT * smooth(1 - (p[1] - 6) / 90)]; // the grass is seen a little from above
function drawLeg(c: Pen, l: Leg, paint = 0) {
  const e0 = low(l.top), a = low(l.hock), b = low(l.foot), dx = b[0] - a[0], dy = b[1] - a[1], n = hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, bits: (() => void)[] = [() => { c.moveTo(a[0] + nx * 12, a[1] + ny * 12); c.lineTo(b[0] + nx * 11, b[1] + ny * 11); c.lineTo(b[0] - nx * 11, b[1] - ny * 11); c.lineTo(a[0] - nx * 12, a[1] - ny * 12); c.closePath(); }, () => c.arc(b[0], b[1], 12, 0, 7), () => c.arc(a[0], a[1], 12.5, 0, 7), () => { const ux = a[0] - e0[0], uy = a[1] - e0[1], ul = hypot(ux, uy) || 1, vx = (-uy / ul) * 12.5, vy = (ux / ul) * 12.5; c.moveTo(e0[0] + vx, e0[1] + vy); c.lineTo(a[0] + vx, a[1] + vy); c.lineTo(a[0] - vx, a[1] - vy); c.lineTo(e0[0] - vx, e0[1] - vy); c.closePath(); }], shank = (then: () => void) => { for (const p of bits) { c.beginPath(); p(); then(); } };
  const order = [3, 0, 1, 2].sort((i, j) => l.tip[i][2] - l.tip[j][2]), toe = (i: number) => { const e = low(l.tip[i]), ex = e[0] - b[0], ey = e[1] - b[1], m = hypot(ex, ey) || 1, k = min(1, m / 40), px = -ey / m, py = ex / m, w = (i === 3 ? 8.5 : 10.5) * (0.75 + 0.25 * k), q = (t: number, s: number): P => [b[0] + ex * t + px * s * w, b[1] + ey * t + py * s * w]; return [q(-0.02, 1), q(0.5, 1.02), q(0.86, 0.95), q(1.0, 0.45), q(1.0, -0.45), q(0.86, -0.95), q(0.5, -1.02), q(-0.02, -1)] as P[]; };
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 1.75; shank(() => c.stroke());
  for (const i of order) { const p = toe(i); c.beginPath(); trace(c, p, true); c.stroke(); }
  for (const i of order) { const p = toe(i); c.beginPath(); trace(c, p, true); c.lineWidth = LW * 0.6; c.stroke(); c.fillStyle = LEG; c.fill(); inside(c, () => trace(c, p, true), () => { c.beginPath(); trace(c, p.map(q => [q[0] - 1.5, q[1] - 5, q[2]] as P), true); c.fillStyle = 'rgb(252,174,80)'; c.fill(); }); }
  c.fillStyle = LEG; shank(() => c.fill());
  inside(c, bits[0], () => { c.beginPath(); c.moveTo(a[0] + abs(nx) * 3, a[1] - 20); c.lineTo(b[0] + abs(nx) * 3, b[1] + 3); c.lineTo(b[0] + 30, b[1] + 3); c.lineTo(a[0] + 30, a[1] - 20); c.closePath(); c.fillStyle = LEG2; c.globalAlpha *= 0.55; c.fill(); });
  const wet = hueOf(paint); if (wet) for (const i of order) { const p = toe(i); inside(c, () => trace(c, p, true), () => { c.beginPath(); trace(c, p, true); c.fillStyle = PAINTS[wet]; c.fill(); c.strokeStyle = DEEPS[wet]; c.lineWidth = 2.4; c.stroke(); }); } // the toes have been in the paint
  for (const t of [0.32, 0.5, 0.68]) { const x = a[0] + dx * t, y = a[1] + dy * t; ink(c, [[x - nx * 8, y - ny * 8], [x + (dx / n) * 2.5, y + (dy / n) * 2.5], [x + nx * 5, y + ny * 5]], 2.6, 0.3, 0.3, LEG2); }
}
/** Where the joint is that points back: between the hip and the foot. */
export function hockOf(hip: V3, foot: V3, back: V3, a: number, b: number): V3 {
  const d = plus(foot, hip, -1), l = max(1, hypot(...d)), u = unit(d), k = max(1, l / (a + b - 2)), A = a * k, B = b * k, x = (A * A - B * B + l * l) / (2 * l), h = Math.sqrt(max(0, A * A - x * x)), w = unit(plus(back, u, -dot(back, u))); return plus(plus(hip, u, x), w, h);
}

// ---------------------------------------------------------------- the face
function eye(c: Pen, o: Pose, s: number, k: number) { // s: 1 Kunju's left eye; k: 0 from the front, 1 from the side
  const shut = clamp(o.lid, -0.3, 1), wide = shut < 0 ? 1 - shut * 0.3 : 1, happy = clamp(o.squint, 0, 1), A = lerp(39.5, 36, k) * (1 + (wide - 1) * 0.5), B = 43.5 * wide;
  if (shut > 0.86) { // closed: hanging lashes asleep, arches when glad, tight when it pulls
    const tight = o.brow < -0.5 ? 1 : 0; if (tight) { ink(c, [[s * 26, -20], [s * -20, 2, 1], [s * 24, 20]], 7.5, 0.3, 0.3); return; }
    const h = lerp(17, -24, happy), y = lerp(4, 10, happy); ink(c, [[-33, y], [-18, y + h * 0.78], [0, y + h], [18, y + h * 0.78], [33, y]], 7.4, 0.3, 0.3); if (happy < 0.5) for (const d of [-1, 1]) ink(c, [[d * 24, y + h * 0.5], [d * 32, y + h * 0.5 + 9]], 4, 0.1, 0.6); return;
  }
  const ball = () => c.ellipse(0, 0, A, B, 0, 0, 7); c.beginPath(); ball(); c.fillStyle = 'rgb(255,254,250)'; c.fill();
  inside(c, ball, () => {
    c.fillStyle = 'rgba(196,186,190,.5)'; c.beginPath(); c.ellipse(0, -B * 1.02, A * 1.1, B * 0.45, 0, 0, 7); c.fill(); const small = shut < -0.12 ? 0.72 : 1, x = -s * lerp(5, 13, k) + clamp(o.lookX, -0.6, 0.6) * 24, y = 1 - clamp(o.lookY, -0.6, 0.6) * 24, a = lerp(31, 24, k) * small, b = 38.5 * small, iris = () => c.ellipse(x, y, a, b, 0, 0, 7);
    c.beginPath(); iris(); const g = c.createLinearGradient(0, y - b, 0, y + b); g.addColorStop(0, 'rgb(48,28,20)'); g.addColorStop(0.55, 'rgb(66,38,25)'); g.addColorStop(1, 'rgb(128,74,38)'); c.fillStyle = g; c.fill();
    inside(c, iris, () => { c.beginPath(); c.ellipse(x + 1, y + b * 0.1, a * 0.72, b * 0.72, 0, 0, 7); c.fillStyle = 'rgba(46,26,19,.9)'; c.fill(); c.fillStyle = 'rgb(188,112,62)'; c.save(); c.translate(x + a * 0.58, y + b * 0.52); c.rotate(0.5); c.fillRect(-4.5, -4.5, 9, 9); c.restore(); c.beginPath(); c.ellipse(x - a * 0.2, y + b * 0.62, 5, 3.4, 0.4, 0, 7); c.fillStyle = 'rgb(160,94,52)'; c.fill(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - a * 0.3, y - b * 0.4, 10.5 * small, 0, 7); c.fill(); c.beginPath(); c.arc(x + a * 0.36, y - b * 0.1, 3.8 * small, 0, 7); c.fill();
    if (shut > 0.02) { const y0 = lerp(-B - 6, B * 0.86, shut), sag = 9 * (1 - shut); c.beginPath(); trace(c, [[-A - 4, y0 + 8], [0, y0 - sag], [A + 4, y0 + 8], [A + 4, -B - 30, 1], [-A - 4, -B - 30, 1]], true); c.fillStyle = 'rgb(248,212,100)'; c.fill(); ink(c, [[-A - 4, y0 + 8], [0, y0 - sag], [A + 4, y0 + 8]], 6); }
  });
  c.beginPath(); ball(); c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke(); ink(c, Array.from({ length: 9 }, (_, i) => { const a = PI * (1.06 + (0.88 * i) / 8); return [cos(a) * (A + 0.5), sin(a) * (B + 0.5)] as P; }), 6.6, 0.35, 0.35);
  const up = 4 * happy + 3 * max(0, shut); c.beginPath(); trace(c, [[-A - 9, 36 - up], [0, 40 - up * 1.6], [A + 9, 36 - up], [A + 9, B + 14, 1], [-A - 9, B + 14, 1]], true); c.fillStyle = FUR; c.fill(); ink(c, [[s * (A + 7), 34 - up], [s * 12, 40 - up * 1.6], [s * -(A - 9), 41 - up]], 3.6, 0.3, 0.35); // the cheek under it
}
const EYE = 28;
/** Beak: the upper half stays, the lower jaw swings from the corners. Mouth numbers as for Minnu. */
function beak(c: Pen, o: Pose, m: Mat, h: V3) {
  const open = clamp(o.mouth, 0, 1), round = clamp(o.mRound, 0, 1), wide = clamp(o.mWide, 0, 1), glad = clamp(o.smile, -1, 1), w = 48 * (1 - 0.42 * round) * (1 + 0.1 * wide), jaw = (0.78 + 0.42 * clamp(o.gape, 0, 1)) * open * (1 - 0.12 * round), cy = -55 + 5 * max(0, glad) - 7 * max(0, -glad) * (1 - open), q = (x: number, y: number, z: number): P => flat(at(m, h, [x, y, z]));
  const swing = (x: number, y: number, z: number): P => { const a = z - 124, b = y - cy; return q(x, cy + b * cos(jaw) - a * sin(jaw), 124 + a * cos(jaw) + b * sin(jaw)); };
  const hull = (p: P[]) => { const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: P[]) => { const r: P[] = []; for (const v of l) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (v[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (v[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(v); } r.pop(); return r; }; return [...half(s), ...half(s.reverse())]; };
  const soft = (p: P[], r = 5) => { const n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n], s = min(r, hypot(b[0] - a[0], b[1] - a[1]) / 2), e = min(r, hypot(d[0] - b[0], d[1] - b[1]) / 2), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, g = hypot(d[0] - b[0], d[1] - b[1]) || 1, p1 = [b[0] + ((a[0] - b[0]) * s) / l, b[1] + ((a[1] - b[1]) * s) / l], p2 = [b[0] + ((d[0] - b[0]) * e) / g, b[1] + ((d[1] - b[1]) * e) / g]; if (i) c.lineTo(p1[0], p1[1]); else c.moveTo(p1[0], p1[1]); c.quadraticCurveTo(b[0], b[1], p2[0], p2[1]); } c.closePath(); };
  const long = 203 - 8 * round, upper = hull([q(-w, cy, 124), q(w, cy, 124), q(-w * 0.74, cy + 12, 140), q(w * 0.74, cy + 12, 140), q(-w * 0.36, -29, 158), q(w * 0.36, -29, 158), q(0, -18, 153), q(0, -31, 180), q(0, -46, 196), q(0, -60, long), q(0, -67, long - 3), q(-w * 0.45, -63, 172), q(w * 0.45, -63, 172)]);
  const lowPts = (k: number, d: number) => [q(-w * k, cy - d * 0.3, 124 + d), q(w * k, cy - d * 0.3, 124 + d), swing(-w * 0.72 * k, -72 + d, 142), swing(w * 0.72 * k, -72 + d, 142), swing(-w * 0.34 * k, -80 + d, 166 - d), swing(w * 0.34 * k, -80 + d, 166 - d), swing(0, -82 + d, 160), swing(0, -72 + d * 0.4, 190 - d * 1.2)];
  const lower = hull(lowPts(1, 0)), hole = hull([...lowPts(0.83, 7), q(0, -60, 185)]);
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 1.7; c.beginPath(); soft(lower, 9); c.stroke(); c.fillStyle = BEAK2; c.fill();
  if (open > 0.05) { c.beginPath(); soft(hole, 9); c.fillStyle = 'rgb(112,40,30)'; c.fill(); inside(c, () => soft(hole, 9), () => { const t = swing(0, -70, 160), up = o.mTongue * 13, l = q(0, -66, 172); c.beginPath(); c.ellipse(lerp(t[0], l[0], 0.12), t[1] + 3 - up, w * 0.52 * max(0.5, abs(m.X[0])), 13 + 3 * o.mTongue, 0, 0, 7); c.fillStyle = 'rgb(226,116,104)'; c.fill(); if (o.mTeeth > 0.05) { const a = q(-w, cy - 6, 124), b = q(w, cy - 6, 124), z = q(0, -78, long - 14); c.strokeStyle = '#fffdf6'; c.lineWidth = 15 * o.mTeeth; c.beginPath(); trace(c, [a, z, b]); c.stroke(); } }); c.beginPath(); soft(hole, 9); c.lineWidth = LW * 0.55; c.stroke(); }
  c.lineWidth = LW * 1.7; c.beginPath(); soft(upper, 7); c.stroke(); const g = c.createLinearGradient(0, min(...upper.map(p => p[1])), 0, max(...upper.map(p => p[1]))); g.addColorStop(0, 'rgb(255,186,92)'); g.addColorStop(0.6, BEAK); g.addColorStop(1, 'rgb(243,148,54)'); c.fillStyle = g; c.fill();
  const r1 = q(-3, -28, 178), r2 = q(-3, -50, 198); c.lineCap = 'round'; ink(c, [r1, q(-4, -38, 190), r2], 5, 0.4, 0.4, 'rgba(255,226,160,.9)');
  const spot = hueOf(o.dab); if (spot) { const p = q(0, -36, 188); dab(c, p[0], p[1], 7.5, spot); }
  for (const s of [-1, 1]) { const n = dot([m.X[2], m.Y[2], m.Z[2]], [s * 0.6, 0.3, 0.74]); if (n > 0.2) { const p = q(s * 12.5, -40, 170); c.beginPath(); c.ellipse(p[0], p[1], 2.2, 3, 0, 0, 7); c.fillStyle = INK; c.fill(); } }
}

/** The rope: held in the beak at q, tied to a little peg in the grass at e. pull: how tight it is. */
function cord(c: Pen, q: P, e: P, k: number, pull: number, t: number) {
  const s = sign(e[0] - q[0]) || 1, sag = 46 * (1 - pull), sw = 5 * sin(t * 31) * pull, line: P[] = [[q[0] - s * 74, q[1] + 34 + 6 * sin(t * 9)], [q[0] - s * 34, q[1] + 8], q, [lerp(q[0], e[0], 0.35), lerp(q[1], e[1], 0.35) + sag * 0.8 + sw], [lerp(q[0], e[0], 0.7), lerp(q[1], e[1], 0.7) + sag], [e[0], e[1] - 14]], WOOL = ['rgb(236,128,150)', 'rgb(250,206,96)', 'rgb(104,190,196)'];
  c.save(); c.globalAlpha *= k; c.lineJoin = 'round'; c.lineCap = 'butt';
  c.beginPath(); trace(c, [[e[0] - 13, e[1] - 44, 1], [e[0] + 13, e[1] - 44, 1], [e[0] + 9, e[1] + 26, 1], [e[0] - 9, e[1] + 26, 1]], true); c.lineWidth = LW * 1.8; c.strokeStyle = INK; c.stroke(); c.fillStyle = 'rgb(190,136,84)'; c.fill(); c.fillStyle = 'rgba(120,78,40,.35)'; c.fillRect(e[0] + 1, e[1] - 42, 10, 66);
  const path = () => { c.beginPath(); trace(c, line); }; path(); c.strokeStyle = INK; c.lineWidth = 22; c.stroke(); path(); c.strokeStyle = WOOL[2]; c.lineWidth = 13; c.stroke();
  for (const [i, w] of [WOOL[0], WOOL[1]].entries()) { path(); c.setLineDash([9, 18]); c.lineDashOffset = i * 9; c.strokeStyle = w; c.lineWidth = 13; c.stroke(); } c.setLineDash([]);
  const [a, b] = [line[0], line[1]], g = atan2(a[1] - b[1], a[0] - b[0]); c.save(); c.translate(a[0], a[1]); c.rotate(g); for (const [w, col] of [[11, 0], [6, 1]]) for (let i = -2; i <= 2; i++) ink(c, [[4, i * 3], [22, i * 8], [44 - abs(i) * 4 - (col ? 3 : 0), i * 12]], w, 0, 0.35, col ? WOOL[(i + 3) % 3] : INK); c.beginPath(); c.arc(2, 0, 15, 0, 7); c.fillStyle = WOOL[1]; c.fill(); c.strokeStyle = INK; c.lineWidth = LW * 0.9; c.stroke(); c.restore();
  c.beginPath(); c.ellipse(e[0], e[1] - 14, 19, 13, 0, 0, 7); c.fillStyle = WOOL[2]; c.fill(); c.strokeStyle = INK; c.lineWidth = LW * 0.9; c.stroke(); c.restore();
}

/** Kunju with its feet on the ground line. view: which way it points, 0 towards us, positive to the right of the picture. */
export function drawChick(c: Pen, o: Pose, t: number, view: number, butterfly?: (c: Pen, o: Pose, t: number) => void) {
  dress(SKINS.kunju); const toy = sin(view) < -0.02 ? -1 : 1, wrap = atan2(sin(view), cos(view)), yaw0 = lerp(wrap - 0.5 * o.side * sin(wrap), toy * 0.72, clamp(o.aim, 0, 1)) + o.spin, yaw = yaw0 + o.hw, way = turned(yaw0), go = turned(lerp(wrap, toy * 0.72, clamp(o.aim, 0, 1)) + o.spin), m = turned(yaw, o.hp, o.hr);
  let hips: V3 = plus(plus([0, PIVOT + o.hy * U, 0], way.X, o.hx * U), way.Z, o.hz * U); const headM = turned(yaw + o.headY - 0.3 * o.side * sin(wrap) * (1 - clamp(o.aim, 0, 1)), o.hp + o.headP, o.hr + o.headR);
  const headAt = (h: V3): V3 => plus(plus(at(m, h, NECK), way.Z, o.np * U), m.Y, o.sp * U - 62 * o.dip); let head = headAt(hips);
  if (o.lie > 0) { const b = min(...outline(BODY, m, hips, 24).map(e => -e.p[1])), h = min(...outline(HEAD, headM, head, 24).map(e => -e.p[1])); const up = -min(b, h) * clamp(o.lie, 0, 1); hips = [hips[0], hips[1] + up, hips[2]]; head = [head[0], head[1] + up, head[2]]; }
  c.save(); c.translate(MIDDLE, GROUND); c.scale(D, D); c.lineJoin = c.lineCap = 'round';
  const drop = o.lift * U; // what stands on the grass stays there while Kunju hops
  const things = (draw: () => void, x: number, k: number, base: number) => { c.save(); c.translate(x * toy, drop); c.scale(k * -toy, k); c.translate(-base, -349); draw(); c.restore(); }; // the things to play with stand on the side it plays on
  if (o.toy > 0.01 && butterfly) { c.save(); c.translate(0, drop); c.scale(-toy, 1); c.scale(1.35 / D, 1.35 / D); c.translate(-MIDDLE, -GROUND); butterfly(c, { ...o, toyX: o.toyX / 1.35, toyY: o.toyY / 1.35 }, t); c.restore(); }
  if (o.box > 0.01) things(() => boxBack(c, clamp(o.box, 0, 1)), 0, 3.35, 190);

  // legs
  const legs = (['bl', 'br'] as const).map((f, i): Leg => {
    const s = i ? -1 : 1, hip = at(m, hips, [s * 70, 0, -4]), sit = clamp(o.sit, 0, 1), pitch = o[f + 'p'];
    const ground = plus(plus([0, 10 + o[f + 'y'] * U, 0], way.X, s * 74 + o[f + 'x'] * U), go.Z, 6 + o[f + 'z'] * U), held = at(m, hips, [s * 74 + o[f + 'x'] * U, -70 + o[f + 'y'] * U, 146 + o[f + 'z'] * U]), foot = mixV(ground, held, sit);
    const stretch = plus(foot, hip, -1), l = hypot(...stretch), far = 152, put = l > far ? plus(hip, unit(stretch), far) : foot, close = clamp((1 - sit) * smooth(o[f + 'y'] * U / 26), 0, 1), fm = sit > 0.5 ? m : way, tip = TOES.map(([a, n]) => { const b = (a > 170 ? a : a * (1 - 0.62 * close)) * s * DEG, q = pitch + (sit > 0.5 ? -1.45 : 0), u: V3 = [sin(b), -cos(b) * sin(q), cos(b) * cos(q)]; const e = n * (a > 170 ? 1 - 0.8 * sit : 1 - 0.12 * sit); return at(fm, put, [u[0] * e, u[1] * e - (a > 170 ? 0 : 4 * close), u[2] * e]); });
    const mid = hockOf(hip, put, [-m.Z[0], -m.Z[1], -m.Z[2]], 54, 62); return { hip, top: mixV(hip, mid, 0.55), hock: mid, foot: put, tip, front: put[2] - hips[2] > 60 && put[1] > hips[1] - 95 && sit > 0.4 };
  }).sort((a, b) => a.foot[2] - b.foot[2]);
  const boxed = o.box > 0.3; if (boxed) { c.save(); c.beginPath(); c.rect(-900, -1200, 1800, 1190); c.clip(); } // nothing shows under the box
  if (!boxed) for (const l of legs) if (!l.front) drawLeg(c, l, o.paint);

  const wings = [1, -1].map(s => { const f = s > 0 ? 'fl' : 'fr'; return wing(m, hips, s, { open: o[f + 'x'], up: o[f + 'y'], ahead: o[f + 'z'], bend: o[f + 'p'] }); });
  // the tail tuft
  const lift = o.tailP + 0.5 * o.flop, squat = 38 * max(0, -m.Z[2] * 1 - 0.35) * 0, tb = at(m, hips, [0, 200 - PIVOT, -135]), rear = m.Z[2]; void squat;
  const tail = () => { const f = (x: number, y: number, z: number, u: number, v: number, w: number, r: number) => { const a = lift * 0.9, dy = v - y, dz = w - z; feather(c, flat(at(m, hips, [x, y - PIVOT, z])), flat(at(m, hips, [u + 26 * o.tailF, y + dy * cos(a) - dz * sin(a) - PIVOT, z + dz * cos(a) + dy * sin(a)])), r, -0.07 * clamp(m.Z[0] * 3, -1, 1), 1); }; const from = clamp(-rear, 0, 1) * 56; f(44, 184 - from * 0.4, -128, 58, 238 - from * 0.8, -184, 44); f(-44, 184 - from * 0.4, -128, -58, 238 - from * 0.8, -184, 44); f(0, 178 - from * 0.3, -122, 0, 240 - from * 0.6, -207, 74); f(24, 208 - from * 0.5, -116, 30, 280 - from, -166, 40); f(-24, 208 - from * 0.5, -116, -30, 280 - from, -166, 40); f(0, 200 - from * 0.5, -124, 0, 289 - from, -195, 66); };
  const tailFirst = tb[2] < hips[2] - 26; if (tailFirst) tail();
  for (const w of wings) if (!w.front) drawWing(c, w);

  // the body with the fluff at the top of the legs
  const headBack = head[2] < hips[2] - 40 && head[1] < hips[1] + 240, drawHead = () => {
    const e = outline(HEAD, headM, head), p = fluffy(e, [[-14, 0], [-34, 7], [-50, 17, 1], [-52, 5, 1], [-68, 10], [-86, 20, 1], [-90, 2, 1]], az => smooth((abs(az) - 0.45) / 0.45)), path = () => trace(c, p, true);
    c.save(); dim(c, () => inside(c, () => { trace(c, bodyLine, true); for (const q of thigh) trace(c, q, true); }, () => { c.beginPath(); c.save(); c.translate(3, 15); trace(c, p, true); c.restore(); c.fillStyle = 'rgb(240,206,150)'; c.fill(); })); c.restore();
    const f = headM.Z, face = atan2(f[0], f[2]), front = f[2] > -0.12; if (!front) beak(c, o, headM, head);
    shaded(c, path, 14, 13);
    // the line opens where head and body run together
    const nx = hips[0] + m.Y[0] * 90 - head[0], ny = -(hips[1] + m.Y[1] * 90) + head[1], dir = atan2(ny, nx), away = (q: P) => abs(atan2(sin(atan2(q[1] + head[1], q[0] - head[0]) - dir), cos(atan2(q[1] + head[1], q[0] - head[0]) - dir))), near = clamp(1.15 - (hypot(nx, ny) - 200) / 260, 0, 1), gap = 0.5 * near, n = p.length; let start = p.findIndex((q, i) => away(q) >= gap && away(p[(i + n - 1) % n]) < gap); if (start < 0) start = 0; const run: P[] = []; for (let i = 0; i < n; i++) { const q = p[(start + i) % n]; if (away(q) < gap) break; run.push(q); }
    ink(c, run.length === n ? [...run, run[0]] : run, LW, gap ? 0.045 : 0, gap ? 0.045 : 0);
    // the tuft on top
    const sway = o.flopS, tuft = (x: number, y: number, z: number, u: number, v: number, w: number, r: number, k: number) => { const a = o.flop * 0.55; feather(c, flat(at(headM, head, [x * lean, y, z])), flat(at(headM, head, [u * lean + 40 * sway, v - 34 * a, w - 26 * a])), r, k); }, lean = face < 0 ? lerp(1, -1, smooth((-face - 0.02) / 0.34)) : lerp(1, -1, smooth((face - 2.2) / 0.9)), left = -lean;
    tuft(-28, 147, -22, -34, 186, -30, 19, 0.08 * left); tuft(26, 139, 16, 60, 152, 60, 24, 0.14 * left); tuft(18, 140, 8, 62, 176, 56, 28, 0.04 * left); tuft(-4, 140, -4, 40, 206, 36, 38, -0.12 * left);
    if (o.hat > 0) { const u = o.hatU, w = 0.1 * Math.exp(-6 * u) * sin(u * 24), hop = 26 * abs(sin(u * 11)) * Math.exp(-5 * u), q = flat(at(headM, head, [0, 176 + hop, 6])), k = (SKIN * K) / D / 0.66; c.save(); c.translate(q[0], q[1]); c.rotate(atan2(headM.Y[0], headM.Y[1]) + 0.06); c.scale(k * (1 + w), k * (1 - w)); skin(c); c.restore(); } // the skin of the bean
    
    if (f[2] > -0.45) { // turned a little away, the eye on our side is still seen
      const k = smooth((abs(face) - 0.3) / 1.2);
      for (const s of [1, -1]) {
        const near_ = s * f[0] < 0; if (!front && !near_) continue; const az = (EYE + (near_ ? 31 * k : 0)) * DEG * s, q = slice(HEAD, -3), spot: V3 = at(headM, head, [q[1] * sin(az) * 0.99, -4, q[2] * cos(az) * 0.99]);
        if (o.blush > 0.03) { const b = slice(HEAD, -62), z = az * 1.32; onSkin(c, headM, at(headM, head, [b[1] * sin(z), -62, b[2] * cos(z)]), z, -0.3, () => { const g = c.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, 'rgba(250,140,110,.62)'); g.addColorStop(1, 'rgba(250,140,110,0)'); c.globalAlpha *= clamp(o.blush, 0, 1); c.fillStyle = g; c.fillRect(-32, -32, 64, 64); }); }
        onSkin(c, headM, spot, az, 0, () => eye(c, { ...o, lookX: o.lookX }, s, near_ ? k : 0), near_ ? 0.08 : 0.33, near_ ? 0.12 : 0.03); // no thin strip of the far eye, and no half-transparent one
        const r = slice(HEAD, 76), up = 5 * clamp(-o.lid * 3, 0, 1) + 4 * max(0, o.smile * 0.4), bz = az * 1.12; onSkin(c, headM, at(headM, head, [r[1] * sin(bz), 74 + up, r[2] * cos(bz)]), bz, 0.42, () => { const b = o.brow; ink(c, [[s * 19, 11 - 8 * b * -1 * 0 + 9 * max(0, b) - 10 * max(0, -b)], [s * 7, -1 + 1 * b], [s * -15, 3 - 13 * max(0, b) + 13 * max(0, -b)]], 5.6, 0.45, 0.35); }, 0.1);
      }
      if (o.tear > 0.05) for (const s of [1, -1]) { const az = 40 * DEG * s, q = slice(HEAD, -60), d = (t * 0.7 + (s > 0 ? 0.4 : 0)) % 1; onSkin(c, headM, at(headM, head, [q[1] * sin(az), -46 - 60 * d, q[2] * cos(az)]), az, -0.2, () => { c.globalAlpha *= clamp(o.tear, 0, 1) * (1 - d * 0.6); area(c, [[0, -21, 1], [12, 4], [0, 16], [-12, 4]], 'rgb(150,206,244)'); }); }
      beak(c, o, headM, head);
    }
  };
  const bodyLine = fluffy(outline(BODY, m, hips), [[156, 0], [136, 8, 1], [132, 1, 1], [116, 1], [98, 7, 1], [94, 0, 1]], az => smooth((1.0 - abs(az)) / 0.5) * smooth((abs(yaw) - 0.35) / 0.5));
  const thigh = boxed ? [] : legs.map(l => { const a = flat(l.hip), b = mixV(l.hip, l.hock, 0.72).slice(0, 2).map((v, i) => (i ? -v : v)) as unknown as P, dx = b[0] - a[0], dy = b[1] - a[1], n = hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, q = (t: number, s: number, k?: number): P => [a[0] + ux * t - uy * s, a[1] + uy * t + ux * s, k]; return [q(-10, 42), q(n * 0.5, 40), q(n - 4, 29), q(n + 8, 13, 1), q(n + 2, 7, 1), q(n + 10, -3, 1), q(n + 1, -9, 1), q(n + 3, -17), q(n - 6, -30), q(n * 0.5, -38), q(-10, -40)] as P[]; });
  if (headBack) drawHead();
  const n0 = flat(at(m, hips, [0, 130, 22])), n1 = flat(at(headM, head, [0, -66, -10])), nl = hypot(n1[0] - n0[0], n1[1] - n0[1]) || 1, nu: P = [(n1[0] - n0[0]) / nl, (n1[1] - n0[1]) / nl], neckLine = [[n0, -1, 104], [n1, -1, 82], [n1, 1, 82], [n0, 1, 104]].map(([q, d, w]) => [(q as P)[0] - nu[1] * (d as number) * (w as number), (q as P)[1] + nu[0] * (d as number) * (w as number), 1] as P);
  const mass = () => { trace(c, bodyLine, true); if (!headBack) trace(c, area2(neckLine) > 0 === turnsRight ? neckLine : [...neckLine].reverse(), true); for (const q of thigh) trace(c, area2(q) > 0 === turnsRight ? q : [...q].reverse(), true); }, turnsRight = area2(bodyLine) > 0;
  c.beginPath(); mass(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.stroke(); shaded(c, mass, 15, 18);
  // the light fluff on the chest
  for (const [az, y, k, curl] of [[-26, 226, 0.8, 0], [2, 224, 1, 1], [28, 228, 0.8, 0]]) { const s = slice(BODY, y - PIVOT), a = az * DEG; onSkin(c, m, at(m, hips, [s[1] * sin(a), y - PIVOT, (s[2] - s[3]) / 2 + ((s[2] + s[3]) / 2) * cos(a)]), a, 0.12, () => { c.scale(k, k); area(c, [[-16, -26, 1], [-22, 4], [-15, 18, 1], [-9, 4, 1], [-3, 30, 1], [6, 6, 1], [15, 32, 1], [20, 4], [14, -24, 1], [3, -10, 1]], PATCH); if (curl) { ink(c, [[-8, -26], [-20, -8], [-12, 8], [-4, -4]], 3.2, 0.4, 0.4, SOFT); ink(c, [[0, 0], [2, 18], [11, 28], [12, 14]], 3.2, 0.4, 0.4, SOFT); } }, 0.15); }
  if (!tailFirst) tail();
  if (!boxed) legs.forEach((l, i) => { if (!l.front) return; drawLeg(c, l, o.paint); if (o.sit * o.lie * smooth(-o.hp * 2.5 - 0.8) > 0.4) { const q = thigh[i]; c.beginPath(); trace(c, q, true); c.fillStyle = FUR; c.fill(); ink(c, q.slice(1, 10).map(p => [...p] as P), LW, 0.3, 0.3); } }); // lying on its back, the fluff at the top of the legs shows
  for (const w of wings) if (w.front && !w.over) drawWing(c, w);
  if (!headBack) drawHead();
  for (const w of wings) if (w.over) drawWing(c, w);

  if (boxed) c.restore();
  if (o.rope > 0.01) cord(c, flat(at(headM, head, [0, -58, 188])), [toy * 372, drop - 22], clamp(o.rope, 0, 1), o.taut, t);
  if (o.box > 0.01) things(() => boxFront(c, clamp(o.box, 0, 1)), 0, 3.35, 190);
  if (o.yarn > 0.01) things(() => wool(c, 0, (-o.yarnX * U) / 84, clamp(o.yarn, 0, 1)), o.yarnX * U, 3.3, 0);
  c.restore();
}
