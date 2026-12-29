// The two mothers, Malu the cat and July the Shih Tzu, after their model sheets (ref-img/malu, ref-img/july).
// Both share one skeleton: a spine of round slices, four legs, a neck, a head and a tail. Standing, sitting, standing up on two legs,
// sitting back with the soles in front, curled up asleep and lying on the back are the same bones in other places, measured on the
// sheets, so every pose flows into the next. What is painted on the fur is tied to the skin and turns with the body.
// All numbers are dots of the rigging sheets: the soles stand on y = 905 and she looks left.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { INK, FUR, SHADE, SKIN, STRIPE, WHITE, LIGHT, SKINS, GROUND, MIDDLE, dress, trace, area, points, ink, inside, along, dim, type P, type Pen } from './flatpen';
import { joint, tube } from './flatside';
import { bitten, brim, hung, nookBack, nookFront, rope, skid, wag, wool, NOOK } from './flatprops';
import { catTail, fluffTail } from './furtails';
import { drawTurning } from './pupturn';
import { chance, hairs, ragged } from './fur';
import { collar, julyHead, julyTurn, maluHead, maluTurn, scarf, type CatTools } from './mumheads';

type V = [number, number];
type F = 'fl' | 'fr' | 'bl' | 'br';
export type Mum = 'malu' | 'july';
/** U: how large one sheet dot is drawn. UNIT: sheet dots in one cat-length. Q: sheet dots here in one of Minnu's, for the things they share. */
export const MUM = 3.3; const U = MUM, UNIT = 1335 / U, SOLE = 905, CENTRE = 450, Q = 9.7 / U; export const LW = 4.2;
const TAN = 'rgb(233,184,122)', BROWN = 'rgb(184,126,74)', FAINT = 'rgb(214,182,146)';
const { PI, sin, cos, atan2, hypot, max, min, abs, asin, floor } = Math;
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]], turn = (p: V | P, a: number): V => [p[0] * cos(a) - p[1] * sin(a), p[0] * sin(a) + p[1] * cos(a)];
const sharpen = (p: P): P => [p[0], p[1], 1];
const disc = (c: Pen, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, PI * 2, 0, true); };
const wrapped = (a: number) => atan2(sin(a), cos(a));

// ---------------------------------------------------------------- the bones
/** palm: an open front paw; mitt: a closed one at the end of a lifted arm; sole: a hind paw seen from below, pointing to dir. from: where on the body the left and the right line of the limb begin; cap: how far its line goes round over the top; bent: how far a closed paw hangs from the wrist. */
interface Limb { mid: V[]; w: number[]; foot: V; a: number; dir: number; palm: number; mitt: number; sole: number; up: number; left: number; right: number; cap: number; bent: number; fist: number }
/** spine: from the rump to the chest. face: how far the belly has turned towards us. */
interface Frame { spine: number[][]; neck: V; head: { x: number; y: number; r: number }; legs: Record<F, Limb>; tail: V[]; lean: number; down: number; face: number }
const LIMB: Limb = { mid: [], w: [], foot: [0, 0], a: 0, dir: -PI / 2, palm: 0, mitt: 0, sole: 0, up: 0, left: -1, right: -1, cap: 0, bent: 0, fist: 0 };
const blend = (a: any, b: any, t: number): any => typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((v, i) => blend(v, b[i], t)) : Object.fromEntries(Object.keys(a).map(k => [k, blend(a[k], b[k], t)]));
/** A tail on its way from one shape to another: every bone turns, none gets shorter. */
const swing = (a: V[], b: V[], t: number): V[] => {
  const bones = (p: V[]) => { let last = -1; return p.slice(1).map((q, i) => { const g = atan2(q[1] - p[i][1], q[0] - p[i][0]), w = last + wrapped(g - last); last = w; return [w, hypot(q[0] - p[i][0], q[1] - p[i][1])]; }); }, A = bones(a), B = bones(b), out: V[] = [[lerp(a[0][0], b[0][0], t), lerp(a[0][1], b[0][1], t)]];
  A.forEach((q, i) => { const g = lerp(q[0], B[i][0], t), l = lerp(q[1], B[i][1], t), p = out[i]; const y = min(p[1] + sin(g) * l, SOLE - 10), dy = y - p[1]; out.push([p[0] + (cos(g) < 0 ? -1 : 1) * (y < p[1] + sin(g) * l ? Math.sqrt(max(0, l * l - dy * dy)) : abs(cos(g) * l)), y]); }); return out;
};
const mixF = (a: Frame, b: Frame, t: number): Frame => t <= 0 ? a : t >= 1 ? b : { ...blend(a, b, t), tail: swing(a.tail, b.tail, t) };

interface Kit { spine: number[][]; head: V; neck: V; chin: number; wide: number; thick: number; sit: number[][]; sitHead: V; up: number[][]; upHead: V; curl: number[][]; curlHead: number[]; roll: number[][]; rollHead: number[]; tailRoot: V }
export const KITS: Record<Mum, Kit> = {
  malu: { spine: [[598, 630, 104], [548, 628, 104], [480, 630, 105], [402, 634, 108], [336, 634, 109]], head: [290, 450], neck: [318, 575], chin: 103, wide: 140, thick: 1,
    sit: [[385, 792, 90], [370, 742, 93], [337, 697, 97], [292, 662, 100], [284, 622, 88]], sitHead: [283, 482], up: [[392, 762, 87], [376, 716, 98], [346, 670, 100], [304, 614, 98], [298, 578, 86]], upHead: [297, 428],
    curl: [[530, 768, 118], [500, 727, 129], [450, 734, 126], [392, 752, 116], [350, 760, 96]], curlHead: [220, 738, -0.42], roll: [[462, 738, 104], [405, 746, 122], [325, 726, 118], [240, 692, 106], [200, 655, 92]], rollHead: [118, 582, -0.55], tailRoot: [672, 558] },
  july: { spine: [[608, 652, 101], [560, 655, 105], [482, 664, 117], [412, 667, 120], [346, 665, 119]], head: [320, 440], neck: [342, 585], chin: 130, wide: 190, thick: 1.1,
    sit: [[424, 797, 101], [408, 750, 104], [366, 706, 110], [306, 680, 116], [296, 640, 106]], sitHead: [294, 460], up: [[392, 768, 98], [376, 722, 106], [340, 670, 112], [304, 618, 114], [302, 580, 102]], upHead: [310, 398],
    curl: [[570, 768, 114], [530, 727, 129], [470, 732, 128], [404, 748, 120], [366, 756, 104]], curlHead: [262, 704, -0.3], roll: [[508, 742, 108], [450, 744, 118], [368, 722, 120], [284, 684, 114], [244, 650, 102]], rollHead: [165, 505, -0.75], tailRoot: [648, 574] },
};

/** On four feet. The numbers of the pose mean the same as for Minnu and Mittu. */
export function stand(o: Pose, k: Kit, crate: number): Frame {
  const a = -o.hp, arch = clamp(o.arch, -1.2, 1.4), long = 1 - 0.1 * arch, HIP: V = [630, 670], hip: V = [HIP[0] - (o.hz - (o.hx ?? 0)) * UNIT, HIP[1] - o.hy * UNIT];
  const bend = (x: number, y: number): V => { const u = clamp((HIP[0] - x) / 294, 0, 1), v = turn([(x - HIP[0]) * (x < HIP[0] ? long : 1), y - HIP[1] - arch * 44 * sin(PI * u) * clamp((790 - y) / 200, 0.3, 1)], a); return [hip[0] + v[0], hip[1] + v[1]]; };
  const spine = k.spine.map(([x, y, r]) => [...bend(x, y), r]), shoulder = bend(398, 668);
  const leg = (f: F): Limb => {
    const front = f[0] === 'f', far = f[1] === 'l', z = o[f + 'z'] * UNIT, y = max(0, o[f + 'y']) * UNIT, air = smooth(y / 20), home = front ? (far ? 292 : 378) : far ? 540 : 700, floorY = front ? (far ? 893 : SOLE) : far ? 881 : 895;
    const top: V = front ? add(shoulder, [(far ? -92 : 0) - clamp(z * 0.16, -20, 20), far ? 6 : 0]) : add(hip, [(far ? -88 : 4) - clamp(z * 0.2, -26, 26), far ? 22 : 6]);
    const l1 = (front ? 114 : 110) * (far ? 0.95 : 1), l2 = (front ? 102 : 92) * (far ? 0.95 : 1), reach = (front ? 246 : 240) * (far ? 0.97 : 1);
    let foot: V = [home - z, floorY - y]; const d = hypot(foot[0] - top[0], foot[1] - 28 - top[1]); if (d > reach) foot = [top[0] + ((foot[0] - top[0]) * reach) / d, top[1] + ((foot[1] - 28 - top[1]) * reach) / d + 28];
    // the sole stays flat while it carries her and rolls over the toes as it leaves; in the air the paw hangs from the leg
    const dx = foot[0] - top[0], dy = foot[1] - 28 - top[1], swing = atan2(dx, max(dy, 12)), late = clamp((dx - (front ? 36 : 92)) / 100, 0, 1);
    const p = lerp(0.62 * late, clamp(swing * (front ? 0.85 : 0.9) + clamp(o[f + 'p'], -1, 1) * 0.3, -1.5, 1.45), air), roll = turn([p > 0 ? -38 : 20, 0], -p); if (air < 1) foot = add(foot, [((p > 0 ? -38 : 20) - roll[0]) * (1 - air), min(0, -roll[1]) * (1 - air)]);
    const ankle = add(foot, turn([front ? 2 : 3, -29], -p)), high = front ? smooth((top[1] + 100 - ankle[1]) / 100) : 0, more = max(1, hypot(ankle[0] - top[0], ankle[1] - top[1]) / (l1 + l2 - 2));
    const knee = joint(top, ankle, l1 * more, l2 * more, front ? lerp(-1, far ? 1 : clamp((top[0] + 12 - ankle[0]) / 40, -1, 1), high) : 1), hand = front ? o[far ? 'palmL' : 'palmR'] : 0;
    return { ...LIMB, mid: front ? [add(top, [0, -10]), [lerp(top[0], knee[0], 0.55), lerp(top[1], knee[1], 0.55)], knee, ankle] : [add(top, [far ? 0 : -4, 0]), [lerp(top[0], knee[0], 0.5) - 3, lerp(top[1], knee[1], 0.5) + 3], knee, ankle],
      w: (front ? (far ? [100, 98, 80, 62] : [112, 106, 86, 66]) : far ? [132, 118, 72, 60] : [146, 138, 78, 62]).map(w => w * k.thick), foot, a: p, palm: hand, mitt: front ? (far ? clamp(o.fist, 0, 1) : clamp(-o.fist, 0, 1)) * high : 0, fist: front && far ? clamp(o.fist, 0, 1) * high : 0, up: high, left: front ? 0.14 : 0.06, right: front ? 0.14 : -1 };
  };
  const dip = clamp(o.dip - 0.12, -0.4, 1.15), rear = clamp(a, -0.6, 1.3), N: V = [k.neck[0] + 18, k.neck[1] + 15], off = turn([k.head[0] - N[0] - 44 * dip + 15 * rear + clamp(o.headY, -1, 1) * 9, k.head[1] - N[1] + 172 * dip + o.headP * 29], a * 0.45), h = add(bend(N[0], N[1]), off), r = -(o.headP * 0.6 + dip * 0.34 + o.headR * 0.6) + a * 0.14;
  h[1] = min(h[1], SOLE - 4 - hypot(k.wide * sin(r), k.chin * cos(r))); // the chin rests on the grass, never in it
  const root = bend(k.tailRoot[0] - 80 * crate, k.tailRoot[1]), rush = clamp(o.rush, 0, 1), lean = a > 0 ? a * 0.5 * (1 - crate) : a * 0.8;
  const UP: V[] = [[0, 0], [30, -28], [45, -66], [43, -110], [29, -153], [20, -196], [36, -233], [76, -250]], BACK: V[] = [[0, 0], [47, -13], [90, -38], [128, -68], [165, -98], [202, -117], [238, -126], [262, -126]];
  return { spine, neck: bend(k.neck[0], k.neck[1]), head: { x: h[0], y: h[1], r }, legs: { bl: leg('bl'), fl: leg('fl'), br: leg('br'), fr: leg('fr') }, tail: UP.map((p, i) => { const v = turn([lerp(p[0], BACK[i][0], rush), lerp(p[1], BACK[i][1], rush)], lean); return [root[0] + v[0], min(root[1] + v[1], SOLE - 34 - i * 2)] as V; }), lean, down: 0, face: 0.62 * smooth((a - 0.35) / 0.5) };
}

/** An arm that ends at T, with its elbow out to one side. */
function arm(S: V, T: V, l1: number, l2: number, side: number, w: number[], more: Partial<Limb>): Limb {
  const d = hypot(T[0] - S[0], T[1] - S[1]), long = max(1, d / (l1 + l2 - 2)), E = joint(S, T, l1 * long, l2 * long, side), g = atan2(T[1] - E[1], T[0] - E[0]);
  return { ...LIMB, mid: [S, [lerp(S[0], E[0], 0.6), lerp(S[1], E[1], 0.6)], E, T], w, foot: add(T, [-2, 29]), dir: g, ...more };
}
/** x: moved so much to the right, so that the paws have the shortest way from standing. */
interface Rest { x: number; spine: number[][]; head: number[]; tail: V[]; lean: number; down: number; face: number; arm: Record<'fl' | 'fr', { S: V; H: V; l: V; w: number[]; stand?: boolean; bend?: number; bent?: number }>; leg: Record<'bl' | 'br', Limb> }
/** One of the still poses, with the paws and the head where the pose wants them. */
function rest(o: Pose, k: Kit, q: Rest, lie = false): Frame {
  const dx = -(o.hz - (o.hx ?? 0)) * UNIT, dy = -o.hy * UNIT, A = lie ? 0 : clamp(-o.hp, -0.6, 0.6) * 0.75, [bx, by] = q.spine[0], tip = (p: V): V => { const g = clamp((by - p[1]) / 90, 0, 1), v = turn([p[0] - bx, p[1] - by], A * g); return [bx + v[0] + dx, by + v[1] + dy]; };
  const arms = (f: 'fl' | 'fr'): Limb => {
    const m = q.arm[f], far = f === 'fl', z = o[f + 'z'] * UNIT, y = o[f + 'y'] * UNIT, S = tip(m.S), hand = o[far ? 'palmL' : 'palmR'];
    if (m.stand) { // it stands on the ground until it is lifted
      const up = smooth((y - 20) / 60), T: V = [m.H[0] - z + (up > 0 ? dx * up : 0), m.H[1] - max(0, y) - 29], high = smooth((S[1] + 120 - T[1]) / 110), side = lerp(-1, far ? 1 : clamp((S[0] + 12 - T[0]) / 40, -1, 1), high);
      return arm(S, T, m.l[0], m.l[1], side, m.w, { palm: hand, mitt: up, up: high, left: 0.12, right: 0.12 });
    }
    const T: V = tip([m.H[0] - z, m.H[1] - y]), side = m.bend ?? (lie ? -1 : far ? lerp(-1, 1, smooth((S[0] - T[0]) / 60)) : lerp(-1, 1, smooth((S[0] + 40 - T[0]) / 40)));
    return arm(S, T, m.l[0], m.l[1] + (m.bent ? 38 * smooth(hypot(z, y) / 90) : 0), side, m.w, { palm: hand, mitt: 1, up: 1, left: 0.24, right: 0.24, bent: (m.bent ?? 0) * (1 - smooth(hypot(z, y) / 70)) });
  };
  const legs = (f: 'bl' | 'br'): Limb => { const m = q.leg[f], z = -o[f + 'z'] * UNIT, y = -o[f + 'y'] * UNIT; return { ...m, mid: m.mid.map((p, i) => [p[0] + (z * i) / 3 + dx * (1 - i / 3), p[1] + (y * i) / 3 + dy * (1 - i / 3)] as V), foot: [m.foot[0] + z, m.foot[1] + y] }; };
  const h = tip([q.head[0], q.head[1]]), r = q.head[2] - (o.headP * 0.5 + o.headR * 0.6) + A * 0.4, head = { x: h[0] + clamp(o.headY, -1, 1) * 9, y: min(h[1] + o.headP * 26 + max(0, o.dip) * 60, lie ? 1e4 : SOLE - 100), r };
  const spine = q.spine.map(([x, y, r]) => [...tip([x, y]), r]);
  return { spine, neck: [lerp(spine[4][0], head.x, 0.4), lerp(spine[4][1], head.y, 0.4)], head, legs: { bl: legs('bl'), br: legs('br'), fl: arms('fl'), fr: arms('fr') }, tail: q.tail.map(p => [p[0] + dx, p[1] + dy] as V), lean: q.lean, down: q.down, face: q.face };
}
const L = (mid: V[], w: number[], foot: V, more: Partial<Limb> = {}): Limb => ({ ...LIMB, mid, w, foot, ...more });
const placed = (q: Rest): Rest => { const X = q.x, m = <T extends V | number[]>(p: T) => [p[0] + X, ...p.slice(1)] as T, l = (v: Limb): Limb => ({ ...v, mid: v.mid.map(m), foot: m(v.foot) }), a = (v: Rest['arm']['fl']) => ({ ...v, S: m(v.S), H: m(v.H) }); return { ...q, spine: q.spine.map(m), head: m(q.head), tail: q.tail.map(m), arm: { fl: a(q.arm.fl), fr: a(q.arm.fr) }, leg: { bl: l(q.leg.bl), br: l(q.leg.br) } }; };
type Still = 'sit' | 'up' | 'plop' | 'curl' | 'roll' | 'over' | 'haul';
function rests(k: Kit, july: boolean): Record<Still, Rest> {
  const T = k.thick, x = july ? 34 : 0, by = (w: number[]) => w.map(v => v * T);
  const all: Record<Still, Rest> = {
    sit: { x: 86, spine: k.sit, head: [...k.sitHead, 0], tail: [[464, 842], [500, 832], [526, 797], [530, 755], [516, 712], [510, 668], [524, 625], [556, 608]], lean: july ? 0.25 : 0, down: july ? 0.12 : 0, face: 0.62, arm: { fl: { S: [235, 706], H: [228, 895], l: [88, 80], w: by([84, 78, 66, 56]), stand: true }, fr: { S: [322 + x * 0.6, 706], H: [292 + x * 0.7, SOLE], l: [92, 84], w: by([98, 90, 74, 62]), stand: true } },
      leg: { bl: L([[226 + x * 0.3, 790], [220 + x * 0.3, 806], [216, 836], [204, 856]], by([78, 82, 62, 48]), [190, 885]), br: L([[412 + x, 806], [408 + x, 820], [402 + x, 850], [394 + x, 872]], by([134, 138, 98, 58]), [377 + x, 901], { left: 0, cap: 1.9 }) } },
    up: { x: 140, spine: k.up, head: [...k.upHead, 0.03], tail: [[474, 772], [512, 760], [540, 727], [545, 685], [533, 642], [524, 600], [540, 560], [575, 545]], lean: 0.45, down: 0, face: 1, arm: { fl: { S: [216, 604], H: [236, 654], l: [80, 58], w: by([74, 74, 64, 52]), bent: 1.35 }, fr: { S: [388, 608], H: [352, 660], l: [78, 70], w: by([84, 80, 68, 54]), bent: -1.2 } },
      leg: { bl: L([[272, 762], [262, 790], [292, 838], [282, 856]], by([110, 108, 66, 54]), [250, 886], { up: 1 }), br: L([[412, 778], [408, 800], [424, 846], [416, 874]], by([128, 126, 78, 58]), [406, SOLE], { left: 0, cap: 1.5 }) } },
    plop: { x: 90, spine: [[395, 780, 97], [376, 742, 107], [357, 694, 107], [336, 646, 96], [330, 610, 86]], head: [343, july ? 470 : 484, 0.1], tail: [[466, 822], [520, 822], [556, 842], [562, 870], [534, 893], [492, 897], [456, 898], [428, 899]], lean: 0.7, down: 0.6, face: 1, arm: { fl: { S: [252, 650], H: [252, 722], l: [80, 58], w: by([74, 74, 64, 52]), bent: 0.9 }, fr: { S: [402, 660], H: [360, 734], l: [76, 66], w: by([84, 80, 68, 54]), bent: -1.1 } },
      leg: { bl: L([[290, 800], [236, 806], [222, 848], [204, 872]], by([110, 100, 66, 44]), [204, 872], { sole: 1, dir: -2.36 }), br: L([[424, 806], [440, 822], [410, 866], [370, 886]], by([120, 116, 72, 48]), [368, 890], { sole: 1, dir: -1.6, left: -1, cap: 0 }) } },
    curl: { x: 100, spine: k.curl, head: k.curlHead, tail: [[606, 762], [624, 812], [604, 858], [530, 879], [470, 875], [415, 872], [365, 875], [328, 881]], lean: 0.2, down: 1, face: 0.12, arm: { fl: { S: [306, 812], H: [168, 846], l: [70, 70], w: by([64, 60, 56, 50]) }, fr: { S: [388 + x * 0.4, 806], H: [252 + x * 0.6, 850], l: [70, 72], w: by([82, 72, 64, 54]) } },
      leg: { bl: L([[430, 830], [420, 840], [410, 850], [400, 856]], [40, 40, 40, 36], [392, 876]), br: L([[524 + x, 786], [512 + x, 792], [476 + x, 838], [458 + x, 846]], by([164, 160, 66, 42]), [440 + x, 874], { left: 0, cap: 2 }) } },
    roll: { x: 110, spine: k.roll, head: k.rollHead, tail: [[520, 780], [580, 778], [640, 786], [682, 816], [686, 856], [655, 888], [610, 899], [568, 895]], lean: 0.5, down: 0.85, face: 2.2, arm: { fl: { S: [272 + x, 616], H: [338 + x, 566], l: [66, 58], w: by([72, 70, 64, 54]), bend: 1 }, fr: { S: [204 + x, 716], H: [246 + x, 692], l: [66, 66], w: by([78, 78, 68, 56]), bend: 1 } },
      leg: { bl: L([[486 + x, 662], [500 + x, 640], [548 + x, 672], [580 + x, 700]], by([124, 116, 70, 46]), [584 + x, 704], { sole: 1, dir: -1.48 }), br: L([[392 + x, 800], [428 + x, 790], [490 + x, 822], [514 + x, 826]], by([128, 118, 72, 46]), [516 + x, 828], { sole: 1, dir: -1.98, left: 0, cap: 2.2 }) } },
    // "Play tumble": upside down on the shoulders, the crown on the grass and all four paws in the air
    over: july ? { x: 24, spine: [[700, 690, 98], [636, 726, 106], [530, 748, 116], [424, 752, 116], [346, 742, 104]], head: [262, 742, -2.62], tail: [[716, 772], [816, 780], [852, 812], [872, 850], [860, 880], [820, 892], [780, 896], [740, 896]], lean: 0.92, down: 1, face: 2.2, arm: { fl: { S: [330, 672], H: [318, 560], l: [66, 62], w: by([78, 76, 66, 54]), bend: 1 }, fr: { S: [430, 760], H: [520, 660], l: [72, 66], w: by([90, 86, 70, 56]), bend: -1 } },
      leg: { bl: L([[590, 680], [578, 630], [572, 580], [552, 526]], by([124, 104, 72, 54]), [552, 526], { mitt: 1, up: 1 }), br: L([[716, 716], [738, 668], [752, 612], [790, 566]], by([140, 124, 76, 54]), [790, 566], { mitt: 1, up: 1, left: 0, cap: 2.2 }) } }
      : { x: 0, spine: [[716, 610, 96], [696, 690, 104], [628, 746, 112], [528, 758, 112], [444, 748, 98]], head: [282, 742, -2.23], tail: [[798, 596], [846, 572], [884, 530], [902, 478], [896, 424], [868, 378], [824, 346], [772, 334]], lean: 0.5, down: 0.85, face: 2.2, arm: { fl: { S: [404, 650], H: [306, 540], l: [84, 78], w: by([82, 78, 66, 54]), bend: 1 }, fr: { S: [486, 780], H: [536, 662], l: [84, 76], w: by([90, 86, 70, 56]), bend: -1 } },
      leg: { bl: L([[590, 610], [560, 540], [526, 470], [484, 410]], by([124, 112, 74, 54]), [484, 410], { mitt: 1, up: 1 }), br: L([[728, 620], [744, 548], [742, 486], [700, 440]], by([150, 136, 78, 54]), [700, 440], { mitt: 1, up: 1, left: 0, cap: 2.2 }) } },
    // "Tug of war": on the hind legs, leaning forward, both paws over the rope
    haul: { x: 100, spine: [[566, 668, 104], [522, 616, 108], [448, 566, 108], [356, 520, 102], [300, 510, 92]], head: [240, 330, 0], tail: [[636, 634], [690, 606], [732, 562], [734, 518], [724, 475], [718, 431], [734, 392], [774, 379]], lean: 0.45, down: 0, face: 0.2, arm: { fl: { S: [232, 546], H: [118, 582], l: [78, 72], w: by([80, 78, 66, 54]), bend: -1, bent: -0.75 }, fr: { S: [356, 566], H: [216, 612], l: [92, 82], w: by([98, 92, 74, 58]), bend: -1, bent: -0.6 } },
      leg: { bl: L([[444, 722], [430, 770], [424, 826], [374, 862]], by([124, 112, 70, 56]), [360, 893], { up: 1 }), br: L([[572, 716], [566, 770], [606, 828], [574, 876]], by([146, 140, 78, 60]), [560, SOLE], { left: 0.06 }) } },
  };
  { const q = all.haul, go = <T extends number[]>(p: T): T => { const v = turn([(p[0] - 566) * 0.95, (p[1] - 700) * 0.93] as V, -0.17); return [566 + v[0], 700 + v[1], ...p.slice(2)] as unknown as T; }; q.spine = q.spine.map(go); q.head = go(q.head); for (const f of ['fl', 'fr'] as const) q.arm[f] = { ...q.arm[f], S: go(q.arm[f].S), H: go(q.arm[f].H) }; } // she leans well forward
  for (const n in all) all[n as 'sit'] = placed(all[n as 'sit']); return all;
}
const RESTS: Partial<Record<Mum, ReturnType<typeof rests>>> = {};

// ---------------------------------------------------------------- drawing
/** Paws standing at (0, 0): the outline from the instep round the toes to the heel, and the lines between the toes. */
const PAWS = { front: { edge: [[-26, -44], [-44, -40], [-55, -26], [-54, -9], [-40, -1], [-10, 0.5], [12, -3], [25, -17], [30, -44]] as P[], toes: [[[-37, -28], [-45, -15], [-39, -2]], [[-12, -28], [-21, -14], [-15, -1]]] as P[][] }, back: { edge: [[-22, -39], [-34, -34], [-42, -22], [-41, -7], [-27, -0.5], [0, 0.5], [20, -3], [28, -16], [29, -39]] as P[], toes: [[[-25, -26], [-32, -14], [-27, -2]], [[-2, -26], [-9, -13], [-4, -1]]] as P[][] } };
/** A closed fist, after "Determined pep talk": along the arm and across it; the fingers fold over towards the face, the thumb beside them. */
const FIST: V[] = [[-6, 29], [8, 32], [18, 40], [30, 45], [42, 41], [48, 31], [60, 20], [66, 0], [62, -22], [48, -38], [28, -43], [8, -38], [-6, -30]], FOLDS: V[][] = [[[63, 8], [55, 17], [44, 20], [34, 14]], [[45, -21], [46, -4], [38, 7], [27, 2], [28, -10]], [[22, -19], [13, -6], [16, 9], [28, 14]]];
const SOCK = [0.6, -4.6, 3.2, -2, 5, -5.6, 2.4, -3.6, 4.4, -1.8, 3.4, -4, 1.2];

/** One leg or arm with its paw, as a single shape. The line around it is drawn first, on its own, so that the body can cover the part that grows out of it. */
function limb(c: Pen, m: Limb, who: Mum, front: boolean, far: boolean, only: 'line' | 'fill' | 'all' | 'edge', trunk?: () => void) {
  const cat = who === 'malu', fine = points(m.mid as P[], 12), n = fine.length - 1, wide = (i: number) => { const g = (i / n) * (m.w.length - 1), j = min(floor(g), m.w.length - 2); return lerp(m.w[j], m.w[j + 1], smooth(g - j)) / 2; };
  const kind = PAWS[front ? 'front' : 'back'], z = far ? 0.94 : 1, put = (p: P[]): P[] => p.map(q => { const v = turn([q[0] * z, q[1] * z], -m.a); return [m.foot[0] + v[0], m.foot[1] + v[1], q[2]] as P; });
  const sole = m.sole > 0.5, hand = !sole && m.palm > 0.5, mitt = !sole && !hand && m.mitt > 0.5, fist = mitt && m.fist > 0.5, end = fine[n], g = sole ? m.dir : atan2(end[1] - fine[n - 7][1], end[0] - fine[n - 7][0]) + (mitt ? m.bent : 0), base: V = sole ? m.foot : [end[0], end[1]];
  const at = (u: number, v: number): V => [base[0] + cos(g) * u - sin(g) * v, base[1] + sin(g) * u + cos(g) * v], ring = (u: number, v: number, r: number) => { const p = at(u, v); disc(c, p[0], p[1], r); };
  const [A, B] = tube(m.mid, m.w), k = A.length - 1, side = (u: number, s: number): P => { const f = clamp(u, 0, 1) * k, i = min(floor(f), k - 1), e = f - i, q = (l: P[], x: 0 | 1) => lerp(l[i][x], l[i + 1][x], e); return [lerp(q(B, 0), q(A, 0), s), lerp(q(B, 1), q(A, 1), s)]; }; // s: 0 the front of the leg, 1 the back
  let long = 0; for (let i = 1; i <= n; i++) long += hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
  const tufts = (cat ? (far && !m.mitt ? [] : front ? [0.4, 0.49] : m.sole > 0.5 || m.mitt > 0.5 ? [] : [0.3, 0.38]) : front ? [0.3, 0.38, 0.52, 0.62, 0.74, 0.84, 0.94] : [0.26, 0.36, 0.5, 0.6, 0.72, 0.84, 0.93]).map((u, i): P[] => { const p = side(u, 0.97), q = side(min(1, u + 0.05), 0.97), l = hypot(q[0] - p[0], q[1] - p[1]) || 1, d: V = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], O = side(u, 0.5), w = hypot(p[0] - O[0], p[1] - O[1]) || 1, e: V = [(p[0] - O[0]) / w, (p[1] - O[1]) / w], s = cat ? 6.5 - i * 1.5 : (i % 2 ? 7 : 11) - i * 0.35; return [[p[0] - d[0] * s * 1.7, p[1] - d[1] * s * 1.7], [p[0] + d[0] * s * 1.1 + e[0] * s * 0.85, p[1] + d[1] * s * 1.1 + e[1] * s * 0.85], [p[0] + d[0] * s * 0.2 - e[0] * s * 0.6, p[1] + d[1] * s * 0.2 - e[1] * s * 0.6]]; });
  const shape = () => {
    fine.forEach((p, i) => disc(c, p[0], p[1], wide(i)));
    for (const q of tufts) { const s = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); (s < 0 ? q : [q[0], q[2], q[1]]).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
    if (sole) { for (let i = 0; i <= 10; i++) ring(i * 10, 0, lerp(23, 29, smooth(i / 10))); for (const [u, v, r] of [[112, -17, 13], [119, 0, 14], [112, 17, 13]]) ring(u, v, r); }
    else if (hand) { ring(24, 0, 36); for (const v of [-25, 0, 25]) ring(v ? 46 : 56, v, 16); }
    else if (fist) trace(c, FIST.map(q => at(q[0], q[1])) as P[], true);
    else if (mitt) { ring(14, 0, 33); ring(28, 0, 31); for (const v of [-15, 0, 15]) ring(v ? 43 : 48, v, 14); }
    else trace(c, put(kind.edge), true);
  };
  if (only === 'line' || only === 'all') { c.beginPath(); shape(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); if (only === 'line') return; }
  if (only !== 'edge') {
  const dark = far && !front && m.up < 0.5 && !sole, inner = far && front && m.up < 0.5, fold = front ? smooth((long - 90) / 60) : 1; c.beginPath(); shape(); c.fillStyle = dark ? SKIN.far : FUR; c.fill();
  c.save(); c.beginPath(); shape(); c.clip();
  if (cat) {
    const bar = (u: number, from: number, to: number, w: number) => area(c, [side(u - w * 0.55, from), side(u - w * 0.3, lerp(from, to, 0.5)), side(u + w * 0.2, lerp(from, to, 0.92)), side(u + w * 0.5, to), sharpen(side(u + w * 0.62, lerp(from, to, 0.86))), side(u + w * 0.55, lerp(from, to, 0.7)), sharpen(side(u + w * 0.68, lerp(from, to, 0.62))), side(u + w * 0.6, from)], STRIPE);
    if (front) { c.save(); c.globalAlpha *= fold; for (const u of far ? [0.32, 0.5] : [0.3, 0.47, 0.64]) bar(u, 1.25, 0.36, 0.125); c.restore(); } else for (const u of far ? [0.42] : [0.3, 0.46]) bar(u, -0.25, 0.56, 0.135);
    if (long < 40) { c.fillStyle = WHITE; c.fillRect(-3000, -3000, 8000, 8000); } const sock = 1 - (front ? 24 : 40) / max(long, 80), edge = SOCK.map((e, i) => side(sock + e / long, -0.1 + (i * 1.2) / (SOCK.length - 1))); // the white sock with its furry edge
    c.beginPath(); edge.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); const h = atan2(end[1] - fine[n - 7][1], end[0] - fine[n - 7][0]), out = (u: number, v: number): V => [end[0] + cos(h) * u - sin(h) * v, end[1] + sin(h) * u + cos(h) * v]; for (const q of [side(1, 1.3), out(200, 170), out(200, -170), side(1, -0.3)]) c.lineTo(q[0], q[1]); c.closePath(); c.save(); c.clip(); c.beginPath(); fine.forEach((p, i) => { if (i > n * 0.5) disc(c, p[0], p[1], wide(i) + 2); }); c.fillStyle = WHITE; c.fill(); c.restore();
    c.fillStyle = WHITE; c.beginPath(); if (sole) for (let i = 0; i <= 12; i++) ring(i * 10, 0, 34); else if (hand) { ring(20, 0, 42); ring(48, 0, 44); } else if (fist) { ring(18, 0, 46); ring(38, 0, 48); } else if (mitt) { ring(18, 0, 38); ring(38, 0, 34); } else trace(c, put(kind.edge), true); c.fill();
  }
  if (long > 90 && !dark) { c.save(); c.globalAlpha *= fold * (cat ? 0.8 : 1); for (const [i, [u, s]] of ONLEG.entries()) for (const e of [0, 1]) { const v = s + e * 0.12, w = u + e * 0.04, l = (0.13 - e * 0.045) * (180 / max(long, 120)); if (cat ? i === 1 || i === 3 : i !== 2) ink(c, [side(w, v), side(w + l * 0.5, v + (i % 2 ? 0.05 : -0.03)), side(w + l, v + 0.05)], cat ? 1.8 : 2, 0.5, 0.5, cat ? 'rgb(222,126,48)' : FAINT); } c.restore(); }
  dim(c, () => {
    if (!sole && !mitt && !hand && fold > 0) { c.save(); c.globalAlpha *= fold; ink(c, A.slice(floor(k * (inner ? 0 : front ? 0.35 : 0.12))).filter((_, i) => i % 3 === 0), inner ? 56 : 24, inner ? 0 : 0.5, 0.2, cat && inner ? 'rgb(226,176,150)' : SHADE); c.restore(); } if (dark) { c.fillStyle = cat ? 'rgb(244,232,222)' : 'rgb(250,242,234)'; c.fillRect(-3000, -3000, 7000, 7000); }
    if (sole && only === 'all') { c.beginPath(); const e = [at(20, 40), at(20, 12), at(90, 16), at(100, 40)]; e.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = SHADE; c.fill(); }
  });
  if (!sole && !hand && !mitt) along(c, put(kind.edge.slice(3)), 13, SHADE);
  c.restore();
  if (only === 'fill' && sole) { // the whole sole lies on top of the thigh and the belly
    const path = () => { c.beginPath(); for (let i = 3; i <= 10; i++) ring(i * 10, 0, lerp(23, 29, smooth(i / 10))); for (const [u, v, r] of [[112, -17, 13], [119, 0, 14], [112, 17, 13]]) ring(u, v, r); }; path(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); path(); for (let i = 1; i <= 3; i++) ring(i * 10, 0, 21); c.fillStyle = cat ? WHITE : FUR; c.fill();
    c.save(); path(); c.clip(); const e = [at(14, 40), at(14, 14), at(90, 17), at(100, 40)]; c.beginPath(); e.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = SHADE; c.fill(); c.restore();
  }
  const PAD = cat ? 'rgb(238,150,140)' : 'rgb(122,88,72)', RIMS = cat ? 'rgb(150,70,56)' : 'rgb(78,48,38)', pad = (u: number, v: number, a: number, b: number) => { const p = at(u, v); c.beginPath(); c.ellipse(p[0], p[1], a, b, g, 0, 7); c.fillStyle = PAD; c.fill(); c.strokeStyle = RIMS; c.lineWidth = 1.8; c.stroke(); };
  if (hand) { const p = [at(6, 0), at(12, -14), at(24, -10), at(30, 0), at(24, 10), at(12, 14)] as P[]; area(c, p, PAD); c.beginPath(); trace(c, p, true); c.strokeStyle = RIMS; c.lineWidth = 1.8; c.stroke(); for (const v of [-24, -9, 9, 24]) pad(abs(v) > 15 ? 38 : 52, v, 8, 6.4); }
  else if (sole) { const p = [at(66, 0), at(72, -15), at(86, -11), at(92, 0), at(86, 11), at(72, 15)] as P[]; area(c, p, PAD); c.beginPath(); trace(c, p, true); c.strokeStyle = RIMS; c.lineWidth = 1.8; c.stroke(); for (const v of [-16, 0, 16]) pad(v ? 106 : 114, v, 8.4, 6); for (const v of [-9, 9]) ink(c, [at(130, v), at(116, v * 0.9)] as P[], 2.8, 0, 0.7); }
  else if (fist) for (const l of FOLDS) ink(c, l.map(q => at(q[0], q[1])) as P[], 3.2, 0.3, 0.3);
  else if (mitt) for (const v of [-8, 8]) ink(c, [at(61, v * 1.05), at(46, v * 1.15), at(33, v)] as P[], 3.2, 0, 0.7);
  else for (const q of kind.toes) ink(c, put(q), 3.2, 0.6);
  }
  if (trunk) inside(c, trunk, () => { // on the body only the lines that run out upwards
    const [l, r] = A[floor(k / 2)][0] < B[floor(k / 2)][0] ? [A, B] : [B, A], run = (e: P[], from: number, cap: number) => { let q = e.slice(floor(k * from), floor(k * (front && (mitt || hand) ? 0.42 : front || sole ? 1 : 0.9)) + 1).filter((_, i, a) => i % 2 === 0 || i === a.length - 1) as P[]; if (cap > 0.05) { const [x, y] = m.mid[0], R = m.w[0] / 2, a0 = atan2(e[0][1] - y, e[0][0] - x), arc = Array.from({ length: 9 }, (_, i) => { const b = a0 + (cap * (8 - i)) / 8; return [x + R * cos(b), y + R * sin(b)] as P; }); q = [...arc.slice(0, -1), ...q]; } if (q.length > 3) ink(c, q, LW * 1.05, cap > 0.05 ? 0.3 : 0.45); };
    if (m.left >= 0) run(l, m.left, m.cap); if (m.right >= 0) run(r, m.right, 0);
  });
  if (!far && !hand && !mitt && !sole && m.up > 0.3 && trunk) inside(c, trunk, () => ink(c, put(kind.edge), LW * smooth((m.up - 0.3) / 0.3)));
}
/** The paw at the end of a limb once more, on top of what was drawn since. */
function onTop(c: Pen, m: Limb, who: Mum, front: boolean, far: boolean, r = 72) {
  const e = m.mid[3], d = atan2(e[1] - m.mid[2][1], e[0] - m.mid[2][0]), x = m.sole > 0.5 ? m.foot[0] + cos(m.dir) * 60 : m.mitt > 0.5 || m.palm > 0.5 ? e[0] + cos(d) * 26 : m.foot[0] - 6, y = m.sole > 0.5 ? m.foot[1] + sin(m.dir) * 60 : m.mitt > 0.5 || m.palm > 0.5 ? e[1] + sin(d) * 26 : m.foot[1] - 22;
  for (const [only, more] of [['line', 0], ['fill', 2.5]] as ['line' | 'fill', number][]) { c.save(); c.beginPath(); c.arc(x, y, r + more, 0, 7); c.clip(); limb(c, m, who, front, far, only); c.restore(); }
}

// what is painted on the fur, as it lies on the standing body of the rigging sheet
const STRIPES: P[][] = [
  [[446, 505], [445, 540], [462, 590], [470, 636], [474, 642], [480, 634], [488, 588], [483, 548], [470, 505]], [[494, 505], [502, 533], [524, 578], [533, 628], [538, 634], [544, 626], [554, 578], [550, 545], [534, 505]], [[560, 505], [570, 530], [590, 572], [597, 622], [601, 628], [607, 618], [620, 572], [612, 545], [592, 505]],
  [[640, 540], [652, 566], [660, 600], [648, 640], [632, 664], [642, 664], [668, 640], [684, 612], [690, 590], [676, 560]], [[712, 650], [690, 668], [668, 688], [652, 702], [672, 703], [700, 696], [716, 690]], [[384, 580], [392, 602], [394, 620], [404, 612], [418, 590], [420, 572]]];
const SADDLE: P[] = [[486, 548], [510, 552], [540, 546], [566, 552], [578, 560], [586, 582, 1], [577, 580, 1], [586, 594], [594, 606, 1], [584, 604], [593, 624], [592, 648], [582, 664], [572, 668, 1], [566, 656, 1], [562, 682], [546, 698], [532, 702], [518, 700], [506, 692, 1], [512, 706, 1], [496, 700], [480, 678], [477, 655], [478, 645, 1], [486, 652, 1], [480, 632], [480, 620, 1], [490, 634, 1], [489, 606], [482, 582, 1], [492, 584, 1], [486, 566]];
const RUMP: P[] = [[606, 560], [630, 545], [664, 556], [700, 600], [722, 690], [716, 716], [704, 702], [690, 702], [676, 686, 1], [676, 696, 1], [656, 682], [642, 656], [638, 634, 1], [648, 640, 1], [638, 616], [622, 604, 1], [640, 608, 1], [628, 584]];

const FURRY = { stripes: STRIPES.map((s, i) => ragged(s, 4.2, 13, 0.2, 0.9, i * 40)), saddle: ragged(SADDLE, 6.5, 17, 0.3, 0.9, 7), rump: ragged(RUMP, 6.5, 18, 0.3, 0.85, 90) };
const HAIR: Record<Mum, P[][]> = {
  malu: hairs(9, [430, 610, 660, 700], 24, 0.55, 0.83, 3),
  july: [...hairs(20, [390, 590, 690, 740], 30, 0.4, 0.92, 11, (x, y) => !(x > 466 && x < 610 && y < 705)), ...hairs(12, [262, 610, 372, 735], 32, 0.1, 0.99, 31, undefined, 1)],
};
const PEEP: V[] = [[640, 640], [660, 604], [663, 562], [656, 519], [652, 476], [658, 434], [680, 400], [716, 386]];
/** The toy block beside the box: its top, two colours on each side, and a dot on top. */
const BRICK: Record<Mum, string[]> = { malu: ['rgb(247,205,120)', 'rgb(126,192,184)', 'rgb(198,206,96)', 'rgb(232,122,132)', 'rgb(126,140,190)', 'rgb(243,176,104)'], july: ['rgb(247,212,96)', 'rgb(230,110,104)', 'rgb(222,92,90)', 'rgb(112,180,188)', 'rgb(92,162,176)'] };
const ONLEG: V[] = [[0.2, 0.35], [0.31, 0.62], [0.43, 0.3], [0.56, 0.58], [0.68, 0.34], [0.8, 0.6]];

export interface Tools extends CatTools { butterfly: (c: Pen, o: Pose, t: number) => void; tail: (c: Pen, o: Pose, t: number, line: P[], thin?: number) => void }
export function drawMum(c: Pen, o: Pose, t: number, flip: number, who: Mum, tools: Tools) {
  dress(SKINS[who]); const cat = who === 'malu', kit = KITS[who]; if (o.rush > 0.01 && cat) o = { ...o, mouth: max(o.mouth, min(0.42, 2.4 * o.rush)) } as Pose;
  if (o.tick > 0.02) o = { ...o, lid: lerp(o.lid, min(o.lid, -0.3), smooth(o.tick * 2)) } as Pose; // no blinking while she takes fright
  if (o.toy > 0.01) tools.butterfly(c, o, t);
  c.save(); c.translate(MIDDLE - CENTRE * U, GROUND - SOLE * U); c.scale(U, U);
  const shared = (draw: () => void) => { c.save(); c.translate(CENTRE, SOLE); c.scale(Q, Q); c.translate(-205, -349); draw(); c.restore(); }, mx = (x: number) => 205 + (x - CENTRE) / Q, my = (y: number) => 349 + (y - SOLE) / Q, px = (x: number) => CENTRE + (x - 205) * Q, py = (y: number) => SOLE + (y - 349) * Q;
  if (o.curl > 0.015) { // round and round after the tail: seen from all sides, drawn by pupturn.ts in Mittu's dots
    c.translate(CENTRE, SOLE); c.translate(-400, -752); drawTurning(c, o, t, cat ? maluTurn(tools, t) : julyTurn()); c.restore(); return;
  }
  const crate = clamp(o.box, 0, 1); if (crate > 0.02) { nookBack(c, crate); c.save(); { const [l, m, r] = [NOOK.A, NOOK.B, NOOK.C].map(p => p[0]); c.beginPath(); for (const p of [[-3000, -3000], [5000, -3000], [5000, brim(r, crate)], [r, brim(r, crate)], [m, brim(m, crate)], [l, brim(l, crate)], [-3000, brim(l, crate)]]) c.lineTo(p[0], p[1]); c.closePath(); c.clip(); } }

  const R = (RESTS[who] ??= rests(kit, !cat)), up = smooth(clamp(o.up, 0, 1)), plop = smooth(clamp(o.plop, 0, 1)), roll = clamp(abs(o.roll) / 1.5, 0, 1), sit = clamp(o.sit, 0, 1), lie = clamp(o.lie, 0, 1), over = clamp(o.over, 0, 1), haul = smooth(clamp(o.haul, 0, 1));
  let f = stand(o, kit, crate); const S = o, tread = (q: Frame, v: number): Frame => { const w = (n: number) => 26 * sin(PI * smooth(clamp(v * 1.7 - 0.7 * n, 0, 1))); if (v > 0 && v < 1) for (const [n, l] of [q.legs.bl, q.legs.br].entries()) { l.foot[1] -= w(n); l.mid[3][1] -= w(n); } return q; }; // the hind paws step to their new place
  if (sit > 0 && up < 1 && plop < 1 && roll < 1) f = tread(mixF(f, rest(S, kit, R.sit), smooth(sit)), sit); if (lie > 0 && roll < 1) f = mixF(f, rest(S, kit, R.curl, true), smooth(lie)); if (up > 0) f = tread(mixF(f, rest(S, kit, R.up), up), up); if (plop > 0) f = mixF(f, rest(S, kit, R.plop), plop); if (haul > 0) f = tread(mixF(f, rest(S, kit, R.haul), haul), haul); if (roll > 0) f = mixF(f, rest(S, kit, R.roll, true), smooth(roll)); if (over > 0) f = mixF(f, rest(S, kit, R.over, true), over);
  const { legs, head: h } = f, curled = lie > 0.5 && roll < 0.5;
  if (crate > 0.9) for (const [k, x] of [['fl', 304], ['fr', 448]] as [F, number][]) { const s = k === 'fl' ? 1 : -1, y = brim(x) - 2 + (1 - clamp(o[k + 'y'] / 0.6, 0, 1)) * 190, q: V = [x, y + 22]; legs[k] = { ...LIMB, mid: [[q[0] + 34 * s, q[1] + 170], [q[0] + 24 * s, q[1] + 120], [q[0] + 10 * s, q[1] + 62], [q[0] + 2, q[1] - 29]], w: [90, 86, 76, 64].map(w => w * kit.thick), foot: q, a: -0.14 }; }
  if (crate > 0.02 && cat) { const v = smooth(clamp(-o.hp / 1.08, 0, 1)) * crate, low = max(0, -o.hy - 0.44) * UNIT; f.tail = swing(f.tail, PEEP.map(p => [p[0], p[1] + low] as V), v); } // her tail looks out of the box behind her

  // the spine as a row of slices; at(u, s) is a place on it: u counts from the rump to the chest, s goes from the belly side to the back
  const mids = points(f.spine.map(p => [p[0], p[1]] as P), 8), n = mids.length - 1, rad = (i: number) => { const g = clamp(i / 8, 0, 4), j = min(floor(g), 3); return lerp(f.spine[j][2], f.spine[j + 1][2], g - j); };
  const at = (u: number, s: number): P => { const g = clamp(u, 0, 4) * 8, i = min(floor(g), n - 1), e = g - i, p = mids[i], q = mids[i + 1], a = mids[max(0, i - 2)], b = mids[min(n, i + 3)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], r = rad(g), over = u < 0 ? u : u > 4 ? u - 4 : 0; return [lerp(p[0], q[0], e) - d[1] * s * r + d[0] * over * 66, lerp(p[1], q[1], e) + d[0] * s * r + d[1] * over * 66]; };
  const round = (u: number, deg: number): P => { const a = (deg * PI) / 180 + f.face; return at(u, abs(a) < PI / 2 ? sin(a) : a > 0 ? 1.06 : -1.06); };
  const skin = (p: P[]): P[] => p.map(q => { const B = kit.spine; let i = 0; while (i < 3 && q[0] < B[i + 1][0]) i++; const e = (B[i][0] - q[0]) / (B[i][0] - B[i + 1][0]), u = i + e, w = clamp(e, 0, 1), y = lerp(B[i][1], B[i + 1][1], w), r = lerp(B[i][2], B[i + 1][2], w), s = (y - q[1]) / r, a = asin(clamp(s, -1, 1)) + f.face, v = at(u, abs(a) < PI / 2 ? sin(a) * max(1, abs(s)) : a > 0 ? 1.08 : -1.08); return [v[0], v[1], q[2]] as P; });
  const chest = f.spine[4], neck = points([[chest[0], chest[1]], f.neck, [lerp(f.neck[0], h.x, 0.6), lerp(f.neck[1], h.y, 0.6)]] as P[], 6), free = clamp(1 - lie - roll, 0, 1);
  const fringe: P[][] = []; const hair = (x: number, y: number, r: number, a: number, s: number, down = 1) => { const e = 0.16 * down; fringe.push([[x + cos(a + e) * (r - 3), y + sin(a + e) * (r - 3)], [x + cos(a - e * 0.75) * (r + s), y + sin(a - e * 0.75) * (r + s)], [x + cos(a - e * 0.7) * (r - 5), y + sin(a - e * 0.7) * (r - 5)]]); };
  if (free > 0.5) { const [x, y, r] = chest; if (cat) { hair(x, y, r, PI - 0.02, 9); hair(x, y, r, PI - 0.17, 12); hair(x, y, r, PI - 0.32, 8); hair(x, y, r, PI - 0.92, 7); } else [0.3, 0.12, 0, -0.3, -0.42, -0.72, -0.98].forEach((a, i) => hair(x, y, r, PI + a, [9, 9, 17, 10, 19, 13, 16][i])); }
  if (!cat) { const [x, y, r] = f.spine[0]; if (roll < 0.5) [-0.28, -0.1, 0.12, 0.26, 0.5, 0.66].forEach((a, i) => hair(x, y, r, a, [7, 12, 8, 14, 11, 8][i], -1)); for (const [u, s, w] of [[0.5, 0.07, 0.16], [0.7, 0.13, 0.2], [1.35, 0.06, 0.2], [2.0, 0.09, 0.24], [2.2, 0.14, 0.2], [2.85, 0.07, 0.2], [3.05, 0.13, 0.22], [3.5, 0.08, 0.16]]) fringe.push([at(u - w, -0.97), at(u + 0.12, -1 - s), at(u + 0.08, -0.94)]); }
  const body = () => { mids.forEach((p, i) => disc(c, p[0], p[1], rad(i))); for (const q of fringe) { const s = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); (s < 0 ? q : [q[0], q[2], q[1]]).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); } };
  const trunk = () => { body(); neck.forEach((p, i) => disc(c, p[0], p[1], lerp(chest[2] * 0.96, cat ? 72 : 88, i / (neck.length - 1)))); };

  const tail = () => { if (cat) catTail(c, { ...o, tailS: o.tailS * 0.62 * (1 - 0.8 * lie), tailP: o.tailP * (1 - f.down), tailF: o.tailF * (1 - 0.8 * f.down), tailC: o.tailC * (1 - f.down) } as Pose, t, f.tail.map(p => [p[0], curled ? min(p[1], SOLE - 26) : p[1]] as P), LW * 1.1);
    else { const r = f.tail[0], K = 1.18; c.save(); c.scale(K, K); fluffTail(c, [r[0] / K, r[1] / K], o, t, f.lean - 0.12, clamp(max(o.rush, over), 0, 1), f.down * (1 - over), (SOLE - 34) / K, (LW * 1.1) / K); c.restore(); } };
  /** A lifted arm in front of the body: its line stops at the shoulder, where it grows out of the fur. */
  const above = (m: Limb, far: boolean) => { const [x, y] = m.mid[0]; c.save(); c.beginPath(); c.rect(-3000, -3000, 8000, 8000); disc(c, x, y, m.w[0] / 2 + LW + 3); c.clip('evenodd'); limb(c, m, who, true, far, 'line'); c.restore(); limb(c, m, who, true, far, 'fill', trunk); };
  if (o.wag > 0.02) shared(() => wag(c, [mx(f.tail[0][0]) + 2, my(f.tail[0][1]) + 2], o.wag)); if (!curled) tail();
  limb(c, legs.bl, who, false, true, 'all'); const faced = f.face > 0.72 && !curled && roll < 0.5; if (!curled) limb(c, legs.fl, who, true, true, faced ? 'line' : 'all'); limb(c, legs.br, who, false, false, 'line'); limb(c, legs.fr, who, true, false, 'line');
  const marks = () => { if (cat) for (const s of FURRY.stripes) area(c, skin(s), STRIPE); else { const s = skin(FURRY.saddle), a = skin([[530, 560]])[0], b = skin([[520, 706]])[0], g = c.createLinearGradient(a[0], a[1], b[0] + 0.1, b[1] + 0.1); g.addColorStop(0, BROWN); g.addColorStop(0.45, BROWN); g.addColorStop(0.85, 'rgb(225,170,108)'); g.addColorStop(1, 'rgb(229,177,114)'); c.beginPath(); trace(c, s, true); c.fillStyle = g; c.fill(); area(c, skin(FURRY.rump), TAN); } };
  c.beginPath(); trunk(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = FUR; c.fill();
  inside(c, trunk, () => {
    if (cat) { const g = c.createLinearGradient(0, f.spine[2][1] - 120, 0, f.spine[2][1] + 120); g.addColorStop(0, 'rgba(255,196,120,.34)'); g.addColorStop(0.5, 'rgba(255,190,110,0)'); g.addColorStop(1, 'rgba(226,126,46,.24)'); c.fillStyle = g; c.fillRect(-3000, -3000, 8000, 8000); }
    marks(); for (const p of HAIR[who]) ink(c, skin(p), cat ? 1.9 : 2.1, 0.5, 0.5, cat ? 'rgb(222,126,48)' : FAINT);
    if (cat) { // white belly and chest, with a furry edge
      const B = [[-0.6, 24], [0.2, 32], [0.8, 38], [1.4, 42], [2, 44], [2.6, 48], [3.1, 60], [3.45, 78], [3.7, 96], [4, 112], [4.5, 122]], wider = roll > 0.5 ? 1.3 : 1, hem = B.map(([u, b]) => [u, Math.min(b * wider, 122)]).flatMap(([u, b], i): P[] => (i > 5 && i < 10 ? [[...round(u, b - 90)].slice(0, 2).concat(1) as unknown as P, [...round(u + 0.09, b - 101)].slice(0, 2).concat(1) as unknown as P] : [round(u, b - 90)])), low = [...B].reverse().map(([u, b]) => round(u, -90 - b * wider));
      c.beginPath(); trace(c, hem); if (f.face < 0.3) for (const p of [at(6.1, 0.9), at(6.1, -1.4), at(2, -1.5), at(-0.8, -1.5)]) c.lineTo(p[0], p[1]); else { const top = at(5.4, 0.4), bot = at(5.4, -0.7); c.lineTo(top[0], top[1]); c.lineTo(bot[0], bot[1]); trace(c, [...low, round(-0.8, -100), round(-0.8, -80)], false, false); } c.closePath(); c.fillStyle = WHITE; c.fill();
      const w = 1 - lie; if (w > 0.4) for (const p of [[[272, 666], [272, 676], [276, 684]], [[278, 676], [283, 686], [289, 692]]] as P[][]) ink(c, skin(p), 2.4 * w, 0.3, 0.3, 'rgb(203,170,148)');
    } else for (const p of [[[400, 610], [394, 632], [384, 652]], [[376, 654], [374, 674], [362, 692]], [[262, 648], [256, 662], [260, 678]], [[284, 690], [290, 708], [302, 718]], [[420, 612], [426, 628], [421, 642]]] as P[][]) ink(c, skin(p), 2.6, 0.4, 0.4, FAINT);
    const soft = (p: P[], k: number) => { for (const [w, a] of [[50, 0.3], [36, 0.45], [20, 0.4]]) { c.save(); c.globalAlpha *= a; along(c, p, w * k, SHADE); c.restore(); } };
    const under = Array.from({ length: 9 }, (_, i) => at(-0.2 + i * 0.55, -1)), topside = Array.from({ length: 7 }, (_, i) => at(0.3 + i * 0.5, 1));
    c.save(); c.globalAlpha *= clamp(1.15 - f.face * 1.25, 0.12, 1); if (roll < 0.5) soft(under, 1); c.restore(); if (roll > 0.5) soft(under, 1.35);
    for (let i = 0; i < 16; i++) { const u = (i + 0.7 * chance(i + 9)) * 0.27, l = 0.13 + 0.12 * chance(i), d = 0.1 + 0.14 * chance(i * 3 + 1); if (cat ? f.face > 0.3 || u > 3 || i % 2 : f.face > 0.8) continue; ink(c, [at(u, -0.6), at(u + l * 0.35, -0.68 - d * 0.5), at(u + l, -0.66 - d)], cat ? 4 : 6.5, 0.35, 0.75, cat ? WHITE : FUR); } // light hairs hang into the shade of the belly
    if (cat && roll < 0.5) { c.save(); c.globalAlpha *= 0.55; along(c, topside, 14, LIGHT, false); c.restore(); }
    if (cat) for (let i = 0; i < 15; i++) { const x = 412 + 240 * chance(i * 3 + 4), y = 556 + 130 * chance(i * 7 + 3), l = 11 + 8 * chance(i); ink(c, skin([[x, y], [x + l * 0.35, y + l * 0.55], [x + l * 0.5, y + l]]), 1.8, 0.5, 0.5, i % 3 ? 'rgba(255,208,142,.95)' : 'rgb(222,126,48)'); }
    dim(c, () => { const e = f.spine[0]; c.beginPath(); c.arc(e[0], e[1], e[2] + 30, -0.5, 1); c.strokeStyle = SHADE; c.lineWidth = 74; if (free > 0.6) c.stroke(); c.save(); c.translate(h.x, h.y); c.rotate(h.r); c.beginPath(); c.ellipse(8, 16, kit.wide * 1.02, kit.chin * 1.24, 0, 0, 7); c.fillStyle = SHADE; c.fill(); c.restore(); }); // the shadow of the head
  });
  limb(c, legs.br, who, false, false, 'fill', trunk); if (sit + up + plop + roll + lie < 0.5) { /* what is painted on the back runs on over the thigh */ c.save(); c.beginPath(); body(); c.clip(); c.beginPath(); const m = legs.br; disc(c, m.mid[0][0], m.mid[0][1], m.w[0] / 2 + 2); disc(c, m.mid[1][0], m.mid[1][1], m.w[1] / 2 - 4); c.clip(); marks(); c.restore(); limb(c, legs.br, who, false, false, 'edge', trunk); }
  if (sit + up + plop > 0.5 && roll < 0.5) limb(c, legs.br, who, false, false, 'fill', trunk);
  if (curled) limb(c, legs.fl, who, true, true, 'all'); else if (faced) above(legs.fl, true);
  const near = (m: Limb) => { const e = m.mid[3]; return hypot((e[0] - h.x) / 1.15, e[1] - h.y) < kit.chin + 96; };
  const raised = (m: Limb) => m.up > 0.45 && crate < 0.02;
  // the neck wear lies round the neck, also when the head goes down
  const wear = () => { const H = kit.head, N = kit.neck, lay = wrapped(atan2(f.neck[1] - h.y, f.neck[0] - h.x) - atan2(N[1] - H[1], N[0] - H[0])), g = clamp(lay * 0.8, -1.5, 0.7); c.save(); c.translate(h.x, h.y); c.rotate(lerp(lerp(g, h.r, 0.25), -1.5, over)); if (over > 0) c.scale(lerp(1, -1, smooth((over - 0.3) / 0.4)), 1); if (cat) scarf(c, o, t); else collar(c, -g - o.flopS * 0.3 + 0.05 * sin(t * 3)); c.restore(); };
  if (raised(legs.fr) || curled || roll > 0.5) { if (near(legs.fr) && !curled && roll < 0.5) { wear(); above(legs.fr, false); } else { above(legs.fr, false); wear(); } }
  else { limb(c, legs.fr, who, true, false, 'fill', trunk); wear(); }
  c.save(); c.translate(h.x, h.y); c.rotate(h.r); if (cat) maluHead(c, o, t, flip, tools); else julyHead(c, o, t, flip); c.restore();
  // paws that are in front of the face, and the things they hold
  if (crate < 0.02 && !curled) { if (raised(legs.fl) && near(legs.fl) && (o.palmL < 0.5 || up < 0.5)) onTop(c, legs.fl, who, true, true); if (raised(legs.fr) && near(legs.fr)) onTop(c, legs.fr, who, true, false, 80); }
  if (curled) { limb(c, legs.fr, who, true, false, 'fill'); tail(); }
  if (crate > 0.02) { c.restore(); nookFront(c, crate, BRICK[who]); for (const k of ['fl', 'fr'] as F[]) if (crate > 0.9 && o[k + 'y'] > 0.3) { const [x, y] = legs[k].foot; limb(c, { ...legs[k], mid: [[x + 4, y - 38], [x + 3, y - 35], [x + 2, y - 32], [x + 2, y - 29]], w: [58, 58, 58, 58] }, who, true, false, 'all'); } }
  if (o.rope > 0.02) { if (cat && haul > 0.02) { const g = (m: Limb): P => { const e = m.mid[3], a = atan2(e[1] - m.mid[2][1], e[0] - m.mid[2][0]) + m.bent; return [mx(e[0] + cos(a) * 26), my(e[1] + sin(a) * 26)]; }; shared(() => hung(c, g(legs.fl), g(legs.fr), o.rope, clamp(o.taut, 0, 1), t)); if (o.rope > 0.5) { onTop(c, legs.fl, who, true, true, 56); onTop(c, legs.fr, who, true, false, 56); } } else if (cat) { const g = (m: Limb): P => [mx(m.foot[0] - 14), my(m.foot[1] - 22)]; shared(() => rope(c, g(legs.fl), g(legs.fr), o.rope, clamp(o.taut, 0, 1))); if (o.rope > 0.6) { onTop(c, legs.fl, who, true, true, 50); onTop(c, legs.fr, who, true, false, 50); } } else { const v = turn([-41, 70], h.r); bitten(c, [h.x + v[0], h.y + v[1]], o.rope, clamp(o.taut, 0, 1), h.r, t, SOLE); } }
  if (o.arcs > 0.02) { const m = legs.fl, e = m.mid[3], g = atan2(e[1] - m.mid[2][1], e[0] - m.mid[2][0]), x = e[0] + cos(g) * 24, y = e[1] + sin(g) * 24; c.save(); c.globalAlpha *= 0.75 * clamp(o.arcs, 0, 1); for (const [r, v] of [[62, 0.34], [78, 0.24]]) ink(c, Array.from({ length: 5 }, (_, i) => { const a = PI + 0.25 - v + (i * v) / 2; return [x + cos(a) * r, y + sin(a) * r] as P; }), 3.4, 0.35, 0.35); c.restore(); }
  if (o.yarn > 0.02) shared(() => wool(c, 205 - (o.yarnX * 1335) / 9.7, -((o.yarnX * 1335) / 9.7) / 25, smooth(o.yarn)));
  if (o.skid > 0.02) shared(() => skid(c, [mx(min(legs.fr.foot[0], legs.fl.foot[0])), 346], [mx(legs.br.foot[0]), 344], o.skid, t));
  if (o.tick > 0.02) { // taken by surprise: short lines before Malu's ear, two drops behind July's, and lines beside the shaking head
    c.save(); c.globalAlpha *= clamp(o.tick, 0, 1); const j = 5 * sin(t * 17), T = 'rgb(140,96,68)';
    if (cat) for (const [d, l] of [[0.34, 34], [0.54, 42], [0.75, 34]]) { const a = PI + d, r = 192 + j; ink(c, [[h.x + cos(a) * r, h.y - 6 + sin(a) * r], [h.x + cos(a) * (r + l), h.y - 6 + sin(a) * (r + l)]], 5, 0.3, 0.3, T); }
    else { for (const [x, y, a, l] of [[150, -190, 0.45, 26], [186, -152, 1.05, 24]]) { c.save(); c.translate(h.x + x + j * 0.6, h.y + y - j * 0.6); c.rotate(a); c.beginPath(); c.moveTo(0, -l); c.quadraticCurveTo(12, l * 0.3, 0, l * 0.72); c.quadraticCurveTo(-12, l * 0.3, 0, -l); c.fillStyle = 'rgba(255,253,246,.9)'; c.fill(); c.strokeStyle = T; c.lineWidth = 3.6; c.stroke(); c.restore(); } for (const [r, v] of [[232, 0.16], [250, 0.1]]) ink(c, Array.from({ length: 5 }, (_, i) => { const a = PI - 0.55 - v + (i * v) / 2; return [h.x + cos(a) * (r + j), h.y + sin(a) * (r + j)] as P; }), 3.4, 0.35, 0.35, T); }
    c.restore();
  }
  if (o.zz > 0.02) for (let i = 0; i < 3; i++) { // z z z over the ear
    const v = (t * 0.34 + i / 3) % 1, s = (13 + 13 * v) * 1.1, x = h.x + 110 + 92 * v + 6 * sin(v * 9), y = h.y - 150 - 105 * v; c.save(); c.globalAlpha *= clamp(o.zz, 0, 1) * smooth(v / 0.15) * smooth((1 - v) / 0.25); c.translate(x, y); c.scale(flip, 1); c.rotate(-0.16); const Z: P[] = [[-s * 0.7, -s, 1], [s * 0.7, -s, 1], [-s * 0.7, s, 1], [s * 0.75, s, 1]]; for (const [w, k] of [[10, 'rgba(255,250,238,.9)'], [5.4, 'rgb(150,98,68)']] as [number, string][]) { c.beginPath(); Z.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = k; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); } c.restore();
  }
  c.restore();
}
