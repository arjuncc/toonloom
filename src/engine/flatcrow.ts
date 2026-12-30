// Kakkachan the crow, after the sheets in ref-img/kakkachan: a grown-up house crow with a grey collar. Built like Kunju (flatchick.ts): one rounded
// body in real depth, drawn flat from wherever it is seen, so front, side and back are the same bird. Lengths are the dots of the turnaround sheet.
// The numbers of a pose mean the same as for Kunju; they are written at the top of flatchick.ts. hold: something small held in the beak.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { GROUND, K, MIDDLE, SKINS, dress, ink, inside, trace, type P, type Pen } from './flatpen';
import { D, U, area2, at, finer, flat, fluffy, hockOf, mixV, onSkin, outline, plus, slice, turned, unit, type Mat, type Slice, type V3 } from './flatchick';

const { sin, cos, abs, max, min, hypot, atan2, sign, PI } = Math, DEG = PI / 180, LW = 5.6; void K;
type Tint = [string, string, string]; // the colour, its light edge, its dark edge
const INKY = 'rgb(28,28,38)', HOOD: Tint = ['rgb(74,81,98)', 'rgb(97,105,123)', 'rgb(59,65,82)'], BELLY: Tint = ['rgb(90,99,112)', 'rgb(106,115,128)', 'rgb(72,80,95)'], WING: Tint = ['rgb(72,79,96)', 'rgb(94,102,121)', 'rgb(56,62,80)'], TAIL: Tint = ['rgb(62,69,88)', 'rgb(84,92,112)', 'rgb(50,56,74)'], GREY: Tint = ['rgb(149,146,153)', 'rgb(170,167,173)', 'rgb(124,121,131)'], LEG: Tint = ['rgb(105,99,102)', 'rgb(128,121,123)', 'rgb(82,77,82)'], BEAK: Tint = ['rgb(111,109,115)', 'rgb(142,140,146)', 'rgb(90,88,95)'], SOFT = 'rgb(48,53,69)', GLEAM = 'rgba(134,143,162,.6)';
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const PIVOT = 150, NECK: V3 = [0, 487 - PIVOT, 48]; // the hips, and the middle of the head from there
const BODY = finer(([[420, 90, 130, 70], [400, 112, 150, 88], [372, 126, 165, 108], [340, 135, 169, 128], [300, 140, 160, 142], [260, 147, 147, 153], [220, 146, 130, 161], [180, 136, 100, 167], [150, 114, 66, 160], [128, 92, 34, 146], [112, 66, 10, 126], [102, 36, 4, 104], [97, 10, 2, 76]] as Slice[]).map(([y, ...r]) => [y - PIVOT, ...r] as Slice));
const HEAD = finer([[117, 16, 12, 14], [114, 40, 34, 38], [107, 62, 54, 60], [95, 82, 74, 80], [78, 99, 92, 97], [56, 111, 105, 110], [34, 118, 112, 117], [10, 122, 116, 122], [-20, 123, 116, 125], [-50, 124, 113, 127], [-80, 124, 106, 128], [-105, 119, 98, 124], [-125, 103, 84, 112], [-142, 74, 58, 84], [-150, 34, 24, 40]] as Slice[]);

/** A shape in a flat colour with a light edge at the upper left and a dark one at the lower right. */
function shaded(c: Pen, path: () => void, [base, light, dark]: Tint, sx = 12, sy = 14) {
  c.beginPath(); path(); c.fillStyle = dark; c.fill();
  inside(c, path, () => { c.save(); c.translate(-sx, -sy); inside(c, path, () => { c.fillStyle = light; c.fillRect(-1200, -1200, 2400, 2400); c.translate(sx * 0.6, sy * 0.55); c.beginPath(); path(); c.fillStyle = base; c.fill(); }); c.restore(); });
}
/** The part of a round body above or below a ragged line that runs round it: [degrees from the front, height]. */
function band(s: Slice[], m: Mat, o: V3, line: [number, number][], jag: number, step: number, up: 1 | -1, off = 0): P[] {
  const seen = atan2(m.Z[0], m.Z[2]), pts: P[] = [], high = (a: number) => { const b = abs(atan2(sin(a), cos(a))) / DEG; let i = 0; while (i < line.length - 2 && b > line[i + 1][0]) i++; const [a0, y0] = line[i], [a1, y1] = line[i + 1]; return lerp(y0, y1, clamp((b - a0) / (a1 - a0), 0, 1)); };
  const w = step * DEG, from = Math.ceil((-seen - 1.5) / w); // the ragged points stay on the same feathers when he turns
  for (let i = from; i * w < -seen + 1.5; i++) { const a = i * w, y = high(a) + (i % 2 ? jag : -jag) * smooth(cos(a + seen) * 2.2) * (0.75 + 0.35 * sin(i * 2.7)) + off, q = slice(s, y), p = flat(at(m, o, [q[1] * sin(a) * 1.01, y, (q[2] - q[3]) / 2 + ((q[2] + q[3]) / 2) * cos(a) * 1.01])); pts.push([p[0], p[1], i % 2 === (up > 0 ? 0 : 1) ? 1 : 0]); }
  const far = flat([m.Y[0] * 420 * up, m.Y[1] * 420 * up, m.Y[2] * 420 * up]); const l = [pts[0][0] - 60, pts[0][1]] as P, r = [pts[pts.length - 1][0] + 60, pts[pts.length - 1][1]] as P;
  if (pts[0][0] > pts[pts.length - 1][0]) { l[0] += 120; r[0] -= 120; } return [[l[0], l[1], 1], ...pts, [r[0], r[1], 1], [r[0] + far[0], r[1] + far[1], 1], [l[0] + far[0], l[1] + far[1], 1]];
}
const HOODLINE: [number, number][] = [[0, -156], [35, -140], [58, -124], [78, -92], [98, -48], [112, -14], [132, -18], [158, -38], [180, -46]], COLLAR: [number, number][] = [[0, 236], [18, 262], [38, 296], [58, 318], [80, 332], [110, 352], [140, 356], [162, 336], [180, 314]];

// ---------------------------------------------------------------- feathers and wings
/** One long feather with a round end; its root lies under what is painted after it. */
function feather(c: Pen, a: P, b: P, w: number, tint: Tint, curl = 0, sharp = 0, line = LW) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, q = (t: number, s: number): P => [a[0] + dx * t + nx * (s * w + curl * l * t * t), a[1] + dy * t + ny * (s * w + curl * l * t * t)];
  const e: P[] = [q(-0.1, 0.36), q(0.4, 0.46), q(0.8, 0.46 - 0.16 * sharp), q(0.98, 0.2 - 0.1 * sharp), q(0.98, -0.2 + 0.1 * sharp), q(0.8, -0.46 + 0.16 * sharp), q(0.4, -0.46), q(-0.1, -0.36)];
  shaded(c, () => trace(c, e, true), tint, 5, 6); ink(c, e, line, 0.12, 0.12, INKY); if (!sharp) ink(c, [q(0.5, 0.05), q(0.72, 0.02), q(0.9, 0)], 2.4, 0.4, 0.4, SOFT);
}
const CORNER = new Set([8, 12, 16, 19, 22, 25]), NOTCH = new Set([8, 12, 16]);
const beside = (p: number[][]): V3[] => p.map(([x, y]) => [0, 672 - y / 2 - PIVOT, (594 - x) / 2]);
const out = (p: number[][]): [number, number][] => p.map(([x, y]) => [(-0.848 * (x - 740) - 0.53 * (y - 680)) / 1.5, (-0.53 * (x - 740) + 0.848 * (y - 680)) / 1.5]);
/** The wing folded, seen from the side, and spread; the same 31 places in each: down the front edge to the tip, then back over the ends of the feathers. */
const FOLD = beside([[545, 600], [478, 670], [492, 780], [590, 893], [780, 1010], [1000, 1075], [1165, 1093], [1205, 1080], [1130, 1018], [1138, 1006], [1122, 980], [1105, 962], [1084, 954], [1094, 944], [1075, 905], [1035, 862], [970, 806], [956, 780], [935, 745], [912, 712], [886, 680], [860, 652], [834, 628], [805, 608], [775, 597], [740, 590], [705, 586], [675, 586], [645, 588], [615, 592], [580, 594]]);
const SPREAD = out([[775, 655], [690, 610], [610, 545], [530, 490], [430, 415], [365, 352], [343, 362], [360, 430], [412, 500], [330, 462], [284, 458], [305, 520], [395, 592], [325, 578], [306, 596], [345, 640], [420, 670], [372, 690], [400, 712], [465, 722], [443, 755], [480, 773], [525, 768], [503, 800], [540, 811], [578, 800], [566, 826], [600, 832], [650, 815], [710, 765], [760, 730]]);
const FEATHERS_IN = [[[535, 760], [570, 805], [605, 822], [628, 800], [622, 770]], [[622, 770], [660, 800], [690, 800], [707, 780], [697, 750]], [[697, 750], [740, 775], [770, 772], [782, 755], [778, 730]], [[778, 730], [808, 746], [834, 740], [840, 722]], [[612, 840], [656, 884], [700, 935], [688, 955], [640, 932]], [[718, 825], [785, 882], [806, 906], [790, 925], [735, 918], [690, 890]], [[800, 796], [872, 845], [895, 872], [874, 890], [812, 880]], [[892, 738], [940, 790], [955, 815], [938, 838], [890, 838]], [[860, 908], [960, 960], [1060, 1000], [1128, 1014]], [[725, 948], [830, 1000], [960, 1035], [1118, 1036]], [[930, 875], [1005, 915], [1086, 952]]].map(beside);
const FEATHERS_OUT = [[[412, 500], [455, 522], [496, 540]], [[395, 592], [445, 606], [500, 610]], [[420, 670], [480, 672], [545, 664]], [[465, 722], [515, 716], [565, 700]], [[525, 768], [562, 752], [605, 728]], [[578, 800], [608, 782], [650, 755]], [[532, 500], [499, 545], [517, 585], [552, 604]], [[512, 616], [528, 645], [566, 655]], [[552, 678], [574, 706], [606, 706]], [[597, 726], [622, 744], [656, 738]], [[646, 748], [676, 764], [708, 738], [738, 702]], [[530, 492], [572, 566], [640, 640], [700, 690], [742, 702]]].map(out);
const SHOULDER: V3 = [122, 332 - PIVOT, 34];
interface Wing { pts: P[]; k: number; front: boolean; over: boolean; near: number; inner: { p: P[]; a: number }[] }
function wing(m: Mat, o: V3, s: number, w: { open: number; up: number; ahead: number; bend: number }): Wing {
  const k = clamp(w.open, 0, 1), e = w.up * 45 * DEG, f = w.ahead * 45 * DEG, u: V3 = [cos(e) * cos(f), sin(e), cos(e) * sin(f)], back: V3 = [0, -1, 0]; let v = unit(plus(back, u, -dot(back, u))); const n = cross(u, v), tw = 0.32 * (1 - abs(f) * 0.6); v = plus([v[0] * cos(tw), v[1] * cos(tw), v[2] * cos(tw)], n, n[2] > 0 ? -sin(tw) : sin(tw));
  const girth = (y: number, z: number) => { const q = slice(BODY, y), mid = (q[2] - q[3]) / 2, deep = (q[2] + q[3]) / 2, r = (z - mid) / deep; return q[1] * Math.sqrt(max(0.05, 1 - r * r)) + 14 + 12 * smooth((60 - z) / 120) + 16 * smooth((190 - y) / 60) * smooth((y + 60) / 110); }, place = (p: V3): V3 => at(m, o, [p[0] * s, p[1], p[2]]), shell = ([x, y, z0]: V3): P => { const q = slice(BODY, y), z = max(z0, lerp(-1e3, (q[2] - q[3]) / 2 - ((q[2] + q[3]) / 2) * 0.86, y > 150 ? 1 : 0)); void x; return flat(place([girth(y, z), y, z])); }; // near the neck the wing never reaches past his back
  // Spread, a wing is never seen as a mere line: it keeps some of its width, whichever way he is turned
  const U0 = at(m, [0, 0, 0], [u[0] * s, u[1], u[2]]), V0 = at(m, [0, 0, 0], [v[0] * s, v[1], v[2]]), S0 = flat(place(SHOULDER)), ul = hypot(U0[0], U0[1]), less = max(0, 0.75 - ul), uu: P = [U0[0] - m.Z[0] * less * 0.7, -U0[1] - less * clamp(sin(e) * 1.6 + 0.35, -1, 1)], un = hypot(uu[0], uu[1]) || 1, nx = -uu[1] / un, ny = uu[0] / un, want = nx * (0.5 * s * m.X[0] - 0.8 * m.Z[0]) + ny * 0.7 >= 0 ? 1 : -1, across = (V0[0] * nx - V0[1] * ny) * want, along = (V0[0] * uu[0] - V0[1] * uu[1]) / un, wide = max(abs(across), 0.62) * want;
  const open2 = ([a, b]: [number, number]): P => { const q = b - w.bend * 0.0016 * a * abs(a), k0 = along * 0.5; return [S0[0] + uu[0] * a + (nx * wide + (uu[0] / un) * k0) * q, S0[1] + uu[1] * a + (ny * wide + (uu[1] / un) * k0) * q]; };
  const pts = FOLD.map((p, i) => { const a = shell(p), c = open2(SPREAD[i]); return [lerp(a[0], c[0], k), lerp(a[1], c[1], k), (k < 0.5 ? NOTCH : CORNER).has(i) ? 1 : 0] as P; });
  if (k < 0.3) { const c0 = flat(o); for (const i of [27, 28, 29, 30, 0, 1]) if (m.X[2] * s <= 0.25 && m.Z[2] >= -0.4) pts[i] = [lerp(pts[i][0], c0[0], 0.16), pts[i][1] + 12, pts[i][2]]; } // the far shoulder stays behind the neck
  const mid = place(mixV([girth(100, -60), 100, -60], plus(plus(SHOULDER, u, 170), v, 40), k)), normal = m.X[2] * s, tip = plus(plus(SHOULDER, u, 300), v, 0), end = place(tip);
  const seen = clamp((abs(normal) + max(0, -m.Z[2]) * 0.6 - 0.3) / 0.3, 0, 1), inner = [...FEATHERS_IN.map(q => ({ p: q.map(shell), a: seen * clamp(1 - k * 3, 0, 1) })), ...FEATHERS_OUT.map(q => ({ p: q.map(open2), a: clamp(k * 3 - 2, 0, 1) }))].filter(q => q.a > 0.02);
  return { pts, k, front: k > 0.3 ? mid[2] - o[2] > -20 : normal > 0.25 || m.Z[2] < -0.4, over: k > 0.3 && end[2] - o[2] > 150, near: normal, inner };
}
function drawWing(c: Pen, w: Wing) {
  const path = () => trace(c, w.pts, true); shaded(c, path, WING, 7, 9);
  inside(c, path, () => { for (const q of w.inner) { c.save(); c.globalAlpha *= q.a; ink(c, q.p, 4, 0.3, 0.3, 'rgb(36,38,50)'); c.restore(); } });
  const p = w.pts.map(q => [...q] as P), stops = [0, 7, 8, 12, 16, 19, 22, 25, 30]; ink(c, p.slice(0, 9), LW, 0.12, 0, INKY); for (let i = 2; i < stops.length - 1; i++) { const a = stops[i], b = stops[i + 1]; if (w.k < 0.5 && a >= 19) break; ink(c, p.slice(a, b + 1), LW, 0, b === 30 || (w.k < 0.5 && b === 19) ? 0.5 : 0, INKY); }
}

// ---------------------------------------------------------------- legs and feet
const TILT = 0.36, TOES: [number, number][] = [[42, 92], [3, 104], [-38, 92], [180, 60]];
interface Leg { hip: V3; hock: V3; top: V3; foot: V3; tip: V3[]; front: boolean }
const low = (p: V3): P => [p[0], -p[1] + p[2] * TILT * smooth(1 - (p[1] - 6) / 90)];
function drawLeg(c: Pen, l: Leg) {
  const e0 = low(l.top), a = low(l.hock), b = low(l.foot), bar = (p: P, q: P, w: number) => { const dx = q[0] - p[0], dy = q[1] - p[1], n = hypot(dx, dy) || 1, x = (-dy / n) * w, y = (dx / n) * w; return [[p[0] + x, p[1] + y, 1], [q[0] + x, q[1] + y, 1], [q[0] - x, q[1] - y, 1], [p[0] - x, p[1] - y, 1]] as P[]; };
  const bits = [bar(e0, a, 12.5), bar(a, b, 11.5)], shank = (then: () => void) => { for (const p of bits) { c.beginPath(); trace(c, p, true); then(); } for (const [q, r] of [[a, 12.5], [b, 12]] as [P, number][]) { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); then(); } };
  const toe = (i: number) => { const e = low(l.tip[i]), ex = e[0] - b[0], ey = e[1] - b[1], n = hypot(ex, ey) || 1, k = min(1, n / 40), px = -ey / n, py = ex / n, w = 10 * (0.7 + 0.3 * k), q = (t: number, s: number): P => [b[0] + ex * t + px * s * w, b[1] + ey * t + py * s * w]; return { pad: [q(-0.02, 1), q(0.45, 0.95), q(0.72, 0.95), q(0.8, 0.4), q(0.8, -0.4), q(0.72, -0.95), q(0.45, -0.95), q(-0.02, -1)], claw: [q(0.72, 0.62), q(0.9, 0.5), [q(1.02, 0)[0], q(1.02, 0)[1] + 7 * k, 1], q(0.88, -0.55), q(0.72, -0.62)] as P[] }; };
  const order = [3, 0, 1, 2].sort((i, j) => l.tip[i][2] - l.tip[j][2]).map(toe); c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = LW * 1.8; shank(() => c.stroke()); for (const o of order) { c.beginPath(); trace(c, o.pad, true); c.stroke(); }
  for (const o of order) { c.beginPath(); trace(c, o.claw, true); c.fillStyle = INKY; c.lineWidth = 3; c.stroke(); c.fill(); shaded(c, () => trace(c, o.pad, true), LEG, 2, 4); } c.fillStyle = LEG[0]; shank(() => c.fill());
  const dx = b[0] - a[0], dy = b[1] - a[1], n = hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n; for (const t of [0.2, 0.42, 0.64, 0.86]) { const x = a[0] + dx * t, y = a[1] + dy * t; ink(c, [[x - nx * 9, y - ny * 9], [x + (dx / n) * 3, y + (dy / n) * 3], [x + nx * 7, y + ny * 7]], 2.6, 0.3, 0.3, 'rgb(62,58,64)'); }
}

// ---------------------------------------------------------------- the face
function eye(c: Pen, o: Pose, s: number, k: number) { // s: 1 his left eye; k: 0 from the front, 1 from the side
  const shut = clamp(o.lid, -0.3, 1), wide = shut < 0 ? 1 - shut * 0.3 : 1, happy = clamp(o.squint, 0, 1), A = lerp(34, 31.5, k) * (1 + (wide - 1) * 0.5), B = 34.5 * wide;
  if (shut > 0.86) { const h = lerp(14, -20, happy), y = lerp(4, 9, happy); ink(c, [[-31, y], [-17, y + h * 0.78], [0, y + h], [17, y + h * 0.78], [31, y]], 7.6, 0.3, 0.3, INKY); return; }
  const ball = () => c.ellipse(0, 0, A, B, 0, 0, 7); c.beginPath(); c.ellipse(0, -1, A + 7, B + 7, 0, 0, 7); c.fillStyle = 'rgba(50,55,71,.75)'; c.fill(); c.beginPath(); ball(); c.fillStyle = 'rgb(255,254,251)'; c.fill();
  inside(c, ball, () => {
    c.fillStyle = 'rgba(180,180,192,.5)'; c.beginPath(); c.ellipse(0, -B * 1.02, A * 1.1, B * 0.42, 0, 0, 7); c.fill(); const small = shut < -0.12 ? 0.78 : 1, x = -s * lerp(4, 11, k) + clamp(o.lookX, -0.6, 0.6) * 20, y = 1 - clamp(o.lookY, -0.6, 0.6) * 20, a = lerp(24, 21, k) * small, b = 27 * small, iris = () => c.ellipse(x, y, a, b, 0, 0, 7);
    c.beginPath(); iris(); const g = c.createLinearGradient(0, y - b, 0, y + b); g.addColorStop(0, 'rgb(42,24,18)'); g.addColorStop(0.55, 'rgb(64,36,22)'); g.addColorStop(1, 'rgb(146,84,42)'); c.fillStyle = g; c.fill(); inside(c, iris, () => { c.beginPath(); c.ellipse(x, y - b * 0.12, a * 0.74, b * 0.72, 0, 0, 7); c.fillStyle = 'rgba(38,22,17,.92)'; c.fill(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + a * 0.22, y - b * 0.42, 8 * small, 0, 7); c.fill(); c.beginPath(); c.arc(x - a * 0.3, y - b * 0.05, 3 * small, 0, 7); c.fill();
    if (shut > 0.02) { const y0 = lerp(-B - 6, B * 0.86, shut), sag = 7 * (1 - shut); c.beginPath(); trace(c, [[-A - 4, y0 + 7], [0, y0 - sag], [A + 4, y0 + 7], [A + 4, -B - 30, 1], [-A - 4, -B - 30, 1]], true); c.fillStyle = 'rgb(82,89,107)'; c.fill(); ink(c, [[-A - 4, y0 + 7], [0, y0 - sag], [A + 4, y0 + 7]], 6, 0, 0, INKY); }
    if (happy > 0.05) { const y0 = B - 16 * happy; c.beginPath(); trace(c, [[-A - 4, y0 + 6], [0, y0 - 5], [A + 4, y0 + 6], [A + 4, B + 30, 1], [-A - 4, B + 30, 1]], true); c.fillStyle = 'rgb(82,89,107)'; c.fill(); ink(c, [[-A - 4, y0 + 6], [0, y0 - 5], [A + 4, y0 + 6]], 4, 0, 0, INKY); }
  });
  c.beginPath(); ball(); c.strokeStyle = INKY; c.lineWidth = 3.6; c.stroke(); ink(c, Array.from({ length: 9 }, (_, i) => { const a = PI * (1.05 + (0.9 * i) / 8); return [cos(a) * (A + 0.5), sin(a) * (B + 0.5)] as P; }), 6.4, 0.35, 0.35, INKY);
}
const EYE = 33;
const hull = (p: P[]) => { const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: P[]) => { const r: P[] = []; for (const v of l) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (v[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (v[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(v); } r.pop(); return r; }; return [...half(s), ...half(s.reverse())]; };
function soft(c: Pen, p: P[], r = 5) { const n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, g = hypot(d[0] - b[0], d[1] - b[1]) || 1, s = min(r, l / 2), e = min(r, g / 2), p1 = [b[0] + ((a[0] - b[0]) * s) / l, b[1] + ((a[1] - b[1]) * s) / l], p2 = [b[0] + ((d[0] - b[0]) * e) / g, b[1] + ((d[1] - b[1]) * e) / g]; if (i) c.lineTo(p1[0], p1[1]); else c.moveTo(p1[0], p1[1]); c.quadraticCurveTo(b[0], b[1], p2[0], p2[1]); } c.closePath(); }
/** The long bent beak: the upper half stays, the lower one swings from the corners. */
function beak(c: Pen, o: Pose, m: Mat, h: V3) {
  const open = clamp(o.mouth, 0, 1), round = clamp(o.mRound, 0, 1), glad = clamp(o.smile, -1, 1), w = 1 - 0.3 * round, jaw = 0.62 * open, cy = -27 + 5 * max(0, glad) - 5 * max(0, -glad), cz = 60, q = (x: number, y: number, z: number): P => flat(at(m, h, [x * w, y, z])), swing = (x: number, y: number, z: number): P => { const a = z - cz, b = y - cy; return q(x, cy + b * cos(jaw) - a * sin(jaw), cz + a * cos(jaw) + b * sin(jaw)); };
  const upper = hull([q(-46, cy, cz), q(46, cy, cz), q(-31, 20, 102), q(31, 20, 102), q(0, 33, 104), q(-22, 10, 150), q(22, 10, 150), q(0, 15, 163), q(-11, -8, 194), q(11, -8, 194), q(0, -15, 206), q(0, -30, 219), q(0, -49, 227), q(-14, -38, 180), q(14, -38, 180), q(-34, -35, 124), q(34, -35, 124)]);
  const lo = (k: number, d: number) => [q(-44 * k, cy - d * 0.3, cz + d), q(44 * k, cy - d * 0.3, cz + d), swing(-32 * k, -58 + d, 100), swing(32 * k, -58 + d, 100), swing(0, -67 + d, 104), swing(-21 * k, -56 + d, 150), swing(21 * k, -56 + d, 150), swing(0, -58 + d, 160), swing(-9 * k, -45 + d * 0.5, 198 - d), swing(9 * k, -45 + d * 0.5, 198 - d), swing(0, -42, 208 - d * 1.5)], lower = hull(lo(1, 0)), hole = hull([...lo(0.8, 6), q(0, -38, 196)]);
  c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = LW * 1.8; c.beginPath(); soft(c, lower, 8); c.stroke(); shaded(c, () => soft(c, lower, 8), ['rgb(97,95,101)', 'rgb(112,110,116)', 'rgb(80,78,85)'], 2, 5);
  if (open > 0.05) { c.beginPath(); soft(c, hole, 7); c.fillStyle = 'rgb(92,38,38)'; c.fill(); inside(c, () => soft(c, hole, 7), () => { const t = [swing(0, -46, 100), swing(0, -44, 135), swing(0, -40, 172)], r = 20 * max(0.55, abs(m.X[0])); c.beginPath(); trace(c, [[t[0][0], t[0][1] - r * 0.7], [t[1][0], t[1][1] - r * 0.9 - 8 * o.mTongue], [t[2][0], t[2][1]], [t[1][0], t[1][1] + r * 0.8], [t[0][0], t[0][1] + r * 0.8]], true); c.fillStyle = 'rgb(220,124,120)'; c.fill(); }); c.beginPath(); soft(c, hole, 7); c.lineWidth = LW * 0.6; c.stroke(); }
  c.lineWidth = LW * 1.8; c.beginPath(); soft(c, upper, 6); c.stroke(); shaded(c, () => soft(c, upper, 6), BEAK, 3, 7); ink(c, [q(-5, 26, 116), q(-8, 14, 158), q(-5, -6, 194)], 5, 0.4, 0.5, 'rgba(176,175,182,.75)');
  for (const s of [-1, 1]) { const n = dot([m.X[2], m.Y[2], m.Z[2]], [s * 0.85, 0.35, 0.38]); if (n > 0.12) { ink(c, [q(s * 25, 6, 120), q(s * 23, 9, 130), q(s * 21, 6, 140)], 4, 0.3, 0.3, INKY); ink(c, [q(s * 40, cy - 2, cz + 4), q(s * 47, cy + 2 + 6 * max(0, glad), cz - 2)], 4, 0.2, 0.4, INKY); } }
}

/** Kakkachan with his feet on the ground line. view: which way he points, 0 towards us, positive to the right of the picture. */
export function drawCrow(c: Pen, o: Pose, t: number, view: number, butterfly?: (c: Pen, o: Pose, t: number) => void) {
  dress(SKINS.kakkachan); const toy = sin(view) < -0.02 ? -1 : 1, wrap = atan2(sin(view), cos(view)), aim = clamp(o.aim, 0, 1), yaw0 = lerp(wrap - 0.5 * o.side * sin(wrap), toy * 0.95, aim) + o.spin, yaw = yaw0 + o.hw, way = turned(yaw0), go = turned(lerp(wrap, toy * 0.95, aim) + o.spin), m = turned(yaw, o.hp, o.hr);
  let hips: V3 = plus(plus([0, PIVOT + o.hy * U, 0], way.X, o.hx * U), way.Z, o.hz * U); const headM = turned(yaw + o.headY - 0.25 * o.side * sin(wrap) * (1 - aim), o.hp + o.headP, o.hr + o.headR);
  const headAt = (h: V3): V3 => plus(plus(at(m, h, NECK), way.Z, o.np * U), m.Y, o.sp * U - 58 * o.dip); let head = headAt(hips);
  if (o.lie > 0) { const b = min(...outline(BODY, m, hips, 24).map(e => -e.p[1])), h = min(...outline(HEAD, headM, head, 24).map(e => -e.p[1])), up = -min(b, h) * clamp(o.lie, 0, 1); hips = [hips[0], hips[1] + up, hips[2]]; head = [head[0], head[1] + up, head[2]]; }
  c.save(); c.translate(MIDDLE, GROUND); c.scale(D, D); c.lineJoin = c.lineCap = 'round'; const drop = o.lift * U;
  if (o.toy > 0.01 && butterfly) { c.save(); c.translate(0, drop); c.scale(-toy, 1); c.scale(1.35 / D, 1.35 / D); c.translate(-MIDDLE, -GROUND); butterfly(c, { ...o, toyX: o.toyX / 1.35, toyY: o.toyY / 1.35 }, t); c.restore(); }

  const legs = (['bl', 'br'] as const).map((f, i): Leg => {
    const s = i ? -1 : 1, hip = at(m, hips, [s * 66, 0, -14]), sit = clamp(o.sit, 0, 1), pitch = o[f + 'p'], ground = plus(plus([0, 12 + o[f + 'y'] * U, 0], way.X, s * 70 + o[f + 'x'] * U), go.Z, 8 + o[f + 'z'] * U), held = at(m, hips, [s * 74 + o[f + 'x'] * U, -78 + o[f + 'y'] * U, 150 + o[f + 'z'] * U]), foot = mixV(ground, held, sit);
    const stretch = plus(foot, hip, -1), l = hypot(...stretch), far = 178, put = l > far ? plus(hip, unit(stretch), far) : foot, close = clamp((1 - sit) * smooth((o[f + 'y'] * U) / 26), 0, 1), fm = sit > 0.5 ? m : way;
    const tip = TOES.map(([a, n]) => { const b = (a > 170 ? a : a * (1 - 0.62 * close)) * s * DEG, q = pitch + (sit > 0.5 ? -1.45 : 0), u: V3 = [sin(b), -cos(b) * sin(q), cos(b) * cos(q)], e = n * (a > 170 ? 1 - 0.8 * sit : 1 - 0.12 * sit); return at(fm, put, [u[0] * e, u[1] * e - (a > 170 ? 0 : 5 * close), u[2] * e]); });
    const mid = hockOf(hip, put, [-m.Z[0], -m.Z[1], -m.Z[2]], 66, 80); return { hip, top: mixV(hip, mid, 0.55), hock: mid, foot: put, tip, front: put[2] - hips[2] > 60 && put[1] > hips[1] - 110 && sit > 0.4 };
  }).sort((a, b) => a.foot[2] - b.foot[2]);
  for (const l of legs) if (!l.front) drawLeg(c, l);

  const wings = [1, -1].map(s => { const f = s > 0 ? 'fl' : 'fr'; return wing(m, hips, s, { open: o[f + 'x'], up: o[f + 'y'], ahead: o[f + 'z'], bend: o[f + 'p'] }); });
  // the tail: five long feathers, a fan when he flies; the middle one lies on top when seen from behind
  const lift = o.tailP + 0.3 * o.flop, fan = 1 + 0.9 * clamp(max(o.flx, o.frx) - 0.4, 0, 1), tail = () => {
    const a = lift * 0.9, tilt = (x: number, y: number, z: number): V3 => { const dy = y - 152, dz = z + 128; return at(m, hips, [x + 30 * o.tailF * (-dz / 230), 152 + dy * cos(a) - dz * sin(a) - PIVOT, -128 + dz * cos(a) + dy * sin(a)]); };
    const above = m.Z[2] < 0.15, order = above ? [-2, 2, -1, 1, 0] : [0, 1, -1, 2, -2]; for (const i of order) feather(c, flat(tilt(i * 14, 152, -140)), flat(tilt(i * 34 * fan, 46 + 4 * abs(i), -358 + 24 * abs(i))), 50, TAIL, -0.02 * i); feather(c, flat(tilt(0, 176, -80)), flat(tilt(0, 116, -214)), 118, BELLY, 0, 0.35, LW * 0.8);
  }, tailFirst = m.Z[2] > -0.12; if (tailFirst) tail();
  for (const w of wings) if (!w.front) drawWing(c, w);

  const bodyLine = fluffy(outline(BODY, m, hips), [[196, 0], [184, 11, 1], [180, 2, 1], [160, 12, 1], [154, 0, 1]], az => smooth((1.0 - abs(az)) / 0.5) * smooth((abs(sin(yaw)) - 0.3) / 0.4)), turnsRight = area2(bodyLine) > 0;
  const headLine = fluffy(outline(HEAD, headM, head), [[-40, 0], [-48, 0], [-62, 10, 1], [-66, 2, 1], [-84, 13, 1], [-90, 0, 1]], az => smooth((abs(az) - 0.6) / 0.5) * smooth((2.9 - abs(az)) / 0.4) * 0.9), way2 = (p: P[]) => (area2(p) > 0 === turnsRight ? p : [...p].reverse());
  const thigh = legs.map(l => { const a = flat(l.hip), b = mixV(l.hip, l.hock, 0.86), e = flat(b), dx = e[0] - a[0], dy = e[1] - a[1], n = hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, q = (t: number, s: number, k?: number): P => [a[0] + ux * t - uy * s, a[1] + uy * t + ux * s, k]; return [q(-14, 50), q(n * 0.5, 46), q(n - 2, 30), q(n + 9, 18, 1), q(n + 2, 10, 1), q(n + 13, 1, 1), q(n + 2, -7, 1), q(n + 9, -16, 1), q(n - 4, -30), q(n * 0.5, -44), q(-14, -48)] as P[]; });
  const headBack = head[2] < hips[2] - 60 && head[1] < hips[1] + 250;
  const edge = abs(sin(yaw)), n0 = flat(at(m, hips, [0, 232, 26 + 12 * edge])), n1 = flat(at(headM, head, [0, -62, -8])), nl = hypot(n1[0] - n0[0], n1[1] - n0[1]) || 1, nu: P = [(n1[0] - n0[0]) / nl, (n1[1] - n0[1]) / nl], neck = [[n0, -1, 112 - 20 * edge], [n1, -1, 110], [n1, 1, 110], [n0, 1, 112 - 20 * edge]].map(([q, d, w]) => [(q as P)[0] - nu[1] * (d as number) * (w as number), (q as P)[1] + nu[0] * (d as number) * (w as number), 1] as P);
  const torso = () => { trace(c, bodyLine, true); trace(c, way2(neck), true); for (const q of thigh) trace(c, way2(q), true); }, headPath = () => trace(c, headLine, true);
  const drawHead = () => {
    const f = headM.Z, face = atan2(f[0], f[2]), front = f[2] > -0.06; if (!front) beak(c, o, headM, head);
    shaded(c, headPath, HOOD, 11, 12); inside(c, headPath, () => { const g = band(HEAD, headM, head, HOODLINE, 8, 7, -1); c.beginPath(); trace(c, g, true); c.fillStyle = GREY[0]; c.fill(); });
    const nx = n0[0] - head[0], ny = n0[1] + head[1], dir = atan2(ny, nx), off = (q: P) => abs(atan2(sin(atan2(q[1] + head[1], q[0] - head[0]) - dir), cos(atan2(q[1] + head[1], q[0] - head[0]) - dir))), gap = 1.12 * clamp(1.5 - hypot(nx, ny) / 420, 0, 1), n = headLine.length; let start = headLine.findIndex((q, i) => off(q) >= gap && off(headLine[(i + n - 1) % n]) < gap); if (start < 0) start = 0; const run: P[] = []; for (let i = 0; i < n; i++) { const q = headLine[(start + i) % n]; if (off(q) < gap) break; run.push(q); }
    if (run.length > 1) ink(c, run.length === n ? [...run, run[0]] : run, LW, gap ? 0.03 : 0, gap ? 0.03 : 0, INKY); // the line opens where head and neck run together
    const sway = o.flopS, turnedAway = face < 0 ? lerp(1, -1, smooth((-face - 0.02) / 0.34)) : lerp(1, -1, smooth((face - 2.2) / 0.9)), tuft = (x: number, y: number, z: number, u: number, v: number, w: number, r: number, k: number) => { const a = o.flop * 0.55; feather(c, flat(at(headM, head, [x * turnedAway, y, z])), flat(at(headM, head, [u * turnedAway + 34 * sway, v - 26 * a, w - 22 * a])), r, HOOD, k * -turnedAway, 1); };
    tuft(-20, 100, -34, -32, 132, -56, 20, 0.1); tuft(18, 101, 14, 44, 128, 34, 24, -0.14); tuft(0, 103, -10, 4, 158, -14, 30, 0.12);
    if (f[2] < -0.45) return; const k = smooth((abs(face) - 0.3) / 1.2);
    // darker feathers between the eyes and the beak
    if (front) onSkin(c, headM, at(headM, head, [0, 34, 110]), 0, 0.2, () => { c.beginPath(); trace(c, [[-34, -16, 1], [-22, -6], [-14, -22, 1], [-5, -8], [3, -26, 1], [9, -8], [18, -20, 1], [24, -5], [36, -14, 1], [30, 26], [0, 34], [-30, 26]], true); c.fillStyle = 'rgba(54,60,77,.8)'; c.fill(); }, 0.15);
    for (const s of [1, -1]) {
      const near = s * f[0] < 0; if (!front && !near) continue; /* turned a little away, the eye on our side is still seen */ const az = (EYE + (near ? 40 * k : 0)) * DEG * s, q = slice(HEAD, 10); onSkin(c, headM, at(headM, head, [q[1] * sin(az) * 0.99, 10, q[2] * cos(az) * 0.99]), az, 0, () => eye(c, o, s, near ? k : 0), 0.08);
      const r = slice(HEAD, 70), up = 6 * clamp(-o.lid * 3, 0, 1), bz = az * 1.02; onSkin(c, headM, at(headM, head, [r[1] * sin(bz) * 1.01, 68 + up, r[2] * cos(bz) * 1.01]), bz, 0.3, () => { const b = o.brow; ink(c, [[s * 25, 13 + 9 * max(0, b) - 9 * max(0, -b)], [s * 8, -2 + b], [s * -16, 5 - 13 * max(0, b) + 13 * max(0, -b)]], 9, 0.5, 0.3, 'rgb(36,31,38)'); }, 0.1);
    }
    if (o.tear > 0.05) for (const s of [1, -1]) { const az = 44 * DEG * s, q = slice(HEAD, -40), d = (t * 0.7 + (s > 0 ? 0.4 : 0)) % 1; onSkin(c, headM, at(headM, head, [q[1] * sin(az), -30 - 50 * d, q[2] * cos(az)]), az, -0.1, () => { c.globalAlpha *= clamp(o.tear, 0, 1) * (1 - d * 0.6); c.beginPath(); trace(c, [[0, -19, 1], [11, 4], [0, 15], [-11, 4]], true); c.fillStyle = 'rgb(150,206,244)'; c.fill(); }); }
    if (front) beak(c, o, headM, head);
  };
  if (headBack) drawHead();
  c.beginPath(); torso(); c.strokeStyle = INKY; c.lineWidth = LW * 2; c.stroke(); if (!headBack) { c.beginPath(); headPath(); c.stroke(); }
  shaded(c, torso, BELLY, 12, 15);
  inside(c, () => { trace(c, bodyLine, true); trace(c, way2(neck), true); }, () => { // the grey collar, and soft marks on the breast
    const g = band(BODY, m, hips, COLLAR.map(([a, y]) => [a, y - PIVOT]), 13, 8, 1); c.beginPath(); trace(c, g, true); c.fillStyle = GREY[2]; c.fill(); c.save(); c.translate(-3, -7); c.beginPath(); trace(c, g, true); c.fillStyle = GREY[0]; c.fill(); c.restore();
  });
  for (const [az, y, tint] of [[-9, 300, 'rgba(178,175,181,.9)'], [7, 288, 'rgba(178,175,181,.9)'], [-30, 208, GLEAM], [26, 214, GLEAM], [2, 196, GLEAM]] as [number, number, string][]) { const s = slice(BODY, y - PIVOT), a = az * DEG; onSkin(c, m, at(m, hips, [s[1] * sin(a), y - PIVOT, (s[2] - s[3]) / 2 + ((s[2] + s[3]) / 2) * cos(a)]), a, 0, () => { for (const [x, d] of [[-9, 0], [0, 5], [9, 1]]) ink(c, [[x, d - 9], [x + 1.5, d], [x + 1, d + 9]], 3.4, 0.4, 0.5, tint); }, 0.2); }
  if (!tailFirst) tail();
  legs.forEach(l => { if (l.front) drawLeg(c, l); });
  for (const w of [...wings].sort((a, b) => a.near - b.near)) if (w.front && !w.over) drawWing(c, w);
  if (!headBack) drawHead();
  for (const w of wings) if (w.over) drawWing(c, w);
  void sign; c.restore();
}
