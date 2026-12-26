// Appu, the flat 2D squirrel. He stands on two legs, so he has a body of his own; his
// head, colours and lines work like those of the flat cats in flat.ts.
import { BEIGE, FUR, INK, K, LIGHT, LINE, SHADE, STRIPE, WHITE, SKIN, along, area, dim, ink, inside, points, trace, type P, type Pen } from './flatpen';
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';

const BODY: P[] = [[318, -20], [262, 150], [214, 330], [184, 520], [196, 690], [262, 830], [390, 905], [540, 912], [690, 860], [782, 740], [806, 590], [776, 420], [712, 250], [650, 90], [628, -20]];
const TUMMY: P[] = [[300, -20], [250, 170], [204, 350], [172, 530], [186, 700], [262, 840], [370, 872], [470, 800], [520, 660], [510, 480], [476, 300], [470, 130], [490, -20]];
const TAIL: P[] = [[690, 800], [870, 868], [1040, 800], [1120, 620], [1112, 410], [1072, 200], [1090, 10], [1215, -90]], WIDE = [62, 112, 158, 186, 200, 204, 186, 118];

/** An arm or a leg: from a joint to a hand that can be anywhere within reach. */
function limb(c: Pen, a: P, b: P, w0: number, w1: number, len: number, side: number, colour: string, open: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = (d < len ? Math.min(Math.sqrt(len * len - d * d) * 0.5, d * 0.4) : 0) * side, m: P = [(a[0] + b[0]) / 2 - (dy / d) * h, (a[1] + b[1]) / 2 + (dx / d) * h], line = points([a, m, b], 6), n = line.length - 1;
  const L: P[] = [], R: P[] = []; line.forEach((p, i) => { const u = line[Math.max(0, i - 1)], v = line[Math.min(n, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, w = lerp(w0, w1, i / n), x = (-(v[1] - u[1]) / l) * w, y = ((v[0] - u[0]) / l) * w; L.push([p[0] + x, p[1] + y]); R.push([p[0] - x, p[1] - y]); });
  const shape = () => { [...L, ...[...R].reverse()].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  c.beginPath(); c.arc(a[0], a[1], w0 * 0.98, 0, 7); c.fillStyle = colour; c.fill(); c.beginPath(); shape(); c.fill();
  const thin = (p: P[]) => p.filter((_, i) => i % 2 === 0); inside(c, shape, () => along(c, thin(L), 34, LIGHT, false)); ink(c, thin(L), LINE, open); ink(c, thin(R), LINE, open); return Math.atan2(b[1] - m[1], b[0] - m[0]);
}
function hand(c: Pen, x: number, y: number, r: number) {
  c.save(); c.translate(x, y); c.rotate(r); const p: P[] = [[-30, -44], [14, -52], [52, -44], [74, -20], [78, 8], [66, 34], [34, 50], [-26, 44]];
  area(c, p, FUR); ink(c, p, LINE); for (const v of [-16, 14]) ink(c, [[40, v], [70, v * 1.2]], 9, 0.5); c.restore();
}
function foot(c: Pen, x: number, y: number, r: number, far: boolean) {
  c.save(); c.translate(x, y); c.rotate(r); const p: P[] = [[74, -60], [92, -14], [70, 26], [0, 36], [-90, 36], [-160, 26], [-184, -8], [-158, -40], [-90, -56], [-20, -78]];
  area(c, p, FUR); inside(c, () => trace(c, p, true), () => { along(c, p.slice(2, 6), 34, SHADE); if (far) dim(c, () => { c.fillStyle = SHADE; c.fillRect(-300, -300, 600, 600); }); }); ink(c, p, LINE); for (const v of [-140, -104]) ink(c, [[v, -34], [v - 14, -4], [v - 6, 28]], 9, 0.5); c.restore();
}
export function tail(c: Pen, o: Pose, t: number, line: P[], thin = 1) {
  const q: P[] = [line[0]]; let r = -o.tailP * 0.35, [x, y] = line[0];
  for (let i = 1; i < line.length; i++) { r += o.tailS * Math.sin(t * 2.4 - i * 0.55) * 0.09 - o.tailC * 0.12 + (i > 4 ? o.tailF * 0.12 * (i - 4) : 0); const dx = line[i][0] - line[i - 1][0], dy = line[i][1] - line[i - 1][1]; x += dx * Math.cos(r) - dy * Math.sin(r); y += dx * Math.sin(r) + dy * Math.cos(r); q.push([x, y]); }
  const f = points(q, 6), n = f.length - 1, at = (u: number, s: number): P => { const k = clamp(u, 0, 1) * n, i = Math.min(Math.floor(k), n - 1), a = f[i], b = f[i + 1], p = f[Math.max(0, i - 2)], v = f[Math.min(n, i + 3)], l = Math.hypot(v[0] - p[0], v[1] - p[1]) || 1, g = clamp(u, 0, 1) * 7, j = Math.min(Math.floor(g), 6), w = lerp(WIDE[j], WIDE[j + 1], g - j) * s * thin; return [lerp(a[0], b[0], k - i) - ((v[1] - p[1]) / l) * w, lerp(a[1], b[1], k - i) + ((v[0] - p[0]) / l) * w]; };
  // a fluffy edge: small points of fur along both sides and a round tuft at the end
  const side = (s: number): P[] => { const e: P[] = []; for (let i = 0; i <= 12; i++) { const u = 0.02 + i * 0.075; if (s > 0 ? [5, 8, 11].includes(i) : [4, 7, 10].includes(i)) { const q = at(u - 0.012, s * 0.99), p = at(u + 0.024, s * 1.14); e.push([p[0], p[1], 1], [q[0], q[1], 1]); } else e.push(at(u, s)); } return e; };
  const end = f[n], pre = f[n - 3], a = Math.atan2(end[1] - pre[1], end[0] - pre[0]), tip: P[] = [-1.2, -0.6, 0, 0.6, 1.2].map(v => [end[0] + Math.cos(a + v) * 116 * thin, end[1] + Math.sin(a + v) * 116 * thin] as P), edge: P[] = [...side(-1), ...tip, ...side(1).reverse()], shape = () => trace(c, edge);
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  inside(c, shape, () => { const R = [0, 0.2, 0.4, 0.6, 0.8, 1].map(u => at(u, 0.95)); along(c, R, 96, SHADE); along(c, [0.1, 0.3, 0.5, 0.7, 0.95].map(u => at(u, -0.92)), 46, LIGHT, false); const mid = (s: number) => [0.08, 0.25, 0.45, 0.65, 0.85, 0.99].map(u => at(u, s * (1 - 0.8 * u ** 4))); area(c, [...mid(-0.26), ...mid(0.26).reverse()], STRIPE); });
  ink(c, edge, LINE);
}

export function drawSquirrel(c: Pen, o: Pose, t: number, flip: number, head: () => void, toy: (c: Pen, o: Pose, t: number) => void) {
  const s = clamp(o.sit, 0, 1), l = clamp(o.lie, 0, 1), low = Math.max(s * 0.55, l), hub: P = [500, 850];
  c.save();
  if (o.roll) { const a = o.roll, co = Math.cos(a), si = Math.sin(a), k = Math.sin(Math.min(Math.abs(a), Math.PI / 2)), deep = Math.max(...([[190, 1000], [700, 1000], [806, 590], [1040, -200], [1000, -700], [-140, -200]] as P[]).map(([x, y]) => (x - 500) * si + (y - 400) * co)); c.translate(lerp(500, 440, k), 1010 - deep); c.rotate(a); c.translate(-500, -400); }
  if (o.toy > 0.01) toy(c, o, t);
  const a = clamp(-(o.hp * 0.8 + (o.sp + o.cp) * 0.35), -0.6, 0.45) - (o.hr + o.cr * 0.5) * 0.4 * flip, mx = -o.hz * K + o.hx * K * flip, my = -o.hy * K + 130 * s + 250 * l, co = Math.cos(a), si = Math.sin(a), wide = 1 + 0.05 * s + 0.3 * l, tall = 1 - 0.06 * s - 0.46 * l;
  const go = (p: P[]): P[] => p.map(q => { const x = (q[0] - hub[0]) * wide, y = (q[1] - hub[1]) * tall; return [hub[0] + x * co - y * si + mx, hub[1] + x * si + y * co + my, q[2]] as P; });
  const wrap: P[] = [[720, 930], [930, 960], [1090, 850], [1120, 660], [1040, 500], [890, 430], [760, 470], [690, 560]];
  const rolled: P[] = [[690, 790], [745, 960], [740, 1130], [660, 1270], [510, 1330], [370, 1275], [310, 1150], [380, 1050]], turn = smooth(o.roll / 1.5);
  if (turn) tail(c, o, t, go(TAIL).map((p, i) => [lerp(p[0], rolled[i][0], turn), lerp(p[1], rolled[i][1], turn)] as P)); else tail(c, o, t, l > 0 ? go(TAIL).map((p, i) => [lerp(p[0], wrap[i][0], l), lerp(p[1], wrap[i][1], l)] as P) : go(TAIL));
  const step = (f: string, x: number, y: number): [P, number] => { const u = -Math.max(o[f + 'y'], 0) * K, p = o[f + 'p'] * -0.6; return [[x - o[f + 'z'] * K - 150 * s - 60 * l, y + u], p]; };
  const leg = (f: string, x: number, y: number, hip: P, far: boolean) => { const [p, r] = step(f, x, y), [h] = go([hip]); if (l < 0.6) limb(c, h, [p[0] + 26, p[1] - 40], lerp(118, 128, s), 62, 210, 1, far ? SKIN.far : FUR, 0.4); foot(c, p[0], p[1], r * (1 - low), far); };
  leg('bl', 350, 968, [400, 780], true);
  const arm = (f: string, joint: P, rest: P, far: boolean) => { const [j] = go([joint]), [q] = go([rest]); let x = q[0] - o[f + 'z'] * K - 40 * l, y = q[1] - o[f + 'y'] * K; const d = Math.hypot(x - j[0], y - j[1]), k = Math.min(1, 445 / d); x = j[0] + (x - j[0]) * k; y = j[1] + (y - j[1]) * k; const r = limb(c, j, [x, y], far ? 72 : 82, 50, 330, -1, far ? SKIN.far : FUR, 0.3); hand(c, x, y, r); return y; };
  const up = (f: string) => o[f + 'y'] > 0.25, far = () => arm('fl', [330, 215], [208, 470], true), near = () => arm('fr', [610, 235], [430, 500], false);
  if (!up('fl')) far();
  const body = go(BODY), shape = () => trace(c, body, true);
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  inside(c, shape, () => {
    area(c, go([[690, 60], [760, 230], [800, 420], [790, 600], [730, 760], [748, 770], [860, 640], [880, 420], [800, 100]]), STRIPE); area(c, go([[610, 60], [688, 260], [724, 440], [716, 600], [668, 740], [682, 748], [750, 620], [762, 440], [722, 250], [650, 60]]), BEIGE); area(c, go([[580, 60], [650, 260], [684, 440], [676, 600], [630, 730], [644, 738], [712, 610], [724, 440], [688, 250], [610, 60]]), STRIPE);
    area(c, go(TUMMY), WHITE); along(c, body.slice(5, 11), 90, SHADE); dim(c, () => area(c, go([[180, -60], [250, 130], [380, 190], [520, 190], [650, 130], [720, -60]]), SHADE));
  });
  c.beginPath(); shape(); c.strokeStyle = INK; c.lineWidth = LINE; c.lineJoin = 'round'; c.stroke();
  leg('br', 590, 990, [610, 790], false);
  if (!up('fr')) near();
  const [n] = go([[475, 60]]), x = n[0] - 475 + clamp(o.headY * flip, -1, 1) * 46 - 150 * o.dip, y = n[1] - 60 + clamp(o.headP, -0.6, 0.6) * 130 * (1 - 0.6 * l) + clamp(o.np, -0.5, 1) * 60 + 130 * l + 300 * o.dip;
  c.save(); c.translate(430 + x, 60 + y); c.rotate(clamp(o.headR * flip + a * 0.45, -0.6, 0.6)); c.transform(1 - 0.05 * Math.min(1, Math.abs(o.headY)), 0, 0, 1 - 0.05 * Math.min(1, Math.abs(o.headP)), 0, 0); c.translate(-430, -60); head(); c.restore();
  if (up('fl')) far(); if (up('fr')) near();
  c.restore();
}
