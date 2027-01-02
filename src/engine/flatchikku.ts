// Chikku the striped squirrel, after the sheets in ref-img/chikku. Drawn in real depth like Kunju (flatchick.ts): the body is a soft tube along a
// back that can bend, so standing up and going on all fours are one and the same body and one becomes the other without a jump. The head is a
// stack of measured slices with muzzle, ears and eyes on it; the tail is a chain of rings; fur colours and stripes lie on these surfaces and
// follow them wherever they bend or turn. Lengths are dots of the turnaround sheet: x to Chikku's left, y up from the grass, z ahead.
//
// The numbers of a pose mean, for Chikku: quad: 0 standing up, 1 on all fours; fl/fr hands: x outward, y up, z ahead from where they rest (before
// the tummy, or on the grass when on all fours), p the hand bent up or down; palmL/palmR: 1 fingers spread, -1 a fist; bl/br feet: x, y, z, p toes up;
// hp the whole body tipped forward, sp the chest alone, arch a rounder back; dip the head reaching down; roll the feet belong to the body, for lying on the back or going head over heels; heap earth dug up; sit: on the bottom with the feet ahead; lie:
// the body rests on the grass; nut an acorn in the hands; puff full cheeks; tailP the tail lifted, tailB more (or less) curl, tailS swung to a side,
// rush streaming out behind, wrap laid round the body, fluff bushed up, tailF a flick; flop, flopS: the ends of the scarf, a moment late.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { bean, BEAN } from './sets/bean';
import { GROUND, INK, K, MIDDLE, SKINS, area, bend, dress, ink, reachOut, trace, type P, type Pen } from './flatpen';
import { at, finer, flat, hockOf, mixV, onSkin, plus, slice, turned, unit, type Mat, type Slice, type V3 } from './flatchick';
import { boxBack, boxFront, rope, wool } from './flatprops';
import { dab, hueOf } from './paint';

const { sin, cos, abs, max, min, hypot, atan2, sign, PI } = Math, DEG = PI / 180;
export const D = 2.5, U = K / D, LW = 5.6; // D: dots of the page for one of the sheet; U: sheet dots in one body-length
const FUR = 'rgb(181,147,110)', FUR2 = 'rgb(146,111,81)', DARK = 'rgb(150,116,88)', DARK2 = 'rgb(122,89,66)', CREAM = 'rgb(243,226,198)', CREAM2 = 'rgb(217,190,157)', EAR = 'rgb(171,120,95)', NOSE = 'rgb(158,103,80)', GREEN = 'rgb(134,168,88)', GREEN2 = 'rgb(104,134,68)', GREEN3 = 'rgb(152,184,104)';
const sharp = (p: P): P => [p[0], p[1], 1];
const BIG = 4000, tri = (v: number) => abs((((v % 1) + 1) % 1) * 2 - 1); // tri: a zigzag between 0 and 1

// ---------------------------------------------------------------- shapes made of pieces, all going round the same way
const poly = (path: Path2D, q: P[]) => { let a = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; a += p[0] * r[1] - r[0] * p[1]; }); const l = a < 0 ? [...q].reverse() : q; l.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]))); path.closePath(); };
function hull(p: P[]): P[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: P[]) => { const r: P[] = []; for (const v of l) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (v[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (v[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(v); } r.pop(); return r; };
  return [...half(s), ...half(s.reverse())];
}
const disc = (p: P, r: number, n = 28): P[] => Array.from({ length: n }, (_, i) => [p[0] + r * cos((i / n) * 2 * PI), p[1] + r * sin((i / n) * 2 * PI)] as P);
const smoothLine = (q: P[]) => { const c = new Path2D(); trace(c as unknown as Pen, q, true); return c; };
/** A row of round pieces joined up: an arm, a leg. */
function limb(path: Path2D, p: [P, number][]) { for (let i = 0; i < p.length - 1; i++) poly(path, hull([...disc(p[i][0], p[i][1]), ...disc(p[i + 1][0], p[i + 1][1])])); return path; }
interface Ring { o: V3; m: Mat; w: number; f: number; b: number }
interface Skin { rows: V3[][]; see: number[][] }
/** The skin of a stack of rings: places in the picture, and how much each looks at us. */
function skin(rings: Ring[], n = 40): Skin {
  const rows = rings.map(r => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * PI, c = cos(a); return at(r.m, r.o, [r.w * sin(a), 0, (r.f - r.b) / 2 + ((r.f + r.b) / 2) * c]); }));
  const see = rows.map((row, i) => row.map((p, j) => { const a = rows[max(0, i - 1)][j], b = rows[min(rows.length - 1, i + 1)][j], c = row[(j + n - 1) % n], d = row[(j + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const o = rings[i].o; if (x * (p[0] - o[0]) + y * (p[1] - o[1]) + z * (p[2] - o[2]) < 0) z = -z; const l = hypot(x, y, z) || 1; return z / l; }));
  return { rows, see };
}
const shell = (path: Path2D, s: Skin, from = 0, to = s.rows.length - 1, each = 1) => { const f: P[][] = []; for (let i = from; i < to; i += each) { const a = i, b = min(to, i + each); for (const k of [a, b]) f[k] ??= s.rows[k].map(flat); poly(path, hull([...f[a], ...f[b]])); } return path; };
/** The part of a skin where f is above 0. f gets the row and how far round it is (0 the front, 90 Chikku's left), in degrees. */
function patch(s: Skin, f: (row: number, az: number) => number, from = 0, to = s.rows.length - 1, lim = -0.3): Path2D {
  const path = new Path2D(), n = s.rows[0].length, v = s.rows.map((r, i) => r.map((_, j) => (i < from || i > to ? 0 : f(i, ((j / n) * 360 + 180) % 360 - 180))));
  const cut = (q: [number, number][]) => { const k = q.map(([i, j]) => ({ p: flat(s.rows[i][j]), v: v[i][j], s: s.see[i][j] })); if (k.every(e => e.v <= 0) || k.some(e => e.s < lim)) return; const out: P[] = []; k.forEach((a, i) => { const b = k[(i + 1) % k.length]; if (a.v > 0) out.push(a.p); if (a.v > 0 !== b.v > 0) { const t = a.v / (a.v - b.v); out.push([lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t)]); } }); if (out.length > 2) poly(path, out); };
  for (let i = from; i < to; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n, a = v[i][j], b = v[i + 1][j], d = v[i + 1][e], g = v[i][e]; if (a <= 0 && b <= 0 && d <= 0 && g <= 0) continue; const least = min(s.see[i][j], s.see[i + 1][j], s.see[i + 1][e], s.see[i][e]); if (max(s.see[i][j], s.see[i + 1][e]) < lim) continue; if (a > 0 && b > 0 && d > 0 && g > 0 && least > lim) { poly(path, [flat(s.rows[i][j]), flat(s.rows[i + 1][j]), flat(s.rows[i + 1][e]), flat(s.rows[i][e])]); continue; } cut([[i, j], [i + 1, j], [i + 1, e]]); cut([[i, j], [i + 1, e], [i, e]]); }
  return path;
}
type Layer = [Path2D, string, string]; // a patch, its colour, and its colour in the shade
/** Paints a shape with its patches, darker along the lower right edge. */
function solid(c: Pen, path: Path2D, fur: string, dark: string, layers: Layer[] = [], sx = 10, sy = 9, lit = path) {
  c.save(); c.fillStyle = dark; c.fill(path); c.clip(path); for (const l of layers) { c.fillStyle = l[2]; c.fill(l[0]); }
  c.translate(-sx, -sy); c.clip(lit); c.translate(sx, sy); c.fillStyle = fur; c.fillRect(-BIG, -BIG, 2 * BIG, 2 * BIG); for (const l of layers) { c.fillStyle = l[1]; c.fill(l[0]); } c.restore();
}
/** The ink round a shape; it stays open inside the circles where the shape grows out of another one. */
function edge(c: Pen, path: Path2D, open: [P, number][] = [], w = LW, gap?: P[]) {
  if (gap) { c.save(); const k = new Path2D(); k.rect(-BIG, -BIG, 2 * BIG, 2 * BIG); poly(k, gap); c.clip(k, 'evenodd'); edge(c, path, open, w); c.restore(); return; }
  c.save(); for (const [p, r] of open) { const k = new Path2D(); k.rect(-BIG, -BIG, 2 * BIG, 2 * BIG); k.moveTo(p[0] + r, p[1]); k.arc(p[0], p[1], r, 0, 7, true); c.clip(k, 'evenodd'); }
  c.strokeStyle = INK; c.lineWidth = w * 2; c.lineJoin = c.lineCap = 'round'; c.stroke(path); c.restore();
}
/** A pointed lock of fur on the edge of a shape; it only shows where the skin turns away from us. */
function lock(path: Path2D, a: V3, b: V3, tip: V3, see: number) { const g = clamp(1.5 - abs(see) * 2.6, 0, 1); if (g < 0.05) return; const m = mixV(a, b, 0.5); poly(path, [flat(a), flat(b), flat(mixV(m, tip, g))]); }

// ---------------------------------------------------------------- the measures of the sheet
/** Along the back from the bottom (0) to the neck (1): half width, half depth. */
const TRUNK: [number, number, number][] = [[-0.06, 16, 16], [-0.02, 46, 48], [0.06, 82, 90], [0.14, 103, 116], [0.24, 116, 130], [0.38, 119, 133], [0.52, 114, 129], [0.66, 105, 121], [0.8, 95, 108], [0.92, 82, 93], [1, 68, 78], [1.08, 40, 46]];
const HEADS = finer(([[149, 6, 5, 14], [145, 28, 14, 36], [137, 54, 30, 60], [124, 80, 48, 84], [103, 106, 78, 106], [63, 128, 109, 130], [30, 137, 129, 141], [3, 146, 139, 147], [-20, 163, 138, 149], [-47, 169, 132, 146], [-72, 161, 125, 134], [-100, 137, 112, 106], [-124, 106, 92, 70], [-145, 60, 52, 34], [-154, 18, 16, 14]] as Slice[])), HEAD = HEADS.filter((_, i) => i % 2 === 0 || i > HEADS.length - 6);
/** The tail as it curls over at rest: away from the body, up, half thickness. */
const TAIL: [number, number, number][] = [[-8, 0, 34], [36, 6, 52], [82, 30, 70], [112, 76, 80], [124, 134, 84], [121, 194, 86], [112, 254, 87], [106, 312, 86], [116, 368, 84], [146, 414, 81], [198, 441, 78], [256, 432, 75], [303, 392, 70], [322, 338, 60], [314, 284, 41], [292, 232, 4]];
const SEG = TAIL.slice(1).map((p, i) => { const q = TAIL[i]; return { l: hypot(p[0] - q[0], p[1] - q[1]), a: atan2(p[1] - q[1], p[0] - q[0]) }; }).map((s, i, l) => (i && s.a - l[i - 1].a < -PI ? { ...s, a: s.a + 2 * PI } : s));

/** The tail laid round asleep: beside the middle of the body (towards the tail's side) and up. */
const ROUNDS: [number, number][] = [[168, 96], [214, 50], [150, 16], [30, 4], [-90, 6], [-206, 22], [-290, 72]];
/** The tail hugged in front: ahead of the middle of the body and up. */
const HUGGED: [number, number][] = [[-30, 34], [70, 34], [180, 52], [262, 118], [290, 212], [258, 296], [186, 312], [140, 262], [132, 214]];
const LOCKS = [0.09, 0.19, 0.27, 0.37, 0.46, 0.55, 0.62, 0.7, 0.77];

// ---------------------------------------------------------------- hands and feet
/** A hand at the end of the arm: dir is where the fingers point in the picture, in: which side the thumb is on. */
function hand(p: P, dir: P, inner: number, open: number, k = 1): { palm: Path2D; fingers: Path2D[]; lines: P[][] } {
  const l = hypot(dir[0], dir[1]) || 1, a = atan2(dir[1], dir[0]), long = lerp(0.72, 1, clamp(l, 0, 1)) * k, o = clamp(open, 0, 1), fist = clamp(-open, 0, 1), q = (deg: number, r: number): P => [p[0] + cos(a + deg * DEG * inner) * r * long, p[1] + sin(a + deg * DEG * inner) * r * long];
  const palm = new Path2D(); poly(palm, disc(q(0, 6), 17.5 * k)); const fingers: Path2D[] = [], lines: P[][] = [];
  for (const [n, rest, wide, len] of [[0, -20, -42, 40], [1, -2, -13, 45], [2, 16, 16, 43]]) { void n; const g = lerp(rest, wide, o), e = lerp(lerp(len, len + 3, o), 27, fist), f = new Path2D(); limb(f, [[q(g * 0.8, 10), 8.6 * k], [q(g, e), lerp(7.8, 11.5, fist) * k]]); fingers.push(f); }
  if (o > 0.05 || fist > 0.05) { const f = new Path2D(), e = lerp(16, 33, o); limb(f, [[q(48, 9), 8 * k], [q(lerp(58, 66, o), lerp(e, 21, fist)), 7.4 * k]]); fingers.push(f); }
  if (o < 0.6) for (const g of [-11, 7]) lines.push([q(g * 1.05, 17), q(g, lerp(37, 35, fist))]);
  return { palm, fingers, lines };
}
let near0 = 74; // how far ahead the grass line is
const TILT = 0.27, low = (p: V3): P => [p[0], -p[1] + (p[2] - near0) * TILT * smooth(1 - (p[1] - 8) / 110)]; // the grass is seen a little from above
interface Foot { heel: V3; toes: V3[]; ball: V3; mid: V3; ankle: V3; m: Mat }
function footAt(heel: V3, yaw: number, pitch: number): Foot { const m = turned(yaw, -pitch), f = (x: number, y: number, z: number) => at(m, heel, [x, y, z]); return { heel, ankle: f(0, 16, 8), mid: f(0, 2, 62), ball: f(0, 0, 108), toes: [f(-27, -3, 124), f(-9, -2, 139), f(10, -2, 138), f(27, -3, 122)], m }; }

// ---------------------------------------------------------------- the face
function eye(c: Pen, o: Pose, s: number, k: number) { // s: 1 Chikku's left eye; k: 0 from the front, 1 from the side
  // the cream ring, with the brow over it
  const lift = 5 * clamp(-o.lid * 3, 0, 1) + 3 * max(0, o.smile), b = o.brow, ring: P[] = [[s * -20, 56], [s * -46, 40], [s * -52, 4], [s * -45, -36], [s * -20, -63], [s * 12, -68], [s * 38, -48], [s * 51, -8], [s * 52, 34], [s * 34, 60]]; area(c, ring, CREAM);
  ink(c, [[s * -28, -58 - lift + 11 * max(0, b) + 4 * min(0, b)], [s * 0, -72 - lift + 3 * b], [s * 30, -55 - lift - 15 * max(0, b) + 16 * max(0, -b)]], 7, 0.5, 0.4);
  const shut = clamp(o.lid, -0.3, 1), wide = shut < 0 ? 1 - shut * 0.3 : 1, happy = clamp(o.squint, 0, 1), A = lerp(35.5, 37, k) * (1 + (wide - 1) * 0.6), B = 37.5 * wide;
  if (shut > 0.86) { // closed: hanging lashes asleep, arches when glad, tight when it pulls
    if (o.brow < -0.5) { ink(c, [[s * 26, -18], [s * -22, 4, 1], [s * 24, 20]], 7, 0.3, 0.3); return; }
    const h = lerp(17, -25, happy), y = lerp(6, 14, happy); ink(c, [[-36, y], [-19, y + h * 0.78], [0, y + h], [19, y + h * 0.78], [36, y]], 7, 0.3, 0.3); if (happy < 0.5) for (const d of [-1, 1]) ink(c, [[d * 26, y + h * 0.5], [d * 34, y + h * 0.5 + 8]], 4, 0.1, 0.6); return;
  }
  const ball = () => c.ellipse(0, 0, A, B, 0, 0, 7), clipped = (path: () => void, draw: () => void) => { c.save(); c.beginPath(); path(); c.clip(); draw(); c.restore(); };
  c.beginPath(); ball(); c.fillStyle = 'rgb(254,254,252)'; c.fill();
  clipped(ball, () => {
    c.fillStyle = 'rgba(188,184,200,.55)'; c.beginPath(); c.ellipse(0, -B * 1.05, A * 1.1, B * 0.42, 0, 0, 7); c.fill(); const small = shut < -0.12 ? 0.74 : 1, x = -s * lerp(6.5, 13, k) + clamp(o.lookX, -0.6, 0.6) * 20, y = 7 - clamp(o.lookY, -0.6, 0.6) * 20, a = lerp(28.5, 25, k) * small, d = 29.5 * small, iris = () => c.ellipse(x, y, a, d, 0, 0, 7);
    c.beginPath(); iris(); const g = c.createLinearGradient(0, y - d, 0, y + d); g.addColorStop(0, 'rgb(42,24,16)'); g.addColorStop(0.55, 'rgb(58,33,22)'); g.addColorStop(1, 'rgb(112,64,38)'); c.fillStyle = g; c.fill();
    clipped(iris, () => { c.beginPath(); c.ellipse(x, y + d * 0.02, a * 0.72, d * 0.74, 0, 0, 7); c.fillStyle = 'rgba(34,19,13,.92)'; c.fill(); c.fillStyle = 'rgb(172,112,76)'; c.beginPath(); c.ellipse(x + a * 0.62, y + d * 0.42, 3.4, 4.6, 0.5, 0, 7); c.fill(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - a * 0.26, y - d * 0.46, 8.4 * small, 0, 7); c.fill(); c.beginPath(); c.arc(x + a * 0.42, y - d * 0.12, 3.2 * small, 0, 7); c.fill();
    if (shut > 0.02) { const y0 = lerp(-B - 6, B * 0.86, shut), sag = 8 * (1 - shut); area(c, [[-A - 4, y0 + 8], [0, y0 - sag], [A + 4, y0 + 8], [A + 4, -B - 30, 1], [-A - 4, -B - 30, 1]], 'rgb(226,203,172)'); ink(c, [[-A - 4, y0 + 8], [0, y0 - sag], [A + 4, y0 + 8]], 5.6); }
  });
  c.beginPath(); ball(); c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke(); ink(c, Array.from({ length: 9 }, (_, i) => { const a = PI * (1.02 + (0.96 * i) / 8); return [cos(a) * (A + 0.5), sin(a) * (B + 0.5)] as P; }), 7, 0.35, 0.35);
  if (happy > 0.05) { const y = lerp(B + 4, 12, happy); area(c, [[-A - 8, y - 3], [0, y - 13 * happy], [A + 8, y - 3], [A + 8, B + 12, 1], [-A - 8, B + 12, 1]], CREAM); ink(c, [[-A - 1, y - 3], [0, y - 13 * happy], [A + 1, y - 3]], 4.4, 0.35, 0.35); } // the cheek pushes up from below
}
/** Muzzle, nose, mouth and the two front teeth. Mouth numbers as for Minnu; the teeth stay in place. */
function face(c: Pen, o: Pose, m: Mat, h: V3, inHead: Path2D, front: boolean) {
  const q = (x: number, y: number, z: number): P => flat(at(m, h, [x, y, z])), glad = clamp(o.smile, -1, 1), round = clamp(o.mRound, 0, 1), open = clamp(o.mouth, 0, 1), jaw = smooth(open * 1.15) * lerp(1, 0.86, round), w = lerp(54, 21, round) * (1 + 0.1 * clamp(o.mWide, 0, 1)) * (1 - 0.14 * max(0, -glad)), cy = -63 + 5 * max(0, glad) * (1 - round) - 25 * max(0, -glad) - 5 * round, cz = lerp(88, 128, round);
  const lip = [q(-w, cy, cz), q(-w * 0.78, -74 - 2 * round, lerp(116, 138, round)), q(-w * 0.42, -82, 138), q(0, -77, 149), q(w * 0.42, -82, 138), q(w * 0.78, -74 - 2 * round, lerp(116, 138, round)), q(w, cy, cz)] as P[];
  const drop = lerp(4, 51 + 34 * clamp(o.gape, 0, 1), jaw), y0 = -78 - drop, chin = [q(w * 0.94, lerp(cy, y0, 0.3), lerp(cz, 108, 0.3)), q(w * 0.7, lerp(cy, y0, 0.72), 108), q(w * 0.36, y0 + 3, 110), q(0, y0, 111), q(-w * 0.36, y0 + 3, 110), q(-w * 0.7, lerp(cy, y0, 0.72), 108), q(-w * 0.94, lerp(cy, y0, 0.3), lerp(cz, 108, 0.3))] as P[];
  const hole = [...lip.map((p, i) => (i % 3 === 0 ? [p[0], p[1], 1] : p) as P), ...chin], mouth = new Path2D(), show = clamp(o.mTeeth, 0, 1), sy = m.Z[2]; void hole; for (const h of [[...lip.slice(0, 4), ...chin.slice(3)], [...lip.slice(3), ...chin.slice(0, 4)]]) poly(mouth, points2(h.map((p, i) => (i === 0 || i === 3 ? sharp(p) : p))));
  if (jaw > 0.02) {
    c.save(); c.clip(inHead); c.fillStyle = 'rgb(116,52,39)'; c.fill(mouth); c.clip(mouth); const t = q(0, y0 + 7 + 16 * o.mTongue, 104), k = hypot(m.X[0], 0.6 * m.X[2]); c.beginPath(); c.ellipse(t[0], t[1] + 4 - 14 * o.mTongue * jaw, w * 0.56 * k + 6, lerp(12, 21, jaw), 0, 0, 7); c.fillStyle = 'rgb(214,122,104)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    if (show > 0.05 && o.mTongue < 0.5) { c.lineWidth = 17 * show; c.strokeStyle = '#fdfcf8'; c.beginPath(); trace(c, lip.slice(1, 6)); c.stroke(); c.lineWidth = 12 * show; c.beginPath(); trace(c, chin.slice(1, 6)); c.stroke(); } c.restore();
    c.save(); c.clip(inHead); c.strokeStyle = INK; c.lineWidth = LW * 0.86; c.beginPath(); trace(c, [lip[6], ...chin, lip[0]]); c.stroke(); c.restore();
  }
  const teeth = clamp(max(jaw * 5, show * 2, o.puff * 0), 0, 1) * lerp(1, 0.72, round) * (1 - clamp(o.puff, 0, 1) * round); // two front teeth (hidden while the squirrel blows), always at the same place under the lip
  if (teeth > 0.05) for (const s of [1, -1]) { const y1 = -78, y2 = -79 - 25 * teeth, box = hull([q(0, y1, 148), q(s * 18, y1, 143), q(s * 17, y2, 141), q(s * 1.5, y2, 146), q(s * 17, y1, 124), q(s * 15, y2, 129), q(0, y1, 126), q(s * 1.5, y2, 130)]), e = new Path2D(); poly(e, box); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 0.8; c.stroke(e); c.fillStyle = '#fefefb'; c.fill(e); }
  if (front || abs(sy) < 0.3) {
    // the lip over the teeth
    c.save(); c.beginPath(); trace(c, lip.map(p => [p[0], p[1]] as P)); const up = [q(w * 0.7, -58, 120), q(0, -54, 154), q(-w * 0.7, -58, 120)]; for (const p of up) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = CREAM; c.fill(); c.restore();
    // round the far side of the muzzle the lip is hidden
    const seenLip = (s: number) => { const r: P[] = []; for (let i = 1, last = lip[3]; i <= 3; i++) { const p = lip[3 + s * i]; if ((p[0] - last[0]) * s * m.X[0] <= 0.6) break; r.push(p); last = p; } return r; }, L1 = seenLip(-1), L2 = seenLip(1); ink(c, [...L1.reverse(), sharp(lip[3]), ...L2], LW * 0.88, 0.12, 0.12); ink(c, [q(0, -56, 163), q(0, -66, 157), q(0, -77, 149)], LW * 0.8);
    for (const s of [1, -1]) if (round < 0.5 && at(m, [0, 0, 0], [s * 0.75, 0, 0.66])[2] > 0.2) { const p = q(s * w, cy, cz), t = 9 * (1 - round) * (0.6 + 0.4 * max(0, glad)); ink(c, [q(s * (w + t * 0.7), cy - 5, cz - 12), [p[0], p[1]], q(s * (w + t * 0.35), cy + 7, cz - 3)], LW * 0.7, 0.4, 0.4); }
    if (jaw > 0.35 && sy > 0.5) ink(c, [q(-26, -135, 88), q(0, -142, 84), q(26, -135, 88)], 3.4, 0.45, 0.45);
  }
}

/** The smooth line through points, closed, as many short pieces. */
const points2 = (p: P[]): P[] => { const q = [...p, p[0]], o: P[] = []; for (let i = 0; i < p.length; i++) { const [x1, y1, x2, y2, x3, y3] = bend(p, i, true), b = q[i]; for (let k = 0; k < 6; k++) { const t = k / 6, r = 1 - t; o.push([r * r * r * b[0] + 3 * r * r * t * x1 + 3 * r * t * t * x2 + t * t * t * x3, r * r * r * b[1] + 3 * r * r * t * y1 + 3 * r * t * t * y2 + t * t * t * y3]); } } return o; };
/** A pointed leaf: the ends of the scarf and the tuft on the head. */
function leaf(a: P, b: P, w: number, bend = 0): P[] { const dx = b[0] - a[0], dy = b[1] - a[1], q = (t: number, s: number): P => [a[0] + dx * t - dy * (s * w + bend * t * (1 - t)), a[1] + dy * t + dx * (s * w + bend * t * (1 - t))]; return [q(0, 0.1), q(0.22, 0.3), q(0.5, 0.42), q(0.78, 0.28), [b[0], b[1], 1], q(0.78, -0.2), q(0.5, -0.4), q(0.22, -0.3), q(0, -0.1)]; }
/** An acorn standing on its tip, seen from the side. */
/** The big shiny bean, as large as it lies beside its hole. */
function bigBean(c: Pen, p: P, r: number, k: number) { c.save(); c.translate(p[0], p[1] - 2); c.rotate(r - 0.2); const s = (k / 1.35) * ((BEAN * K) / D) / 1.01; c.scale(s, s); bean(c); c.restore(); }
/** A long green leaf held at its stalk, the tip down and ahead, with water running along it. */
function wetLeaf(c: Pen, p: P, r: number) {
  const s = K / D / 1.01, way = Math.sign(r) || 1; c.save(); c.translate(p[0], p[1] + 14); c.scale(way * s, s); c.rotate(0.34); const all = () => { c.beginPath(); c.moveTo(-0.1, 0); c.bezierCurveTo(-0.02, -0.1, 0.18, -0.1, 0.33, 0.01); c.bezierCurveTo(0.18, 0.075, -0.02, 0.085, -0.1, 0); c.closePath(); }; c.lineJoin = c.lineCap = 'round';
  for (const [col, w] of [['rgb(62,66,18)', 0.032], ['rgb(122,136,46)', 0.016]] as [string, number][]) { c.beginPath(); c.moveTo(-0.17, -0.012); c.lineTo(-0.08, 0); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  all(); const g = c.createLinearGradient(0, -0.08, 0, 0.08); g.addColorStop(0, 'rgb(150,196,64)'); g.addColorStop(1, 'rgb(58,142,46)'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgb(28,84,30)'; c.lineWidth = 0.007; for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(-0.04 + i * 0.065, 0); c.quadraticCurveTo(-0.01 + i * 0.065, q * 0.02, 0.02 + i * 0.06, q * (0.05 - i * 0.006)); c.stroke(); }
  c.beginPath(); c.moveTo(-0.08, 0); c.lineTo(0.3, 0.008); c.lineWidth = 0.01; c.stroke(); all(); c.strokeStyle = 'rgb(24,66,24)'; c.lineWidth = 0.015; c.stroke();
  c.beginPath(); c.moveTo(0.04, -0.018); c.bezierCurveTo(0.12, -0.05, 0.24, -0.03, 0.32, 0.008); c.bezierCurveTo(0.24, 0.02, 0.12, 0.016, 0.04, -0.018); c.closePath(); c.fillStyle = 'rgba(170,222,246,.9)'; c.fill(); c.strokeStyle = 'rgba(62,122,168,.8)'; c.lineWidth = 0.006; c.stroke(); c.restore();
}
/** A slice of mango, held the same way. */
function mangoBit(c: Pen, p: P, r: number, k: number) {
  c.save(); c.translate(p[0], p[1] - 6); c.rotate(r); c.scale(k * 1.25, k * 1.25); c.lineJoin = 'round'; const s: P[] = [[-36, -14, 1], [-18, 5], [0, 11], [18, 5], [36, -14, 1], [0, -8]], q: P[] = [[-36, -14, 1], [-19, 12], [0, 20], [19, 12], [36, -14, 1], [18, 5], [0, 11], [-18, 5]];
  for (const [v, f] of [[q, 'rgb(243,132,46)'], [s, 'rgb(255,198,48)']] as [P[], string][]) { const o = smoothLine(v); c.strokeStyle = INK; c.lineWidth = LW * 1.3; c.stroke(o); c.fillStyle = f; c.fill(o); } c.restore();
}
/** One large grain of rice, white with a little brown husk left at one end. */
function rice(c: Pen, p: P, r: number, k: number) {
  c.save(); c.translate(p[0], p[1] - 4); c.rotate(r + 0.25); c.scale(k * 1.4, k * 1.4); const g = smoothLine([[-11, 0], [-9, -20], [0, -33], [9, -20], [11, 0], [8, 19], [0, 29], [-8, 19]]); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 1.5; c.stroke(g); c.fillStyle = 'rgb(255,250,232)'; c.fill(g);
  c.save(); c.clip(g); area(c, [[3, -34], [14, -20], [14, 32], [2, 32]], 'rgb(236,220,184)'); area(c, [[-12, 15], [12, 15], [8, 32], [-8, 32]], 'rgb(214,168,98)'); c.restore(); c.restore();
}
function acorn(c: Pen, p: P, r: number, k: number) {
  c.save(); c.translate(p[0], p[1]); c.rotate(r); c.scale(k, k); const nut: P[] = [[-25, -8], [-24, 10], [-13, 27], [0, 36, 1], [13, 27], [24, 10], [25, -8]], cap: P[] = [[-30, -4], [-28, -22], [-10, -33], [10, -33], [28, -22], [30, -4], [16, 1], [0, 2], [-16, 1]];
  const n = smoothLine(nut), t = smoothLine(cap); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 1.7; ink(c, [[0, -30], [3, -43]], 9); c.stroke(n); c.stroke(t); c.fillStyle = 'rgb(206,146,86)'; c.fill(n); c.save(); c.clip(n); area(c, [[8, -10], [30, -10], [30, 40], [0, 40]], 'rgb(178,118,64)'); area(c, [[-17, 2], [-11, 2], [-9, 18], [-14, 16]], 'rgb(232,184,130)'); c.restore();
  c.fillStyle = 'rgb(134,88,52)'; c.fill(t); c.save(); c.clip(t); c.strokeStyle = 'rgb(104,64,36)'; c.lineWidth = 2.6; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 10 - 20, 4); c.lineTo(i * 10 + 14, -36); c.moveTo(i * 10 + 20, 4); c.lineTo(i * 10 - 14, -36); c.stroke(); } c.restore(); c.restore();
}

/** To which side of the picture the tail and the scarf's ends go (1 right): away from where Chikku faces, and to the right when it looks at us. It glides over as it turns. */
export const trailing = (yaw: number) => { const a = atan2(sin(yaw), cos(yaw)) / DEG; return 1 - 2 * smooth(clamp((a - 2) / 15, 0, 1)); };
/** Seen right from behind, 0 to 1: there the tail and the scarf's ends are carried round in front, and only the stripes show. */
const behind = (yaw: number) => smooth(clamp((abs(atan2(sin(yaw), cos(yaw))) / DEG - 150) / 27, 0, 1));

/** On the sheets the face looks a little more towards us than the body does, whatever Chikku is doing. */
const towards = (yaw: number) => { const a = atan2(sin(yaw), cos(yaw)), b = abs(a); return yaw - sign(a) * 0.55 * smooth(clamp((b - 0.3) / 0.9, 0, 1)) * (1 - smooth(clamp((b - 1.8) / 0.85, 0, 1))); };

/** The toy block beside the box. */
function block(c: Pen, x: number, y: number, k: number) {
  c.save(); c.translate(x, y); c.scale(k, k); const f = (q: P[], fill: string) => { const p = new Path2D(); poly(p, q); c.fillStyle = fill; c.fill(p); c.strokeStyle = INK; c.lineWidth = LW * 0.8; c.stroke(p); };
  f([[-58, -66], [-2, -54], [-2, 16], [-56, 0]], 'rgb(226,98,82)'); f([[-2, -54], [50, -70], [48, -2], [-2, 16]], 'rgb(88,160,184)'); f([[-58, -66], [-8, -84], [50, -70], [-2, -54]], 'rgb(246,204,92)'); c.restore();
}
const MARK = 'rgb(104,72,52)', HALO = 'rgba(255,250,236,.8)'; // the light edge keeps the marks clear in front of grass and fence
/** The small marks of the sheets: z z z, a music note, lines that show speed or a start. side: where the tail is (1 right). */
interface Marked { head: P; up: P; side: number; tail: [P, number][]; hand: P; hip: P; drop: number }
function marks(c: Pen, o: Pose, t: number, q: Marked, behind: boolean) {
  const s = q.side >= 0 ? 1 : -1, show = (k: number, draw: () => void) => { if (k < 0.03) return; c.save(); c.globalAlpha *= clamp(k, 0, 1); draw(); c.restore(); }, line = (p: P[], w = 5) => { ink(c, p, w * 1.5 + 9, 0.35, 0.35, HALO); ink(c, p, w * 1.5, 0.35, 0.35, MARK); }, flick = (n: number) => 0.55 + 0.45 * sin(t * 13 + n * 2.1);
  const arc = (m: P, rx: number, ry: number, from: number, to: number, w = 5) => line(Array.from({ length: 7 }, (_, i): P => { const a = lerp(from, to, i / 6) * DEG; return [m[0] + rx * cos(a), m[1] + ry * sin(a)]; }), w);
  if (!behind) { show(o.zz, () => { for (let n = 0; n < 3; n++) { const f = (t * 0.3 + n / 3) % 1, z = 17 + 17 * f, x = q.head[0] + s * (60 + 220 * f) + 8 * sin(t * 1.6 + n * 2), y = q.up[1] - 26 - 165 * f; c.save(); c.globalAlpha *= sin(PI * f) ** 0.7; c.translate(x, y); c.rotate(0.14); c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-z, -z); c.lineTo(z, -z); c.lineTo(-z, z); c.lineTo(z, z); c.strokeStyle = HALO; c.lineWidth = 19; c.stroke(); c.strokeStyle = MARK; c.lineWidth = 9; c.stroke(); c.restore(); } });
  show(o.note, () => { for (let n = 0; n < 2; n++) { const f = (t * 0.42 + n / 2) % 1, x = q.head[0] - s * (205 + 70 * f) + 12 * sin(t * 3 + n * 3), y = q.head[1] - 70 - 170 * f; c.save(); c.globalAlpha *= sin(PI * f) ** 0.6; c.translate(x, y); c.rotate(0.12 * sin(t * 3 + n)); c.lineCap = 'round'; c.scale(1.2, 1.2); for (const [col, more] of [[HALO, 9], [MARK, 0]] as [string, number][]) { c.fillStyle = c.strokeStyle = col; c.lineWidth = 7 + more; c.beginPath(); c.ellipse(-9, 24, 14 + more / 2, 10 + more / 2, -0.35, 0, 7); c.fill(); c.beginPath(); c.moveTo(3, 21); c.lineTo(3, -32); c.stroke(); if (n) { c.beginPath(); c.moveTo(3, -32); c.quadraticCurveTo(10, -16, 24, -10); c.stroke(); } else { c.beginPath(); c.ellipse(35, 18, 14 + more / 2, 10 + more / 2, -0.35, 0, 7); c.fill(); c.beginPath(); c.moveTo(47, 15); c.lineTo(47, -38); c.stroke(); c.lineWidth = 10 + more; c.beginPath(); c.moveTo(4, -30); c.lineTo(46, -37); c.stroke(); } } c.restore(); } });
  show(o.tick, () => { const m: P = [q.head[0] - s * 40, q.head[1] - 20]; for (const [d, r, l] of [[22, 172, 50], [40, 184, 66], [60, 184, 46]]) { const a = (-90 - s * d) * DEG, g = 5 * sin(t * 15 + d); line([[m[0] + cos(a) * (r + g), m[1] + sin(a) * (r + g)], [m[0] + cos(a) * (r + l + g), m[1] + sin(a) * (r + l + g)]], 6); } });
  show(o.whoosh, () => { const [e, r] = q.tail[Math.round(q.tail.length * 0.62)]; for (const [n, x, y, l] of [[0, -30, -r - 34, 120], [1, 30, -r - 62, 90]]) { c.save(); c.globalAlpha *= flick(n); line([[e[0] + s * x, e[1] + y + 30], [e[0] + s * (x + l * 0.5), e[1] + y + 4], [e[0] + s * (x + l), e[1] + y - 12]]); c.restore(); } for (const [n, x, y, l] of [[2, 235, 10, 120], [3, 260, 44, 90]]) { c.save(); c.globalAlpha *= flick(n); line([[q.hip[0] + s * x, q.hip[1] + y], [q.hip[0] + s * (x + l), q.hip[1] + y - 6]]); c.restore(); } });
  show(o.dust, () => { const y = q.drop; for (const [n, x, h, l] of [[0, 120, 14, 190], [1, 210, -12, 150], [2, 300, -34, 70]]) { c.save(); c.globalAlpha *= flick(n); line([[q.hip[0] + s * x, y + h], [q.hip[0] + s * (x + l), y + h - 26]]); c.restore(); } if (o.sit > 0.5) for (const [d, l] of [[0, 62], [22, 44]]) line([[q.hip[0] - s * (330 + d), y - 16 - d * 0.6], [q.hip[0] - s * (352 + d), y - 40 - d * 0.6], [q.hip[0] - s * (360 + d), y - 16 - l - d]]); });
  } else { show(o.arcs, () => { const m: P = [q.hip[0], q.drop - 130], w = 14 * sin(t * 9); arc([m[0], m[1] + 40], 330, 120, 100 + w, 165 + w); arc([m[0], m[1] + 60], 300, 110, 118 + w, 178 + w); arc([m[0], m[1] - 60], 425, 250, -52 + w, -14 + w); arc([m[0], m[1] - 40], 470, 250, -36 + w, 6 + w); });
  show(o.swish, () => { const far = (v: [P, number]) => 0.75 * s * v[0][0] - 0.66 * v[0][1] + v[1], [e, r] = q.tail.reduce((a, b) => (far(b) > far(a) ? b : a)), h = q.hand, base = s > 0 ? -90 : 180; for (const [n, d] of [[0, 26], [1, 48]]) { c.save(); c.globalAlpha *= flick(n); arc(e, r + d, r + d, base + 22 + n * 8, base + 70 - n * 8, 4.6); c.restore(); } if (h[1] < q.hip[1] - 120) for (const [n, d] of [[2, 62], [3, 82]]) { c.save(); c.globalAlpha *= flick(n); arc(h, d, d, (s > 0 ? 180 : 0) - 24, (s > 0 ? 180 : 0) + 30, 4.6); c.restore(); } });
  show(o.boing, () => { const y = q.drop + 6; for (const d of [-1, 1]) line([[d * 20, y], [d * 58, y - 58], [d * 150, y - 92 + (d === s ? 16 : 0)]], 6); }); }
}

/** Chikku with its feet on the ground line. view: which way it points, 0 towards us, positive to the right of the picture. */
export function drawChikku(c: Pen, o: Pose, t: number, view: number, butterfly?: (c: Pen, o: Pose, t: number) => void) {
  dress(SKINS.chikku); const quad = clamp(o.quad, 0, 1); near0 = lerp(74, 140, quad); const sit = clamp(o.sit, 0, 1), toy = sin(view) < -0.02 ? -1 : 1, wrap = atan2(sin(view), cos(view)), yaw0 = lerp(wrap - 0.5 * o.side * sin(wrap), toy * 0.72, clamp(o.aim, 0, 1)) + o.spin + toy * o.twist, yaw = yaw0 + o.hw, way = turned(yaw0);
  // the back: from the bottom to the neck, each piece leaning a little more than the one before
  const long = lerp(335, 372, quad) * (1 + 0.5 * o.sp * 0), a0 = lerp(2, 72, quad) * DEG + o.hp - 0.55 * o.arch, a1 = lerp(24, 80, quad) * DEG + o.hp + o.sp + 0.8 * o.arch, lean = (u: number) => lerp(a0, a1, smooth(clamp(u, 0, 1)) * 0.5 + 0.5 * u), bendY = (u: number) => yaw + o.cw * u + o.curl * 1.5 * (u - 0.2), HIP = 0.24;
  let hip: V3 = plus(plus([0, lerp(140, 202, quad) - 64 * sit + o.hy * U, 0], way.X, o.hx * U), way.Z, lerp(-57, -44, quad) + o.hz * U);
  const spine = (u: number): V3 => { let p = hip; const n = 6, d = (u - HIP) / n; for (let i = 0; i < n; i++) { const v = HIP + d * (i + 0.5); p = plus(p, turned(bendY(v), lean(v), o.hr).Y, d * long); } return p; }, frame = (u: number) => turned(bendY(u), lean(u), o.hr);
  const fat = 1 - 0.13 * quad, build = () => finerTrunk.map(([u, w, d]): Ring => ({ o: spine(u), m: frame(u), w: w * fat, f: d * fat, b: d * fat }));
  let rings = build(); const Hyaw = towards(yaw + o.cw + o.headY + o.curl), headM = turned(Hyaw, o.hp + 0.6 * o.sp + o.headP + 0.5 * o.dip, o.hr + o.headR), nod = turned(yaw + o.cw * 0.8 + o.curl * 0.9, o.hp + 0.7 * o.sp + 1.25 * o.dip + 0.25 * o.headP, o.hr + o.headR * 0.5);
  let neck = spine(1), head = at(nod, neck, [0, lerp(156, 104, quad), lerp(47, 88, quad) + o.np * U]);
  { const b = min(...skin(rings, 12).rows.flat().map(p => p[1])), h = min(...HEAD.filter((_, i) => i % 8 === 0).flatMap(s => [-1, 0, 1, 2].map(k => at(headM, head, [s[1] * sin(k * PI / 2), s[0], k === 0 ? s[2] : k === 2 ? -s[3] : 0])[1]))), l = min(b, h) - 4, up = l < 0 ? -l : -l * clamp(o.lie, 0, 1); if (abs(up) > 0.01) { const v: V3 = [0, up, 0]; hip = plus(hip, v); neck = plus(neck, v); head = plus(head, v); rings = rings.map(r => ({ ...r, o: plus(r.o, v) })); } head = plus(plus(head, [0, 1, 0], 50 * clamp(o.wrap, 0, 1)), way.Z, -34 * clamp(o.wrap, 0, 1)); }
  const mid = spine(0.45), bodyM = frame(0.3), chestM = frame(0.86);
  c.save(); c.translate(MIDDLE, GROUND); c.scale(D, D); c.translate(0, -52 * clamp(o.wrap, 0, 1) - 24 * clamp(o.clasp, 0, 1)); c.lineJoin = c.lineCap = 'round';
  const drop = o.lift * U, things = (draw: () => void, x: number, k: number, base: number) => { c.save(); c.translate(x * toy, drop); c.scale(k * -toy, k); c.translate(-base, -349); draw(); c.restore(); }; // the things to play with stand on the side it plays on
  if (o.toy > 0.01 && butterfly) { c.save(); c.translate(0, drop); c.scale(-toy / D, 1 / D); c.translate(-MIDDLE, -GROUND); butterfly(c, o, t); c.restore(); }
  const boxed = o.box > 0.3; if (o.box > 0.01) things(() => boxBack(c, clamp(o.box, 0, 1)), 0, 2.75, 190);
  if (boxed) { c.save(); c.beginPath(); c.rect(-900, -1300, 1800, 1288); c.clip(); }

  // ------------------------------------------------ the tail: a chain that leaves the bottom of the back
  const trail = trailing(yaw), clasp = clamp(o.clasp, 0, 1), away = behind(yaw) * (1 - clamp(o.roll, 0, 1)), root = at(bodyM, spine(0.06), [0, 0, -lerp(70, 6, quad)]), backX = -sin(yaw), onBack = clamp(o.roll, 0, 1) * smooth(-o.hp * 2), side = trail * max(0.88, abs(backX)) * (1 - 2 * onBack), bz = -cos(yaw), depth = (bz < 0 ? -1 : 1) * Math.sqrt(max(0, 1 - side * side)), beta = lerp(atan2(side, depth), trail * PI, away) + o.tailS, aside = (1 - away) * 56 * trail * smooth((abs(atan2(sin(yaw), cos(yaw))) - 1.7) / 0.9) * (1 - quad), bush = 1 + 0.32 * clamp(o.fluff, 0, 1), rush = clamp(o.rush, 0, 1), wrapped = clamp(o.wrap, 0, 1);
  const chain: { p: V3; r: number; m: Mat }[] = []; { let p: V3 = [root[0] + aside, root[1], root[2]]; const n = SEG.length, hp1 = atan2(sin(o.hp), cos(o.hp)), over = clamp(o.roll, 0, 1) * (o.hp > 0 ? 1 : 0), tipping = clamp(hp1 * 0.5, -0.9, 0.9) * (1 - rush) * (1 - over) + onBack * 1.1;
    for (let i = 0; i <= n; i++) {
      const s = SEG[min(i, n - 1)], u = i / (n - 1), stream = lerp(0.5, 0.06, smooth(u * 1.6)) - 0.3 * smooth((u - 0.5) * 2) + 0.16 * sin(u * 5 - 1), wave = o.tailF * 0.5 * sin(u * 3.6 - 0.9) + 0.03 * sin(t * 1.7 - u * 4), curlMore = o.tailB * (u - 0.35) * 1.4;
      const a = lerp(s.a, stream, rush) + o.tailP * (1 - 0.35 * u) + wave - curlMore - tipping * (1 - u) + over * hp1; const az = beta + o.tailS * u * 0.8;
      const dir: V3 = [sin(az) * cos(a), sin(a), cos(az) * cos(a)], out: V3 = unit([-sin(az) * sin(a), cos(a), -cos(az) * sin(a)]), X: V3 = [dir[1] * out[2] - dir[2] * out[1], dir[2] * out[0] - dir[0] * out[2], dir[0] * out[1] - dir[1] * out[0]], r = TAIL[i][2] * lerp(1, bush, smooth(u * 3)) * lerp(1, 0.95, rush) * lerp(1, 1.02, wrapped);
      if (p[1] < r * 0.6 && i > 1) p = [p[0], r * 0.6, p[2]]; chain.push({ p, r, m: { X, Y: dir, Z: out } }); if (i < n) p = plus(p, dir, s.l * lerp(1, 0.64, rush)); }
    if (wrapped > 0) { // asleep: from the bottom out to the side and round in front, the tip by the chin
      const way: V3[] = [root, ...ROUNDS.map(([x, y]): V3 => [mid[0] + trail * x, y, 170])], m = way.length - 1, on = (u: number): V3 => { const k = clamp(u, 0, 1) * m, i = min(m - 1, Math.floor(k)), e = k - i, q = [way[max(0, i - 1)], way[i], way[i + 1], way[min(m, i + 2)]]; return [0, 1, 2].map(j => 0.5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * e + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * e * e + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * e ** 3)) as V3; };
      for (let i = 0; i <= n; i++) { const u = i / n, d = plus(on(u + 0.03), on(u - 0.03), -1), Y = unit([d[0], d[1], 0]), Z: V3 = [-Y[1] * trail * -1, Y[0] * trail * -1, 0], X: V3 = [0, 0, Y[0] * Z[1] - Y[1] * Z[0]], l = chain[i], g = (a: V3, b: V3) => unit(mixV(a, b, wrapped)); chain[i] = { p: mixV(l.p, on(u), wrapped), r: l.r, m: { X: g(l.m.X, X), Y: g(l.m.Y, Y), Z: g(l.m.Z, Z) } }; }
    }
    if (clasp > 0) { // sitting with the tail in its arms: under the feet to the front, up, and curled back into the hands
      const way: V3[] = [root, ...HUGGED.map(([x, y]): V3 => [mid[0] - trail * x, y, mid[2]])], m = way.length - 1, on = (u: number): V3 => { const k = clamp(u, 0, 1) * m, i = min(m - 1, Math.floor(k)), e = k - i, q = [way[max(0, i - 1)], way[i], way[i + 1], way[min(m, i + 2)]]; return [0, 1, 2].map(j => 0.5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * e + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * e * e + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * e ** 3)) as V3; };
      for (let i = 0; i <= n; i++) { const u = i / n, d = plus(on(u + 0.03), on(u - 0.03), -1), Y = unit([d[0], d[1], 0]), Z: V3 = [-Y[1] * -trail, Y[0] * -trail, 0], X: V3 = [0, 0, Y[0] * Z[1] - Y[1] * Z[0]], l = chain[i], g = (a: V3, b: V3) => unit(mixV(a, b, clasp)); chain[i] = { p: mixV(l.p, on(u), clasp), r: l.r, m: { X: g(l.m.X, X), Y: g(l.m.Y, Y), Z: g(l.m.Z, Z) } }; }
    } }
  const cat = (k: number, a: number, b: number, e: number, d: number) => 0.5 * (2 * b + (e - a) * k + (2 * a - 5 * b + 4 * e - d) * k * k + (3 * b - a - 3 * e + d) * k ** 3), step = 4, last = (chain.length - 1) * step;
  const links = Array.from({ length: last + 1 }, (_, n) => { const i = min(chain.length - 2, Math.floor(n / step)), k = n / step - i, q = [chain[max(0, i - 1)], chain[i], chain[i + 1], chain[min(chain.length - 1, i + 2)]], v = (w: 'X' | 'Y' | 'Z') => unit(mixV(q[1].m[w], q[2].m[w], k)); return { p: [0, 1, 2].map(j => cat(k, q[0].p[j], q[1].p[j], q[2].p[j], q[3].p[j])) as V3, r: max(3, cat(k, q[0].r, q[1].r, q[2].r, q[3].r)), m: { X: v('X'), Y: v('Y'), Z: v('Z') } }; });
  let inTheDark = o.potDark > 0.01 && o.potTail < 0.5; // going into the clay pot: the body first, the tail is drawn last, in the light
  const tail = () => {
    if ((o.potTail > 0.1 && o.potTail < 0.5) || inTheDark) return; // his head looks out of the pot: the tail is behind him, inside
    const s = skin(links.map(q => ({ o: q.p, m: q.m, w: q.r, f: q.r, b: q.r })), 20), cut = wrapped > 0.35 ? 4 : Math.round(last * 0.62), mids = links.map(q => flat(q.p));
    const on = (n: number, w: number, out: number): P => { const k = clamp(n, 0, last), i = min(last - 1, Math.floor(k)), e = k - i, a = mids[max(0, i - 1)], b = mids[min(last, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(mids[i][0], mids[i + 1][0], e) - ((b[1] - a[1]) / l) * w * out, lerp(mids[i][1], mids[i + 1][1], e) + ((b[0] - a[0]) / l) * w * out]; }, thick = (n: number) => { const k = clamp(n, 0, last), i = min(last - 1, Math.floor(k)); return lerp(links[i].r, links[i + 1].r, k - i); };
    // locks of hair that stand out along the edge and point to the tip
    const locks = (path: Path2D, from: number, to: number) => { for (const w of [1, -1]) LOCKS.forEach((u0, n) => { const i = (u0 + (w < 0 ? 0.045 : 0)) * last; if (i < from || i >= to) return; const a = mids[max(0, Math.floor(i) - 3)], b = mids[Math.floor(i)], e = mids[min(last, Math.floor(i) + 4)], bent = ((b[0] - a[0]) * (e[1] - b[1]) - (b[1] - a[1]) * (e[0] - b[0])) * w; if (bent > 650) return; const len = (12 + 8 * tri(n * 0.37 + w * 0.2)) * bush, L = last * 0.115, r = (k: number) => thick(i + k * L), tip = on(i + 0.98 * L, w, r(1) + len); if (mids.some((p, k) => abs(k - i) > 8 && hypot(p[0] - tip[0], p[1] - tip[1]) < links[k].r + 1)) return; poly(path, [on(i, w, r(0) * 0.96), on(i + 0.3 * L, w, r(0.3) + len * 0.24), on(i + 0.62 * L, w, r(0.62) + len * 0.56), tip, on(i + 0.86 * L, w, r(0.86) + len * 0.34), on(i + 0.76 * L, w, r(0.76) * 0.98), on(i + 0.7 * L, w, r(0.7) * 0.7)]); }); return path; };
    // bands made of long pointed strands: v goes across, from the outer side of the curl (-1) to the inner (1)
    const put = (u: number, v: number): P => { const k = clamp(u, 0, 1) * last, i = min(last, Math.round(k)), q = links[i], x = clamp(v, -1, 1), g = q.m.X[2] >= 0 ? 1 : -1; const c0 = on(k, 1, 0), h = g * Math.sqrt(1 - x * x); return [c0[0] + q.r * (x * q.m.Z[0] + h * q.m.X[0]), c0[1] - q.r * (x * q.m.Z[1] + h * q.m.X[1])]; };
    const strands = (v: number, w: number, n: number, seed: number, long = 0.36) => { const path = new Path2D(); for (let k = 0; k < n; k++) { const tight = wrapped > 0.4 && v > 0.2, u0 = (0.03 + (k / n) * (0.97 - long * 0.7) + 0.03 * tri(seed + k * 0.61)) * (tight ? 0.52 : 1) + (tight ? 0.44 : 0), l = long * (0.8 + 0.35 * tri(seed * 1.7 + k * 0.43)), c0 = v + 0.17 * (tri(seed * 2.3 + k * 0.77) - 0.5), a: P[] = [], b: P[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12, wd = w * smooth(min(1, t * 2.6)) * smooth(min(1, (1 - t) * 1.7)), u = u0 + l * t; const x = c0 + 0.05 - (v < 0.1 ? 0.13 : -0.08) * t; a.push(put(u, x - wd)); b.push(put(u, x + wd)); } poly(path, [...a, ...b.reverse()]); } return path; };
    const all: Layer[] = [[strands(-0.24, 0.23, 7, 0.3, 0.36), 'rgb(143,109,82)', 'rgb(116,84,62)'], [strands(0.6, 0.14, 7, 0.9, 0.24), 'rgb(198,166,129)', 'rgb(163,130,98)'], [strands(-0.9, 0.08, 6, 0.1, 0.2), 'rgb(198,166,129)', 'rgb(163,130,98)'], [strands(-0.6, 0.085, 9, 0.7, 0.22), CREAM, CREAM2], [strands(0.24, 0.12, 9, 0.5, 0.24), CREAM, CREAM2],
      [strands(-0.32, 0.05, 9, 0.35, 0.2), DARK2, 'rgb(104,75,55)'], [strands(0.02, 0.04, 9, 0.62, 0.16), DARK, DARK2], [strands(-0.42, 0.03, 8, 0.15, 0.13), 'rgb(226,203,170)', CREAM2], [strands(0.44, 0.04, 8, 0.45, 0.15), DARK, DARK2], [strands(0.78, 0.035, 7, 0.25, 0.14), DARK, DARK2]];
    const first = locks(shell(new Path2D(), s, 0, cut + 1), 0, cut - 3), second = locks(shell(new Path2D(), s, cut - 2, last), cut - 1, last); // the curled end lies over the rest
    edge(c, first); solid(c, first, FUR, FUR2, all, 9, 8); edge(c, second, [], LW, hull(s.rows.slice(max(0, cut - 7), cut + 1).flatMap(r => r.map(flat)))); solid(c, second, FUR, FUR2, all, 9, 8, locks(shell(new Path2D(), s, max(0, cut - 12), last), cut - 1, last));
  };
  const tailMid = links[Math.round(last * 0.4)].p, tailBehind = wrapped > 0.35 ? false : clasp > 0.4 || away > 0.45 || onBack > 0.3 || (o.roll > 0.3 && o.hp > 3.4) || root[2] < mid[2] + 6 && tailMid[2] < mid[2] + 60;

  // ------------------------------------------------ legs
  const legs = (['bl', 'br'] as const).map((f, i) => {
    const s = i ? -1 : 1, joint = at(bodyM, spine(0.22), [s * 72, 0, lerp(2, 8, quad)]), splay = s * lerp(lerp(0.6, 0.22, smooth(abs(sin(yaw0)) * 1.5)), 0.18, quad) * (1 - 0.35 * sit);
    const ground = footAt(plus(plus([0, 17 + o[f + 'y'] * U, 0], way.X, s * lerp(56, 64, quad) + s * o[f + 'x'] * U), way.Z, -66 - 30 * at(bodyM, [0, 0, 0], [s, 0, 0])[2] * (1 - 0.5 * quad) + o[f + 'z'] * U), yaw0 + splay, o[f + 'p']);
    const sat = footAt(plus(plus([0, 24 + o[f + 'y'] * U, 0], way.X, s * (92 + o[f + 'x'] * U)), way.Z, 118 + o[f + 'z'] * U), yaw0 + s * 0.5, 1.15 + o[f + 'p']);
    const blend = (A: Foot, B: Foot, u: number): Foot => { if (u <= 0) return A; if (u >= 1) return B; const g = (a: V3, b: V3) => mixV(a, b, u); return { heel: g(A.heel, B.heel), ankle: g(A.ankle, B.ankle), mid: g(A.mid, B.mid), ball: g(A.ball, B.ball), toes: A.toes.map((p, k) => g(p, B.toes[k])), m: u > 0.5 ? B.m : A.m }; };
    let foot = blend(ground, sat, sit); if (o.roll > 0.01) { const q = (x: number, y: number, z: number) => at(bodyM, joint, [s * x, y, z]), y = o[f + 'y'] * U, z = o[f + 'z'] * U, p = o[f + 'p'], h: V3 = [22, -62 + y, 92 + z], d = unit([0.22, 0.75 + p, 0.62]), m = (r: number, w = 0): V3 => q(h[0] + d[0] * r + w, h[1] + d[1] * r, h[2] + d[2] * r), Z = at(bodyM, [0, 0, 0], [s * d[0], d[1], d[2]]), Y = at(bodyM, [0, 0, 0], unit([0, d[2], -d[1]])); foot = blend(foot, { heel: m(0), ankle: q(h[0], h[1] + 8, h[2] - 14), mid: m(62), ball: m(108), toes: [m(124, -27), m(139, -9), m(138, 10), m(122, 27)], m: { X: bodyM.X, Y, Z } }, clamp(o.roll, 0, 1)); }
    const reach = plus(foot.ankle, joint, -1), l = hypot(...reach), far = lerp(178, 196, quad); if (l > far) { const d = plus([0, 0, 0], unit(reach), far - l), mv = (p: V3) => plus(p, d); foot = { ...foot, heel: mv(foot.heel), ankle: mv(foot.ankle), mid: mv(foot.mid), ball: mv(foot.ball), toes: foot.toes.map(mv) }; }
    const knee = hockOf(joint, foot.ankle, unit(plus(plus(way.Z, way.X, s * 0.45), [0, 1, 0], 0.35)), lerp(62, 74, quad), lerp(84, 94, quad)), far_ = at(bodyM, [0, 0, 0], [s, 0, 0])[2]; return { joint, knee, foot, s, near: far_ };
  });
  const drawLeg = (l: (typeof legs)[number]) => {
    const { joint, knee, foot } = l, J = flat(joint), Kn = low(knee), A = low(plus(foot.ankle, bodyM.X, l.s * 22 * (1 - sit))), H = low(foot.heel), M = low(foot.mid), B = low(foot.ball), back = flat(plus(plus(joint, bodyM.Z, -34), bodyM.X, l.s * 30 * (1 - abs(bodyM.X[2])))); void J;
    const ft = new Path2D(); limb(ft, [[H, 17], [M, 20], [B, 21]]); if (!(foot.ball[2] > joint[2] + 60)) limb(ft, [[A, 21], [M, 19]]); for (const p of foot.toes) limb(ft, [[B, 13], [low(p), 12.5]]); const shank = limb(new Path2D(), [[Kn, 36], [A, 21]]), haunch = (p: V3, r: number): P[] => { const q = flat(plus(p, bodyM.X, l.s * 36)), rx = hypot(r * bodyM.X[2], r * 0.6 * bodyM.X[0]); return disc([0, 0], 1).map(([x, y]) => [q[0] + x * rx, q[1] + y * r]); }, thigh = new Path2D(); poly(thigh, hull([...haunch(joint, 88), ...haunch(knee, 52)]));
    const sole = foot.m.Y[2] < -0.12 ? foot.m.Y[2] * -1 : 0;
    const ahead = foot.ball[2] > joint[2] + 60, side = abs(bodyM.X[2]), topP = flat(plus(plus(joint, bodyM.Y, 74), bodyM.X, l.s * -8)), hind = () => { edge(c, thigh, l.near > -0.35 ? [[back, 92 * smooth((l.near - 0.3) / 0.4)], [topP, 48 * (1 - side)]] : []); solid(c, thigh, FUR, FUR2, [], 0, 9); };
    edge(c, shank); solid(c, shank, FUR, FUR2, [], 7, 5); if (ahead) hind(); edge(c, ft, ahead ? [[H, 26]] : []); solid(c, ft, FUR, FUR2, [], 3, 7); if (!ahead) { c.save(); const k = new Path2D(); limb(k, [[mixV2(A, M, 0.1), 18], [M, 17]]); c.fillStyle = FUR; c.fill(k); c.restore(); }
    if (sole > 0) { const p = new Path2D(); limb(p, [[mixV2(H, M, 0.25), 9], [M, 12], [mixV2(M, B, 0.8), 13]]); c.save(); c.globalAlpha *= smooth(sole * 3); c.fillStyle = 'rgb(214,160,134)'; c.fill(p); for (const q of foot.toes) { const e = low(q); c.beginPath(); c.arc(e[0], e[1], 7, 0, 7); c.fill(); } c.restore(); }
    for (let i = 0; i < 3; i++) { const a = low(foot.toes[i]), b = low(foot.toes[i + 1]), m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: P = [m[0] - B[0] + (B[0] - M[0]) * 0.8, m[1] - B[1] + max(4, (B[1] - M[1]) * 0.8)], n = hypot(d[0], d[1]) || 1; if (hypot(a[0] - b[0], a[1] - b[1]) > 7) ink(c, [[m[0] - (d[0] / n) * 13, m[1] - (d[1] / n) * 13], [m[0] + (d[0] / n) * 9, m[1] + (d[1] / n) * 9]], 3.8, 0.4, 0.1); }
    if (!ahead) hind();
  };

  // ------------------------------------------------ arms
  const arms = (['fl', 'fr'] as const).map((f, i) => {
    const s = i ? -1 : 1, sh = at(chestM, spine(0.84), [s * lerp(80, 66, quad), 0, lerp(-4, 26, quad)]), rest = at(turned(yaw, o.hp * lerp(0.8, 1, clamp(o.roll, 0, 1)), o.hr), spine(0.6), [s * (58 + o[f + 'x'] * U), -28 + o[f + 'y'] * U, 118 + o[f + 'z'] * U + 20 * max(0, -at(chestM, [0, 0, 0], [s, 0, 0])[2])]), paw: V3 = plus(plus([0, 22 + o[f + 'y'] * U, 0], way.X, s * (56 + o[f + 'x'] * U)), way.Z, 226 + o[f + 'z'] * U), lim = lerp(196, 232, quad);
    let hnd = mixV(rest, paw, quad); if (quad > 0.02 && quad < 0.98) hnd = plus(hnd, way.Z, 40 * sin(PI * quad)); const d = plus(hnd, sh, -1), l = hypot(...d); if (l > lim) hnd = plus(sh, unit(d), lim);
    const elbow = hockOf(sh, hnd, unit(plus(plus(plus([0, -0.75, 0], way.X, s * lerp(0.95, 0.25, quad)), way.Z, lerp(-0.35, -1, quad)), [0, 0, 0])), lerp(98, 116, quad), lerp(100, 118, quad)), dir3 = unit(plus(hnd, elbow, -1)), ground = quad, bent = o[f + 'p'], open = o[i ? 'palmR' : 'palmL'], dn = unit(plus(plus(dir3, [0, 1, 0], bent - 0.75 * (1 - clamp(open, 0, 1)) * (1 - ground)), way.Z, 1.6 * ground)), dir: P = ground > 0.5 ? [dn[0], -max(dn[1], -0.15) + dn[2] * TILT] : [dn[0], -dn[1]];
    return { sh, elbow, hnd, dir, open, s, near: at(chestM, [0, 0, 0], [s, 0, 0])[2], over: hnd[1] > neck[1] + (o.nut > 0.02 ? -40 : 6) && hnd[2] > neck[2] + (o.nut > 0.02 ? -70 : 30), ahead: (hnd[2] + elbow[2]) / 2 - mid[2] };
  });
  const armShape = (a: (typeof arms)[number]) => { const W = quad > 0.5 ? low(a.hnd) : flat(a.hnd), E_ = flat(a.elbow), S_ = flat(a.sh), n = 8, l = limb(new Path2D(), Array.from({ length: n + 1 }, (_, i): [P, number] => { const t = i / n, a = mixV2(S_, E_, min(1, t * 2)), b = mixV2(E_, W, max(0, t * 2 - 1)), q = mixV2(mixV2(S_, E_, t), mixV2(E_, W, t), t), k = t < 0.5 ? a : b; return [mixV2(k, q, 0.42), t < 0.5 ? lerp(42, 31, t * 2) : lerp(31, 17, t * 2 - 1)]; })); return { W, E: E_, S: S_, l }; };
  const drawHand = (a: (typeof arms)[number], W: P, arm?: Path2D, c_ = c) => {
    const cr = a.dir[0] * (neckP[1] - 20 - W[1]) - a.dir[1] * (neckP[0] - W[0]), inner = quad > 0.5 ? (a.s * way.X[0] >= 0 ? -1 : 1) : cr >= 0 ? 1 : -1, h = hand(W, a.dir, inner, a.open, 1 + 0.32 * clamp(-a.open, 0, 1)), all = [h.palm, ...h.fingers]; for (const p of all) edge(c_, p); if (arm) solid(c_, arm, FUR, FUR2, [], 6, 7); for (const p of all) solid(c_, p, FUR, FUR2, [], 2, 3); c_.fillStyle = FUR; c_.fill(h.palm); for (const l of h.lines) ink(c_, l, 3.4, 0.35, 0.2);
  };
  const neckP = flat(neck), drawArm = (a: (typeof arms)[number]) => { const { W, S, l } = armShape(a); const ch = flat(spine(0.84)), inw: P = [S[0] + (ch[0] - S[0]) * 0.42, S[1] + (ch[1] - S[1]) * 0.42 - 8]; edge(c, l, a.near > -0.5 ? [[inw, 52]] : []); drawHand(a, W, l); };

  // ------------------------------------------------ the body with its stripes
  const drawBody = () => {
    const s = skin(rings, 54), path = shell(new Path2D(), s), us = finerTrunk.map(r => r[0]), stripe = (lo: number, hi: number) => patch(s, (i, az) => { const u = us[i], b = 180 - abs(az), g = lerp(0.5, 1, smooth((u - 0.06) / 0.34)) * lerp(1, 0.86, smooth((u - 0.7) / 0.3)), x = b / g + 1.6 * (tri(u * 9 + lo) - 0.5); return u < 0.1 ? -1 : min(x - lo, hi - x); });
    const tummy = patch(s, (i, az) => { const u = us[i]; return lerp(lerp(40, 56, smooth((u + 0.02) / 0.3)), 47, smooth((u - 0.4) / 0.5)) - abs(az) + 3.4 * (tri(u * 7) - 0.5) - (u < -0.01 ? 60 : 0); });
    edge(c, path); solid(c, path, FUR, FUR2, [[tummy, CREAM, CREAM2], [stripe(-10, 15), DARK, DARK2], [stripe(15, 29), CREAM, CREAM2], [stripe(29, 47), DARK, DARK2], [stripe(47, 62), CREAM, CREAM2]], 10, 7); // a few hairs on the chest
    for (const [u, az, l] of [[0.8, 5, 0.07], [0.77, -7, 0.06], [0.72, 2, 0.05]]) { const on = (v: number, a: number) => { const r = TRUNK.findIndex(q => q[0] > v), A = TRUNK[r - 1], B = TRUNK[r], k = (v - A[0]) / (B[0] - A[0]); return at(frame(v), spine(v), [lerp(A[1], B[1], k) * fat * sin(a * DEG), 0, lerp(A[2], B[2], k) * fat * cos(a * DEG)]); }; if (at(frame(u), [0, 0, 0], [sin(az * DEG), 0, cos(az * DEG)])[2] > 0.3) ink(c, [flat(on(u, az)), flat(on(u - l * 0.5, az * 0.8)), flat(on(u - l, az * 0.3))], 3, 0.4, 0.5, 'rgb(205,176,140)'); }
  };

  // ------------------------------------------------ the scarf
  const seenFrom = abs(atan2(sin(yaw), cos(yaw))), knotAz = lerp(180 - 78 * trail * lerp(1, 0.62, smooth(seenFrom / 1.57)) * (1 - 0.8 * smooth((seenFrom - 1.57) / 1.3)), trail > 0 ? 0 : 360, behind(yaw)), scarfM = turned(yaw + o.cw * 0.8 + o.curl * 0.7, lerp(a1 - 0.14, a1 - 0.45, quad), o.hr + o.headR * 0.2), ringAt = (az: number, y: number, r = 1): V3 => at(scarfM, plus(neck, scarfM.Y, 33), [101 * r * sin(az * DEG), y, 4 + 95 * r * cos(az * DEG)]);
  const drawScarf = () => {
    const knot = (((yaw / DEG + knotAz) % 360) + 360) % 360; void knot; const az = Array.from({ length: 73 }, (_, i) => i * 5 - 180), see = (a: number) => at(scarfM, [0, 0, 0], [sin(a * DEG), 0, cos(a * DEG)])[2] > -0.08, top = (a: number) => lerp(12, 20, (1 + cos(a * DEG)) / 2), bottom = (a: number) => -19 - 54 * hang(a) - 16 * smooth((abs(a) - 90) / 40), seen = az.filter(see); if (!seen.length) return; let k0 = 0; for (let i = 1; i < seen.length; i++) if (seen[i] - seen[i - 1] > 5.1) k0 = i; const flank = abs(scarfM.X[2]), hang = (a: number) => (abs(a) > 90 ? 0 : lerp(1 - abs(sin(a * DEG)) ** 1.25, 1 - abs(a) / 90, flank)), run = [...seen.slice(k0), ...seen.slice(0, k0)].filter((v, i, l) => i === 0 || v !== -180 || l[i - 1] !== 180);
    const U_ = run.map(a => flat(ringAt(a, top(a)))), Lo = run.map(a => { return flat(ringAt(a, bottom(a), 1 + 0.15 * hang(a))); }), path = new Path2D(); poly(path, [...U_, ...Lo.reverse()]); edge(c, path); solid(c, path, GREEN, GREEN2, [], 4, 8);
    c.save(); c.clip(path); const fold = (from: number, to: number, y0: number, y1: number, r: number) => { const p: P[] = []; for (let i = 0; i <= 6; i++) { const a = lerp(from, to, i / 6); if (see(a)) p.push(flat(ringAt(a, lerp(y0, y1, i / 6), 1 + 0.1 * r))); } if (p.length > 2) ink(c, p, 3.4, 0.4, 0.4); }; fold(knotAz > 180 ? -100 : 100, knotAz > 180 ? -30 : 30, -8, -34, 0.6); fold(knotAz > 180 ? 88 : -88, knotAz > 180 ? 44 : -44, -8, -30, 0.6); fold(120, 240, -10, -10, 0); c.restore();
  };
  const drawKnot = () => {
    const p3 = ringAt(knotAz, -8, 1.08), p = mixV2(flat(p3), [flat(head)[0] + trail * 128, flat(head)[1] - 62], wrapped), out = unit(plus(p3, plus(neck, scarfM.Y, 25), -1)), sw = o.flop, dn = out[0] >= 0 ? 1 : -1, flatOut = smooth((abs(out[0]) - 0.2) / 0.5) * (out[2] > 0.75 ? 0.4 : 1); // beside the neck the ends point away, at the back they hang down
    for (const [d, hang, l, w, bend] of [[0.5, PI / 2 + 0.7, 104, 0.4, -0.12], [-0.33, PI / 2 - 0.75, 106, 0.4, 0.1]]) { const e = lerp(hang, d, flatOut) - 0.85 * sw * (d > 0 ? 1.1 : 0.8) + 0.5 * o.flopS + 0.03 * sin(t * 2.1 + d * 4) + o.hp * 0.25 * flatOut, a = lerp(dn > 0 ? e : PI - e, -PI / 2 + (d > 0 ? 0.55 : -0.3), wrapped), q = leaf([p[0] + cos(a) * 6, p[1] + sin(a) * 6], [p[0] + cos(a) * l, p[1] + sin(a) * l], w, bend * dn), path = smoothLine(q); edge(c, path); solid(c, path, d > 0 ? GREEN3 : GREEN, GREEN2, [], 3, 6); ink(c, [[p[0] + cos(a) * 14, p[1] + sin(a) * 14], [p[0] + cos(a - dn * 0.06) * 42, p[1] + sin(a - dn * 0.06) * 42], [p[0] + cos(a) * 66, p[1] + sin(a) * 66]], 3.2, 0.2, 0.5); }
    const k = new Path2D(); poly(k, disc(p, 1).map(q => { const x = (q[0] - p[0]) * 14, y = (q[1] - p[1]) * 19, r = 0.2 * dn; return [p[0] + x * cos(r) - y * sin(r), p[1] + x * sin(r) + y * cos(r)] as P; })); edge(c, k); solid(c, k, GREEN, GREEN2, [], 3, 4);
  };
  const knotFront = wrapped > 0.5 || ringAt(knotAz, -8)[2] > neck[2] - 34;

  // ------------------------------------------------ the head
  const drawHead = () => {
    const puff = 1 + 0.17 * clamp(o.puff, 0, 1), hr = HEAD.map(([y, w, f, b]): Ring => { const k = lerp(1, puff, smooth(1 - abs(y + 52) / 66)); return { o: at(headM, head, [0, y, 0]), m: headM, w: w * k, f: f * lerp(1, k, 0.35), b }; }), s = skin(hr, 54), ys = HEAD.map(r => r[0]), front = headM.Z[2] > -0.2, f = headM.Z, face0 = atan2(f[0], f[2]);
    const mz = Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (PI * i) / 10, r = max(0.04, cos(a)); return { o: at(headM, head, [0, -45 - 41 * sin(a), 104]), m: headM, w: 55 * r, f: 58 * r, b: 58 * r } as Ring; }), ms = skin(mz, 30), my = mz.map((_, i) => -45 - 41 * sin(-PI / 2 + (PI * i) / 10));
    const path = shell(new Path2D(), s, 0, s.rows.length - 1, 2), P3 = (az: number, y: number, r = 1): V3 => { const q = slice(HEAD, y); return at(headM, head, [q[1] * sin(az * DEG) * r * (abs(y + 52) < 60 ? lerp(1, puff, 1 - abs(y + 52) / 66) : 1), y, (q[2] - q[3]) / 2 + ((q[2] + q[3]) / 2) * cos(az * DEG) * r]); };
    shell(path, ms); for (const sd of [1, -1]) for (const [az, y, h] of [[96, 2, 17], [92, -36, 14], [104, -34, 15], [88, -66, 12], [150, 20, 12], [158, -30, 13]]) { const see = at(headM, [0, 0, 0], [sin(az * sd * DEG), 0, cos(az * sd * DEG)])[2]; lock(path, P3(az * sd, y + 10), P3(az * sd, y - 14, 0.96), P3((az + 5) * sd, y - 27, 1 + h / 165), see); }
    // ears that look away from us stand behind the head
    const ears = [1, -1].map(sd => { const wig = (sd > 0 ? o.earL : o.earR) * 0.35, kk = smooth((abs(face0) - 0.2) / 1.2) * (front ? 1 : 0), far = sd * f[0] > 0, b = at(headM, head, [sd * 101, 100, -54 + (far ? 78 : -14) * kk]), raw = ((((44 + 14 * o.earP) * sd + face0 / DEG) % 360) + 540) % 360 - 180, x0 = (abs(raw) - 90) / 90, az = (far && x0 < 0 ? raw : sign(raw) * (90 + 90 * sign(x0) * abs(x0) ** 0.45)) - face0 / DEG; return { sd, az, b, wig, behind: front ? sd * f[0] > 0.3 : cos((raw) * DEG) > 0.2 && sd * f[0] > 0, see: cos((az + face0 / DEG) * DEG) }; }), drawEar = (e: (typeof ears)[number]) => {
      const ex0 = at(headM, [0, 0, 0], [cos(e.az * DEG), 0, -sin(e.az * DEG)]), up = at(headM, [0, 0, 0], unit([sin(e.az * DEG) * 0.1 + e.sd * 0.12, 1, -0.16 - 0.5 * o.earP])), ul = hypot(up[0], up[1]) || 1, flatW = (ex0[0] * up[1] - ex0[1] * up[0]) / ul, more = abs(flatW) < 0.5 ? (flatW < 0 ? -0.5 : 0.5) - flatW : 0, ex = [ex0[0] + (more * up[1]) / ul, ex0[1] - (more * up[0]) / ul], q = (a: number, b: number): P => { const x = (a * cos(e.wig) - b * sin(e.wig)) * e.sd, y = a * sin(e.wig) + b * cos(e.wig); return [e.b[0] + ex[0] * x + up[0] * y, -(e.b[1] + ex[1] * x + up[1] * y)]; };
      const thin = clamp(1 - abs(e.see) * 1.6, 0, 1), outl = ([[34, -36], [46, -6], [50, 28], [41, 58], [22, 78], [0, 83], [-22, 74], [-40, 46], [-56, 6]] as [number, number][]).map(([a, b]) => q(a * (1 + thin * 0.5), b)), shape = [...outl, q(-34, -34), q(6, -46)], pth = smoothLine(shape); c.fillStyle = FUR; c.fill(pth);
      if (e.see > 0.04) { const inn = smoothLine([q(36, -28), q(43, 0), q(43, 30), q(33, 55), q(16, 66), q(0, 58), q(-9, 34), q(-8, 6), q(4, -14)]); c.save(); c.clip(pth); c.fillStyle = EAR; c.fill(inn); c.save(); c.clip(inn); area(c, [q(-14, 60), q(10, 66), q(6, 20), q(2, -20), q(-16, -10)], 'rgb(150,100,78)'); c.restore(); ink(c, [q(33, 57), q(16, 67), q(0, 58), q(-9, 34), q(-8, 4)], 3.8, 0.5, 0.2); ink(c, [q(-8, 4), q(-16, -8), sharp(q(1, 0)), sharp(q(-4, -20)), sharp(q(11, -10)), sharp(q(8, -28)), sharp(q(20, -18))], 3.8, 0.2, 0.4); c.restore(); }
      ink(c, outl, LW, 0.1, 0.2); };
    for (const e of ears) if (e.behind) drawEar(e);
    const whisk = (sd: number) => { for (const [a, b, y0, y1] of [[44, 214, -46, -20], [46, 222, -53, -60], [43, 200, -60, -96]]) { const p = flat(at(headM, head, [sd * a, y0, 122])), q = flat(at(headM, head, [sd * b, y1 + 4 * sin(t * 7 + y0) * o.wag, 2])), m = flat(at(headM, head, [sd * lerp(a, b, 0.5), lerp(y0, y1, 0.5) + 11, 84])); ink(c, [p, m, q], 3, 0, 0.8); } };
    const wz = (sd: number) => at(headM, [0, 0, 0], [sd * 0.62, 0, 0.78])[2]; for (const sd of [1, -1]) if (wz(sd) < 0) whisk(sd);
    // colours on the skin
    const top = (a: number) => { const p: [number, number][] = [[0, -30], [11, -26], [20, -8], [34, -10], [62, -6], [95, 3], [112, -3], [121, -20], [128, -48], [133, -78], [136, -112], [140, -170], [181, -400]]; let i = 0; while (i < p.length - 2 && a > p[i + 1][0]) i++; return lerp(p[i][1], p[i + 1][1], clamp((a - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1)); };
    const creamF = (y: number, az: number) => top(abs(az) + (abs(az) > 100 ? 11 * (tri(y * 0.034) - 0.5) : 0)) - y, cream = patch(s, (i, az) => creamF(ys[i], az)), mark = patch(s, (i, az) => { const y = ys[i], q = HEAD[i], x = abs(q[1] * sin(az * DEG)), bk = abs(az) > 90 && !(front && y < -96); return bk ? lerp(33, 58, smooth((y + 110) / 230)) - x + 3 * (tri(y * 0.05) - 0.5) : -1; }), chin = patch(s, (_, az) => (front && abs(az) < 128 + 48 * smooth(headM.Z[1] * 4) ? 1 : -1), ys.findIndex(y => y < -104), s.rows.length - 1, -2), crown = patch(s, (i, az) => { const y = ys[i], q = HEAD[i], x = abs(q[1] * sin(az * DEG)); return abs(az) > 90 ? -1 : min(64 - x + 6 * tri(y * 0.06), y - 92 - 22 * tri(az * 0.035)); });
    const mCream = patch(ms, (i, az) => { const y = my[i], a = abs(az); return max(-10 - 34 * smooth(1 - a / 62) - y, a - 118); });
    edge(c, path); solid(c, path, FUR, FUR2, [[cream, CREAM, CREAM2], [chin, CREAM, CREAM2], [mark, DARK, DARK2], [crown, 'rgb(164,130,98)', DARK2]], 9, 11);
    if (front) { c.save(); const m = shell(new Path2D(), ms); c.clip(path); c.fillStyle = CREAM; c.clip(m); c.fill(m); c.fillStyle = FUR; c.fill(patch(ms, (i, az) => (abs(az) > 118 ? -1 : my[i] + 10 + 30 * smooth(1 - abs(az) / 58)))); void mCream; c.restore(); }
    // the hairs on the forehead and the edge of the cheek
    if (front) for (const [x, y, u, v] of [[-34, 106, -25, 76], [-16, 118, -12, 70], [3, 118, 3, 66], [18, 112, 14, 72], [38, 108, 26, 74]]) { const q = slice(HEAD, y), r = slice(HEAD, v), z = (sl: Slice, a: number) => (sl[2] - sl[3]) / 2 + ((sl[2] + sl[3]) / 2) * Math.sqrt(max(0, 1 - (a / sl[1]) ** 2)); if (at(headM, [0, 0, 0], [x / 140, 0.5, 0.8])[2] > 0.25) ink(c, [flat(at(headM, head, [x, y, z(q, x)])), flat(at(headM, head, [u, v, z(r, u)]))], 2.6, 0.5, 0.5, 'rgba(240,214,176,.75)'); }
    // the tuft
    for (const [a, b, w, bd] of [[[-22, 136, 14], [-38, 178, 36], 0.52, 0.2], [[-24, 128, 34], [-50, 158, 50], 0.4, 0.2], [[4, 138, 0], [0, 186, 14], 0.42, -0.25]] as [V3, V3, number, number][]) { const sway = o.flop * 10, p = flat(at(headM, head, a)), q = flat(at(headM, head, [b[0] + 18 * o.flopS, b[1] - sway, b[2]])); if (hypot(q[0] - p[0], q[1] - p[1]) < 19) continue; const g = leaf(p, q, w, bd), pth = smoothLine(g); c.fillStyle = FUR; c.fill(pth); ink(c, g.slice(1, 8), LW * 0.9, 0.15, 0.15); }
    for (const e of ears) if (!e.behind) drawEar(e);
    if (f[2] > -0.45) {
      const k = smooth((abs(face0) - 0.3) / 1.2);
      for (const sd of [1, -1]) { const near = sd * f[0] < 0, az = (38 + (near ? 38 : -13) * k) * DEG * sd, q = slice(HEAD, 17), pz = az * (1 - 0.05 * k), spot = at(headM, head, [q[1] * sin(pz) * 0.99, 17, (q[2] - q[3]) / 2 + ((q[2] + q[3]) / 2) * cos(pz) * 0.99]); c.save(); c.clip(path); onSkin(c, headM, spot, az, 0, () => eye(c, o, sd, near ? k : 0), 0.06); c.restore(); }
      if (o.blush > 0.03) for (const sd of [1, -1]) { const z = 52 * DEG * sd, b = slice(HEAD, -52); onSkin(c, headM, at(headM, head, [b[1] * sin(z), -52, b[2] * cos(z)]), z, -0.2, () => { const g = c.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, 'rgba(240,140,110,.5)'); g.addColorStop(1, 'rgba(240,140,110,0)'); c.globalAlpha *= clamp(o.blush, 0, 1); c.fillStyle = g; c.fillRect(-36, -36, 72, 72); }); }
      if (o.tear > 0.05) for (const sd of [1, -1]) { const z = 46 * DEG * sd, b = slice(HEAD, -50), d = (t * 0.7 + (sd > 0 ? 0.4 : 0)) % 1; onSkin(c, headM, at(headM, head, [b[1] * sin(z), -30 - 70 * d, b[2] * cos(z)]), z, -0.2, () => { c.globalAlpha *= clamp(o.tear, 0, 1) * (1 - d * 0.6); area(c, [[0, -21, 1], [12, 4], [0, 16], [-12, 4]], 'rgb(150,206,244)'); }); }
      face(c, o, headM, head, path, front);
      const n = at(headM, head, [0, -40 + 2.5 * o.wag * sin(t * 26), 158]); if (f[2] > -0.35) { const ns = new Path2D(), nx = max(0.62, abs(headM.X[0])) * 24; const e: P[] = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, y = sin(a); return [n[0] + cos(a) * nx * (y > 0 ? 1 - 0.3 * y : 1), -n[1] + y * (y > 0 ? 17 : 15)] as P; }); poly(ns, e); edge(c, ns, [], LW * 0.8); solid(c, ns, NOSE, 'rgb(128,80,62)', [], 2, 5); c.beginPath(); c.ellipse(n[0] - 5, -n[1] - 7, 9, 4, -0.1, 0, 7); c.fillStyle = 'rgb(206,158,132)'; c.fill(); const spot = hueOf(o.dab); if (spot) dab(c, n[0] + 1, -n[1] - 4, 8.5, spot); }
    }
    for (const sd of [1, -1]) if (wz(sd) >= 0) whisk(sd);
  };

  // ------------------------------------------------ all together, from the back of the picture to the front
  if (o.heap > 0.01) { const x = toy * 262, h = clamp(o.heap, 0, 1); c.save(); c.translate(x, drop + 34); c.scale(h * 1.25, h * 1.35); const m = smoothLine([[-92, 6], [-66, -22], [-30, -34], [4, -50], [38, -36], [70, -20], [94, 6], [40, 16], [-40, 16]]); edge(c, m); solid(c, m, 'rgb(150,104,68)', 'rgb(116,78,50)', [], 6, 9); for (const [a, b, r] of [[-48, -8, 6], [-8, -24, 7], [34, -10, 6], [60, 0, 4], [-20, 2, 5]]) { c.beginPath(); c.ellipse(a, b, r * 1.3, r, 0, 0, 7); c.fillStyle = 'rgb(182,136,96)'; c.fill(); } c.restore(); }
  const marked: Marked = { head: flat(head), up: flat(at(headM, head, [0, 176, 0])), side: trail, tail: links.map(q => [flat(q.p), q.r] as [P, number]), hand: arms.map(a => armShape(a)).sort((a, b) => (a.W[0] - b.W[0]) * trail)[0].W, hip: flat(hip), drop }; marks(c, o, t, marked, true);
  const headFirst = head[2] < neck[2] - 70 && head[1] < neck[1] + 60, scarfOver = headM.Z[2] < -0.25, under = scarfOver && quad > 0.5, scarfFirst = () => { if (under) { drawScarf(); drawKnot(); } };
  if (o.potTail > 0.5) { tail(); c.restore(); return; } // hidden in the clay pot: only the tail looks out
  if (tailBehind) tail(); if (headFirst) { scarfFirst(); drawHead(); }
  if (!knotFront) drawKnot();
  if (!boxed) for (const l of legs) if (l.near <= -0.35) drawLeg(l);
  for (const a of arms) if (!a.over && (a.near <= -0.5 || a.ahead < -26)) drawArm(a);
  drawBody(); if (!boxed) for (const l of legs) if (l.near > -0.35) drawLeg(l);
  const later = arms.filter(a => !(a.near <= -0.5 || a.ahead < -26)), nutAt = (): [P, number] => { const a = armShape(arms[0]).W, b = armShape(arms[1]).W; return [[(a[0] + b[0]) / 2 + (arms[0].dir[0] + arms[1].dir[0]) * 9, (a[1] + b[1]) / 2 - 24], 0.12 * toy]; }, holding = o.nut > 0.02;
  const front = (list: typeof later) => { if (!list.length && !holding) return; if (holding) { const [p, r] = nutAt(); for (const a of list) drawArm(a); (o.food > 3.5 ? wetLeaf : o.food > 2.5 ? bigBean : o.food > 1.5 ? rice : o.food > 0.5 ? mangoBit : acorn)(c, p, r + o.taut * 0.1 * sin(t * 30), 1.35 * clamp(o.nut, 0, 1)); for (const a of [...arms].sort((x, y) => x.hnd[2] - y.hnd[2])) if (a.hnd[2] > mid[2]) drawHand(a, armShape(a).W); } else for (const a of list) drawArm(a); };
  const high = holding ? arms.some(a => a.over) : false; if (!tailBehind && wrapped <= 0.35) tail();
  front(high ? [] : later.filter(a => !a.over)); if (o.rope > 0.01) { const [a, b] = [...arms].sort((x, y) => (x.hnd[0] - y.hnd[0]) * toy * -1).map(x => armShape(x).W); c.save(); c.translate(a[0], a[1]); c.scale(-toy * 2.6, 2.6); rope(c, [0, 0], [((b[0] - a[0]) * -toy) / 2.6, (b[1] - a[1]) / 2.6], clamp(o.rope, 0, 1), o.taut); c.restore(); for (const x of later) drawHand(x, armShape(x).W); }
  if (!scarfOver) drawScarf(); if (knotFront && !scarfOver) drawKnot(); if (!headFirst) { scarfFirst(); drawHead(); } if (scarfOver && !under) { drawScarf(); if (knotFront) drawKnot(); }
  if (high) front(later); else for (const a of arms) if (a.over) drawArm(a);
  if (o.rim > 0.74) reachOut(c, 1e4, p => { p.lineJoin = p.lineCap = 'round'; const a = arms[0], { W, l } = armShape(a); edge(p, l); drawHand(a, W, l, p); });
  if (wrapped > 0.35) tail();
  if (inTheDark) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(62,28,21,${clamp(o.potDark, 0, 1)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); inTheDark = false; tail(); }
  if (boxed) c.restore(); if (o.box > 0.01) { things(() => boxFront(c, clamp(o.box, 0, 1)), 0, 2.75, 190); block(c, toy * -330, drop + 14, clamp(o.box, 0, 1)); }
  if (o.yarn > 0.01) things(() => wool(c, 0, (-o.yarnX * U) / 70, clamp(o.yarn, 0, 1)), o.yarnX * U, 2.8, 0);
  marks(c, o, t, marked, false);
  c.restore();
}
const mixV2 = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const finerTrunk: [number, number, number][] = TRUNK.slice(0, -1).flatMap((_, i) => [0, 0.34, 0.67].map(k => { const [a, b, e, d] = [TRUNK[max(0, i - 1)], TRUNK[i], TRUNK[i + 1], TRUNK[min(TRUNK.length - 1, i + 2)]]; return b.map((v, n) => (n ? 0.5 * (2 * v + (e[n] - a[n]) * k + (2 * a[n] - 5 * v + 4 * e[n] - d[n]) * k * k + (3 * v - a[n] - 3 * e[n] + d[n]) * k ** 3) : lerp(v, e[0], k))) as [number, number, number]; })).concat([TRUNK[TRUNK.length - 1]]);
