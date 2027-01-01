// Minnu on her four feet, traced from the WALKING drawing of her model sheets (ref-img/new-cat).
// She looks left. All numbers are picture dots of that drawing: her soles stand on y = 349.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { INK, FUR, LIGHT, STRIPE, WHITE, SHADE, SKIN, GROUND, MIDDLE, trace, area, points, ink, inside, along, dim, reachOut, type P, type Pen } from './flatpen';
import { joint, tube, type SideTools } from './flatside';
import { drawWand, WAND } from './sets/toys';
import { drawStone } from './sets/pond';
import { DEEPS, hueOf, PAINTS } from './paint';
import { boxBack, boxFront, rope, skid, wag, wool, CARD, RIM } from './flatprops';

type V = [number, number];
/** U: drawing dots in one picture dot. SOLE: the height of the ground. HEAD: the size of the head. */
const U = 9.7, UNIT = 1335 / U, SOLE = 349, CENTRE = 205, HEAD = 0.93 / U, LW = 1.75;
const HIP: V = [268, 266], CHEST: V = [180, 268], NECK: V = [160, 250], SKULL: V = [142, 198];
const BACK: P[] = [[290, 282], [288.5, 268], [285, 252], [277, 239], [266, 229], [254, 224], [240, 222.5], [225, 224.5], [210, 228], [196, 228], [180, 230], [162, 231], [146, 232], [133, 236]];
const FRONT: P[] = [[126.5, 246], [125.6, 258], [122.5, 269, 1], [127.6, 266, 1], [129.5, 276], [135, 284.5, 1], [135.4, 279.5, 1], [144, 290.5], [156, 298], [170, 302]];
const BELLY: P[] = [[186, 303.6], [202, 303], [222, 298.6], [246, 294.5], [268, 296], [283, 293]];
const STRIPES: P[][] = [[[194, 216], [202.5, 228], [206.4, 234], [210.8, 243], [213.8, 252], [215, 257.4], [216.2, 259], [217.5, 257.2], [218.9, 250], [218.7, 243], [216.8, 236], [212.5, 228.5], [205, 216]], [[213, 215], [223, 227.5], [227.6, 233], [232.2, 241], [235.2, 249.5], [236.4, 256], [237.8, 258.5], [239.3, 256.2], [241.5, 248], [241.3, 240], [239.5, 233], [236, 226], [229, 214]], [[237, 214], [246, 226], [250.2, 232], [253.7, 240], [255.9, 247.5], [256.8, 250.6], [258.3, 252], [259.7, 250], [260.9, 243], [260.4, 235], [257.6, 227], [251, 214]]];
const TAILS: Record<'up' | 'back', V[]> = { up: [[0, 0], [14, -9], [22, -22], [24.6, -37], [22.8, -53], [23, -67.5], [30.5, -79.5], [41.5, -84]], back: [[0, 0], [16, -5], [30, -14], [42, -24], [54, -36], [66, -43], [78, -46], [85, -46]] };
/** Paws standing at (0, 0): the outline from the instep round the toes to the heel, and the lines between the toes. */
const PAWS = { front: { edge: [[-10.5, -17], [-17.5, -15.5], [-21.8, -10], [-21.4, -3.6], [-15.5, -0.2], [-4, 0.2], [5, -1.4], [9.8, -7], [11.4, -17]] as P[], toes: [[[-14.5, -11], [-17.6, -6], [-15.4, -0.6]], [[-4.6, -11], [-8, -5.6], [-5.6, -0.4]]] as P[][] }, back: { edge: [[-9, -15], [-13, -13], [-16.2, -8.4], [-15.6, -2.8], [-10.5, -0.2], [0, 0.2], [7.5, -1], [10.8, -6], [11, -15]] as P[], toes: [[[-9.8, -10], [-12.4, -5.4], [-10.4, -0.6]], [[-0.8, -10], [-3.6, -5], [-1.4, -0.2]]] as P[][] } };
const PINK = 'rgb(238,150,146)';

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]], turn = (p: V | P, a: number): V => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
/** A round part of a larger shape; it runs the same way round as the outlines above, or the overlaps would become holes. */
const disc = (c: Pen, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, Math.PI * 2, 0, true); };
interface Limb { mid: V[]; w: number[]; foot: V; a: number; front: boolean; far: boolean; palm: number; up: number; paint?: number }

/** One leg with its paw as a single shape. The line around it is drawn first, on its own, so that the body can cover the part that grows out of it. */
function limb(c: Pen, m: Limb, only: 'line' | 'fill' | 'all' = 'all', trunk?: () => void, open = 1, depth: (p: P) => number = p => p[1]) {
  const fine = points(m.mid as P[], 12), n = fine.length - 1, wide = (i: number) => { const g = (i / n) * (m.w.length - 1), j = Math.min(Math.floor(g), m.w.length - 2); return lerp(m.w[j], m.w[j + 1], smooth(g - j)) / 2; };
  const kind = PAWS[m.front ? 'front' : 'back'], put = (p: P[]): P[] => p.map(q => { const v = turn(q, -m.a); return [m.foot[0] + v[0], m.foot[1] + v[1], q[2]] as P; }), hand = m.palm > 0.5, end = fine[n], up = Math.atan2(end[1] - fine[n - 6][1], end[0] - fine[n - 6][0]);
  const at = (u: number, v: number): V => [end[0] + Math.cos(up) * u - Math.sin(up) * v, end[1] + Math.sin(up) * u + Math.cos(up) * v], ring = (x: V, r: number) => disc(c, x[0], x[1], r);
  const shape = () => { fine.forEach((p, i) => ring([p[0], p[1]], wide(i))); if (hand) { ring(at(7, 0), 12.5); for (const v of [-8.4, 0, 8.4]) ring(at(v ? 15.5 : 18.5, v), 5.4); } else trace(c, put(kind.edge), true); };
  if (only !== 'fill') { c.beginPath(); shape(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); if (only === 'line') return; }
  c.beginPath(); shape(); c.fillStyle = m.far && m.up < 0.5 ? SKIN.far : FUR; c.fill();
  const [L, R] = tube(m.mid, m.w), k = L.length - 1, side = (u: number, s: number): V => { const f = clamp(u, 0, 1) * k, i = Math.min(Math.floor(f), k - 1), g = f - i; return [lerp(lerp(L[i][0], L[i + 1][0], g), lerp(R[i][0], R[i + 1][0], g), s), lerp(lerp(L[i][1], L[i + 1][1], g), lerp(R[i][1], R[i + 1][1], g), s)]; };
  let long = 0; for (let i = 1; i <= n; i++) long += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
  const sock = 1 - (m.front ? 19 : 22) / Math.max(long, 30), EDGE = [0.2, -1.6, 1.1, -0.7, 1.7, -1.9, 0.8, -1.2, 1.5, -0.6, 1.2, -1.4, 0.4];
  c.save(); c.beginPath(); shape(); c.clip();
  if (m.front && !m.far) area(c, [side(sock - 0.17, -0.1), side(sock - 0.14, 0.3), side(sock - 0.08, 0.62), side(sock - 0.05, 0.3), side(sock - 0.04, -0.1)] as P[], STRIPE); // one stripe at the back of the leg
  // the white sock with its furry edge
  c.beginPath(); for (let i = 0; i < EDGE.length; i++) { const q = side(sock + EDGE[i] / long, -0.1 + (i * 1.2) / (EDGE.length - 1)); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }
  const far = [side(1, 1.3), at(70, 60), at(70, -60), side(1, -0.3)]; far.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.save(); c.clip(); c.beginPath(); fine.forEach((p, i) => { if (i > n * 0.5) ring([p[0], p[1]], wide(i) + 1); }); c.fillStyle = WHITE; c.fill(); if (hand) c.fillRect(at(14, 0)[0] - 26, at(14, 0)[1] - 26, 52, 52); c.restore(); c.fillStyle = WHITE; // only the lower leg, also when it is folded up against the shoulder
  if (!hand) { c.beginPath(); trace(c, put(kind.edge), true); c.fill(); }
  const wet = hueOf(m.paint); if (wet && !hand) { c.save(); c.beginPath(); trace(c, put(kind.edge), true); c.clip(); c.beginPath(); const q = put([[-30, -8.5], [-16, -7], [-9, -9.5], [-1, -7.5], [6, -9.5], [20, -8], [20, 12], [-30, 12]] as P[]); trace(c, q, true); c.fillStyle = PAINTS[wet]; c.fill(); c.strokeStyle = DEEPS[wet]; c.lineWidth = 1; c.stroke(); c.restore(); } // the toes have been in the paint
  dim(c, () => { ink(c, L.slice(Math.floor(k * (m.front ? 0.42 : 0.12))).filter((_, i) => i % 3 === 0), 8, 0.5, 0.2, SHADE); if (m.far && m.up < 0.5) { c.fillStyle = 'rgb(240,226,216)'; c.fillRect(-900, -900, 2400, 2400); } }); if (!hand) along(c, put(kind.edge.slice(3)), 4.5, SHADE); // shade at the back of the leg and under the paw
  c.restore();
  if (hand) { // the open paw, seen from below: one large pad and three small ones
    const pad = (x: V, a: number, b: number) => { c.beginPath(); c.ellipse(x[0], x[1], a * (wet ? 1.15 : 1), b * (wet ? 1.15 : 1), up, 0, 7); c.fillStyle = wet ? PAINTS[wet] : PINK; c.fill(); }; pad(at(5.5, 0), 4.6, 6); for (const v of [-8, 0, 8]) pad(at(v ? 14.6 : 17.6, v * 1.02), 3, 2.4);
    for (const v of [-4.2, 4.2]) ink(c, [at(22, v * 1.05), at(16.5, v)] as P[], 1.1, 0, 0.7);
  } else for (const q of kind.toes) ink(c, put(q), 1.15, 0.6);
  if (trunk && open > 0.05) inside(c, trunk, () => { // on the body only the lines that run out upwards
    const line = (e: P[], from: number) => { const q = e.filter(p => depth(p) > from && depth(p) < 316); if (q.length > 3) ink(c, q, LW * 1.05 * open, 0.5); };
    if (m.front) for (const e of [L, R]) line(e, 280); else line(L[Math.floor(k / 2)][0] < R[Math.floor(k / 2)][0] ? L : R, 276);
    if (m.front && m.up > 0.25 && !hand) { ink(c, put(kind.edge), LW * 1.05 * smooth((m.up - 0.25) / 0.3)); for (const e of [L, R]) ink(c, e.slice(Math.floor(k * 0.45)), LW * 1.05 * smooth((m.up - 0.25) / 0.3), 0.3); } // a raised paw in front of the chest
  });
}

export function drawKitten(c: Pen, o: Pose, t: number, tools: SideTools, held?: { x: number; y: number; r: number; s: number }) {
  c.save(); c.translate(MIDDLE - CENTRE * U, GROUND - SOLE * U); c.scale(U, U); const crate = clamp(o.box, 0, 1); if (crate > 0.02) { boxBack(c, crate); c.save(); if (crate > 0.98) { c.beginPath(); c.rect(-900, -900, 2400, 900 + RIM - CARD.rise); c.rect(CARD.l, RIM - CARD.rise, CARD.back - CARD.l - 1, 347 - RIM + CARD.rise); c.clip(); } }
  const a = -o.hp, up = clamp(o.arch, -1.2, 1.4), long = 1 - 0.1 * up, move: V = [-o.hz * UNIT + (o.hx ?? 0) * UNIT, -o.hy * UNIT], hip = add(HIP, move);
  /** Points of the trunk: the back bends up or down between hip and shoulder, then everything turns around the hip. */
  const bend = (x: number, y: number): V => { const u = clamp((HIP[0] - x) / 100, 0, 1), v = turn([(x - HIP[0]) * (x < HIP[0] ? long : 1), y - HIP[1] - up * 15 * Math.sin(Math.PI * u) * clamp((310 - y) / 70, 0.3, 1)], a); return [hip[0] + v[0], hip[1] + v[1]]; };
  const go = (p: P[]): P[] => p.map(q => { const v = bend(q[0], q[1]); return [v[0], v[1], q[2]] as P; }), one = (p: V) => bend(p[0], p[1]);
  const depth = (p: P) => HIP[1] + turn([p[0] - hip[0], p[1] - hip[1]], -a)[1]; // how far down on the body a point is
  const shoulder = one(CHEST);

  const leg = (f: 'fl' | 'fr' | 'bl' | 'br'): Limb => {
    const front = f[0] === 'f', far = f[1] === 'l', z = o[f + 'z'] * UNIT, far_ = front && !far ? clamp(o.reach, 0, 1) : 0, y = Math.max(-0.3 * far_, o[f + 'y']) * UNIT, air = Math.max(smooth(y / 7), smooth(far_ * 2));
    const home = front ? (far ? 147 : 182) : far ? 244 : 288, floor = front ? (far ? 342 : SOLE) : far ? 338.5 : 343.5;
    const top: V = front ? add(shoulder, [(far ? -34 : 2) - clamp(z * 0.16, -7, 7), far ? 3 : 0]) : add(hip, [far ? -36 : 0, far ? 8 : 2]);
    if (front && crate > 0.9 && y > 0.4 * UNIT) { const q: V = [home - z, floor - y], s = far ? 1 : -1; return { mid: [[q[0] + 12 * s, q[1] + 60], [q[0] + 9 * s, q[1] + 42], [q[0] + 4 * s, q[1] + 22], [q[0] + 1, q[1] - 9]], w: [30, 29, 26, 22.5], foot: q, a: 0.1, front, far, palm: 0, up: 1 }; } // comes up from inside the box
    const short = far ? (front ? 0.88 : 0.84) : 1, l1 = (front ? 39 : 38) * short, l2 = (front ? 35 : 31) * short, reach = 84 * (far ? 0.95 : 1) * (front && !far ? 1 + 0.14 * smooth((o.rim - 0.9) / 0.1) + 0.44 * far_ : 1); // she stretches to hold the coconut
    let foot: V = [home - z + (o[f + 'x'] ?? 0) * 0, floor - y]; const d = Math.hypot(foot[0] - top[0], foot[1] - 9 - top[1]); if (d > reach) foot = [top[0] + ((foot[0] - top[0]) * reach) / d, top[1] + ((foot[1] - 9 - top[1]) * reach) / d + 9];
    // the sole stays flat while it carries her and rolls over the toes as it leaves; in the air the paw hangs from the leg
    const dx = foot[0] - top[0], dy = foot[1] - 9 - top[1], swing = Math.atan2(dx, Math.max(dy, 4)), late = clamp((dx - (front ? 14 : 30)) / 34, 0, 1);
    const p = lerp(0.62 * late, clamp(swing * (front ? 0.85 : 0.9) + clamp(o[f + 'p'], -1, 1) * 0.3, -1.5, 1.45), air), roll = turn([p > 0 ? -14 : 7, 0], -p), lift: V = [(p > 0 ? -14 : 7) - roll[0], Math.min(0, -roll[1])];
    foot = air < 1 ? add(foot, [lift[0] * (1 - air), lift[1] * (1 - air)]) : foot;
    const ankle = add(foot, turn([front ? 0.6 : 1, -10], -p)), high = front ? smooth((top[1] + 34 - ankle[1]) / 34) : 0, far2 = Math.hypot(ankle[0] - top[0], ankle[1] - top[1]), more = Math.max(1, far2 / (l1 + l2 - 0.5));
    const knee = joint(top, ankle, l1 * more, l2 * more, front ? lerp(-1, far ? 1 : clamp((top[0] + 4 - ankle[0]) / 14, -1, 1), high) : 1), hand = front ? o[far ? 'palmL' : 'palmR'] : 0; // front: the wrist comes forward, or the elbow hangs down when the paw is up; back: the heel points back
    return { mid: front ? [add(top, [0, -4]), [lerp(top[0], knee[0], 0.55), lerp(top[1], knee[1], 0.55)], knee, ankle] : [add(top, [far ? 0 : -3, -3]), [lerp(top[0], knee[0], 0.5) - 1, lerp(top[1], knee[1], 0.5) + 1], knee, ankle], w: front ? (far ? [36, 35, 29, 22] : [40, 39, 31, 22.5]) : far ? [48, 42, 25, 21] : [48, 46, 27, 21.5], foot, a: p, front, far, palm: hand, up: high, paint: front && !far ? o.paint : 0 };
  };
  // the tail, behind everything
  const root = one([271 - 30 * crate, 236]); if (o.wag > 0.02) wag(c, root, o.wag);
  const lean = a > 0 ? a * 0.5 * (1 - crate) : a * 0.8, rush = clamp(o.rush, 0, 1); c.save(); c.scale(1 / U, 1 / U);
  tools.tail(c, { ...o, tailS: o.tailS * 0.62 } as Pose, t, TAILS.up.map((p, i) => { const q = TAILS.back[i], v = turn([lerp(p[0], q[0], rush), lerp(p[1], q[1], rush)], lean); return [(root[0] + v[0]) * U, Math.min(root[1] + v[1], SOLE - 12 - i) * U] as P; }), 1.03); c.restore();

  const body = go([...BACK, ...FRONT, ...BELLY]), dip = clamp(o.dip - 0.12, -0.4, 1.15), rear = clamp(a, -0.6, 1.3), front = smooth((a - 0.45) / 0.5);
  // the head keeps its own direction when the body rears up or bows
  let h: V = add(one(NECK), turn([SKULL[0] - NECK[0] - 15 * dip + 5 * rear + clamp(o.headY, -1, 1) * 3, SKULL[1] - NECK[1] + 60 * dip + o.headP * 10], a * 0.45)), r = -(o.headP * 0.6 + dip * 0.34 + o.headR * 0.6) + a * 0.14, size = HEAD;
  h[1] = Math.min(h[1], SOLE - 1 - size * Math.hypot(590 * Math.sin(r), 488 * Math.cos(r))); // the chin rests on the grass, never in it
  if (held) { h = [CENTRE + (held.x - MIDDLE) / U, SOLE + (held.y - GROUND) / U]; r = held.r; size = held.s / U; }
  const nape = one([176, 256]), neck = points([nape, [lerp(nape[0], h[0], 0.5) + 4, lerp(nape[1], h[1], 0.5)], [h[0] + 6, h[1] + 8]] as P[], 6), trunk = () => { trace(c, body, true); for (const [i, q] of neck.entries()) { const w = lerp(27, 36, i / (neck.length - 1)); disc(c, q[0], q[1], w); } };

  const legs = { bl: leg('bl'), fl: leg('fl'), br: leg('br'), fr: leg('fr') }, high = (m: Limb) => m.foot[1] < h[1] + 62 && m.foot[0] < h[0] + 40, aloft = high(legs.fr);
  limb(c, legs.bl); limb(c, legs.fl);
  limb(c, legs.br, 'line'); limb(c, legs.fr, 'line');
  const marks = () => { for (const s of STRIPES) area(c, go(s), STRIPE); };
  c.beginPath(); trunk(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = FUR; c.fill();
  inside(c, trunk, () => {
    marks(); c.save(); c.globalAlpha *= 0.6; along(c, go(BACK.slice(5, 10)), 6, LIGHT, false); c.restore();
    dim(c, () => area(c, go([[281, 246], [283.2, 258], [283.6, 270], [285, 284], [289, 297], [304, 300], [300, 262], [288, 246]]), SHADE)); // only below the tail, so that the line where it joins stays clean
    // white chest and belly; when she stands up on her hind legs the belly turns to the front
    const b = 19 * front, y = -34 * front;
    area(c, [...go([[166, 236], [163 + b * 0.4, 248], [159.5 + b, 256, 1], [163.5 + b, 256, 1], [160.5 + b, 262, 1], [164 + b, 262, 1], [161 + b, 274 + y * 0.6], [164 + b, 287 + y], [171 + b, 310], [100, 320]]), [h[0] - 60, h[1] + 20], [h[0], h[1]]] as P[], WHITE);
    area(c, go([[160, 290 + y * 0.6], [186, 289.5 + y], [206, 289.4 + y], [226, 287.5 + y], [246, 282.5 + y * 0.8], [276, 284 + y * 0.3], [280, 320], [190, 320]]), WHITE);
    along(c, go([...FRONT.slice(4), ...BELLY]), 13, SHADE);
    dim(c, () => { c.beginPath(); c.ellipse(h[0] + 2, h[1] + 7, 620 * size, 520 * size, r, 0, 7); c.fillStyle = SHADE; c.fill(); }); // the shadow of the head
  });
  limb(c, legs.br, 'fill', trunk, 1 - smooth((a - 0.35) / 0.4), depth); inside(c, () => trace(c, body, true), marks); limb(c, legs.fr, 'fill', trunk, 1, depth);
  c.save(); c.translate(h[0], h[1]); c.rotate(r); c.scale(size, size); tools.head(); c.restore();
  // her things, with the paws that hold them on top
  const holds = (m: Limb, r = 21) => { c.save(); c.beginPath(); c.arc(m.foot[0] - Math.sin(m.a) * 8 - 4, m.foot[1] - 8, r, 0, 7); c.clip(); limb(c, m); c.restore(); };
  if (aloft && crate < 0.02) holds(legs.fr, 23); // the raised paw is in front of the face
  if (crate > 0.02) { c.restore(); boxFront(c, crate); for (const m of [legs.fl, legs.fr]) if (crate > 0.9 && m.foot[1] < RIM + 9) holds(m); }
  if (o.rim > 0.74) reachOut(c, legs.fr.mid[0][1] - 6, p => { p.lineJoin = p.lineCap = 'round'; limb(p, legs.fr); });
  if (o.rope > 0.02) { const at = (m: Limb): P => [m.foot[0] - 4, m.foot[1] - 7]; rope(c, at(legs.fl), at(legs.fr), o.rope, clamp(o.taut, 0, 1)); if (o.rope > 0.6) { holds(legs.fl, 17); holds(legs.fr, 17); } }
  if (o.wand > 0.5) { const m = legs.fl; c.save(); c.translate(m.foot[0] - 5, m.foot[1] - 8); c.rotate(lerp(-2.75, -0.42, smooth((clamp(o.wandA, 0, 1) - 0.42) / 0.58))); // straight up out of the bottle first, and only then round
    drawWand(c, WAND * UNIT, clamp(o.wandA * 2 - 0.6, 0, 1)); c.restore(); holds(m, 15); } // turned round forwards, from pointing down into the bottle to standing in front of her mouth
  if (o.gem > 0.5) { const m = legs.fl, k = smooth((o.gem - 1.085) / 0.045); c.save(); c.translate(m.foot[0] - lerp(12, 6, k), m.foot[1] - lerp(9, 24, k)); drawStone(c, UNIT, { shine: 0.9 }, o.gem * 10); c.restore(); holds(m, 13); }
  if (o.yarn > 0.02) wool(c, CENTRE - o.yarnX * UNIT, -(o.yarnX * UNIT) / 25, smooth(o.yarn));
  if (o.skid > 0.02) skid(c, [Math.min(legs.fr.foot[0], legs.fl.foot[0]), SOLE - 3], [legs.br.foot[0], SOLE - 5], o.skid, t);
  c.restore();
}
