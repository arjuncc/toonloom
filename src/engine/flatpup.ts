// Mittu the Shih Tzu puppy, traced from the model sheets (ref-img/mittu, the three-quarter pose of the rigging sheet).
// All numbers are picture dots of that drawing: the puppy looks left and the nearest sole stands on y = 752.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { INK, FUR, SHADE, SKIN, WHITE, GROUND, MIDDLE, trace, area, points, ink, inside, along, dim, reachOut, type P, type Pen } from './flatpen';
import { joint, tube, type SideTools } from './flatside';
import { bitten, boxBack, boxFront, skid, wag, wool, CARD, RIM } from './flatprops';
import { dab, DEEPS, hueOf, PAINTS } from './paint';

type V = [number, number];
/** U: how large one sheet dot is drawn. UNIT: sheet dots in one cat-length. Q: sheet dots of Mittu in one of Minnu's, for the things they share. */
export const PUP = 2.7; const U = PUP, UNIT = 1335 / U, SOLE = 752, CENTRE = 400, Q = 9.7 / U; export const LW = 6.2;
export const TAN = 'rgb(230,184,125)', BROWN = 'rgb(181,131,85)', CREAM = 'rgb(250,243,226)', FAINT = 'rgb(207,174,138)';
const PALE = 'rgb(240,207,160)', DARK = 'rgb(154,102,63)', PAD = 'rgb(233,146,146)', DEEP = 'rgb(66,38,26)';
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]], turn = (p: V | P, a: number): V => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const disc = (c: Pen, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, Math.PI * 2, 0, true); };
const oval = (c: Pen, x: number, y: number, a: number, b: number, colour: string, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = colour; c.fill(); };

// ---------------------------------------------------------------- the head
/** Middle of the head on the sheet. */
export const PX = 245, PY = 225;
export const SKULL: P[] = [[128, 88, 1], [111, 71, 1], [130, 74], [147, 77, 1], [168, 67], [189, 61, 1], [181, 53, 1], [196, 48], [214, 48], [227, 53, 1], [211, 30, 1], [232, 32], [250, 45], [261, 60, 1], [278, 43], [305, 39, 1], [284, 60, 1], [310, 57], [335, 63], [355, 75], [372, 84], [396, 106], [410, 150], [414, 200], [412, 260], [409, 305], [410, 328], [401, 351, 1], [394, 330, 1], [391, 349], [382, 361], [370, 367, 1], [375, 354, 1], [362, 370], [340, 381], [318, 389], [285, 401], [250, 408], [215, 410], [185, 404], [165, 397], [148, 387, 1], [132, 370, 1], [138, 381, 1], [115, 370], [98, 350], [90, 330, 1], [85, 346, 1], [78, 330], [75, 310], [77, 290], [84, 270], [85, 240], [83, 200], [88, 160], [103, 122]];
const FACE: P[] = [[180, 245], [190, 226], [196, 202], [195, 178], [187, 153], [172, 134], [150, 126], [123, 129, 1], [140, 118], [161, 115, 1], [143, 109, 1], [170, 103], [196, 116, 1], [180, 98], [159, 92, 1], [181, 81, 1], [150, 74], [160, 40], [215, 10], [320, 20], [350, 60], [320, 73, 1], [342, 75], [361, 86, 1], [332, 83], [305, 88, 1], [328, 91], [352, 101, 1], [310, 95], [282, 100], [264, 113, 1], [292, 103], [322, 114, 1], [302, 115, 1], [320, 120], [336, 133, 1], [305, 128], [277, 133], [257, 145], [244, 165], [239, 190], [240, 215], [245, 236], [254, 254], [283, 273], [305, 281], [320, 293], [329, 308], [333, 331], [329, 347], [342, 338, 1], [346, 352], [342, 368], [332, 385], [300, 420], [200, 430], [140, 398], [126, 376], [111, 354], [101, 335], [99, 312], [104, 296], [115, 282], [133, 269], [156, 259]];
const EAR_R: P[] = [[366, 84], [388, 78], [408, 74], [411, 78, 1], [402, 91, 1], [424, 95], [444, 109], [447, 113, 1], [440, 117, 1], [454, 134], [474, 153], [507, 169], [506, 174, 1], [493, 176, 1], [507, 197], [512, 220], [507, 244, 1], [498, 216, 1], [499, 240], [490, 264], [471, 284], [460, 300], [459, 322], [446, 333], [424, 330], [405, 318], [394, 300], [388, 270], [388, 235], [391, 200], [387, 172], [377, 143], [363, 124]];
const EAR_L: P[] = [[128, 88], [112, 87], [96, 95], [81, 107, 1], [100, 104, 1], [84, 113], [70, 134], [52, 152], [26, 163, 1], [34, 170], [50, 166, 1], [32, 180], [22, 202], [22, 229, 1], [38, 200, 1], [29, 224], [31, 246], [43, 270], [48, 290], [45, 306], [54, 315], [68, 313], [76, 304], [73, 294], [80, 278], [91, 258], [94, 240], [87, 210], [86, 180], [93, 158], [111, 138], [93, 148], [106, 126], [125, 109]];
/** How far a face that looks straight ahead has slid over, compared with the drawing. f: 0 as drawn, 1 straight ahead. */
const SLIDE = [[75, 0], [101, 0.5], [147, 0.75], [195, 1], [240, 0.75], [303, 0.2], [333, 0], [420, 0]];
const slide = (x: number, y: number, f: number) => { if (f <= 0 || x <= 75 || x >= 333) return x; let i = 0; while (x > SLIDE[i + 1][0]) i++; const k = (x - SLIDE[i][0]) / (SLIDE[i + 1][0] - SLIDE[i][0]); return x + f * lerp(25, 47, smooth((y - 205) / 85)) * lerp(SLIDE[i][1], SLIDE[i + 1][1], k); };

/** One ear. It hangs from its root; a: how far it swings out and up, more at the loose end. */
export function ear(c: Pen, right: boolean, a: number, f: number) {
  const root: V = right ? [384, 108] : [112, 104], long = 225, wide = right ? lerp(1, 0.93, f) : lerp(1, 1.12, f), tip = right ? 1 : -1;
  const go = (p: P[]): P[] => p.map(q => { const x = (q[0] - root[0]) * wide, y = q[1] - root[1], u = clamp(y / long, 0, 1), v = turn([x, y] as V, -tip * a * (0.62 + 0.5 * u)); return [root[0] + v[0], root[1] + v[1], q[2]] as P; });
  const edge = go(right ? EAR_R : EAR_L), shape = () => trace(c, edge, true), end = turn([tip * 40, long] as V, -tip * a * 0.95), g = c.createLinearGradient(root[0], root[1] - 24, root[0] + end[0], root[1] + end[1]);
  for (const [s, k] of [[0, TAN], [0.16, 'rgb(222,170,111)'], [0.36, 'rgb(205,150,97)'], [0.62, BROWN], [1, DARK]] as [number, string][]) g.addColorStop(s, k);
  c.beginPath(); shape(); c.fillStyle = g; c.fill();
  inside(c, shape, () => {
    if (right) {
      area(c, go([[363, 124], [377, 143], [387, 172], [391, 200], [388, 235], [388, 270], [396, 302], [420, 335], [432, 340], [408, 310], [397, 280], [396, 235], [399, 200], [396, 165], [384, 138]]), 'rgba(140,90,58,.55)');
      for (const p of [[[412, 285, 1], [408, 262], [420, 232, 1], [424, 262], [437, 283, 1], [444, 250], [456, 230, 1], [462, 250, 1], [470, 215], [476, 202, 1], [488, 222], [500, 262], [470, 340], [420, 345], [398, 300], [400, 278]], [[478, 196, 1], [494, 205], [502, 242, 1], [512, 240], [512, 200], [494, 176]]] as P[][]) area(c, go(p), 'rgba(150,97,60,.6)');
      for (const p of [[[402, 148], [412, 168], [416, 192], [413, 210, 1], [407, 192], [403, 170]], [[444, 178], [453, 190], [456, 202, 1], [448, 194]], [[437, 190], [445, 202], [445, 218, 1], [438, 206]]] as P[][]) area(c, go(p), 'rgba(236,190,132,.75)');
      ink(c, go([[458, 303], [462, 288], [470, 274]]), 3.4, 0.1, 0.8); ink(c, go([[472, 280], [477, 268], [479, 258]]), 2.6, 0.2, 0.8);
    } else {
      area(c, go([[40, 200, 1], [46, 214], [60, 218, 1], [60, 250], [64, 268, 1], [70, 245], [84, 226, 1], [94, 240], [84, 275], [74, 320], [44, 320], [42, 275], [28, 245], [28, 222]]), 'rgba(150,97,60,.6)');
      for (const p of [[[70, 171], [62, 182], [56, 200, 1], [50, 192], [58, 176]], [[34, 196, 1], [40, 184], [48, 176], [44, 190]]] as P[][]) area(c, go(p), 'rgba(236,190,132,.75)');
      area(c, go([[125, 109], [106, 126], [93, 148], [86, 180], [87, 210], [94, 240], [84, 225], [78, 195], [80, 165], [90, 138], [104, 118]]), 'rgba(140,90,58,.5)');
    }
  });
  const n = edge.length; ink(c, right ? edge : edge.slice(0, n - 5), LW, 0, right ? 0.06 : 0); if (!right) { ink(c, go([[93, 148], [106, 126], [125, 109]]), LW * 0.85, 0, 0.6); ink(c, go([[86, 180], [93, 158], [111, 138]]), LW * 0.85, 0, 0.6); }
}

/** The blue collar with its gold tag, just below the head. swing: how the tag hangs, against the lean of the head. */
export function collar(c: Pen, f = 0, swing = 0) {
  const top: P[] = [[156, 392], [176, 407], [212, 419], [258, 419], [310, 408], [355, 388], [391, 356]], low: P[] = [[391, 356], [388, 374], [360, 408], [310, 438], [258, 451], [206, 449], [172, 434], [157, 414], [156, 392]], shape = () => { trace(c, top); trace(c, low, false, false); c.closePath(); };
  c.save(); if (f > 0) { c.translate(lerp(0, 12, f), 0); c.translate(262, 0); c.scale(lerp(1, 0.94, f), 1); c.translate(-262, 0); }
  c.beginPath(); shape(); c.fillStyle = 'rgb(106,164,200)'; c.fill(); inside(c, shape, () => { ink(c, top.map(p => [p[0], p[1] + 5] as P), 13, 0, 0, 'rgb(78,132,168)'); area(c, [[338, 401], [352, 398], [370, 380], [391, 350], [400, 380], [350, 440], [330, 432]], 'rgb(78,132,168)'); });
  c.beginPath(); shape(); c.strokeStyle = 'rgb(40,58,76)'; c.lineWidth = 5.4; c.lineJoin = 'round'; c.stroke();
  c.translate(lerp(217, 256, f), 420); collarTag(c, swing); c.restore();
}
/** The ring and the gold tag, hanging from (0, 0). */
export function collarTag(c: Pen, swing: number) {
  c.save(); c.rotate(clamp(swing, -0.9, 0.9));
  oval(c, 4, 61, 27, 28.5, INK); oval(c, 4, 61, 22.5, 24, 'rgb(243,193,84)'); inside(c, () => c.ellipse(4, 61, 22.5, 24, 0, 0, 7), () => { area(c, [[-22, 68], [12, 36], [24, 44], [-12, 82]], 'rgb(252,221,136)'); oval(c, 30, 62, 16, 30, 'rgba(206,146,60,.55)'); });
  ink(c, [[3, 0], [-1, 14], [0, 28], [4, 42]], 14.5); ink(c, [[3, 0], [-1, 14], [0, 28], [4, 41]], 7.4, 0, 0, 'rgb(247,209,112)'); c.restore();
}

interface Eye { x: number; y: number; a: number; b: number; ix: number; iy: number; ia: number; ib: number; h: number; out: number }
const EYES: [Eye, Eye][] = [[{ x: 147, y: 223, a: 26.2, b: 30.4, ix: 152, iy: 225, ia: 24, ib: 29, h: 7.6, out: -1 }, { x: 172, y: 229, a: 33.4, b: 33.8, ix: 174, iy: 230, ia: 28.4, ib: 30, h: 8.4, out: -1 }], [{ x: 303, y: 230, a: 35, b: 33.6, ix: 303, iy: 231, ia: 29, ib: 30.4, h: 8.8, out: 1 }, { x: 312, y: 229, a: 33.4, b: 33.8, ix: 310, iy: 230, ia: 28.4, ib: 30, h: 8.4, out: 1 }]];
export function eye(c: Pen, e: Eye, o: Pose, flip: number) {
  const wide = 1 + 0.09 * clamp(-o.lid / 0.3, 0, 1), shut = clamp(o.lid * (1 + 0.5 * clamp(o.squint, 0, 1)), 0, 1), gx = clamp(o.lookX * flip + o.headY * flip * 0.12 - o.gaze, -0.45, 0.45) * 21, gy = -(clamp(o.lookY, -0.4, 0.4) - 0.95 * clamp((-o.lookY - 0.6) / 0.3, 0, 1)) * 17, round = () => c.ellipse(e.x, e.y, e.a, e.b, 0, 0, 7);
  c.save(); c.translate(e.x, e.y); c.scale(wide, wide); c.translate(-e.x, -e.y);
  if (shut < 0.97) {
    oval(c, e.x, e.y - 1.5, e.a + 5.2, e.b + 6, DEEP); oval(c, e.x, e.y, e.a, e.b, 'rgb(251,250,247)');
    inside(c, round, () => { const x = e.ix + gx, y = e.iy + gy;
      c.fillStyle = 'rgba(150,130,130,.25)'; c.beginPath(); c.rect(0, 0, 500, 500); c.ellipse(e.x, e.y + 9, e.a + 4, e.b + 2, 0, 0, 7, true); c.fill('evenodd');
      oval(c, x, y, e.ia, e.ib, DEEP); oval(c, x, y, e.ia - 3.4, e.ib - 3.4, 'rgb(122,64,34)'); oval(c, x, y + e.ib * 0.42, e.ia * 0.72, e.ib * 0.45, 'rgb(156,88,46)'); inside(c, () => c.ellipse(x, y, e.ia - 2, e.ib - 2, 0, 0, 7), () => { c.fillStyle = DEEP; c.fillRect(x - 60, y - 60, 120, 62); });
      oval(c, x, y - 1, e.ia * 0.64, e.ib * 0.74, 'rgb(48,28,20)'); oval(c, x - e.ia * 0.32, y - e.ib * 0.4, e.h, e.h * 1.08, '#fff'); oval(c, x + e.ia * 0.36, y + e.ib * 0.38, e.h * 0.36, e.h * 0.36, 'rgba(255,255,255,.8)'); });
  }
  if (shut > 0.02 || o.squint > 0.05) {
    const smile = smooth((o.squint - 0.45) / 0.3) * shut, sx = e.a + 3, y0 = e.y + 8 - 14 * smile, sag = lerp(14, -19, smile), top = lerp(e.y - e.b * 1.3, y0, shut), curve = lerp(-24, sag, shut ** 4), low = lerp(e.y + e.b * 1.32, y0, Math.max(shut * shut, o.squint * 0.28 * (1 - shut) + shut * shut)), lc = lerp(20, sag, shut * shut);
    const arc = (y: number, k: number): P[] => [[e.x - sx, y], [e.x - sx * 0.55, y + k * 0.72], [e.x, y + k], [e.x + sx * 0.55, y + k * 0.72], [e.x + sx, y]], lid = arc(top, curve), under = arc(low, lc);
    inside(c, () => c.ellipse(e.x, e.y - 1, e.a + 6, e.b + 7.5, 0, 0, 7), () => {
      c.fillStyle = 'rgb(214,164,107)'; if (shut > 0.02) { c.beginPath(); trace(c, lid); c.lineTo(e.x + 100, e.y - 140); c.lineTo(e.x - 100, e.y - 140); c.closePath(); c.fill(); }
      c.fillStyle = TAN; c.beginPath(); trace(c, under); c.lineTo(e.x + 100, e.y + 140); c.lineTo(e.x - 100, e.y + 140); c.closePath(); c.fill();
      if (shut > 0.04) ink(c, lid, lerp(4.5, 6.2, shut), 0, 0, DEEP); if (shut < 0.9 && o.squint > 0.05) ink(c, under, 3, 0.1, 0.1, DEEP);
    });
    if (shut > 0.9 && smile < 0.5) for (const s of [0, 1]) ink(c, [[e.x + e.out * sx * (0.96 - 0.3 * s), y0 + sag * (0.06 + 0.4 * s)], [e.x + e.out * (sx + 6 - 9 * s), y0 + 5 + sag * (0.1 + 0.44 * s)]], 3.4, 0, 0.6, DEEP); // lashes
  } else { ink(c, [[e.x + e.out * (e.a + 1), e.y - 12], [e.x + e.out * (e.a + 12), e.y + 5], [e.x + e.out * (e.a + 26), e.y + 21]], 3.4, 0.1, 0.8, DEEP); }
  c.restore();
}

/** The mouth, at rest and for every sound of speech, after the lip-sync sheet. */
export function pupMouth(c: Pen, o: Pose, f: number) {
  const open = clamp(o.mouth, 0, 1), round = clamp(o.mRound, 0, 1), w = clamp(o.mWide, 0, 1), teeth = clamp(o.mTeeth, 0, 1), sm = clamp(o.smile, -1.1, 1.3), X = lerp(191, 242, f), Y = 322, cave = 'rgb(84,34,32)', tongue = 'rgb(233,140,136)', WHITE = 'rgb(253,250,243)', fold = 'rgb(222,197,170)';
  if (round > 0.5) { // a small round mouth
    const a = (9 + 12 * open) * lerp(1.35, 1, (round - 0.5) * 2), b = 6 + 27 * open, y = 324 + b * 0.92, ring = () => c.ellipse(X, y, a, b, 0, 0, 7);
    ink(c, [[X, 306], [X, y - b]], 4.6); c.beginPath(); ring(); c.fillStyle = cave; c.fill(); if (open > 0.12) inside(c, ring, () => oval(c, X, y + b * 0.8, a * 0.85, b * 0.62, tongue)); c.beginPath(); ring(); c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke();
    ink(c, [[X - 42, 330], [X - 52, 342], [X - 58, 356]], 3, 0.3, 0.6, fold); ink(c, [[X + 48, 330], [X + 59, 343], [X + 66, 358]], 3, 0.3, 0.6, fold); ink(c, [[X - 13, y + b + 11], [X, y + b + 15], [X + 14, y + b + 11]], 3.6, 0.4, 0.4, fold); return;
  }
  const s = (1 - 0.6 * Math.min(1, round * 2)) * (1 + 0.08 * w - 0.05 * open), bow = lerp(-0.75, 1, clamp((sm + 0.9) / 1.4, 0, 1)), A = lerp(44, 58, f) * s, B = lerp(71, 58, f) * s, up = 5 * w, hang = 9 * Math.max(0, -bow), y = (v: number) => Y + v * bow;
  const left: P[] = [[X, Y], [X - A * 0.22, y(8)], [X - A * 0.55, y(12)], [X - A * 0.86, y(6 - up)], [X - A, y(-3 - up) + hang]], right: P[] = [[X, Y], [X + B * 0.2, y(10)], [X + B * 0.48, y(14)], [X + B * 0.76, y(11 - up)], [X + B, y(1 - up) + hang]];
  const crease = (e: P, d: number, k: number) => ink(c, [[e[0] - d * 5 * k, e[1] - 7], [e[0] + d * 3, e[1] + 4 * bow], [e[0] + d * 10 * k, e[1] + 20], [e[0] + d * 17 * k, e[1] + 38]], 4.4, 0.25, 0.75); // where the fur of the cheek folds
  dim(c, () => { ink(c, left.map(p => [p[0], p[1] - 4] as P), 7, 0, 0.3, 'rgb(236,218,198)'); ink(c, right.map(p => [p[0], p[1] - 4] as P), 7, 0, 0.3, 'rgb(236,218,198)'); });
  const gape = round < 0.05 ? clamp(o.gape, 0, 1) : 0; if (gape) { c.save(); c.translate(X, Y - 4); c.scale(1 + 0.12 * gape, 1 + 0.45 * gape); c.translate(-X, 4 - Y); ink(c, left, 5, 0, 0.1); ink(c, right, 5, 0, 0.1); }
  if (open > 0.03 || teeth > 0.1) {
    const deep = Math.max(7 + 47 * open * (1 - 0.45 * Math.max(0, -bow)), 15 * teeth), a = left[w > 0.4 || teeth > 0.4 ? 3 : 2], b = right[w > 0.4 || teeth > 0.4 ? 3 : 2], nA = left.indexOf(a), nB = right.indexOf(b), bx = b[0] + 5, by = b[1], top = [...left.slice(0, nA + 1)].reverse().concat(right.slice(1, nB + 1)), low: P[] = [[bx, by], [lerp(X, bx, 0.86), by + deep * 0.56], [lerp(X, bx, 0.42), Y + 8 + deep], [lerp(X, a[0], 0.3), Y + 8 + deep], [lerp(X, a[0], 0.84), a[1] + deep * 0.6], [a[0], a[1]]];
    const hole = () => { trace(c, top); c.lineTo(bx, by); trace(c, low, false, false); c.closePath(); };
    c.beginPath(); hole(); c.fillStyle = cave; c.fill();
    inside(c, hole, () => {
      if (o.mTongue < 0.5 && teeth < 0.8) { const tx = lerp(X, (a[0] + bx) / 2, 0.8), ty = Y + 13 + deep * 0.98; oval(c, tx, ty, (bx - a[0]) * 0.42, 9 + deep * 0.42, tongue); if (open > 0.2) ink(c, [[tx + 3, ty - 5 - deep * 0.32], [tx, ty - deep * 0.12]], 2.6, 0.2, 0.7, 'rgb(150,66,66)'); }
      if (teeth > 0.04) { const h = lerp(5, deep + 14, smooth((teeth - 0.4) / 0.5)); c.save(); c.translate(0, h); c.beginPath(); trace(c, top); c.lineTo(bx + 20, 250); c.lineTo(a[0] - 20, 250); c.closePath(); c.fillStyle = WHITE; c.fill(); if (h < deep) ink(c, top, 2.2); c.restore(); if (teeth > 0.75) { ink(c, top.map(q => [q[0], q[1] + (deep + 4) * 0.52] as P), 2.4, 0.1, 0.1); for (const u of [0.16, 0.33, 0.5, 0.67, 0.84]) ink(c, [[lerp(a[0], bx, u), Y], [lerp(a[0], bx, u), Y + 12 + deep]], 1.3, 0.3, 0.3, 'rgb(190,170,160)'); } }
      else if (open > 0.3 && w > 0.3) { c.fillStyle = WHITE; for (const u of [0.24, 0.8]) { const x = lerp(a[0], bx, u); c.beginPath(); c.moveTo(x - 5, Y + 4); c.lineTo(x + 5, Y + 4); c.lineTo(x, Y + 20); c.fill(); } }
    });
    ink(c, low, 4.6);
    if (o.mTongue > 0.05) { const g = clamp(o.mTongue, 0, 1), tx = (a[0] + bx) / 2, ty = Y + 2 + deep * 0.72 + 11 * g, tip = () => c.ellipse(tx, ty, 18, 17 + 6 * g, 0, 0, 7); c.save(); c.beginPath(); c.rect(X - 80, Y + 7 + deep * 0.3, 160, 160); c.clip(); c.beginPath(); tip(); c.fillStyle = tongue; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); ink(c, [[tx, ty - 6], [tx, ty + 9]], 2.4, 0.4, 0.4, 'rgb(190,92,94)'); c.restore(); }
  }
  if (gape) c.restore(); ink(c, [[X, 306], [X, Y]], 4.8); if (!gape) ink(c, left, 5, 0, 0.1); if (!gape) ink(c, right, 5, 0, 0.1); if (bow > 0.1 && !gape) { crease(left[4], -1, lerp(0.9, 1, f)); crease(right[4], 1, lerp(1.25, 1, f)); }
  const chin = 372 + 26 * Math.max(open - 0.35, 0); if (open < 0.3) ink(c, [[X - 14, chin - 22], [X, chin - 18], [X + 16, chin - 22]], 3.4, 0.4, 0.4, fold);
}

/** Mittu's head around (0, 0). side: 1 as on the walking drawing, 0 looking straight ahead. */
export function pupHead(c: Pen, o: Pose, t: number, flip: number, side: number, band = true) {
  const f = 1 - clamp(side, 0, 1), go = (p: P[]): P[] => p.map(q => [slide(q[0], q[1], f), q[1], q[2]] as P), shape = () => trace(c, go(SKULL), true);
  c.save(); c.translate(-PX, -PY); if (band) collar(c, f, -o.headR * flip * 0.6 - o.flopS * 0.25);
  c.beginPath(); shape(); c.fillStyle = TAN; c.fill(); c.strokeStyle = INK; c.lineWidth = LW; c.lineJoin = 'round'; c.stroke();
  inside(c, shape, () => {
    for (const p of [[[104, 176], [112, 162], [128, 164, 1], [116, 176], [104, 190]], [[326, 168], [342, 174], [358, 190, 1], [340, 184]], [[330, 280], [344, 288], [354, 298, 1], [340, 292]]] as P[][]) area(c, go(p), PALE);
    area(c, go([[389, 200], [384, 250], [388, 290], [404, 320], [400, 352], [376, 372], [352, 380], [372, 352], [378, 320], [372, 280], [376, 230]]), 'rgba(196,140,88,.55)'); // under the near ear
    c.save(); c.globalAlpha *= 0.85; for (const p of [[[104, 230], [118, 194], [140, 178], [160, 176], [178, 192], [184, 216], [180, 240], [150, 250], [116, 246]], [[258, 226], [266, 196], [288, 178], [316, 178], [340, 192], [362, 226], [372, 248, 1], [350, 240], [340, 262], [280, 268]]] as P[][]) area(c, go(p), 'rgb(203,150,99)'); c.restore(); // darker fur round the eyes
    area(c, go(FACE), CREAM);
    dim(c, () => { for (const p of [[[132, 330], [140, 318], [146, 330], [142, 356], [152, 384], [160, 402], [140, 396], [122, 372], [128, 352]], [[268, 326], [286, 342], [300, 366], [312, 366, 1], [306, 348, 1], [322, 372], [338, 356], [340, 384], [300, 402], [240, 412], [180, 412], [150, 394], [164, 390, 1], [176, 396], [196, 398], [200, 392, 1], [214, 400], [240, 400], [262, 392], [280, 380], [282, 364]]] as P[][]) area(c, go(p), 'rgb(229,205,180)'); });
  });
  // soft marks in the fur
  for (const p of [[[195, 96], [205, 106], [211, 121]], [[242, 119], [252, 103], [277, 95]], [[263, 113], [277, 104], [292, 101]], [[195, 163], [201, 178], [205, 197]], [[238, 168], [231, 182], [227, 198]]] as P[][]) ink(c, go(p), 2.6, 0.3, 0.3, FAINT);
  const nx = lerp(195, 242, f); for (const [a, b] of [[-14, 12], [-7, 8], [1, 6], [10, 7], [19, 11], [30, 16]]) ink(c, [[nx + a * 0.7, 246], [nx + a * 1.25 - 1, 234 + b]], 2.2, 0.2, 0.7, FAINT);
  // the edge of the white muzzle
  ink(c, go([[186, 246], [170, 249], [152, 256], [132, 258]]), 4.4, 0.5, 0.3); ink(c, go([[140, 267], [122, 263], [118, 267, 1], [134, 268], [115, 281], [104, 296], [99, 314]]), 4.6, 0.5, 0.2); ink(c, go([[115, 296], [104, 311], [101, 332], [106, 346], [113, 354]]), 4, 0.5, 0.6); ink(c, go([[116, 338], [118, 350], [123, 357]]), 3, 0.5, 0.6);
  ink(c, go([[242, 251], [258, 256], [270, 262]]), 4, 0.6, 0.2); ink(c, go([[283, 273], [303, 280], [320, 294], [331, 312], [332, 331]]), 4.8, 0.4, 0.1); ink(c, go([[309, 304], [319, 315], [332, 331]]), 3.6, 0.6, 0.1); ink(c, go([[325, 318], [328, 336], [322, 356], [313, 366], [310, 352]]), 4, 0.3, 0.6); ink(c, go([[310, 349], [308, 361], [300, 371]]), 3, 0.5, 0.6);
  if (o.blush > 0.02) for (const [x0, y] of [[118, 288], [338, 300]]) { const x = slide(x0, y, f), g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, `rgba(255,110,96,${0.5 * clamp(o.blush, 0, 1)})`); g.addColorStop(1, 'rgba(255,110,96,0)'); c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64); }
  for (const [d, s] of EYES) { const e = {} as Eye; for (const k in d) e[k as keyof Eye] = lerp(d[k as keyof Eye], s[k as keyof Eye], f); eye(c, e, o, flip); }
  const b = clamp(o.brow, -1, 1), rise = -clamp(-o.lid, 0, 0.35) * 26 + clamp(o.lid, 0, 1) * 5 + o.squint * 1.5; // sad: the inner ends go up; cheeky: they go down
  const L = lerp(0, 22, f), R = lerp(0, 9, f); ink(c, [[124 + L, 158 + b * 7 + rise], [134 + L, 149 + b * 2 + rise], [147 + L, 146 - b * 2 + rise], [161 + L, 153 - b * 12 + rise]], 5, 0.5, 0.5, DEEP); ink(c, [[285 + R, 153 - b * 12 + rise], [298 + R, 147 - b * 2 + rise], [312 + R, 150 + b * 2 + rise], [327 + R, 163 + b * 7 + rise]], 5, 0.5, 0.5, DEEP);
  pupMouth(c, o, f);
  // the nose
  c.save(); c.translate(nx, 283); c.scale(lerp(1, 1.03, f), 1); const snout: P[] = [[-31, -8], [-24, -19], [-4, -22], [20, -20], [31, -9], [28, 3], [14, 17], [0, 24], [-14, 17], [-27, 4]]; c.beginPath(); trace(c, snout, true); c.fillStyle = 'rgb(66,50,44)'; c.fill();
  inside(c, () => trace(c, snout, true), () => { area(c, [[-23, -10], [-14, -16], [4, -18], [20, -15], [24, -9], [4, -5]], 'rgb(130,111,97)'); oval(c, -15, 4, 6.4, 6.6, 'rgb(42,30,27)'); oval(c, 15, 5, 6.4, 6.6, 'rgb(42,30,27)'); ink(c, [[-1, -3], [-1, 22]], 2.4, 0.4, 0, 'rgb(42,30,27)'); }); c.beginPath(); trace(c, snout, true); c.strokeStyle = 'rgb(58,34,26)'; c.lineWidth = 4; c.stroke(); const spot = hueOf(o.dab); if (spot) dab(c, 3, -9, 10.5, spot); c.restore();
  // the ears, loose at the side of the head
  const hang = clamp(o.earP, -0.4, 1.2), sway = o.flopS + Math.sin(t * 2.3) * 0.015; ear(c, false, 1.75 * o.flop - 0.1 * hang - sway * 0.8 + 0.2 * o.earL * flip * flip, f); ear(c, true, 1.5 * o.flop - 0.12 * hang + sway * 0.8 + 0.2 * o.earR, f);
  if (o.tear > 0.3) for (const [i, x0, y] of [[0, 122, 252], [1, 336, 260]]) { const x = slide(x0, y, f), q = (t * 0.9 + i * 0.45) % 1, s = Math.min(1, q * 5) * o.tear * 0.3, yy = y + q * q * 96; c.beginPath(); c.moveTo(x, yy - 44 * s); c.bezierCurveTo(x + 34 * s, yy + 1, x + 26 * s, yy + 36 * s, x, yy + 36 * s); c.bezierCurveTo(x - 26 * s, yy + 36 * s, x - 34 * s, yy + 1, x, yy - 44 * s); c.fillStyle = 'rgb(140,208,250)'; c.fill(); c.strokeStyle = 'rgb(70,140,200)'; c.lineWidth = 2; c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- the tail
const CURL = [-46, -64, -97, -129, -160, -193, -227, -255], STREAM = [-14, -20, -28, -38, -50, -62, -74, -84], REST = [58, 88, 128, 165, 180, 184, 184, 180], OUT = [16, 30, 38, 42, 42, 38, 32, 21, 4], IN = [22, 30, 38, 41, 38, 33, 27, 19, 4];
/** The plume. It wags from its root and the loose end follows a moment later. rush: it streams out behind; down: it lies on the ground. */
export function plume(c: Pen, root: V, o: Pose, t: number, lean: number, rush: number, down = 0, floor = 1e9, pen = LW) {
  const rad = Math.PI / 180, mid: V[] = [root]; const beat = t * 13;
  for (let i = 0; i < 8; i++) { const wave = o.tailS * 0.3 * Math.sin(beat - i * 0.42) * (0.55 + 0.1 * i) * (1 - 0.75 * down), a = lerp(lerp(CURL[i], STREAM[i], rush), REST[i], down) * rad + lean - o.tailP * 0.55 - o.tailC * 0.22 * i + wave + (i > 3 ? o.tailF * 0.12 * (i - 3) : 0), l = 33; mid.push([mid[i][0] + Math.cos(a) * l, Math.min(mid[i][1] + Math.sin(a) * l, floor)]); }
  const fine = points(mid as P[], 6), n = fine.length - 1; // s: -1 the hollow side, 1 the outer side
  const at = (u: number, s: number, more = 0): P => { const g = clamp(u, 0, 1) * n, i = Math.min(Math.floor(g), n - 1), k = g - i, p0 = fine[Math.max(0, i - 2)], p1 = fine[Math.min(n, i + 3)], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, h = clamp(u, 0, 1) * 8, j = Math.min(Math.floor(h), 7), w = (s > 0 ? lerp(OUT[j], OUT[j + 1], h - j) : lerp(IN[j], IN[j + 1], h - j)) * s + more * Math.sign(s || 1); return [lerp(fine[i][0], fine[i + 1][0], k) - ((p1[1] - p0[1]) / l) * w, lerp(fine[i][1], fine[i + 1][1], k) + ((p1[0] - p0[0]) / l) * w]; };
  const sharp = (p: P): P => [p[0], p[1], 1], outer: P[] = [at(0, 1), at(0.07, 1)]; for (const u of [0.16, 0.33, 0.51, 0.69, 0.86]) outer.push(at(u - 0.05, 1), sharp(at(u + 0.015, 1, 6)), sharp(at(u - 0.055, 1, -15)), at(u + 0.03, 1, -2));
  const edge: P[] = [...outer, [...at(1, 0)].slice(0, 2).concat(1) as unknown as P, ...[0.93, 0.82, 0.7, 0.58, 0.46, 0.34, 0.22, 0.1, 0].map(u => at(u, -1))], shape = () => { trace(c, edge); c.closePath(); };
  c.beginPath(); shape(); c.fillStyle = CREAM; c.fill();
  inside(c, shape, () => {
    const jag = (from: number, to: number, s: (u: number) => number, k: number): P[] => { const q: P[] = []; for (let i = 0; i < k; i++) { const u = lerp(from, to, i / k), v = lerp(from, to, (i + 1) / k); q.push(at(lerp(u, v, 0.5), s(u) + 0.12), sharp(at(v + 0.02, s(v) + 0.2)), sharp(at(v - 0.035, s(v) - 0.22))); } return q; }, rim = (to: number): P[] => Array.from({ length: 7 }, (_, i) => at(to * (1 - i / 6), -1.4));
    dim(c, () => area(c, [at(0.02, 1.2), at(0.2, 1.2), at(0.36, 1.2), at(0.3, 0.45), at(0.14, 0.4)], 'rgb(232,212,192)'));
    c.beginPath(); trace(c, [at(0, 1.3), ...jag(0.02, 0.76, u => lerp(0.75, -0.2, smooth(u / 0.7)), 5), at(0.86, -0.9), ...rim(0.86)]); c.closePath(); c.fillStyle = TAN; c.fill();
    c.beginPath(); trace(c, [at(0, 0.9), ...jag(0.02, 0.42, u => lerp(0.4, -0.4, u / 0.42), 3), at(0.6, -0.86), ...rim(0.6)]); c.closePath(); c.fillStyle = 'rgb(198,144,92)'; c.fill();
    c.beginPath(); trace(c, [at(0, 0.1), at(0.12, -0.15), at(0.26, -0.45), at(0.46, -0.84), ...rim(0.5)]); c.closePath(); c.fillStyle = 'rgba(150,97,60,.6)'; c.fill();
  });
  ink(c, edge, pen); return at(0.4, 0);
}

// ---------------------------------------------------------------- the body
const HIP: V = [618, 500], CHEST: V = [342, 528], NECK: V = [300, 420];
const BACK: P[] = [[657, 545], [654, 506, 1], [661, 499, 1], [658, 480], [650, 462, 1], [655, 456, 1], [643, 433], [624, 409], [600, 387], [575, 371], [545, 362], [515, 359], [480, 361], [450, 367], [426, 370], [412, 371, 1], [419, 361, 1], [398, 358], [370, 340]];
const FRONT: P[] = [[170, 396], [161, 420], [153, 442], [131, 463, 1], [153, 461, 1], [143, 482], [138, 503], [141, 523, 1], [152, 498, 1], [153, 522], [164, 547], [182, 566], [206, 584], [230, 601, 1], [227, 588, 1], [246, 610], [274, 623, 1], [264, 608, 1], [290, 621], [330, 627]];
const BELLY: P[] = [[400, 625], [420, 617], [450, 607], [480, 592], [508, 579], [536, 573], [575, 588], [620, 596]];
const SADDLE: P[] = [[410, 360], [450, 350], [488, 360], [505, 375], [518, 387], [527, 392, 1], [521, 394, 1], [531, 404], [536, 414, 1], [520, 409, 1], [534, 427], [540, 448], [535, 468], [519, 480, 1], [512, 465, 1], [511, 481], [500, 500], [481, 517], [466, 512], [455, 503, 1], [458, 521, 1], [440, 515], [428, 495], [422, 474], [422, 456, 1], [429, 463, 1], [423, 445], [422, 429, 1], [437, 445, 1], [432, 420], [424, 400], [412, 386]];
const RUMP: P[] = [[534, 379, 1], [545, 371], [552, 350], [600, 370], [640, 410], [672, 450], [672, 524], [650, 521], [630, 515], [612, 495, 1], [615, 508, 1], [600, 495], [588, 475], [578, 449, 1], [590, 457, 1], [580, 438], [562, 420, 1], [583, 424, 1], [565, 408], [540, 392, 1], [545, 388, 1]];
/** Paws standing at (0, 0): the outline from the instep round the toes to the heel, and the lines between the toes. */
const PAWS = { front: { edge: [[-41, -57], [-55, -50], [-64, -31], [-60, -13], [-44, -3], [-20, 0], [5, 0], [25, -5], [39, -20], [46, -50]] as P[], toes: [[[-38, -40], [-48, -22], [-45, -5]], [[-3, -36], [-12, -18], [-9, -2]]] as P[][] }, back: { edge: [[-35, -46], [-44, -30], [-45, -17], [-36, -6], [-18, -1], [-3, 0], [15, -5], [32, -19], [39, -46]] as P[], toes: [[[-24, -35], [-30, -21], [-25, -6]], [[4, -38], [1, -21], [8, -8]]] as P[][] } };
export interface Limb { paint?: number; mid: V[]; w: number[]; foot: V; a: number; front: boolean; far: boolean; palm: number; up: number; bent?: { wrist: V; tilt: number }; raised?: boolean; /** The paw only so large (1 is the usual size), when something else is drawn over it. */ small?: number }

// a paw that hangs from a bent wrist, after "Excited / gasping talk" on the close-up sheet: the back of the paw, three round toes; (0, 0) is the wrist
const HANG = { edge: [[-4, -38], [-22, -37], [-40, -28], [-60, -8], [-77, 17], [-83, 36], [-79, 50], [-69, 55, 1], [-62, 69], [-46, 77], [-26, 74, 1], [-13, 79], [4, 76], [17, 65], [29, 46]] as P[], back: [[36, 20], [30, -14]] as P[], toes: [[[-54, 20], [-66, 36], [-69, 56]], [[-17, 32], [-28, 51], [-26, 75]]] as P[][] };
/** A front leg held up and bent: the upper arm comes out of the chest, the forearm points forward and the paw hangs softly from it. */
function bentArm(c: Pen, m: Limb) {
  const { wrist, tilt } = m.bent!, z = m.far ? 0.9 : 0.96, C = Math.cos(tilt) * z, S = Math.sin(tilt) * z, put = (p: P[]): P[] => p.map(q => [wrist[0] + q[0] * C - q[1] * S, wrist[1] + q[0] * S + q[1] * C, q[2]] as P);
  const [A, B] = tube(m.mid, m.w), k = A.length - 1, [outer, inner] = A[0][0] > B[0][0] ? [A, B] : [B, A], fine = points(m.mid as P[], 12), n = fine.length - 1;
  const arm = () => fine.forEach((p, i) => { const g = (i / n) * (m.w.length - 1), j = Math.min(Math.floor(g), m.w.length - 2); disc(c, p[0], p[1], lerp(m.w[j], m.w[j + 1], smooth(g - j)) / 2); }), hand = () => trace(c, put([...HANG.edge, ...HANG.back]), true);
  if (m.far) { c.beginPath(); arm(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); }
  c.beginPath(); arm(); c.fillStyle = m.far ? 'rgb(236,220,203)' : FUR; c.fill();
  if (!m.far) inside(c, arm, () => dim(c, () => ink(c, outer.slice(Math.floor(k * 0.42)).filter((_, i) => i % 3 === 0), 40, 0.6, 0.2, SHADE))); // the underside
  if (!m.far) ink(c, outer.slice(Math.floor(k * 0.34)).filter((_, i, l) => i % 2 === 0 || i === l.length - 1), LW * 1.05, 0.35);
  c.beginPath(); hand(); c.fillStyle = FUR; c.fill(); inside(c, hand, () => dim(c, () => along(c, put(HANG.edge.slice(4)), 17, SHADE)));
  const over = inner.slice(Math.floor(k * (m.far ? 0.72 : 0.6)), Math.floor(k * 0.88)).filter((_, i) => i % 3 === 0) as P[]; ink(c, [...over, ...put(HANG.edge.slice(2))], LW * 1.05, m.far ? 0.02 : 0.16, 0.12); // one line from the bend of the arm over the wrist and round the toes
  for (const q of HANG.toes) ink(c, put(q), 4.8, 0.6);
}

/** One leg with its paw as a single shape with furry edges. The line around it is drawn first, so that the body can cover the part that grows out of it. */
export function limb(c: Pen, m: Limb, only: 'line' | 'fill' | 'all' = 'all', trunk?: () => void, open = 1, depth: (p: P) => number = p => p[1]) {
  if (m.bent) { if (only !== 'line') bentArm(c, m); return; }
  const fine = points(m.mid as P[], 12), n = fine.length - 1, wide = (i: number) => { const g = (i / n) * (m.w.length - 1), j = Math.min(Math.floor(g), m.w.length - 2); return lerp(m.w[j], m.w[j + 1], smooth(g - j)) / 2; };
  const kind = PAWS[m.front ? 'front' : 'back'], z = (m.far ? 0.92 : 1) * (m.small ?? 1), put = (p: P[]): P[] => p.map(q => { const v = turn([q[0] * z, q[1] * z] as V, -m.a); return [m.foot[0] + v[0], m.foot[1] + v[1], q[2]] as P; }), hand = m.palm > 0.5, end = fine[n], up = Math.atan2(end[1] - fine[n - 6][1], end[0] - fine[n - 6][0]);
  const at = (u: number, v: number): V => [end[0] + (Math.cos(up) * u - Math.sin(up) * v) * 3.7, end[1] + (Math.sin(up) * u + Math.cos(up) * v) * 3.7], ring = (x: V, r: number) => disc(c, x[0], x[1], r);
  const [L, R] = tube(m.mid, m.w), k = L.length - 1, tufts = (m.front ? [0.5, 0.72, 0.93] : [0.42]).map((u, i): P[] => { const j = Math.round(u * k), p = L[j], a = L[Math.max(0, j - 3)], b = L[Math.min(k, j + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = 12 - i; return [[p[0] - d[0] * s * 1.6, p[1] - d[1] * s * 1.6], [p[0] + d[0] * s * 0.9 - d[1] * -s * 0.1 + d[1] * s * 0.75, p[1] + d[1] * s * 0.9 - d[0] * s * 0.75], [p[0] + d[0] * s * 0.2 - d[1] * s, p[1] + d[1] * s * 0.2 + d[0] * s]]; });
  const shape = () => { fine.forEach((p, i) => ring([p[0], p[1]], wide(i))); if (!m.far) for (const q of tufts) { const s = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), w = s < 0 ? q : [q[0], q[2], q[1]]; w.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); } if (hand) { ring(at(7, 0), 46); for (const v of [-8.4, 0, 8.4]) ring(at(v ? 15.5 : 18.5, v), 20); } else trace(c, put(kind.edge), true); };
  if (only !== 'fill') { c.beginPath(); shape(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); if (only === 'line') return; }
  const shaded = m.far && m.up < 0.5; c.beginPath(); shape(); c.fillStyle = shaded ? SKIN.far : FUR; c.fill();
  c.save(); c.beginPath(); shape(); c.clip();
  if (SKIN.socks) { const y = m.foot[1] - (m.front ? 62 : 74); c.beginPath(); c.moveTo(-3000, y); for (let i = 0; i < 60; i++) c.lineTo(m.foot[0] - 180 + i * 6, y + (i % 2 ? 7 : -5)); c.lineTo(5000, y); c.lineTo(5000, 5000); c.lineTo(-3000, 5000); c.closePath(); c.fillStyle = WHITE; c.fill(); }
  dim(c, () => { if (shaded) area(c, [[fine[0][0] - 90, fine[0][1] - 60], [fine[0][0] + 90, fine[0][1] - 60], [R[Math.floor(k * 0.55)][0] + 60, R[Math.floor(k * 0.55)][1]], [L[Math.floor(k * 0.5)][0], L[Math.floor(k * 0.5)][1] + 12, 1], [fine[Math.floor(n * 0.52)][0], fine[Math.floor(n * 0.52)][1] - 4, 1], [R[Math.floor(k * 0.52)][0] - 40, R[Math.floor(k * 0.52)][1] + 8]] as P[], 'rgb(238,224,208)'); else ink(c, L.slice(Math.floor(k * (m.front ? 0.3 : 0.1))).filter((_, i) => i % 3 === 0), 26, 0.5, 0.2, SHADE); }); if (!hand) along(c, put(kind.edge.slice(3)), 15, SHADE);
  const wet = hueOf(m.paint); if (wet && !hand) { const q = put([[-110, -30], [-60, -25], [-34, -34], [-4, -26], [22, -34], [74, -28], [74, 44], [-110, 44]] as P[]); c.beginPath(); trace(c, q, true); c.fillStyle = PAINTS[wet]; c.fill(); c.strokeStyle = DEEPS[wet]; c.lineWidth = 3.6; c.stroke(); } // the toes have been in the paint
  c.restore();
  if (hand) { const pad = (x: V, a: number, b: number) => { c.beginPath(); c.ellipse(x[0], x[1], a * 3.7, b * 3.7, up, 0, 7); c.fillStyle = wet ? PAINTS[wet] : PAD; c.fill(); c.strokeStyle = wet ? DEEPS[wet] : 'rgb(140,72,66)'; c.lineWidth = 2.2; c.stroke(); }; pad(at(5, 0), 4.6, 6); for (const v of [-8.6, -3.1, 3.1, 8.6]) pad(at(Math.abs(v) > 5 ? 13.2 : 17.8, v), 2.7, 2.1); }
  else { const sole = smooth((m.a - 0.75) / 0.35); if (m.front && sole > 0.05) { c.save(); c.globalAlpha *= sole; const q = (x: number, y: number, a: number, b: number) => { const [p] = put([[x, y]]); c.beginPath(); c.ellipse(p[0], p[1], a, b, -m.a, 0, 7); c.fillStyle = PAD; c.fill(); c.strokeStyle = 'rgb(140,72,66)'; c.lineWidth = 2; c.stroke(); }; q(-6, -9, 15, 7); q(-36, -9, 8, 5.5); q(-54, -20, 6, 6); c.restore(); } for (const q of kind.toes) ink(c, put(q), 4.3, 0.6); }
  if (trunk && open > 0.05) inside(c, trunk, () => { // on the body only the lines that run out upwards
    const line = (e: P[], from: number) => { const q = e.filter(p => depth(p) > from && depth(p) < 660); if (q.length > 3) ink(c, q, LW * 1.02 * open, 0.55); };
    if (m.raised) { const e = L[0][0] > R[0][0] ? L : R; ink(c, e.slice(Math.floor(k * 0.4)).filter((_, i) => i % 3 === 0) as P[], LW, 0.4); } // only the under edge of a lifted arm shows on the chest
    else if (m.front) { line(L, 548); line(R, 566); } else line(L[Math.floor(k / 2)][0] < R[Math.floor(k / 2)][0] ? L : R, 522);
    if (m.front && m.up > 0.25 && !hand) { ink(c, put(kind.edge), LW * smooth((m.up - 0.25) / 0.3)); for (const e of [L, R]) ink(c, e.slice(Math.floor(k * 0.45)), LW * smooth((m.up - 0.25) / 0.3), 0.3); }
  });
}
/** The brown and tan patches, on any body: go puts a point of the sheet where it is now. */
export function patches(c: Pen, go: (p: P[]) => P[]) {
  const s = go(SADDLE), a = go([[470, 400]])[0], b = go([[455, 500]])[0], g = c.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, BROWN); g.addColorStop(0.3, BROWN); g.addColorStop(0.72, 'rgb(225,176,117)'); g.addColorStop(1, 'rgb(227,179,120)');
  c.beginPath(); trace(c, s, true); c.fillStyle = g; c.fill(); area(c, go(RUMP), TAN);
}

export function drawPup(c: Pen, o: Pose, t: number, tools: SideTools, held?: { x: number; y: number; r: number; s: number }) {
  c.save(); c.translate(MIDDLE - CENTRE * U, GROUND - SOLE * U); c.scale(U, U);
  /** Draws one of the things made for Minnu's drawing, at the same place on the grass. */
  const shared = (draw: () => void) => { c.save(); c.translate(CENTRE, SOLE); c.scale(Q, Q); c.translate(-205, -349); draw(); c.restore(); }, mx = (x: number) => 205 + (x - CENTRE) / Q, my = (y: number) => 349 + (y - SOLE) / Q, px = (x: number) => CENTRE + (x - 205) * Q, py = (y: number) => SOLE + (y - 349) * Q;
  const crate = clamp(o.box, 0, 1); if (crate > 0.02) { shared(() => boxBack(c, crate)); c.save(); if (crate > 0.98) { c.beginPath(); c.rect(-3000, -3000, 8000, 3000 + py(RIM - CARD.rise)); c.rect(px(CARD.l), py(RIM - CARD.rise), (CARD.back - CARD.l - 1) * Q, (347 - RIM + CARD.rise) * Q); c.clip(); } }
  const a = -o.hp, up = clamp(o.arch, -1.2, 1.4), long = 1 - 0.1 * up, move: V = [-o.hz * UNIT + (o.hx ?? 0) * UNIT, -o.hy * UNIT], hip = add(HIP, move);
  /** Points of the trunk: the back bends up or down between hip and shoulder, then everything turns around the hip. */
  const bend = (x: number, y: number): V => { const u = clamp((HIP[0] - x) / 320, 0, 1), v = turn([(x - HIP[0]) * (x < HIP[0] ? long : 1), y - HIP[1] - up * 50 * Math.sin(Math.PI * u) * clamp((640 - y) / 240, 0.3, 1)] as V, a); return [hip[0] + v[0], hip[1] + v[1]]; };
  const go = (p: P[]): P[] => p.map(q => { const v = bend(q[0], q[1]); return [v[0], v[1], q[2]] as P; }), one = (p: V) => bend(p[0], p[1]), depth = (p: P) => HIP[1] + turn([p[0] - hip[0], p[1] - hip[1]] as V, -a)[1], shoulder = one(CHEST);

  /** Up on the hind legs a front paw is held bent before the chest. z: reaching out, y: lifted. */
  const paw = (far: boolean, top: V, z: number, y: number, palm: number, beg: number): Limb => {
    const out = clamp(z, 0, 1), lift = clamp(y, -0.5, 1.2);
    if (palm <= 0.5) { const e = add(top, [lerp(4, -14, out), lerp(84, 66, out) - 22 * lift]), w = add(e, [lerp(-62, lerp(-86, -92, out), beg) - (far ? 14 : 0), lerp(-22, -48, out) - 46 * lift - (far ? 20 : 0)]); return { mid: [add(top, [0, -8]), [lerp(top[0], e[0], 0.6) + 4, lerp(top[1], e[1], 0.6)], e, [lerp(e[0], w[0], 0.55), lerp(e[1], w[1], 0.55) + 4], w], w: far ? [92, 88, 82, 74, 66] : [104, 96, 88, 80, 70], foot: w, a: 0, front: true, far, palm, up: 1, bent: { wrist: w, tilt: 0.7 * out + 0.25 * lift } }; }
    const s = beg, elbow = add(top, [lerp(-14, -58, out), lerp(74, 52, Math.max(out, lift))]), wrist = add(top, [lerp(-84, -150, out) * s + (far ? -6 : 0), lerp(lerp(52, -20, out), -78, clamp(lift, 0, 1)) - 26 * Math.min(lift, 0)]), hang = lerp(1.05, -0.35, Math.max(out, clamp(lift, 0, 1))), foot = add(wrist, turn([-3, 48] as V, -hang));
    return { mid: [add(top, [0, -14]), [lerp(top[0], elbow[0], 0.55), lerp(top[1], elbow[1], 0.55)], elbow, wrist], w: far ? [108, 98, 84, 74] : [118, 106, 92, 80], foot, a: hang, front: true, far, palm, up: 1, raised: true };
  };
  const leg = (f: 'fl' | 'fr' | 'bl' | 'br'): Limb => {
    const front = f[0] === 'f', far = f[1] === 'l', z = o[f + 'z'] * UNIT, far_ = front && !far ? clamp(o.reach, 0, 1) : 0, y = Math.max(-0.3 * far_, o[f + 'y']) * UNIT, air = Math.max(smooth(y / 24), smooth(far_ * 2));
    const home = front ? (far ? 236 : 326) : far ? 556 : 662, floor = front ? (far ? 730 : SOLE) : far ? 718 : 738;
    const top: V = front ? add(shoulder, [(far ? -84 : 0) - clamp(z * 0.16, -24, 24), far ? 14 : 4]) : add(hip, [far ? -78 : 4, far ? 34 : 14]);
    if (front && crate > 0.9 && y > 0.4 * UNIT) { const q: V = [home - z, floor - y], s = far ? 1 : -1; return { mid: [[q[0] + 40 * s, q[1] + 220], [q[0] + 30 * s, q[1] + 150], [q[0] + 14 * s, q[1] + 78], [q[0] + 3, q[1] - 30]], w: [112, 108, 100, 88], foot: q, a: 0.1, front, far, palm: 0, up: 1 }; } // comes up from inside the box
    const beg = front ? clamp(o.beg, 0, 1) : 0; if (beg > 0.5) return paw(far, top, o[f + 'z'], o[f + 'y'], o[far ? 'palmL' : 'palmR'], beg);
    const l1 = front ? 98 : 104, l2 = front ? 88 : 92, reach = (front ? 250 : 236) * (far ? 0.95 : 1) * (1 + 0.34 * far_);
    let foot: V = [home - z, floor - y]; const d = Math.hypot(foot[0] - top[0], foot[1] - 32 - top[1]); if (d > reach) foot = [top[0] + ((foot[0] - top[0]) * reach) / d, top[1] + ((foot[1] - 32 - top[1]) * reach) / d + 32];
    // the sole stays flat while it carries the puppy and rolls over the toes as it leaves; in the air the paw hangs from the leg
    const dx = foot[0] - top[0], dy = foot[1] - 32 - top[1], swing = Math.atan2(dx, Math.max(dy, 14)), late = clamp((dx - (front ? 34 : 86)) / 96, 0, 1);
    const p = lerp(0.6 * late, clamp(swing * (front ? 0.85 : 0.9) + clamp(o[f + 'p'], -1, 1) * 0.3, -1.5, 1.45), air), roll = turn([p > 0 ? -42 : 24, 0] as V, -p), lift: V = [(p > 0 ? -42 : 24) - roll[0], Math.min(0, -roll[1])];
    foot = air < 1 ? add(foot, [lift[0] * (1 - air), lift[1] * (1 - air)]) : foot;
    const ankle = add(foot, turn([front ? 3 : 0, -48] as V, -p)), high = front ? smooth((top[1] + 122 - ankle[1]) / 122) : 0, far2 = Math.hypot(ankle[0] - top[0], ankle[1] - top[1]), more = Math.max(1, far2 / (l1 + l2 - 2));
    const knee = joint(top, ankle, l1 * more, l2 * more, front ? lerp(-1, far ? 1 : clamp((top[0] + 14 - ankle[0]) / 50, -1, 1), high) : 1), soft = front ? 0.5 : 0; // elbows and heels point back; the short front legs hardly show their bend
    const bow: V = [lerp(knee[0], (top[0] + ankle[0]) / 2, soft), lerp(knee[1], (top[1] + ankle[1]) / 2, soft)];
    return { mid: front ? [add(top, [0, -14]), [lerp(top[0], bow[0], 0.55), lerp(top[1], bow[1], 0.55)], bow, ankle] : [add(top, [far ? 0 : -10, -10]), [lerp(top[0], bow[0], 0.5) - 6, lerp(top[1], bow[1], 0.5) + 2], bow, ankle], w: front ? (far ? [112, 108, 92, 80] : [122, 116, 102, 88]) : far ? [142, 126, 78, 68] : [168, 150, 88, 76], foot, a: p, front, far, palm: front ? o[far ? 'palmL' : 'palmR'] : 0, up: high, paint: front && !far ? o.paint : 0 };
  };
  // the tail, behind everything
  const root = one([603 - 90 * crate, 396]), rush = clamp(o.rush, 0, 1); if (o.wag > 0.02) shared(() => wag(c, [mx(root[0]) + 2, my(root[1]) + 4], o.wag)); plume(c, root, o, t, a * (a > 0 ? 0.6 : 0.8), rush, 0, SOLE - 40);

  const body = go([...BACK, ...FRONT, ...BELLY]), dip = clamp(o.dip - 0.12, -0.4, 1.15), rear = clamp(a, -0.6, 1.3), front = smooth((a - 0.45) / 0.5);
  // the head keeps its own direction when the body rears up or bows
  let h: V = add(one(NECK), turn([PX - NECK[0] - 50 * dip + 18 * rear + clamp(o.headY, -1, 1) * 10, PY - NECK[1] + 205 * dip + o.headP * 36] as V, a * 0.45)), r = -(o.headP * 0.6 + dip * 0.3 + o.headR * 0.6) + a * 0.14, size = 1;
  h[0] -= 46 * smooth((a - 0.75) / 0.45) * smooth(o.beg / 0.5); // standing up, the head is carried over the chest
  h[1] = Math.min(h[1], SOLE - 4 - Math.hypot(170 * Math.sin(r), 187 * Math.cos(r))); // the chin rests on the grass, never in it
  if (held) { h = [CENTRE + (held.x - MIDDLE) / U, SOLE + (held.y - GROUND) / U]; r = held.r; size = held.s; }
  const nape = one([345, 455]), neck = points([nape, [lerp(nape[0], h[0], 0.45) + 14, lerp(nape[1], h[1], 0.45)], [h[0] + 26, h[1] + 34]] as P[], 6), trunk = () => { trace(c, body, true); for (const [i, q] of neck.entries()) disc(c, q[0], q[1], lerp(94, 112, i / (neck.length - 1))); };

  const legs = { bl: leg('bl'), fl: leg('fl'), br: leg('br'), fr: leg('fr') }, high = (m: Limb) => m.foot[1] < h[1] + 215 && m.foot[0] < h[0] + 130, aloft = high(legs.fr);
  limb(c, legs.bl); limb(c, legs.fl); limb(c, legs.br, 'line'); limb(c, legs.fr, 'line');
  const marks = () => patches(c, go);
  c.beginPath(); trunk(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = FUR; c.fill();
  inside(c, trunk, () => {
    if (front < 1) { c.save(); marks(); c.restore(); } else marks();
    dim(c, () => { area(c, go([[640, 470], [652, 500], [648, 540], [650, 570], [700, 580], [700, 470]]), SHADE);
      area(c, go([[150, 505], [168, 520], [172, 505, 1], [190, 540], [190, 520, 1], [222, 574], [214, 548, 1], [248, 590], [252, 577, 1], [288, 592], [330, 600], [410, 560], [430, 570], [470, 566], [505, 552], [530, 525, 1], [545, 570], [540, 640], [160, 660]]), 'rgb(229,206,184)'); });
    for (const p of [[[330, 485], [332, 500], [322, 520]], [[316, 505], [316, 520], [303, 536]]] as P[][]) ink(c, go(p), 3, 0.3, 0.3, 'rgb(224,197,166)');
    dim(c, () => { c.save(); c.translate(h[0], h[1]); c.rotate(r); c.beginPath(); c.ellipse(22, 34, 172 * size, 190 * size, -0.28, 0, 7); c.fillStyle = SHADE; c.fill(); c.restore(); }); // the shadow of the head
  });
  limb(c, legs.br, 'fill', trunk, 1 - smooth((a - 0.35) / 0.4), depth); inside(c, () => trace(c, body, true), () => inside(c, () => { c.rect(-3000, -3000, 9000, 9000); }, marks)); limb(c, legs.fr, 'fill', trunk, 1, depth);
  // the collar stays on the neck when the head goes down
  const lay = Math.atan2(nape[1] - h[1], nape[0] - h[0]) - Math.atan2(455 - PY, 345 - PX); c.save(); c.translate(h[0], h[1]); c.rotate(held ? r : clamp(lay * 0.75, -1.3, 0.5)); c.scale(size, size); c.translate(-PX, -PY); collar(c, clamp(1 - tools.turn!, 0, 1), -clamp(lay * 0.75, -1.3, 0.5) - o.flopS * 0.3 + 0.06 * Math.sin(t * 3)); c.restore();
  c.save(); c.translate(h[0], h[1]); c.rotate(r); c.scale(size / U, size / U); tools.head(); c.restore();
  // the things to play with, with the paws that hold them on top
  const holds = (m: Limb, q = 76) => { c.save(); c.beginPath(); c.arc(m.foot[0] - Math.sin(m.a) * 28 - 10, m.foot[1] - 28, q, 0, 7); c.clip(); limb(c, m); c.restore(); };
  if (aloft && !legs.fr.bent && crate < 0.02) holds(legs.fr, 84);
  if (crate > 0.02) { c.restore(); shared(() => boxFront(c, crate)); for (const m of [legs.fl, legs.fr]) if (crate > 0.9 && m.foot[1] < py(RIM + 9)) holds(m); }
  if (o.rim > 0.74) reachOut(c, legs.fr.mid[0][1] - 18, p => { p.lineJoin = p.lineCap = 'round'; limb(p, legs.fr); });
  if (o.rope > 0.02) { const q = add(h, turn([lerp(191, 242, 1 - tools.turn!) - PX, 332 - PY] as V, r)); bitten(c, q, o.rope, clamp(o.taut, 0, 1), r, t, SOLE); }
  if (o.yarn > 0.02) shared(() => wool(c, 205 - (o.yarnX * 1335) / 9.7, -((o.yarnX * 1335) / 9.7) / 25, smooth(o.yarn)));
  if (o.skid > 0.02) shared(() => skid(c, [mx(Math.min(legs.fr.foot[0], legs.fl.foot[0])), 346], [mx(legs.br.foot[0]), 344], o.skid, t));
  c.restore();
}
