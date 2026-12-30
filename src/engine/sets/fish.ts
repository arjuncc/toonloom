// Draws Grandpa Fish, the old vala (catfish), after the sheets in ref-img/meenammavan: olive back, yellowish side, cream belly, white bushy eyebrows,
// small round glasses, pink cheeks, two long whiskers and four short ones, no legs. His body is a round tube along a backbone that can bend, so he is the
// same fish from every side. How he swims and gestures is worked out in ../fish.ts.
import { clamp, lerp, smooth } from '../types';
import type { FishPose } from '../fish';

type Pen = CanvasRenderingContext2D; type V3 = [number, number, number]; type P = [number, number];
const { sin, cos, PI, abs, max, min, hypot } = Math, INK = 'rgb(74,52,34)', LW = 3.4;
/** From the snout to the root of the tail fin, in the dots of the drawing, and with the tail fin. */
export const LONG = 383, WHOLE = 455;
// along the body, from the snout (0) to the root of the tail (1): how far up, down and to the side it reaches
const AT = [0, 0.012, 0.047, 0.1, 0.15, 0.2, 0.26, 0.32, 0.39, 0.46, 0.52, 0.6, 0.65, 0.72, 0.78, 0.85, 0.91, 0.96, 1], TOP = [0, 15, 29, 42, 51, 57, 61, 64, 66, 66, 65, 61, 57, 52, 47, 38, 30, 24, 21], DOWN = [0, 13, 27, 40, 49, 55, 59, 62, 65, 66, 64, 60, 56, 50, 44, 37, 29, 23, 20], SIDE = [0, 31, 50, 61, 67, 70, 71, 70, 67, 62, 57, 50, 44, 36, 29, 21, 15, 11, 9];
const table = (l: number[], s: number) => { if (s <= 0) return l[0]; if (s >= 1) return l[l.length - 1]; let i = 0; while (AT[i + 1] < s) i++; return lerp(l[i], l[i + 1], (s - AT[i]) / (AT[i + 1] - AT[i])); };
/** Where along the snout the body is this wide. */
const wideAt = (w: number) => { let i = 0; while (i < 5 && SIDE[i + 1] < w) i++; return lerp(AT[i], AT[i + 1], clamp((w - SIDE[i]) / (SIDE[i + 1] - SIDE[i]), 0, 1)); };
const COLOURS: [number, number[]][] = [[1, [122, 118, 88]], [0.8, [140, 135, 102]], [0.5, [162, 156, 119]], [0.24, [186, 178, 131]], [0.04, [219, 196, 132]], [-0.2, [214, 199, 150]], [-0.5, [235, 223, 184]], [-1, [242, 233, 203]]];
const colourAt = (c: number) => { let i = 0; while (i < COLOURS.length - 2 && c < COLOURS[i + 1][0]) i++; const [a, p] = COLOURS[i], [b, q] = COLOURS[i + 1], k = clamp((a - c) / (a - b), 0, 1); return p.map((v, j) => lerp(v, q[j], k)); };
const rgb = (c: number[], f = 1, a = 1) => `rgba(${c.map(v => Math.round(clamp(v * f, 0, 255))).join(',')},${a})`;
const chance = (n: number) => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const N = 44, RING = 44, SLICES = Array.from({ length: N + 1 }, (_, i) => { const u = i / N; return u < 0.35 ? 0.16 * (u / 0.35) ** 2.1 : 0.16 + 0.84 * ((u - 0.35) / 0.65); });
interface Bone { at: V3; D: V3; U: V3; S: V3 }
const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The fish, his middle (just behind the head) at (0, 0). yaw 0: he looks at us, a quarter turn: to the left. */
export function drawFish(c: Pen, o: FishPose, t: number) {
  // the backbone
  const frame = (s: number) => { const y = o.yaw(s), p = o.pitch(s), D: V3 = [-sin(y) * cos(p), sin(p), cos(y) * cos(p)], S0: V3 = [cos(y), 0, sin(y)], U0: V3 = [sin(y) * sin(p), cos(p), -cos(y) * sin(p)], r = o.roll; return { D, S: plus([S0[0] * cos(r), S0[1] * cos(r), S0[2] * cos(r)], U0, sin(r)), U: plus([U0[0] * cos(r), U0[1] * cos(r), U0[2] * cos(r)], S0, -sin(r)) }; };
  const FINE = 80, spine: Bone[] = [], PIVOT = 0.3, mid = Math.round(PIVOT * FINE); for (let i = 0; i <= FINE; i++) spine.push({ at: [0, 0, 0], ...frame(i / FINE) });
  for (let i = mid; i > 0; i--) spine[i - 1].at = plus(spine[i].at, spine[i - 1].D, LONG / FINE); for (let i = mid; i < FINE; i++) spine[i + 1].at = plus(spine[i].at, spine[i].D, -LONG / FINE);
  const bone = (s: number): Bone => { const x = clamp(s, 0, 1) * FINE, i = min(FINE - 1, Math.floor(x)), k = x - i, a = spine[i], b = spine[i + 1], m = (p: V3, q: V3): V3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)]; return { at: m(a.at, b.at), D: m(a.D, b.D), U: m(a.U, b.U), S: m(a.S, b.S) }; };
  const cv = cos(0.1), sv = sin(0.1), see = (p: V3): V3 => [p[0], -(p[1] * cv - p[2] * sv), p[2] * cv + p[1] * sv]; // we look down on him a little; the third number: how near
  const open = clamp(o.mouth.open, 0, 1.1), puff = 1 + 0.012 * sin(t * 2.1);
  const skin = (s: number, a: number): V3 => { const b = bone(s), h = cos(a), up = h > 0 ? table(TOP, s) : table(DOWN, s) * puff, jaw = h < 0 && s < 0.2 ? open * 24 * (1 - s / 0.2) * min(1, -h * 1.6) : 0; return plus(plus(b.at, b.U, h * up - jaw - 17 * (1 - smooth(s / 0.24))), b.S, sin(a) * table(SIDE, s)); };
  const normal = (s: number, a: number): V3 => { const e = 0.012, p = plus(skin(s, a + 0.05), skin(s, a - 0.05), -1), q = plus(skin(min(1, s + e), a), skin(max(0, s - e), a), -1), n = unit(cross(q, p)), b = bone(s), out: V3 = plus([b.U[0] * cos(a), b.U[1] * cos(a), b.U[2] * cos(a)], b.S, sin(a)); return dot(n, out) + 0.4 * dot(n, b.D) < 0 ? [-n[0], -n[1], -n[2]] : n; };
  const flat = (p: V3): P => { const q = see(p); return [q[0], q[1]]; }, faces = (s: number, a: number) => see(normal(s, a))[2] , on = (s: number, a: number): P => flat(skin(s, a));
  c.lineJoin = c.lineCap = 'round';
  const poly = (p: P[], shut = true) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (shut) c.closePath(); };
  const soft = (p: P[], shut = true) => { const n = p.length; c.beginPath(); if (shut) { const m = (i: number): P => { const a = p[i % n], b = p[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; c.moveTo(...m(0)); for (let i = 1; i <= n; i++) c.quadraticCurveTo(...p[i % n], ...m(i)); c.closePath(); } else { c.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[n - 1]); } };
  const inked = (w: number, a = 1) => { c.strokeStyle = a < 1 ? `rgba(74,52,34,${a})` : INK; c.lineWidth = w; c.stroke(); };

  // ---- fins: a fan of thin rays between the points of its edge
  const fan = (edge: P[], root: P, root2: P, light: number[], dark: number[], rays: number) => {
    soft(edge); const g = c.createLinearGradient((root[0] + root2[0]) / 2, (root[1] + root2[1]) / 2, ...edge[Math.floor(edge.length / 2)]); g.addColorStop(0, rgb(light)); g.addColorStop(1, rgb(dark)); inked(LW * 2); c.fillStyle = g; c.fill(); c.save(); soft(edge); c.clip();
    for (let i = 1; i < rays; i++) { const u = i / rays, k = u * (edge.length - 1), j = min(edge.length - 2, Math.floor(k)), e: P = [lerp(edge[j][0], edge[j + 1][0], k - j), lerp(edge[j][1], edge[j + 1][1], k - j)], r: P = [lerp(root[0], root2[0], u), lerp(root[1], root2[1], u)]; c.beginPath(); c.moveTo(...r); c.quadraticCurveTo(lerp(r[0], e[0], 0.5) + 1.5, lerp(r[1], e[1], 0.5), lerp(r[0], e[0], 0.93), lerp(r[1], e[1], 0.93)); inked(1.5, 0.5); }
    c.restore(); };
  const FIN = [178, 156, 118], TIP = [140, 119, 90];
  /** A fin that stands on the back or the belly: [how far along, how high], in the plane of the body, bent a little by the water. */
  const upright = (list: [number, number][], sway: number) => { const pts = list.map(([s, h]): P => { const b = bone(s), base = h >= 0 ? table(TOP, s) - 9 : -table(DOWN, s) + 9, y = base + h; return flat(plus(plus(b.at, b.U, y), b.S, sway * abs(h) * 0.16)); }); return pts; };
  const back = bone(0.46), behind = see(back.D)[2], ripple = (n: number) => sin(t * 2.3 + n);
  const dorsal = () => { const p = upright([[0.37, 0], [0.405, 32], [0.455, 62], [0.515, 80], [0.56, 78], [0.55, 58], [0.545, 34], [0.555, 0]], ripple(0)).map((q, i) => [q[0] + ([0, 0.035, 0.085, 0.145, 0.19, 0.18, 0.175, 0.185][i] - 0.09) * 230 * max(0, 1 - 1.7 * abs(sin(o.yaw(0.45)))), q[1]] as P); fan(p, p[0], p[p.length - 1], FIN, TIP, 7); };
  const little = () => { const p = upright([[0.79, 0], [0.83, 17], [0.89, 24], [0.92, 18], [0.915, 4]], ripple(1)); fan(p, p[0], p[p.length - 1], TIP, TIP, 4); };
  const anal = () => { const p = upright([[0.59, 0], [0.63, -20], [0.7, -31], [0.8, -33], [0.89, -28], [0.94, -14], [0.93, 0]], ripple(2)); fan(p, p[0], p[p.length - 1], FIN, TIP, 11); };
  const tail = () => { const b = bone(1), w = o.tail, put = (l: number, h: number): P => flat(plus(plus(plus(b.at, b.D, -l * cos(w * l / 72)), b.U, h), b.S, l * sin(w * l / 72))), p = [put(-8, 16), put(20, 35), put(52, 62), put(74, 72), put(72, 48), put(55, 18), put(49, 0), put(55, -20), put(71, -50), put(70, -68), put(48, -57), put(18, -34), put(-8, -16)]; fan(p, p[0], p[p.length - 1], FIN, TIP, 15); };
  /** A fin at his side. way: where it points, as [forwards, up, outwards]. */
  const paddle = (s: number, a: number, side: number, long: number, way: V3, curl = 0) => {
    const b = bone(s), p0 = skin(s, a * side), n = normal(s, a * side), root = plus(p0, n, -5), d = unit(plus(plus([b.D[0] * way[0], b.D[1] * way[0], b.D[2] * way[0]], b.U, way[1]), b.S, way[2] * side)), r = flat(root), e = flat(plus(root, d, long)); let dx = e[0] - r[0], dy = e[1] - r[1]; const l = hypot(dx, dy) || 1, L = lerp(long * 0.55, long, l / long); dx /= l; dy /= l; const turn = (dx * -1 >= 0 ? 1 : -1), px = -dy * turn, py = dx * turn;
    const q = (u: number, v: number): P => { const bow = curl * u * u * 0.35; return [r[0] + (dx * u + px * (v + bow)) * L, r[1] + (dy * u + py * (v + bow)) * L]; }, edge = [q(-0.02, -0.1), q(0.3, -0.24), q(0.7, -0.33), q(0.98, -0.24), q(1.06, -0.04), q(0.96, 0.15), q(0.7, 0.25), q(0.35, 0.22), q(-0.02, 0.11)]; fan(edge, q(0, -0.06), q(0, 0.06), [186, 164, 124], TIP, 8); };
  const sides = [1, -1].map(s => ({ s, near: see(bone(0.31).S)[2] * s })).sort((a, b) => a.near - b.near);
  const arm = (s: number) => paddle(0.3, 1.98, s, 76, s > 0 ? o.finL : o.finR, 0.5 * sin(t * 1.9 + s)), foot = (s: number) => paddle(0.555, 2.62, s, 40, [-0.62, -0.72, 0.4 + 0.12 * sin(t * 2.2 + s)]);

  if (behind > -0.15) { tail(); little(); dorsal(); }
  anal(); for (const q of sides) if (q.near < -0.12) { foot(q.s); arm(q.s); } else foot(q.s);

  // ---- whiskers
  const whisker = (s: number, a: number, side: number, long: number, thick: number, out: number, trail: number, n: number) => {
    const b = bone(s), r = skin(s, a * side), w = sin(t * 1.7 + n) * 0.12, dir = (f: number, u: number, sd: number, l: number): V3 => plus(plus(plus(r, b.D, f * l), b.U, u * l), b.S, sd * side * l), k1 = flat(dir(0.16, -0.12, out * 0.95, long * 0.45)), e = flat(dir(-trail + w * 0.7, -0.86, out * 0.75 + w, long)), p0 = flat(r); // it leaves the lip sideways, then hangs and trails behind
    const k2 = flat(dir(-trail * 0.2 + w, -0.72, out * 1.15, long * 0.8)), at = (u: number): P => { const v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, E = u * u * u; return [A * p0[0] + B * k1[0] + C * k2[0] + E * e[0], A * p0[1] + B * k1[1] + C * k2[1] + E * e[1]]; }, L: P[] = [], R: P[] = []; for (let i = 0; i <= 14; i++) { const u = i / 14, p = at(u), q = at(min(1, u + 0.03)), z = at(max(0, u - 0.03)), dx = q[0] - z[0], dy = q[1] - z[1], l = hypot(dx, dy) || 1, h = lerp(thick, 0.35, u ** 1.1); L.push([p[0] - (dy / l) * h, p[1] + (dx / l) * h]); R.unshift([p[0] + (dy / l) * h, p[1] - (dx / l) * h]); }
    c.beginPath(); c.arc(...p0, thick, 0, 7); inked(LW * 1.2); poly([...L, ...R]); inked(LW * 1.2); c.fillStyle = 'rgb(201,174,126)'; c.fill(); c.beginPath(); c.arc(...p0, thick, 0, 7); c.fill(); };
  const WHISKERS = [1, -1].flatMap(side => [{ s: 0.062, a: 1.5, side, long: 122, thick: 4, out: 0.5, trail: 0.42, n: side }, { s: 0.05, a: 2.5, side, long: 40, thick: 2.7, out: 0.18, trail: 0.12, n: 2 + side }, { s: 0.095, a: 2.35, side, long: 44, thick: 2.7, out: 0.24, trail: 0.2, n: 5 + side }]);
  const hair = WHISKERS.map(w => ({ w, f: faces(w.s, w.a * w.side) })); for (const { w, f } of hair) if (f < -0.25) whisker(w.s, w.a, w.side, w.long, w.thick, w.out, w.trail, w.n);

  // ---- the body: a net of small patches, those turned towards us, from the far ones to the near ones
  const net: V3[][] = SLICES.map(s => Array.from({ length: RING + 1 }, (_, j) => see(skin(s, (j / RING) * 2 * PI)))), sees: boolean[][] = [], parts: { z: number; draw: () => void }[] = [], area = (i: number, j: number) => { const a = net[i][j], b = net[i + 1][j], d = net[i + 1][j + 1], e = net[i][j + 1]; return (d[0] - a[0]) * (e[1] - b[1]) - (d[1] - a[1]) * (e[0] - b[0]); };
  for (let i = 0; i < N; i++) sees.push(Array.from({ length: RING }, (_, j) => area(i, j) > 0));
  const four = (i: number, j: number): P[] => [net[i][j], net[i + 1][j], net[i + 1][j + 1], net[i][j + 1]].map(p => [p[0], p[1]] as P), seen = (i: number, j: number) => (i < 0 || i >= N ? false : sees[i][(j + RING) % RING]);
  c.beginPath(); for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) if (sees[i][j]) { const q = four(i, j); q.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } inked(LW * 2);
  for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) if (sees[i][j]) {
    const s = (SLICES[i] + SLICES[i + 1]) / 2, a = ((j + 0.5) / RING) * 2 * PI, z = (net[i][j][2] + net[i + 1][j + 1][2]) / 2, f = clamp(faces(s, a), 0, 1), q = four(i, j), h = cos(a), col = colourAt(h + 0.07 * sin(s * 31) * smooth(h * 3) - (s < 0.2 ? 0.1 * (1 - s / 0.2) : 0)), light = 0.83 + 0.17 * smooth(f * 1.7);
    parts.push({ z, draw: () => { poly(q); const w = rgb(col, light); c.fillStyle = w; c.fill(); c.strokeStyle = w; c.lineWidth = 1.1; c.stroke(); } });
    for (const [di, dj, p, r] of [[-1, 0, q[0], q[3]], [1, 0, q[1], q[2]], [0, -1, q[0], q[1]], [0, 1, q[3], q[2]]] as [number, number, P, P][]) if (behind > 0.35 && s > 0.12 && s < 0.6 && !seen(i + di, j + dj) && i + di >= 0) parts.push({ z: z + 0.5, draw: () => { c.beginPath(); c.moveTo(...p); c.lineTo(...r); inked(LW); } }); }
  parts.sort((a, b) => a.z - b.z); for (const p of parts) p.draw();

  // ---- the pattern on it: spots, scales, the long line along the side, the gill
  const stroke = (list: [number, number][], w: number, colour: string, shut = false) => { let run: P[] = []; const go = () => { if (run.length > 1) { soft(run.length > 2 ? run : [run[0], run[0], run[1]], false); c.strokeStyle = colour; c.lineWidth = w; c.stroke(); } run = []; }; for (const [s, a] of list) if (faces(s, a) > 0.06) run.push(on(s, a)); else go(); go(); };
  const hidden = (s: number) => behind > 0.55 && s > 0.45; // from the front his head hides the rest
  for (const side of [1, -1]) {
    for (let i = 0; i < 34; i++) { const s = 0.34 + 0.58 * ((i * 0.618) % 1), a = side * lerp(0.3, 1.05, chance(i + 3)), f = faces(s, a); if (f < 0.15 || hidden(s)) continue; const w = lerp(4, 8, chance(i + 50)) * min(1, f * 1.6); stroke([[s - 0.012, a - side * 0.13], [s, a], [s + 0.004, a + side * 0.13]], w, 'rgba(84,80,56,.34)'); }
    for (let i = 0; i < 40; i++) { const s = 0.36 + 0.56 * ((i * 0.618 + 0.3) % 1), a = side * lerp(0.75, 1.6, chance(i + 90)); if (hidden(s)) continue; stroke([[s, a - side * 0.07], [s + 0.012, a], [s, a + side * 0.07]], 1.6, 'rgba(250,240,200,.55)'); }
    if (behind < 0.8) { stroke(Array.from({ length: 24 }, (_, i) => [0.35 + i * 0.026, side * (1.5 + 0.06 * sin(i * 0.5))] as [number, number]), 1.7, 'rgba(110,86,54,.5)'); }
    const gill = (s0: number, a0: number, a1: number, bow: number) => Array.from({ length: 14 }, (_, i) => { const u = i / 13; return [s0 + bow * sin(u * PI), side * lerp(a0, a1, u)] as [number, number]; }); stroke(gill(0.262, 0.95, 2.45, 0.045), 3, INK); stroke(gill(0.248, 1.45, 2.3, 0.03), 1.8, 'rgba(110,80,50,.65)');
  }

  if (behind <= -0.15) { little(); dorsal(); tail(); }

  // ---- the face
  const spot = (s: number, a: number) => { const n = see(normal(s, a)); return { p: on(s, a), f: n[2], dir: Math.atan2(n[1], n[0]) }; };
  for (const side of [1, -1]) { const q = spot(0.2, side * 1.93), k = smooth((q.f + 0.05) / 0.35); if (k > 0.02) { c.save(); c.translate(...q.p); c.rotate(q.dir); c.scale(max(0.35, min(1, q.f + 0.25)), 1); const g = c.createRadialGradient(0, 0, 2, 0, 0, 17); g.addColorStop(0, `rgba(240,140,118,${0.62 * k})`); g.addColorStop(0.6, `rgba(240,146,122,${0.4 * k})`); g.addColorStop(1, 'rgba(240,150,126,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.restore(); } }
  for (const side of [1, -1]) if (faces(0.03, side * 0.75) > 0.1) { const p = on(0.036, side * 0.62); c.beginPath(); c.ellipse(p[0], p[1], 2.5, 1.7, 0, 0, 7); c.fillStyle = 'rgba(74,52,34,.85)'; c.fill(); }
  mouth(); for (const { w, f } of hair) if (f >= -0.25) whisker(w.s, w.a, w.side, w.long, w.thick, w.out, w.trail, w.n);
  const order = [1, -1].map(side => ({ side, q: spot(0.15, side * 1.1) })).sort((a, b) => a.q.f - b.q.f); for (const { side, q } of order) { eye(side, q); }
  glasses(); for (const { side, q } of order) brow(side, q);
  for (const q of sides) if (q.near >= -0.12) arm(q.s);

  function mouth() {
    const m = o.mouth, wide = 50 * (1 - 0.5 * m.round) * (1 + 0.08 * m.wide), glad = o.smile, n = 26, top: V3[] = [], low: V3[] = [], vis: number[] = [];
    for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, x = max(3.2, abs(u) * wide), s = wideAt(x / 0.95), side = u < 0 ? -1 : 1, sag = 15 * glad * (1 - u * u) - 5 * glad, a = side * (1.86 - 0.26 * glad * u * u * u * u), b = bone(s), base = skin(s, a), hole: V3 = abs(u) * wide < 4 ? plus(skin(s, 1.86), skin(s, -1.86)) : base, mid: V3 = abs(u) * wide < 4 ? [lerp(skin(s, -1.86)[0], skin(s, 1.86)[0], (u * wide + 4) / 8), hole[1] / 2, lerp(skin(s, -1.86)[2], skin(s, 1.86)[2], (u * wide + 4) / 8)] : base, d = open * (37 + 4 * m.round) * max(0, 1 - u * u) ** 0.62; top.push(plus(plus(mid, b.D, 2.5), b.U, 2 * m.round * (1 - u * u) + open * 3 * (1 - u * u) - sag)); low.push(plus(plus(mid, b.U, -d - 1.5 - sag), b.D, 2 - d * 0.24)); vis.push(faces(max(0.01, s), a)); }
    let i0 = 0, i1 = n; while (i0 < n && vis[i0] < -0.02) i0++; while (i1 > 0 && vis[i1] < -0.02) i1--; if (i1 - i0 < 3) return; const T = top.slice(i0, i1 + 1).map(flat), L = low.slice(i0, i1 + 1).map(flat);
    const lip = (p: P[], w: number) => { soft(p, false); c.strokeStyle = INK; c.lineWidth = w + LW * 1.5; c.stroke(); soft(p, false); c.strokeStyle = 'rgb(214,192,142)'; c.lineWidth = w; c.stroke(); };
    if (open > 0.03) { lip(L, 7); const shape = () => poly([...T, ...[...L].reverse()]); shape(); c.fillStyle = 'rgb(112,46,42)'; c.fill(); c.save(); shape(); c.clip(); const a = L[Math.floor(L.length / 2)], b = T[Math.floor(T.length / 2)], w = abs(T[T.length - 1][0] - T[0][0]); c.beginPath(); c.ellipse(a[0], a[1] + 3 - 7 * m.tongue, w * 0.33, max(4, (a[1] - b[1]) * 0.5), 0, 0, 7); c.fillStyle = 'rgb(226,132,120)'; c.fill(); if (m.teeth > 0.15) { soft(T, false); c.strokeStyle = 'rgb(255,252,240)'; c.lineWidth = 11 * m.teeth; c.stroke(); } c.restore(); soft(L, false); inked(2, 0.8); }
    lip(T, open > 0.03 ? 6 : 6.5); if (open <= 0.03) { const M = T.map(([x, y]) => [x, y + 1.6] as P); soft(M, false); inked(2.6); }
    for (const [i, side] of [[0, -1], [n, 1]] as [number, number][]) if (vis[i] > 0.12 && glad > 0.15) { const p = flat(top[i]), q = flat(plus(top[i], bone(0.1).S, side * 8)), d = q[0] >= p[0] ? 1 : -1; c.beginPath(); c.moveTo(p[0] + d * 2, p[1] - 7 * glad); c.quadraticCurveTo(p[0] + d * 8, p[1] - 2, p[0] + d * 3, p[1] + 5); inked(2, 0.75); }
  }
  type Spot = ReturnType<typeof spot>;
  function on2(q: Spot, side: number, draw: (k: number) => void) { const k = smooth((q.f + 0.42) / 0.26); if (k < 0.03) return; c.save(); c.translate(...q.p); const lean = see(bone(0.14).S), a = Math.atan2(lean[1], lean[0]); c.rotate(clamp(abs(a) > PI / 2 ? 0 : a, -0.35, 0.35) + headTilt()); const r = clamp(0.62 + 0.55 * q.f, 0.55, 1); c.scale(r * k, k); draw(side); c.restore(); }
  /** When he lifts his head the face leans with it, seen from the side. */
  function headTilt() { const d = see(bone(0.14).D); return clamp(d[0] < 0 ? Math.atan2(-d[1], -d[0]) * -1 : Math.atan2(d[1], d[0]), -1.2, 1.2) * smooth((abs(d[0]) - 0.3) / 0.4); }
  function eye(side: number, q: Spot) {
    on2(q, side, () => { const R = 16.2 * (o.lid < 0 ? 1 - o.lid * 0.22 : 1), shut = clamp(o.lid, 0, 1), happy = o.squint;
      if (shut > 0.85 || happy > 0.85) { c.beginPath(); if (happy > 0.5) { c.moveTo(-14, 4); c.quadraticCurveTo(0, -13, 14, 4); } else { c.moveTo(-14, 0); c.quadraticCurveTo(0, 9, 14, 0); } inked(4); return; }
      c.beginPath(); c.arc(0, 0, R + 2.5, 0, 7); c.fillStyle = 'rgba(112,104,76,.55)'; c.fill(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = 'rgb(255,254,247)'; c.fill(); c.save(); c.clip();
      const small = o.lid < -0.3 ? 0.8 : 1, x = clamp(o.lookX, -1, 1) * 5 - side * 0, y = -clamp(o.lookY, -1, 1) * 5 + 0.5, r = 10.8 * small, g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, 'rgb(20,74,74)'); g.addColorStop(1, 'rgb(54,158,148)'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgb(16,54,54)'; c.stroke(); c.beginPath(); c.arc(x, y, r * 0.56, 0, 7); c.fillStyle = 'rgb(18,26,26)'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 3.6, y - 4.4, 3.3, 0, 7); c.fill(); c.beginPath(); c.arc(x - 3.6, y + 3.6, 1.5, 0, 7); c.fill();
      const lid = max(shut, 0.13), top = -R + 2 * R * lid * 0.92; c.beginPath(); c.moveTo(-R - 3, -R - 4); c.lineTo(R + 3, -R - 4); c.lineTo(R + 3, top + 3); c.quadraticCurveTo(0, top - 4, -R - 3, top + 3); c.closePath(); c.fillStyle = 'rgb(168,160,122)'; c.fill(); c.beginPath(); c.moveTo(-R - 3, top + 3); c.quadraticCurveTo(0, top - 4, R + 3, top + 3); inked(2.6);
      if (happy > 0.05) { const b = R - 13 * happy; c.beginPath(); c.moveTo(-R - 3, R + 5); c.lineTo(R + 3, R + 5); c.lineTo(R + 3, b + 4); c.quadraticCurveTo(0, b - 5, -R - 3, b + 4); c.closePath(); c.fillStyle = 'rgb(206,192,146)'; c.fill(); c.beginPath(); c.moveTo(-R - 3, b + 4); c.quadraticCurveTo(0, b - 5, R + 3, b + 4); inked(2); }
      c.restore(); c.beginPath(); c.arc(0, 0, R, 0, 7); inked(LW * 0.95); });
  }
  function brow(side: number, q0: Spot) {
    const q = spot(0.158, side * 0.66), use = { ...q0, p: q.p, f: max(q0.f, q.f - 0.25) }; on2(use, side, () => { c.scale(0.86, 0.86); c.translate(0, -1 - 9 * clamp(o.brow, -0.6, 1.2)); c.rotate(-side * 0.16 + side * 0.42 * o.sad); const p: P[] = [[-25, 5], [-22, -5], [-14, -8], [-9, -14], [0, -11], [8, -14], [14, -7], [23, -5], [27, 5], [20, 5], [17, 9], [10, 4], [4, 8], [-3, 3], [-9, 8], [-15, 3], [-21, 9]]; if (side > 0) for (const v of p) v[0] *= 1; else for (const v of p) v[0] *= -1; soft(p); inked(LW * 1.3); c.fillStyle = 'rgb(236,235,229)'; c.fill(); c.beginPath(); for (const [x, y] of [[-10, -3], [-1, -4], [8, -2]]) { c.moveTo(x * side, y); c.lineTo((x + 2) * side, y + 5); } c.strokeStyle = 'rgba(150,146,134,.8)'; c.lineWidth = 1.6; c.stroke(); });
  }
  function glasses() {
    const l = [1, -1].map(side => ({ side, q: spot(0.07, side * 0.6) })), A = l[0].q, B = l[1].q, up = spot(0.05, 0), r = 11; if (up.f < -0.35) return; const rim = 'rgb(112,78,46)';
    c.beginPath(); c.moveTo(...A.p); c.quadraticCurveTo(up.p[0], min(up.p[1], (A.p[1] + B.p[1]) / 2) - 3, ...B.p); c.strokeStyle = rim; c.lineWidth = 3.4; if (A.f > -0.5 && B.f > -0.5) c.stroke();
    for (const { q } of l.sort((a, b) => a.q.f - b.q.f)) { const k = smooth((q.f + 0.5) / 0.25); if (k < 0.05) continue; c.save(); c.translate(...q.p); c.rotate(headTilt()); c.scale(clamp(0.55 + 0.6 * q.f, 0.4, 1), 1); c.globalAlpha *= k; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = 'rgba(206,228,226,.62)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-6, 4); c.lineTo(3, -6); c.moveTo(-1, 6); c.lineTo(6, -2); c.stroke(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = rim; c.lineWidth = 3.2; c.stroke(); c.restore(); }
  }
}
