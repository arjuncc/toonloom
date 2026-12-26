// Kathu and Kittu. Both share one body, measured from stills of the original film.
// The head is laid out in "head units": 1 unit is half the width of the head,
// measured from the middle of the head, so numbers can be read straight off a picture.
import { cone, ellipsoid, smax, smin, type Field, type V3 } from './sdf';
import type { Design, Limb, Part, Sheet } from './character';
import { CY, CZ, H, HOLE_GL, NOSE_GL, U, bridge, step } from './muzzle';

const R = (x: number, y: number, z: number): V3 => [x * U, y * U, z * U];
const mirror = (p: V3): V3 => [-p[0], p[1], p[2]];
const both = (bone: (s: 'l' | 'r') => string, k: number, make: (m: (p: V3) => V3) => Field): Part[] => [{ bone: bone('l'), k, d: make(p => p) }, { bone: bone('r'), k, d: make(mirror) }];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const f3 = (v: number) => { const s = v.toFixed(4); return s.includes('.') ? s : s + '.'; };
const vec = (v: V3) => `vec3(${v.map(f3).join(',')})`;

// ---------------------------------------------------------------- head shape
/** How deep the face is compared with a ball: a high forehead, a narrow nose bridge, and eyes set back towards the sides. */
const depth = (hx: number, q: number) => {
  const wide = step(0.75, 0.1, q) * step(-0.72, -0.36, q), bridge = step(0.3, -0.05, q) * step(-0.62, -0.4, q);
  return 1 + 0.045 * step(-0.2, 0.1, q) * step(0.78, 0.45, q) * step(0.8, 0.1, hx) - 0.135 * (1 - Math.exp(-((hx / 0.11) ** 2))) * bridge - (0.03 * step(0.1, 0.4, hx) + 0.14 * step(0.04, 0.4, hx) * step(0.85, 0.1, q) * step(-0.45, 0.1, q) + 0.33 * step(0.32, 0.88, hx)) * wide - 0.06 * Math.exp(-(((hx - 0.15) / 0.07) ** 2) - ((q + 0.36) / 0.13) ** 2);
};
/** Round on top, fuller towards the jaw. The nose, mouth and chin push forward as one smooth curve that runs into the cheeks. */
const skull: Field = (x, y, z) => {
  const q = (y - CY) / U, hx = Math.abs(x) / U, front = step(-0.2, -0.62, q) * step(0.76, 0, hx) * step(0, 0.5, (z - CZ) / U), p = 2.08 + 0.5 * step(0.3, -0.5, q) + 1.75 * front, hz = Math.abs(z - CZ) / U / (z > CZ ? depth(hx, q) - 0.012 * front : 1);
  const m = Math.pow(Math.pow(hx, p) + Math.pow(Math.abs(q) / (q > 0 ? 0.985 : 0.965), p) + Math.pow(hz / 0.95, p), 1 / p);
  return (m - 1) * U * 0.95;
};
const plain = skull;
/** Where the face is, straight in front of a point of the picture. */
const surface = (hx: number, hy: number, f = plain): V3 => {
  const [x, y] = H(hx, hy, 0); let a = CZ + 1.4 * U, b = CZ;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(x, y, m) > 0) a = m; else b = m; }
  return [x, y, a];
};
const normalAt = (p: V3, f = plain, e = 0.004): V3 => unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);

// The eye is a ball that looks a little outwards. Its opening is drawn in a flat frame in front of it
// (u outwards, v up). `RING` is the outline of the eyelid around it, as a radius for every angle.
const BALL = H(0.296, -0.15, 0.255), BR = 0.5 * U, TURN = 28 * Math.PI / 180, EW: V3 = [Math.sin(TURN), 0, Math.cos(TURN)], EU: V3 = [EW[2], 0, -EW[0]], EV: V3 = [0, 1, 0];
const EP = BALL.map((v, i) => v + EW[i] * BR) as V3, KU = 0.1354, KV = 0.092, KR = 0.11;
const RING = [1.046, -0.115, 0.059, 0.098, 0.060, 0.057, -0.078, -0.019, 0.013];
const ring = (a: number) => RING[0] + [1, 2, 3, 4].reduce((s, k) => s + RING[2 * k - 1] * Math.cos(k * a) + RING[2 * k] * Math.sin(k * a), 0);
/** How far the skin has to come out (or go in) to meet the eyelid, for every angle around the eye. */
const REACH = (() => {
  const N = 48, at = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, r = ring(a), p = EP.map((v, n) => v + EU[n] * Math.cos(a) * r * KU + EV[n] * Math.sin(a) * r * KR) as V3, w = sub(p, BALL), b = dot(w, EW), t = Math.sqrt(Math.max(b * b - dot(w, w) + BR * BR, 0)) - b;
    const gap = -plain(p[0] + EW[0] * t, p[1], p[2] + EW[2] * t); return gap < 0 ? gap : gap * 0.3;
  });
  return [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.cos, Math.sin].map(g => at.reduce((s, v, i) => s + v * g((k * i * Math.PI * 2) / N), 0) * (k ? 2 : 1) / N));
})();
const face: Field = (x, y, z) => {
  let d = plain(x, y, z);
  if (z > CZ && d < 0.24 && d > -0.2) {
    const X = Math.abs(x), u = ((X - EP[0]) * EU[0] + (z - EP[2]) * EU[2]) / KU, v = (y - EP[1]) / KR, a = Math.atan2(v, u), q = Math.hypot(u, v) / ring(a), end = 1.45 + 0.5 * step(-0.9, 0.1, u);
    if (q < end) {
      d += REACH.reduce((s, [c, n], k) => s + c * Math.cos(k * a) + n * Math.sin(k * a), 0) * step(end, 0.95, q) * step(0.02, 0.2, X / U) * step(0, 0.25, q);
      const t = step(1.1, 0.85, q); d += (Math.hypot(X - BALL[0], y - BALL[1], z - BALL[2]) - BR - d) * t;
    }
    d -= bridge(X / U, (y - CY) / U) * U * step(0, 0.3, (z - CZ) / U);
  }
  return d;
};

// Ears are wide triangles that lean outwards, with slightly rounded sides and a hollow front.
const [TIP, OUT, INN] = [H(1.205, 1.11, 0.16), H(0.86, -0.08, -0.36), H(0.32, 0.86, 0.0)];
const E1 = unit(sub(INN, OUT)), EN0 = unit(cross(E1, sub(TIP, OUT))), EN: V3 = EN0[2] > 0 ? EN0 : [-EN0[0], -EN0[1], -EN0[2]], E2: V3 = (c => (dot(c, sub(TIP, OUT)) > 0 ? c : ([-c[0], -c[1], -c[2]] as V3)))(cross(EN, E1));
const flat2 = (p: V3) => [dot(sub(p, OUT), E1), dot(sub(p, OUT), E2)];
const arc = (a: number[], b: number[], inside: number[], bulge: number) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = (l * l / 4 + bulge * bulge) / (2 * bulge);
  let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if ((inside[0] - mx) * nx + (inside[1] - my) * ny < 0) { nx = -nx; ny = -ny; }
  const cx = mx + nx * (r - bulge), cy = my + ny * (r - bulge);
  return (x: number, y: number) => Math.hypot(x - cx, y - cy) - r;
};
const [to, oo, io] = [flat2(TIP), flat2(OUT), flat2(INN)], outer = arc(oo, to, io, 0.07 * U), inner = arc(io, to, oo, 0.07 * U);
/** One ear as a closed sheet: hollow in front, domed behind, with a soft sweep where the back runs into the head. */
function earSheet(side: 1 | -1): Sheet {
  const NB = 56, NA = 72, FOOT = 18, position: number[] = [], tint: number[] = [], weight: number[] = [], ao: number[] = [], index: number[] = [], low = -0.09, high = to[1] - 0.0015;
  const inside = (y: number) => { let a = oo[0] - 0.3, b = io[0] + 0.3; for (let i = 0; i < 50; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (Math.max(outer(p, y), inner(p, y)) < Math.max(outer(q, y), inner(q, y))) b = q; else a = p; } return (a + b) / 2; };
  const find = (g: (x: number, y: number) => number, y: number, a: number, b: number) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (g(m, y) < 0) a = m; else b = m; } return a; };
  const span = (y: number) => { const c0 = inside(y), x0 = find(outer, y, c0, c0 - 0.5), x1 = find(inner, y, c0, c0 + 0.8); return [(x0 + x1) / 2, Math.max((x1 - x0) / 2, 0.0008)]; };
  const place = (a: number, b: number, w: number) => [0, 1, 2].map(n => OUT[n] + E1[n] * a + E2[n] * b + EN[n] * w) as V3;
  const behind = (c: number, y: number) => { const [m, half] = span(y); return place(m + half * c, y, -(half * 0.66 + 0.004) * Math.sqrt(1 - c * c)); };
  const mix = (a: V3, b: V3, t: number) => a.map((v, n) => v + (b[n] - v) * t) as V3;
  const share = (y: number) => (y - low) / (high - low), rise = (from: number, j: number) => from + (high - from) * (1 - (1 - (j - FOOT) / (NB - FOOT)) ** 1.6);
  /** Where the back of the ear meets the head, and the curve that rounds the corner there. */
  const foot = (c: number) => {
    let a = low, b = high * 0.8; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (plain(...behind(c, m)) < 0) a = m; else b = m; }
    const wide = 0.012 + 0.10 * Math.pow(1 - c * c, 0.7), corner = behind(c, a), n = normalAt(corner), out = [0, 1, 2].map(i => E1[i] * c * 0.8 - EN[i] * Math.sqrt(1 - c * c)) as V3, away = unit(out.map((v, i) => v - n[i] * dot(out, n)) as V3);
    let end = corner.map((v, i) => v + away[i] * wide) as V3; for (let i = 0; i < 4; i++) { const m = normalAt(end), d = plain(...end) + 0.0015; end = end.map((v, q) => v - m[q] * d) as V3; }
    return { top: a + wide, corner, end };
  };
  const ends = [foot(-1), foot(1)], cols = Array.from({ length: NA }, (_, i) => { const t = (i / NA) * Math.PI * 2, c = Math.cos(t); return { c, front: Math.sin(t) >= -1e-9, f: foot(c) }; });
  for (let j = 0; j <= NB; j++) for (const { c, front, f } of cols) {
    const di = 1 - Math.abs(c), topSide = c > 0; let q: V3, s: number;
    if (front) {
      const from = ends[0].top + (ends[1].top - ends[0].top) * (c + 1) / 2, y = j < FOOT ? low + (from - low) * j / FOOT : rise(from, j), [m, half] = span(y); s = share(y);
      q = place(m + half * c, y, Math.min(0.009, half * 0.3) * step(0, 0.05, di) - 0.5 * half * step(0.05, 0.85, di));
      const d: V3 = [q[0] / U, (q[1] - CY) / U, (q[2] - CZ) / U], pull = 1 + (Math.min(1, 0.88 / Math.hypot(...d)) - 1) * step(0.34, 0, s); q = H(d[0] * pull, d[1] * pull, d[2] * pull);
    } else if (j < FOOT) { const t = j / FOOT; q = mix(mix(f.end, f.corner, t), mix(f.corner, behind(c, f.top), t), t); s = share(f.top) * t; }
    else { const y = rise(f.top, j); q = behind(c, y); s = share(y); }
    position.push(q[0] * side, q[1], q[2]); weight.push(front ? step(0.12, 0.5, s) : j < FOOT ? step(0.12, 0.5, share(f.top)) * step(0, 1, j / FOOT) : step(0.12, 0.5, s));
    tint.push(front ? (topSide ? step(0.18, 0.66, di) : step(0.05, 0.34, di)) * step(1, 0.86, s) : 0);
    ao.push(front ? 1 - 0.32 * step(0.55, 0.12, s) * step(0.05, 0.6, di) : 1);
  }
  for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const p = j * NA + i, q = j * NA + ((i + 1) % NA), u = p + NA, v = q + NA; if (side > 0) index.push(p, q, u, q, v, u); else index.push(p, u, q, q, u, v); }
  return { bone: side > 0 ? 'earL' : 'earR', root: 'head', position, tint, weight, ao, index };
}

// ---------------------------------------------------------------- skeleton
const joints: Design['joints'] = {
  hips: { parent: null, pos: [0, 0.54, -0.34] }, spine: { parent: 'hips', pos: [0, 0.56, -0.1] }, chest: { parent: 'spine', pos: [0, 0.56, 0.15] },
  neck: { parent: 'chest', pos: [0, 0.66, 0.29] }, head: { parent: 'neck', pos: [0, 0.8, 0.39] }, jaw: { parent: 'head', pos: H(0, -0.75, 0.45) },
  earL: { parent: 'head', pos: H(0.62, 0.56, -0.08) }, earR: { parent: 'head', pos: H(-0.62, 0.56, -0.08) },
  t0: { parent: 'hips', pos: [0, 0.63, -0.5] }, t1: { parent: 't0', pos: [0, 0.68, -0.61] }, t2: { parent: 't1', pos: [0, 0.77, -0.685] }, t3: { parent: 't2', pos: [0, 0.87, -0.72] }, t4: { parent: 't3', pos: [0, 0.96, -0.725] },
};
const leg: Record<'f' | 'b', V3[]> = { f: [[0.17, 0.48, 0.23], [0.194, 0.28, 0.19], [0.204, 0.11, 0.24]], b: [[0.14, 0.5, -0.36], [0.178, 0.32, -0.27], [0.176, 0.125, -0.41]] };
for (const s of ['l', 'r'] as const) for (const f of ['f', 'b'] as const) leg[f].forEach((p, i) => {
  joints[`${f}${s}${i}`] = { parent: i ? `${f}${s}${i - 1}` : f === 'f' ? 'chest' : 'hips', pos: s === 'l' ? p : mirror(p) };
});
const TOE = 0.052;
const toes = (bone: 'f' | 'b', c: V3): Part[] => [-1.5, -0.5, 0.5, 1.5].flatMap(i => both(s => `${bone}${s}2`, 0.018, m => ellipsoid(m([c[0] + i * TOE, c[1], c[2] - (Math.abs(i) > 1 ? 0.028 : 0)]), [0.032, 0.052, 0.058])));
/** The tail is one smooth curve, thick at the root and pointed at the end, shared out over five bones. */
const tail: Part[] = (() => {
  const P: V3[] = [[0, 0.58, -0.40], [0, 0.655, -0.575], [0, 0.755, -0.685], [0, 0.875, -0.735], [0, 0.98, -0.735], [0, 1.08, -0.7]], N = 20;
  const at = (t: number): V3 => { const s = Math.min(4.9999, t * 5), i = Math.floor(s), f = s - i, g = (n: number) => P[Math.min(5, Math.max(0, n))], [p, q, r, u] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * q[k] + (r[k] - p[k]) * f + (2 * p[k] - 5 * q[k] + 4 * r[k] - u[k]) * f * f + (3 * q[k] - p[k] - 3 * r[k] + u[k]) * f * f * f)) as V3; };
  const thick = (t: number) => 0.004 + 0.076 * Math.pow(1 - t, 0.8);
  return Array.from({ length: N }, (_, i) => ({ bone: 't' + Math.min(4, Math.floor((i / N) * 5)), k: i ? 0.004 : 0.07, d: cone(at(i / N), at((i + 1) / N), thick(i / N), thick((i + 1) / N)) }));
})();

const nose = surface(0, -0.59), pad = surface(0.115, -0.655);
const parts: Part[] = [
  { bone: 'hips', k: 0.1, d: ellipsoid([0, 0.53, -0.34], [0.222, 0.222, 0.225]) },
  { bone: 'spine', k: 0.12, d: ellipsoid([0, 0.525, -0.06], [0.212, 0.205, 0.27]) },
  { bone: 'chest', k: 0.12, d: ellipsoid([0, 0.54, 0.17], [0.258, 0.238, 0.212]) },
  { bone: 'neck', k: 0.12, d: cone([0, 0.6, 0.2], [0, 0.9, 0.31], 0.205, 0.195) },
  { bone: 'head', k: 0.045, d: face },
  { bone: 'head', k: 0.04, d: ellipsoid([0, CY - 0.36 * U, nose[2] - 0.044], [0.026, 0.1, 0.045]) },
  ...both(() => 'head', 0.05, m => ellipsoid(m([pad[0], pad[1], pad[2] - 0.031]), [0.060, 0.032, 0.034])),
  { bone: 'jaw', k: 0.05, d: ellipsoid(H(0, -0.83, 0.42), R(0.44, 0.12, 0.375)) },
  ...tail,
  ...both(s => `f${s}0`, 0.09, m => cone(m([0.15, 0.5, 0.21]), m(leg.f[1]), 0.145, 0.112)),
  ...both(s => `f${s}1`, 0.04, m => cone(m(leg.f[1]), m(leg.f[2]), 0.11, 0.104)),
  ...both(s => `f${s}2`, 0.05, m => ellipsoid(m([0.206, 0.082, 0.285]), [0.118, 0.086, 0.122])), ...toes('f', [0.206, 0.052, 0.372]),
  ...both(s => `b${s}0`, 0.12, m => cone(m([0.115, 0.47, -0.36]), m(leg.b[1]), 0.158, 0.115)),
  ...both(s => `b${s}1`, 0.05, m => cone(m(leg.b[1]), m(leg.b[2]), 0.112, 0.1)),
  ...both(s => `b${s}2`, 0.045, m => cone(m([0.176, 0.11, -0.41]), m([0.178, 0.075, -0.33]), 0.1, 0.082)),
  ...both(s => `b${s}2`, 0.045, m => ellipsoid(m([0.178, 0.072, -0.31]), [0.106, 0.074, 0.112])), ...toes('b', [0.18, 0.047, -0.225]),
];
const headParts = parts.filter(p => p.bone === 'head' || p.bone === 'jaw'), headField: Field = (x, y, z) => headParts.reduce((d, p, i) => (i ? smin(d, p.d(x, y, z), p.k) : p.d(x, y, z)), 0);
const limbs: Limb[] = (['fl', 'fr', 'bl', 'br'] as const).map(foot => ({ foot, bones: [`${foot}0`, `${foot}1`, `${foot}2`], pole: foot[0] === 'f' ? [0, 0, -1] : [foot[1] === 'l' ? 0.2 : -0.2, 0, 1] }));

/** Whiskers and brow hairs: points in the picture, lifting away from the face towards the end. */
const hair = (pts: [number, number, number][]): V3[] => pts.map(([x, y, lift]) => { const p = surface(x, y, face), n = normalAt(p, face); return [p[0] + n[0] * lift * U, p[1] + n[1] * lift * U, p[2] + n[2] * lift * U]; });
const oneSide = [
  hair([[0.2, 0.18, 0.02], [0.25, 0.32, 0.06], [0.35, 0.43, 0.09], [0.45, 0.47, 0.1]]), hair([[0.18, 0.13, 0.02], [0.28, 0.25, 0.06], [0.41, 0.3, 0.09], [0.55, 0.28, 0.1]]),
  hair([[0.29, -0.645, 0.01], [0.40, -0.61, 0.035], [0.52, -0.59, 0.07], [0.65, -0.59, 0.12]]), hair([[0.30, -0.69, 0.01], [0.42, -0.68, 0.035], [0.55, -0.69, 0.07], [0.68, -0.72, 0.12]]),
  hair([[0.28, -0.735, 0.01], [0.37, -0.755, 0.03], [0.47, -0.80, 0.055], [0.56, -0.85, 0.09]]),
];
const hairs = [...oneSide, ...oneSide.map(h => h.map(mirror))];

// ---------------------------------------------------------------- paint
interface Coat { light: string; mid: string; dark: string; edge: string; lid: string; ear: string; nose: string; iris: string; iris2: string; core: string; stripe: number }
const poly = (c: number[]) => c.map((v, i) => `${f3(v)}${'*x'.repeat(i)}`).join('+').replace(/\+-/g, '-');
const ringGL = `${f3(RING[0])}+` + [1, 2, 3, 4].map(k => `${f3(RING[2 * k - 1])}*cos(${k}.*a)+${f3(RING[2 * k])}*sin(${k}.*a)`).join('+');
/** Lips over the fur: shade under the nose, a pink groove, pink rolled edges and the dark inside. */
const LIPS = (c: Coat) => `col*=mix(vec3(1.),vec3(.84,.70,.72),.8*exp(-pow(hx/.27,4.)-pow((h.y+.735)/.085,2.)));
  col*=1.-.30*exp(-pow(hx/.085,2.)-pow((h.y+.645)/.030,2.));
  float gr=.004+.011*smoothstep(-.700,-.750,h.y);col=mix(col,rgb(198.,116.,124.),smoothstep(gr+.012,gr*.4,hx)*smoothstep(-.775,-.755,h.y)*smoothstep(-.600,-.640,h.y)*.62);
  col*=1.-vec3(.15,.20,.22)*exp(-pow((hx-.262)/.060,2.)-pow((h.y+.660)/.045,2.));
  col=mix(col,rgb(180.,82.,90.)*(.90+.20*hairs),min(lipv.x,1.)*.84);rough=mix(rough,.50,min(lipv.x,1.));col*=1.-.26*min(lipv.x,1.)*smoothstep(.1,.9,N.y);
  col=mix(col,rgb(86.,24.,28.),clamp(lipv.y,0.,1.));col=mix(col,rgb(40.,9.,11.),clamp(lipv.y-.8,0.,1.));col*=mix(vec3(1.),vec3(1.,.55,.6),clamp(lipv.y,0.,1.));rough=mix(rough,1.,clamp(lipv.y,0.,1.));
  // nose: pink with dark nostrils along its lower sides; its top runs into the white of the bridge
  float ns=${NOSE_GL},isN=smoothstep(.004,-.007,ns)*1.;
  float nos=smoothstep(.015,.002,abs(ns+.002))*smoothstep(.008,.030,hx)*smoothstep(-.550,-.575,h.y);
  vec3 nc=${c.nose}*mix(.84,1.,smoothstep(-.63,-.55,h.y))*mix(vec3(.82,.76,.78),vec3(1.),smoothstep(-.95,.1,N.y));
  col=mix(col,mix(nc,rgb(92.,30.,38.),nos*.88),isN);col=mix(col,rgb(110.,48.,54.),nos*.6*(1.-isN));float topN=h.y+3.5*hx*hx;col=mix(col,rgb(232.,214.,212.),smoothstep(-.556,-.530,topN)*isN*.8);
  col=mix(col,vec3(1.),exp(-pow((topN+.532)/.011,2.)-pow((h.x-.018)/.034,2.))*.75);rough=mix(rough,.30,isN*(1.-nos));`;
/** The coat. The lips use the same one, with their own colours in aux.y (pink) and aux.z (dark inside). */
const paint = (c: Coat, lips = false) => `${lips ? 'vec2 lipv=aux.yz;aux=vec4(1.,0.,0.,0.);' : ''}
 vec3 h=(P-vec3(0.,${f3(CY)},${f3(CZ)}))/${f3(U)};float hx=abs(h.x),ax=abs(P.x);
 float hd=smoothstep(.35,.75,aux.x),lg=smoothstep(.35,.8,aux.y)*(1.-hd),tl=aux.z;
 // hair direction: away from the nose on the head, backwards on the body, down on the legs
 vec3 nd=h-vec3(0.,-.5,1.);float rho=length(nd);nd/=max(rho,.001);
 float sH=noise(nd*42.+rho*2.2)*.55+noise(nd*95.+rho*4.)*.45;
 float sB=noise(vec3(P.x*80.,P.y*80.+P.z*30.,P.z*11.))*.55+noise(vec3(P.x*150.,P.y*150.+P.z*50.,P.z*20.))*.45;
 float sL=noise(vec3(P.x*85.+P.y*14.,P.y*13.,P.z*85.))*.55+noise(vec3(P.x*160.,P.y*24.,P.z*160.+P.y*24.))*.45;
 float hairs=mix(mix(sB,sL,lg),sH,hd),tuft=hairs-.5;
 float n=fbm(P*5.+3.);
 float cr=fbm(nd*6.+rho*.9+2.)*.75+fbm(nd*15.+rho*1.5)*.25;
 vec3 wp=P+(vec3(noise(P*9.),noise(P*9.+5.),noise(P*9.+9.))-.5)*.06;
 float bk=noise(vec3(wp.x*19.,wp.y*3.,wp.z*4.))*.65+noise(vec3(wp.x*42.,wp.y*6.,wp.z*7.))*.35;
 float dk=mix(smoothstep(.40,.78,bk)*.75,smoothstep(.42,.74,cr)*smoothstep(-.05,.55,h.y),smoothstep(-.25,.35,h.z))*(1.-.75*smoothstep(.98,1.1,length(h)));
 float st=smoothstep(.30,.85,noise(vec3(wp.x*2.,wp.y*2.,wp.z*17.+P.y*4.)))*(.55+.55*n)*smoothstep(.36,.66,P.y);
 float sl=smoothstep(.15,.95,noise(vec3(wp.x*4.,wp.y*27.,wp.z*4.)));
 float dark=mix(mix(st,sl*.6,lg),dk,hd)*${c.stripe.toFixed(2)};
 vec3 fur=mix(${c.mid},${c.light},smoothstep(.32,.68,n)*.8);
 fur=mix(fur,${c.lid},smoothstep(.75,.2,length((vec2(hx,h.y)-vec2(.40,.02))*vec2(.8,1.1)))*step(0.,h.z)*hd*.55);
 fur=mix(fur,${c.dark},dark)*(.80+.40*hairs);
 // white: chest and neck, belly, insides and lower parts of the legs
 float bib=smoothstep(-.075,.065,P.z-mix(.315,.215,smoothstep(.50,.74,P.y))+tuft*.03+(n-.5)*.03)*smoothstep(.250,.085,ax-.045*smoothstep(.62,.80,P.y)+tuft*.025+(n-.5)*.03);
 float belly=smoothstep(.05,-.05,P.y-.375-.06*n-tuft*.05)*smoothstep(.20,.11,ax);
 float w=max(bib,belly)*(1.-tl);
 float side=smoothstep(.10,.31,ax+(sl-.5)*.05);
 float yf=mix(.52,.15,side)+tuft*.05+(sl-.5)*.11+.35*max(P.z-.17,0.);
 float yk=clamp(.20+1.05*(P.z+.40),.15,.45)+.14*(1.-side)+tuft*.05+(sl-.5)*.05;
 w=mix(w,max(smoothstep(.13,-.11,P.y-mix(yk,yf,step(-.05,P.z))),bib*step(0.,P.z)),lg);
 // white: the face up to just under the eyes, back to the cheeks, and a leaf on the forehead
 float an=atan(hx,h.z>0.?h.z/(1.-.25*smoothstep(.1,.8,hx)):h.z),yb=-.50+.5*smoothstep(.62,1.9,an);
 float mask=smoothstep(.09,-.085,h.y-yb-tuft*.045)*smoothstep(-.10,.09,h.z+tuft*.05-mix(-.62,-.17,smoothstep(-1.05,-.10,h.y)));
 float bw=mix(-.10,mix(.080,.138,smoothstep(-.28,.10,h.y)),1.-smoothstep(.06,.50,h.y));
 float bl=smoothstep(.095,-.085,hx-bw-tuft*.055)*step(0.,h.z);
 w=mix(w,max(mask,bl),hd);w=w*w*(3.-2.*w);
 fur=mix(fur,${c.edge}*(.85+.3*hairs),smoothstep(.0,.30,w)*.55);
 vec3 white=rgb(207.,203.,203.)*(.84+.26*hairs)*(1.-.10*hd*smoothstep(-.35,.1,h.y));
 col=mix(fur,white,smoothstep(.10,.95,w));
 // lines between the toes
 float tz=P.z>0.?smoothstep(.31,.39,P.z):smoothstep(-.29,-.21,P.z),tn=(ax-(P.z>0.?.206:.18))/.052;float tg0=smoothstep(.0055,.0012,abs(tn-floor(tn+.5))*.052)*step(abs(tn),1.4)*tz*smoothstep(.115,.075,P.y)*lg;col*=1.-.55*tg0;
 // ears: pale inside, coloured edge
 col=mix(col,${c.ear}*(.80+.34*hairs),smoothstep(.15,.85,aux.w));
 if(aux.x>.5&&h.z>.3){
  float sm=1.-smoothstep(.0,1.,length((vec2(h.x,h.y)-vec2(0.,-.66))/vec2(.46,.32)));col=mix(col,rgb(214.,166.,164.),sm*.40)*(1.-.17*smoothstep(.0,.55,sm)*smoothstep(-.9,-.2,N.y));
  col=mix(col,rgb(226.,178.,176.),smoothstep(.11,.0,hx)*smoothstep(-.15,-.42,h.y)*smoothstep(-.86,-.72,h.y)*.45);
  float ck=exp(-pow(length((vec2(hx,h.y)-vec2(.60,-.52))/vec2(.2,.13)),2.));col=mix(col,rgb(255.,130.,110.),ck*uBlush*.8);
 }
 // light comes from the sky: undersides are darker
 col*=mix(mix(.46,.74,hd)*vec3(1.05,.955,1.04),vec3(1.),smoothstep(-1.,.35,N.y));rough=.92;
 if(aux.x>.5&&h.z>.3){
  ${lips ? LIPS(c) : `if(${HOLE_GL})discard;`}
 }
 // eyes: an opening between two lids that slants down towards the nose
 vec3 ep=vec3(ax,P.y,P.z)-${vec(EP)};
 if(aux.x>.5&&dot(ep,${vec(EW)})>-.13&&h.z>0.){
  float s=P.x<0.?-1.:1.,u=dot(ep,${vec(EU)})/${f3(KU)},v=dot(ep,${vec(EV)})/${f3(KV)};
  float rv=v*${f3(KV / KR)},a=atan(rv,u),rq=length(vec2(u,rv))/(${ringGL});
  float x=clamp(u,-1.,1.),r=pow(max(1.-x*x,0.),.5+.2*smoothstep(.1,1.,x)),base=-.36+.235*x-.02*smoothstep(-.5,-1.,x),rb=pow(max(1.-x*x,0.),mix(.43,.5,smoothstep(-.95,-.2,x)));
  float top=base+r*(${poly([1.218, -0.269, 0.240, -0.279])}),bot=base+rb*(${poly([-0.53, -0.03, -0.095, 0.205])}),shut=base+r*mix(-.30,.34,smoothstep(.45,.95,uSquint)*step(.5,uLid));
  top+=r*(.14*max(-uLid,0.)-1.05*max(uBrow,0.)*(.5+.5*x)*(.5+.5*x)-.62*max(-uBrow,0.)*(.5-.5*x)+.42*max(uBrow,0.)*(.5-.5*x));bot+=r*uSquint*.42;
  float cl=clamp(uLid*1.2,0.,1.);top=mix(top,shut,cl);bot=mix(bot,shut,smoothstep(.25,1.,cl));top=max(top,bot);
  float d=min(top-v,v-bot);if(abs(u)>1.)d=-min(length(vec2(abs(u)-1.,v-(base))),9.);
  vec2 gx=vec2(dFdx(u),dFdy(u)),gy=vec2(dFdx(v),dFdy(v));float px=sqrt(abs(gx.x*gy.y-gx.y*gy.x))+1e-5;
  float dist=d*px/max(length(vec2(dFdx(d),dFdy(d))),px*.8);
  float sky=mix(.55,1.,smoothstep(-1.,.35,N.y));
  // smooth eyelid, with a crease around it that is deepest on top
  float lidIn=smoothstep(1.02,.97,rq),above=smoothstep(-.75,.1,v);
  vec3 lid=${c.lid}*(.92+.12*hairs)*sky*mix(.70,1.,smoothstep(1.02,.78,rq));
  lid=mix(lid,fur*sky*1.02,cl*.45);
  col=mix(col,lid,lidIn*mix(.55,1.,above)*mix(1.,smoothstep(1.02,.72,rq),cl));
  float crease=smoothstep(.07,.0,abs(rq-1.))*.40+smoothstep(1.5,1.,rq)*step(1.,rq)*.05*smoothstep(-.3,.8,v);
  col*=1.-min(crease,.9)*above*.85*mix(1.,smoothstep(-.4,.7,v),cl);
  col*=1.+.38*smoothstep(1.75,1.12,rq)*smoothstep(.98,1.08,rq)*smoothstep(.0,.6,v)*smoothstep(.35,-.35,N.y);
  // lashes: one dark curved line when the eye is shut
  float lash=smoothstep(.075+px,.03,abs(v-shut)-.015*(1.-x*x))*smoothstep(1.06,.9,abs(u))*smoothstep(.9,1.,cl);
  // eyeball
  vec2 look=vec2(s*uLook.x,uLook.y)*vec2(.85,.8);vec2 e=vec2(u+.215-look.x,v+.03-look.y)/vec2(.665,.985);float er=length(e),ea=atan(e.y,e.x);
  float wx=e.x*s,spots=fbm(vec3(e*8.,s*4.+2.)),grain=fbm(vec3(e*22.,s*3.+7.)),fib=.50+.50*spots+.40*grain+.12*noise(vec3(cos(ea)*17.,sin(ea)*17.,er*4.))+.06*noise(vec3(cos(ea)*42.,sin(ea)*42.,er*7.));
  // grey-violet around the pupil, then blue-green, then deep green inside a dark ring; the lid keeps the top in shade
  vec3 iris=mix(${c.core},${c.iris},smoothstep(.14,.52,length(vec2(wx,e.y-.06))+(spots-.5)*.20));iris=mix(iris,${c.iris2},smoothstep(.48,.78,er));
  iris*=fib*mix(.34,1.08,smoothstep(.80,-.35,e.y*.95+wx*.22))*mix(.22,1.,smoothstep(-.05,.80,top-v));
  iris=mix(iris,rgb(7.,17.,12.),smoothstep(.72,.86,er+.035*smoothstep(-.2,.8,wx+e.y*.4)));
  vec3 ball=rgb(234.,230.,232.)*mix(.66,1.,smoothstep(1.02,.55,length(vec2(u,v))))*mix(.86,1.06,smoothstep(-.7,.7,wx));
  ball=mix(ball,iris,smoothstep(1.04,.93,er));
  vec2 pe=vec2(wx+(e.y-.10)*.06,e.y-.10);float pt=clamp(1.-pe.y*pe.y/.176,0.,1.),slit=abs(pe.x)-.160*pow(pt,.72);
  ball=mix(ball,rgb(52.,40.,58.),smoothstep(.10,.0,slit+max(abs(pe.y)-.36,0.)*.9)*.5);
  ball=mix(ball,rgb(20.,5.,9.),smoothstep(.018,-.018,slit)*step(abs(pe.y),.42));
  ball*=mix(.58,1.,smoothstep(.0,.30,top-v));
  float rim=smoothstep(-.115,-.075,dist)*smoothstep(-.012,-.040,dist)*step(rq,1.12)*(1.-cl)*(1.-smoothstep(.90,.975,abs(u)));
  col=mix(col,lid*mix(1.12,1.50,smoothstep(-.7,.6,u)),rim*.75);col*=1.-.20*smoothstep(.045,.0,abs(dist+.135))*step(rq,1.12)*(1.-cl)*(1.-smoothstep(-.2,.3,v))*(1.-smoothstep(.9,1.,abs(u)));
  float eps=max(px*.9,.006),open=smoothstep(-eps,eps,dist);
  col=mix(col,rgb(44.,24.,8.),smoothstep(-.034-eps,-.006,dist)*(1.-open)*.85*step(rq,1.1)*(1.-smoothstep(.965,.995,abs(u)))*(1.-smoothstep(.84,.94,abs(u))*smoothstep(.10,.28,abs(v-base))));
  col=mix(col,ball,open);rough=mix(rough,1.,open);col=mix(col,${c.lid}*.20,lash*.9);
  float gl=length(vec2(wx,e.y)-vec2(-.01,.125)),hl=smoothstep(.062,.030,gl)+.30*smoothstep(.13,.03,gl);
  glow+=vec3(.85)*hl*open*(1.-smoothstep(.8,1.,cl));
 }
`;
const COMMON = { plan: 'quad' as const, joints, parts, limbs, hairs, sheets: [earSheet(1), earSheet(-1)], cell: 0.0145, bounds: [[-0.56, -0.06, -0.86], [0.56, 1.64, 0.96]] as [V3, V3], fuzz: 0.05, headTop: 1.54, headMid: CY, eye: { pos: EP, r: [KU, KV, 0.03] as V3, painted: true as const } };

const coat = (c: Coat) => ({ paint: paint(c), muzzle: { skin: headField, paint: paint(c, true) } });
const KATHU_COAT: Coat = {
  light: 'rgb(212.,129.,29.)', mid: 'rgb(186.,94.,12.)', dark: 'rgb(124.,46.,4.)', edge: 'rgb(220.,150.,56.)', lid: 'rgb(168.,106.,18.)', ear: 'rgb(214.,208.,202.)', nose: 'rgb(210.,138.,144.)',
  iris: 'rgb(84.,156.,146.)', iris2: 'rgb(52.,154.,122.)', core: 'rgb(98.,104.,124.)', stripe: 0.85 };
export const KATHU: Design = { ...COMMON, key: 'kathu', scale: 1, ...coat(KATHU_COAT) };
const KITTU_COAT: Coat = {
  light: 'rgb(74.,74.,98.)', mid: 'rgb(48.,48.,68.)', dark: 'rgb(28.,28.,42.)', edge: 'rgb(118.,116.,136.)', lid: 'rgb(62.,62.,84.)', ear: 'rgb(150.,140.,148.)', nose: 'rgb(210.,138.,144.)',
  iris: 'rgb(92.,164.,206.)', iris2: 'rgb(46.,122.,186.)', core: 'rgb(116.,116.,154.)', stripe: 0.4 };
export const KITTU: Design = { ...COMMON, key: 'kittu', scale: 0.76, ...coat(KITTU_COAT) };
