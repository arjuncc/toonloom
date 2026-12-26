// The flat cats seen from the side, for everything they do on the move. The proportions of the
// steps, the line of the back and the way the head and tail are carried were measured from film of real kittens.
// Everything looks left. Numbers are the same dots as in flat.ts.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { mixP, INK, FUR, STRIPE, WHITE, BEIGE, LIGHT, SHADE, SKIN, LINE, K as DOTS, GROUND, MIDDLE, trace, area, points, ink, inside, along, dim, type P, type Pen } from './flatpen';

type V = [number, number];
/** The side view is drawn a little larger, so that a cat keeps its size when it turns. */
const S = 1.25, K = DOTS / S;
/** How big the head is: seen from the front and from the side. */
export const ratio = () => (SKIN.chub ? { front: 0.95, side: 0.9 } : { front: 0.88, side: 0.74 }); // Minnu is as big-headed as in the drawing she comes from
const T = 440, HIP: V = [815, 458], FORE = 500, LONG = () => (SKIN.pupil === 'round' || SKIN.chub ? 60 : 130); // LONG: how much longer the back is than in the first drawing; a real kitten's body is 1.3 times as long as it is high
 // hip joint, and height of the shoulder joint
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]], turn = (p: V, a: number): V => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
/** The joint between two bones. side: which way it sticks out. */
export function joint(a: V, b: V, l1: number, l2: number, side: number): V {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - 1), u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side, n = Math.hypot(dx, dy) || 1;
  return [a[0] + (dx / n) * u + (dy / n) * h, a[1] + (dy / n) * u - (dx / n) * h];
}
/** Both edges of a limb with a changing thickness. */
export function tube(mid: V[], w: number[], each = 5): [P[], P[]] {
  const f = points(mid as P[], each), n = f.length - 1, L: P[] = [], R: P[] = [];
  f.forEach((p, i) => { const a = f[Math.max(0, i - 1)], b = f[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = (i / n) * (w.length - 1), j = Math.min(Math.floor(g), w.length - 2), r = lerp(w[j], w[j + 1], smooth(g - j)) / 2, x = (-(b[1] - a[1]) / l) * r, y = ((b[0] - a[0]) / l) * r;
    for (const [e, q] of [[L, [p[0] - x, p[1] - y]], [R, [p[0] + x, p[1] + y]]] as [P[], P][]) { const o = e[e.length - 1]; e.push(o && (q[0] - o[0]) * (b[0] - a[0]) + (q[1] - o[1]) * (b[1] - a[1]) < 0 ? [o[0], o[1]] : q); } }); // at a sharp bend the inner edge waits instead of making a loop
  return [L, R];
}
/** The whole limb as one shape made of discs along its middle, so it has no gaps or folds however far it bends. */
function flesh(c: Pen, mid: V[], w: number[], more = 0) {
  const f = points(mid as P[], 14), n = f.length - 1; f.forEach((p, i) => { const g = (i / n) * (w.length - 1), j = Math.min(Math.floor(g), w.length - 2), r = lerp(w[j], w[j + 1], smooth(g - j)) / 2 + more; c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); });
}
const ring = (c: Pen, L: P[], R: P[]) => { trace(c, L); trace(c, [...R].reverse(), false, false); c.closePath(); };
const shaded = (c: Pen) => dim(c, () => { c.fillStyle = 'rgb(238,222,216)'; c.fillRect(-3000, -3000, 9000, 9000); });

const PAW = 1.28, CHUBPAW = 1.36;
/** Where a turned paw really is: it rolls over its toes, or its heel. */
const rolled = (f: V, a: number): V => { const v: V = [a > 0 ? -120 : 62, 0], q = turn(v, -a); return [f[0] + v[0] - q[0], f[1] - Math.max(0, q[1])]; };
/** A paw from the side, standing at (x, y): y is its sole. a: 0 flat, above 0 on its toes. */
function paw(c: Pen, x: number, y: number, a: number, far: boolean) {
  const go = (p: P[]): P[] => p.map(q => { const k = SKIN.chub ? CHUBPAW : PAW, v = turn([q[0] * k, q[1] * k], -a); return [x + v[0], y + v[1], q[2]] as P; });
  [x, y] = rolled([x, y], a);
  const e = go([[42, -78], [50, -40], [46, -8], [10, 3], [-40, 4], [-82, -4], [-98, -32], [-80, -62], [-44, -80]]), shape = () => trace(c, e, true);
  c.beginPath(); shape(); c.fillStyle = WHITE; c.fill(); inside(c, shape, () => { along(c, e.slice(1, 6), 34, SHADE); if (far) shaded(c); });
  ink(c, e, LINE * 0.92); for (const q of [[[-66, -36], [-74, -12], [-64, 2]], [[-30, -34], [-38, -10], [-28, 3]]] as P[][]) ink(c, go(q), 8, 0.6);
}
interface Limb { mid: V[]; w: number[]; foot: V; a: number }
function limb(c: Pen, m: Limb, far: boolean, front: boolean, trunk?: () => void, parts: (() => void)[] = [], line = 1) {
  const [L, R] = tube(m.mid, m.w), n = L.length - 1, shape = () => flesh(c, m.mid, m.w, -LINE * 0.45);
  c.save(); for (const part of parts) { c.beginPath(); c.rect(-4000, -4000, 9000, 9000); part(); c.clip('evenodd'); } c.beginPath(); flesh(c, m.mid, m.w, LINE * 0.45); c.fillStyle = INK; c.fill(); c.restore(); // the outline, outside the trunk
  c.beginPath(); shape(); c.fillStyle = far ? SKIN.far : FUR; c.fill();
  if (!far && trunk) inside(c, trunk, () => { c.fillStyle = FUR; c.beginPath(); c.arc(m.mid[0][0], m.mid[0][1], m.w[0] / 2, 0, 7); c.fill(); });
  const at = (u: number, s: number): P => { const f = clamp(u, 0, 1) * n, i = Math.min(Math.floor(f), n - 1), k = f - i, l = [lerp(L[i][0], L[i + 1][0], k), lerp(L[i][1], L[i + 1][1], k)], r = [lerp(R[i][0], R[i + 1][0], k), lerp(R[i][1], R[i + 1][1], k)]; return [lerp(l[0], r[0], s), lerp(l[1], r[1], s)]; }, nib = (u: number, s: number): P => { const q = at(u, s); return [q[0], q[1], 1]; };
  inside(c, shape, () => {
    if (SKIN.stripes) for (const u of front ? [0.46] : []) area(c, [at(u - 0.02, 1.2), at(u + 0.015, 0.6), at(u + 0.03, 0.16), at(u + 0.075, 0.5), at(u + 0.08, 1.2)], STRIPE);
    if (SKIN.socks) { const u = SKIN.chub ? 0.62 : front ? 0.55 : 0.62, j = SKIN.chub ? 0.035 : 0.07; area(c, [at(u + 0.05, -0.4), nib(u, 0.1), nib(u + j, 0.3), nib(u - 0.03, 0.52), nib(u + j, 0.74), nib(u, 0.95), at(u + 0.05, 1.4), at(1, 4), at(1, -3)], WHITE); }
    along(c, R.slice(Math.floor(n * 0.48)), 40, SHADE);  if (far) shaded(c);
  });
  if (!far && trunk) inside(c, trunk, () => { // on the trunk only a line that fades out upwards: the front of the thigh, or both sides of the shoulder
    const cut = (p: P[], from: number, to: number) => p.slice(Math.round(n * from), Math.round(n * to) + 1);
    if (front) { ink(c, cut(L, 0.4, 0.75), LINE, 0.6); ink(c, cut(R, 0.36, 0.75), LINE, 0.6); } else if (line > 0.1) ink(c, cut(R, 0.08, 0.5), LINE * line, 0.6);
    if (SKIN.chub) { const [X, Y] = m.mid[0], r = front ? 118 : 164, y = Y + (front ? 84 : 26); ink(c, [3.3, 3.8, 4.3, 4.71, 5.2, 5.6, 6].map(v => [X + r * Math.cos(v), y + r * Math.sin(v)] as P), 7, 0.4, 0.4, 'rgb(196,122,58)'); } // a soft round line shows the shoulder and the thigh
  });
  paw(c, m.foot[0], m.foot[1], m.a, far);
}

type Tail = (c: Pen, o: Pose, t: number, line: P[], thin?: number) => void;
export interface SideTools { tail: Tail; brush: Tail; head: () => void; turn?: number }
export function drawSide(c: Pen, o: Pose, t: number, tools: SideTools, held?: { x: number; y: number; r: number; s: number }) {
  c.save(); c.translate(MIDDLE, GROUND); c.scale(S, S); c.translate(-MIDDLE, -GROUND); const rodent = SKIN.pupil === 'round';
  const more = LONG(), x = (v: number) => (v - more * clamp(-v / T, 0, 1)) * short, HX = HIP[0] + more / 2; // the back is stretched between hip and shoulder; chest and rump keep their shape
  const a = -o.hp, hip: V = [HX - o.hz * K, HIP[1] - o.hy * K], short = 1 - 0.16 * o.arch, up = o.arch;
  const go = (p: P[]): P[] => p.map(q => { const v = turn([q[0], q[1]], a); return [hip[0] + v[0], hip[1] + v[1], q[2]] as P; }), one = (x: number, y: number): V => { const [q] = go([[x, y]]); return [q[0], q[1]]; };
  const shoulder = one(x(-T), FORE - HIP[1]);
  // legs: a foot is put down where the pose says, the joints follow
  const leg = (f: string, far: boolean): Limb => {
    const front = f[0] === 'f', home = front ? HX - T - more - 22 : HX + 26, off = far ? (front ? 26 : -34) : 0, top: V = front ? add(shoulder, [off * 0.6 - clamp(o[f + 'z'], -0.3, 0.5) * 210, 0]) : add(hip, [off * 0.6 - clamp(o[f + 'z'], -0.4, 0.4) * 90, 4]); // the shoulder blade slides along with the paw
    let foot: V = [home + off - o[f + 'z'] * K, GROUND - (far ? 26 : 0) - Math.max(0, o[f + 'y']) * K * (SKIN.chub ? 0.72 : 1)]; const reach = front ? 650 : 690, d = Math.hypot(foot[0] - top[0], foot[1] - 40 - top[1]); if (d > reach) foot = [top[0] + ((foot[0] - top[0]) * reach) / d, top[1] + ((foot[1] - 40 - top[1]) * reach) / d + 40];
    const back = clamp((foot[0] - top[0]) / 330, 0, 1), air = smooth(o[f + 'y'] / 0.06);
    if (front) { const p = -0.5 * back * (1 - air) + air * clamp(o[f + 'p'], -1.4, 1.4) + 0.75 * back, wrist = add(rolled(foot, p), turn([SKIN.chub ? 0 : 18, -62], -p)), long = Math.max(1, Math.hypot(wrist[0] - top[0], wrist[1] - top[1]) / 446), elbow = joint(top, wrist, 222 * long, 230 * long, 1) /* the elbow points back */; return { mid: [add(top, [6, -24]), elbow, [lerp(elbow[0], wrist[0], 0.62), lerp(elbow[1], wrist[1], 0.62)], wrist], w: SKIN.chub ? (far ? [232, 204, 168, 126] : [250, 220, 180, 132]) : far ? [214, 160, 118, 112] : [226, 172, 126, 116], foot, a: p }; }
    const p = 0.7 * back * (1 - air) + air * clamp(o[f + 'p'] * 0.6 + 0.3, -1.4, 1.4), hock = add(rolled(foot, p), turn(SKIN.chub ? [52, -150] : [76, -150], -p * 0.75)), long = Math.max(1, Math.hypot(hock[0] - top[0], hock[1] - top[1]) / 440), knee = joint(top, hock, 222 * long, 226 * long, -1) /* the knee points forward, the heel back */;
    return { mid: [add(top, [16, 16]), knee, hock, add(rolled(foot, p), turn([SKIN.chub ? 2 : 18, -60], -p))], w: SKIN.chub ? (far ? [300, 250, 158, 122] : [346, 276, 168, 128]) : far ? [290, 214, 122, 112] : [lerp(338, 300, clamp(a / 0.8, 0, 1)), lerp(244, 220, clamp(a / 0.8, 0, 1)), 128, 116], foot, a: p };
  };
  const root = go([[96, -100]])[0], lean = a > 0 ? a * 0.45 : a, line = (rodent ? [[96, -60], [250, -30], [390, -90], [455, -230], [440, -390], [420, -540], [480, -670], [600, -720]] : SKIN.chub ? mixP([[96, -100], [186, -160], [216, -260], [204, -366], [184, -466], [196, -566], [246, -640], [312, -672]], [[96, -100], [190, -130], [290, -190], [380, -265], [460, -335], [550, -375], [640, -382], [704, -370]], clamp(o.rush, 0, 1)) : [[96, -100], [220, -124], [344, -108], [460, -74], [566, -50], [664, -66], [742, -126], [788, -210]]) as V[]; // it never sinks into the ground when the cat rears up
  (rodent ? tools.brush : tools.tail)(c, o, t, line.map((p, i) => { const v = turn([p[0] - 96, p[1] - line[0][1]], lean); return [root[0] + v[0], Math.min(root[1] + v[1], GROUND - 44 - i * 2)] as P; }), rodent ? 0.8 : SKIN.chub ? 0.84 : 0.78);
  limb(c, leg('bl', true), true, false); limb(c, leg('fl', true), true, true);
  // the trunk
  const back: P[] = [[176, 96], [204, -36], [152, -164], [22, -226], [x(-130), -218 - 95 * up], [x(-275), -204 - 118 * up], [x(-405), -212 - 66 * up], [x(-525), -240 - 12 * up]], under: P[] = SKIN.chub ? [[x(-694), -20], [x(-706), 40], [x(-726), 106, 1], [x(-688), 88, 1], [x(-682), 128], [x(-644), 172], [x(-560), 232], [x(-420), 260 - 30 * up], [x(-255), 256 - 74 * up], [x(-105), 236 - 36 * up], [20, 200]] : [[x(-690), 0], [x(-672), 116], [x(-580), 184], [x(-420), 190 - 30 * up], [x(-255), 172 - 74 * up], [x(-105), 150 - 36 * up], [20, 150]], fat = SKIN.chub ? 66 : 0;
  const marks = () => { if (SKIN.stripes) for (const [m, w, d] of SKIN.chub ? [[-46, 34, 176], [-152, 38, 206], [-262, 38, 190], [-370, 34, 150]] : [[-50, 40, 150], [-175, 42, 176], [-300, 40, 166], [-412, 34, 140]]) { const y = -272 - 110 * up * Math.sin((-m / T) * Math.PI); area(c, go([[x(m - w), y], [x(m - w * 0.7), y + 90], [x(m + 14), y + 60 + d], [x(m + w * 0.8), y + 90], [x(m + w), y]]), STRIPE); } };
  const body = go([...back, [x(-655), -150], ...under]), shape = () => trace(c, body, true); c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  inside(c, shape, () => {
    area(c, go([[x(-760), -90], [x(-640), -50, 1], [x(-650), -4, 1], [x(-596), 10, 1], [x(-596), 60, 1], [x(-520), 128 + fat], [x(-400), 140 + fat - 18 * up], [x(-260), 142 + fat - 56 * up], [x(-120), 138 + fat - 20 * up], [30, 160 + fat], [30, fat ? 440 : 340], [x(-760), fat ? 440 : 340]]), SKIN.stripes && !fat ? BEIGE : WHITE); if (SKIN.stripes) area(c, go([[x(-760), -90], [x(-640), -50, 1], [x(-650), -4, 1], [x(-600), 10, 1], [x(-606), 60, 1], [x(-560), 90], [x(-600), 200], [x(-760), 200]]), WHITE);
    marks();
    if (rodent) for (const [y, w, k] of [[-186, 34, STRIPE], [-132, 28, BEIGE], [-84, 34, STRIPE]] as [number, number, string][]) along(c, go([[70, y + 20], [x(-140), y - 90 * up], [x(-290), y - 100 * up], [x(-430), y - 40 * up], [x(-540), y - 20]]), w, k, false);
    along(c, go(under), 74, SHADE); along(c, go(back.slice(2)), 26, LIGHT, false);
  });
  ink(c, go(back), LINE); ink(c, go(under), LINE, 0.1); ink(c, go(fat ? [[-20, 206], [20, 200], [116, 162], [176, 96]] : [[-20, 151], [20, 150], [116, 140], [176, 96]]), LINE); // all the way round; the thigh covers what is not seen
  // neck and head: the head keeps its own direction when the body rears up
  const big = ratio().side, dip = clamp(o.dip, -0.4, 1.1), base = one(x(-505), -30), rear = clamp(a, 0, 1.3); let h: V = add(one(x(-560), -70), turn([-34 + fat * 0.9 - 130 * dip + 30 * rear, -352 + 500 * dip + o.headP * 90], a * 0.55)), r = -(o.headP * 0.6 + dip * 0.36 + o.headR * 0.5) + a * 0.16, size = big / S;
  h[1] = Math.min(h[1], GROUND - 8 - size * Math.hypot(590 * Math.sin(r), 492 * Math.cos(r))); // the chin rests on the grass, never in it
  if (held) { h = [MIDDLE + (held.x - MIDDLE) / S, GROUND + (held.y - GROUND) / S]; r = held.r; size = held.s / S; }
  const [nL, nR] = tube([base, [lerp(base[0], h[0], 0.5), lerp(base[1], h[1], 0.5) - 14], h], [330, 410, 470]); c.beginPath(); ring(c, nL, nR); c.fillStyle = FUR; c.fill();
  // the white chest runs from the chin down between the front legs, with a furry edge
  const chest = go([[x(-655), -150], ...under.slice(0, fat ? 7 : 3)]), front = [...nL].reverse().slice(0, Math.ceil(nL.length * 0.62)), over = (i: number, k: number): P => { const j = Math.round(i * (nL.length - 1)); return [lerp(nL[j][0], nR[j][0], k), lerp(nL[j][1], nR[j][1], k)]; }, [e0, e1, e2, e3, e4, e5] = go(fat ? [[x(-600), 320], [x(-520), 176, 1], [x(-520), 146, 1], [x(-430), 60, 1], [x(-446), 40, 1], [x(-400), -70, 1]] : [[x(-520), 214], [x(-500), 130, 1], [x(-550), 112, 1], [x(-490), 26, 1], [x(-546), 6, 1], [x(-500), -70, 1]]), all = () => { ring(c, nL, nR); trace(c, body, true); };
  inside(c, all, () => { c.beginPath(); trace(c, front); for (const p of [...chest.slice(1), e0, e1, e2, e3, e4, e5, over(0.75, 0.46), over(1, 0.5)]) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = WHITE; c.fill(); along(c, [...front.filter((_, i) => i % 3 === 0), ...chest.slice(1)], 48, SHADE); if (fat) dim(c, () => { c.beginPath(); c.ellipse(h[0] + 14, h[1] + 30, 640 * size, 500 * size, r, 0, 7); c.fillStyle = SHADE; c.fill(); }); }); // and the shadow of the big head
  ink(c, nR.slice(3), LINE, 0.25); ink(c, [...front.filter((_, i) => i % 3 === 0), ...chest.slice(1)], LINE, 0, 0.2);
  const hind = leg('br', false), fore = leg('fr', false), apart = hind.mid[1][0] - hind.w[1] / 2 - fore.mid[1][0] - fore.w[1] / 2, parts = [() => ring(c, nL, nR), () => trace(c, body, true)]; // no line on the thigh while the front leg hides most of it
  limb(c, hind, false, false, all, parts, smooth((apart + 10) / 70) * (1 - smooth((a - 0.25) / 0.4))); if (SKIN.chub) inside(c, shape, marks); /* her stripes run down over the thigh */ limb(c, fore, false, true, all, parts);
  c.save(); c.translate(h[0], h[1]); c.rotate(r); c.scale(size, size); if (!held) c.scale(0.93, 1); tools.head(); c.restore(); c.restore();
}
