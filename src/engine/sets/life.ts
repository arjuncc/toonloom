// Draws Paru the butterfly (after the sheets in ref-img/paru), the caterpillar (ref-img/catepiller), its leafy plant, the chrysalis, the new butterfly,
// the picture of the four stages, and the light of passing days. Where they are and when is worked out in ../life.ts.
// They are drawn anew for every picture, just as finely as it needs, so that they stay sharp from very near.
import * as THREE from 'three';
import { beat, caseAt, CASE, eatenAt, HANG, hourAt, LEAF, LIFE, onLeaf, PARU, paruAt, wormAt, youngAt, type Worm } from '../life';
import { thingOf } from '../brook';
import { clamp, lerp, smooth, type Cue, type Scene } from '../types';
import { mouthOf, voiced, type Mouth } from '../visemes';

type Pen = CanvasRenderingContext2D; type P = [number, number]; const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2, INK = 'rgb(92,52,30)';
const col = (a: number[], o = 1) => `rgba(${a.join(',')},${o})`, mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(lerp(v, b[i], k)));
const oval = (c: Pen, x: number, y: number, rx: number, ry: number, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); };
const fill = (c: Pen, s: string | CanvasGradient) => { c.fillStyle = s; c.fill(); }, line = (c: Pen, w: number, s = INK) => { c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const curve = (c: Pen, p: number[][], shut = true) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) q.length === 6 ? c.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]) : q.length === 4 ? c.quadraticCurveTo(q[0], q[1], q[2], q[3]) : c.lineTo(q[0], q[1]); if (shut) c.closePath(); };
const limb = (c: Pen, p: P[], w: number, body: string, ink = 6) => { const way = () => { c.beginPath(); c.moveTo(...p[0]); if (p.length === 3) c.quadraticCurveTo(...p[1], ...p[2]); else for (const q of p.slice(1)) c.lineTo(...q); }; way(); line(c, w + ink * 2); way(); line(c, w, body); };

/** The colours of a creature. */
interface Skin { face: number[]; shade: number[]; shine: number[]; cheek: number[]; nose: number[]; ball: number[]; stalk: number[]; lashes: boolean; band: number[]; stripe: number[]; limb: number[]; rim: number[]; rimDark: number[]; rimLight: number[]; cell: number[]; cellDeep: number[]; spot: number[]; dot: number[]; oval: number[] }
export const PARUS: Skin = { face: [251, 214, 144], shade: [232, 180, 104], shine: [255, 240, 194], cheek: [243, 156, 122], nose: [237, 160, 98], ball: [250, 226, 172], stalk: [217, 140, 78], lashes: true, band: [251, 214, 146], stripe: [225, 140, 70], limb: [209, 126, 66], rim: [98, 182, 177], rimDark: [76, 152, 153], rimLight: [146, 210, 194], cell: [247, 189, 76], cellDeep: [235, 163, 64], spot: [240, 134, 82], dot: [250, 240, 212], oval: [130, 208, 190] };
/** The new butterfly keeps the caterpillar's face, belly and spots, so that everybody can see who it was. */
export const YOUNGS: Skin = { face: [186, 214, 103], shade: [150, 180, 78], shine: [224, 238, 160], cheek: [238, 164, 116], nose: [238, 158, 110], ball: [253, 220, 104], stalk: [160, 194, 82], lashes: false, band: [251, 226, 126], stripe: [178, 208, 96], limb: [240, 158, 82], rim: [146, 112, 214], rimDark: [118, 84, 188], rimLight: [184, 156, 236], cell: [252, 160, 190], cellDeep: [240, 126, 168], spot: [250, 214, 92], dot: [255, 246, 214], oval: [255, 222, 120] };

// ------------------------------------------------------------------ the face both share: 220 wide, its middle at (0, 0)
interface Look { turn: number; mouth: Mouth; blink: number; smile: number; chew?: number; wow?: number }
const SHUT: Mouth = { open: 0, round: 0, wide: 0, teeth: 0, tongue: 0 };
function face(c: Pen, s: Skin, o: Look, t: number, wag = 0) {
  const k = clamp(o.turn, -1, 1), far = (e: number) => (e * k > 0 ? 1 - 0.2 * abs(k) : 1), sx = 24 * k, ink = 6.5;
  for (const e of [-1, 1]) { const w = 6 * sin(t * 2.6 + e) + wag * 10, x0 = e * 33 + 10 * k, x1 = e * 92 + 4 * k + w, y1 = -196 + (e * k > 0 ? 8 * abs(k) : 0); const stalk = () => { c.beginPath(); c.moveTo(x0, -84); c.quadraticCurveTo(e * 44 + 8 * k, -164, x1, y1); }; stalk(); line(c, 21); stalk(); line(c, 9, col(s.stalk)); oval(c, x1 + e * 5, y1, 14.5, 14.5); fill(c, col(s.ball)); line(c, 5.5); oval(c, x1 + e * 1, y1 - 5, 4.5, 3.5); fill(c, 'rgba(255,255,255,.75)'); }
  const skull = () => curve(c, [[0, -106], [64, -106, 104, -66, 109, -12], [116, 6, 115, 34, 104, 54], [84, 92, 40, 106, 0, 106], [-40, 106, -84, 92, -104, 54], [-115, 34, -116, 6, -109, -12], [-104, -66, -64, -106, 0, -106]]);
  skull(); fill(c, col(s.face)); c.save(); skull(); c.clip(); c.fillStyle = col(s.shade, 0.75); c.beginPath(); c.rect(-160, -160, 320, 320); c.moveTo(8 * k + 119, -16); c.ellipse(8 * k, -16, 119, 113, 0, 0, TAU); c.fill('evenodd'); c.restore(); skull(); line(c, ink);
  c.save(); c.translate(-12 - 22 * k, -80); for (const [x, y, r] of [[0, 0, 12], [22, 6, 7]]) { oval(c, x, y, r, r * 0.62, -0.4); fill(c, col(s.shine, 0.95)); } c.restore();
  for (const e of [-1, 1]) { const m = far(e), x = e * 59 * (1 - 0.05 * abs(k)) + sx, y = 4; // eyes, lashes, brows, cheeks
    oval(c, e * 75 * m + sx * 0.9, 48, 20 * m, 11.5); fill(c, col(s.cheek, 0.72));
    c.beginPath(); const up = o.wow ? 10 * o.wow : 0; c.arc(x + e * 2, -48 - up, 17, PI * (e > 0 ? 1.2 : 1.16), PI * (e > 0 ? 1.84 : 1.8)); line(c, 5);
    if (o.blink > 0.5 || o.smile > 0.6) { c.beginPath(); c.arc(x, y + (o.smile > 0.6 ? 14 : -4), 25 * m, o.smile > 0.6 ? PI + 0.3 : 0.3, o.smile > 0.6 ? TAU - 0.3 : PI - 0.3); line(c, 6.5); if (s.lashes) for (const a of [0.1, 0.45]) { const b = o.smile > 0.6 ? -a : a, q = e > 0 ? b : PI - b; c.beginPath(); c.moveTo(x + cos(q) * 25 * m, y + (o.smile > 0.6 ? 14 : -4) + sin(q) * 25); c.lineTo(x + cos(q) * 36 * m, y + (o.smile > 0.6 ? 14 : -4) + sin(q) * 34); line(c, 4.5); } continue; }
    const big = 1 + 0.12 * (o.wow ?? 0); c.save(); c.translate(x, y); c.scale(m * big, big); oval(c, 0, 0, 29, 33); fill(c, '#fff'); c.save(); c.clip(); const px = 5 * k - e * 2.5 * (1 - abs(k)); oval(c, px, 3, 23, 27.5); fill(c, 'rgb(82,42,24)'); oval(c, px, 6, 15, 19); fill(c, 'rgb(48,22,14)'); oval(c, px - 7, -9, 9, 10); fill(c, '#fff'); oval(c, px + 9, 16, 4.6, 5); fill(c, 'rgba(255,255,255,.85)'); c.restore();
    c.beginPath(); c.ellipse(0, 0, 29, 33, 0, PI * 1.02, PI * 1.98); line(c, 6.5); c.beginPath(); c.ellipse(0, 0, 29, 33, 0, PI * 0.2, PI * 0.8); line(c, 2.6, 'rgba(92,52,30,.55)'); c.beginPath(); c.ellipse(0, 0, 29, 33, 0, e > 0 ? -0.1 : PI * 0.75, e > 0 ? PI * 0.25 : PI + 0.1); line(c, 3.6);
    if (s.lashes) for (const [a, l] of [[-0.12, 17], [-0.42, 15]]) { const q = e > 0 ? a : PI - a; c.beginPath(); c.moveTo(cos(q) * 29, sin(q) * 33); c.quadraticCurveTo(cos(q) * (29 + l * 0.7), sin(q) * (33 + l * 0.4), cos(q) * (29 + l), sin(q) * (33 + l) - 4); line(c, 4.6); } c.restore(); }
  oval(c, 37 * k, 35, 11.5, 8); fill(c, col(s.nose)); line(c, 3.4, 'rgba(92,52,30,.8)'); oval(c, 37 * k - 3, 32.5, 4, 2.2); fill(c, 'rgba(255,255,255,.55)');
  const mx = 30 * k, m = o.mouth, chew = o.chew ?? 0; let open = m.open; c.save(); c.translate(mx, 58); c.scale(1 - 0.12 * abs(k), 1);
  if (chew) { const w = 0.5 + 0.5 * sin(t * 13); oval(c, 0, 9, 13 - 3 * w, 5 + 8 * w); fill(c, 'rgb(122,40,34)'); line(c, 5.5); }
  else if (o.wow && open < 0.1) { oval(c, 0, 12, 11, 15); fill(c, 'rgb(122,40,34)'); line(c, 5.5); }
  else if (open < 0.07 && o.smile < 0.4) { c.beginPath(); c.moveTo(-27, 1); c.quadraticCurveTo(0, 27, 27, 1); line(c, 6); }
  else { if (o.smile >= 0.4) open = max(open, 0.6 * o.smile); const w = lerp(lerp(28, 34, m.wide), 13, m.round), h = lerp(7, 36, clamp(open, 0, 1)), top = lerp(-1, -5, m.round), lips = () => curve(c, m.round > 0.5 ? [[-w, h * 0.5], [-w, top, w, top, w, h * 0.5], [w, h + 5, -w, h + 5, -w, h * 0.5]] : [[-w, top], [0, top + 8, w, top], [w * 0.86, h * 0.86, w * 0.35, h, 0, h], [-w * 0.35, h, -w * 0.86, h * 0.86, -w, top]]);
    lips(); fill(c, 'rgb(134,52,44)'); c.save(); lips(); c.clip(); oval(c, 0, h + 1 - 6 * m.tongue, w * 0.66, h * 0.42); fill(c, 'rgb(240,132,124)'); if (m.teeth > 0.2) { c.fillStyle = '#fff'; c.fillRect(-w, top, w * 2, 5 + 6 * m.teeth); } c.restore(); lips(); line(c, 5.5); }
  c.restore();
}

// ------------------------------------------------------------------ the wings, right side; their root is at (0, 0)
const UPPER = [[0, 22], [6, -20, 40, -96, 92, -146], [160, -224, 254, -292, 314, -292], [354, -292, 371, -264, 368, -226], [363, -180, 338, -132, 326, -84], [316, -30, 284, 6, 236, 18], [176, 32, 90, 26, 0, 22]];
const LOWER = [[4, 14], [70, 16, 180, 22, 224, 32], [260, 52, 284, 86, 278, 114], [266, 130, 282, 160, 270, 184], [250, 204, 250, 222, 264, 242], [278, 258, 296, 268, 290, 288], [280, 304, 256, 300, 246, 278], [236, 256, 226, 236, 202, 232], [180, 232, 176, 246, 142, 246], [98, 236, 30, 160, 4, 14]];
function feather(c: Pen, s: Skin, limp: number) { // both wings of the right side
  const ink = 6.5;
  curve(c, LOWER); const g = c.createLinearGradient(60, 40, 270, 250); g.addColorStop(0, col(s.rimDark)); g.addColorStop(0.5, col(s.rim)); fill(c, g); c.save(); c.clip();
  const petal = (a: number, l: number, w: number) => { c.save(); c.translate(26, 28); c.rotate(a); curve(c, [[0, 0], [l * 0.3, -w * 0.55, l * 0.6, -w, l - w, -w], [l + w * 0.35, -w, l + w * 0.35, w, l - w, w], [l * 0.6, w, l * 0.3, w * 0.55, 0, 0]]); const q = c.createLinearGradient(0, 0, l, 0); q.addColorStop(0, col(s.cellDeep)); q.addColorStop(0.75, col(s.cell)); fill(c, q); line(c, 4.6); c.restore(); };
  petal(0.1, 184, 24); petal(1.02, 216, 25); petal(0.32, 206, 25); petal(0.78, 214, 25); petal(0.55, 214, 25);
  for (const [x, y, rx, ry, a, d] of [[196, 78, 13, 9, 0.3, 1], [192, 126, 15, 11, 0.5, 0], [164, 162, 12, 16, 0.5, 0], [122, 184, 11, 17, 0.4, 1]]) { oval(c, x, y, rx, ry, a); fill(c, col(d ? s.dot : s.spot)); }
  c.save(); c.translate(108, 76); c.rotate(0.42); oval(c, 0, 0, 66, 27); fill(c, col(s.oval)); line(c, 4.6); oval(c, 26, -8, 18, 7); fill(c, 'rgba(255,255,255,.28)'); c.restore();
  for (const [x, y, rx, ry, a] of [[252, 100, 9, 12, 0.2], [252, 152, 8, 12, -0.2], [224, 202, 11, 9, 0.4], [174, 224, 10, 8, 0.2]]) { oval(c, x, y, rx, ry, a); fill(c, col(s.dot)); } c.restore(); curve(c, LOWER); line(c, ink);
  curve(c, UPPER); const h = c.createLinearGradient(120, -220, 200, 30); h.addColorStop(0, col(s.rimLight)); h.addColorStop(0.16, col(s.rim)); h.addColorStop(0.85, col(s.rim)); h.addColorStop(1, col(s.rimDark)); fill(c, h); c.save(); c.clip();
  const cells = [[20, 6], [90, -110, 160, -230, 266, -254], [304, -258, 318, -204, 291, -178], [304, -166, 296, -124, 272, -118], [296, -108, 292, -64, 262, -58], [280, -46, 268, -4, 232, -4], [170, -2, 90, 6, 20, 6]]; curve(c, cells); const q = c.createLinearGradient(40, 0, 280, -120); q.addColorStop(0, col(s.cellDeep)); q.addColorStop(0.6, col(s.cell)); fill(c, q); line(c, 4.8);
  for (const [x, y, a, b, x1, y1] of [[291, -178, 240, -180, 150, -128], [272, -118, 210, -122, 110, -70], [262, -58, 180, -62, 60, -22]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(a, b, x1, y1); line(c, 4.6); }
  for (const [x, y, rx, ry, a] of [[250, -214, 27, 20, -0.35], [252, -150, 17, 11, -0.1], [246, -88, 21, 14, -0.05]]) { oval(c, x, y, rx, ry, a); fill(c, col(s.spot)); }
  for (const [x, y, rx, ry, a] of [[208, -212, 10, 7, -0.8], [226, -32, 16, 10, 0], [328, -250, 15, 20, 0.5], [330, -198, 11, 15, 0.3], [313, -150, 8, 11, 0.2], [299, -88, 8, 11, 0.2], [284, -34, 7, 10, 0.3]]) { oval(c, x, y, rx, ry, a); fill(c, col(s.dot)); }
  curve(c, [[104, -54], [88, -110, 140, -168, 190, -184], [222, -188, 226, -160, 212, -138], [190, -100, 150, -66, 104, -54]]); fill(c, col(s.oval)); line(c, 4.8); oval(c, 184, -160, 20, 10, -0.8); fill(c, 'rgba(255,255,255,.35)'); c.restore(); curve(c, UPPER); line(c, ink);
  if (limp > 0.02) { c.strokeStyle = col(s.rimDark, 0.7 * limp); c.lineWidth = 7; for (const [x, y, x1, y1] of [[40, -40, 300, -190], [60, -20, 300, -90], [50, 0, 260, -20], [50, 40, 240, 110], [40, 60, 180, 200]]) { c.beginPath(); c.moveTo(x, y); for (let i = 1; i <= 6; i++) c.lineTo(lerp(x, x1, i / 6), lerp(y, y1, i / 6) + (i % 2 ? 9 : -9)); c.stroke(); } }
}

/** A butterfly, as high as 1.1 cat-lengths at size 1; the middle of its body is at (0, 0). */
interface Flyer { tuck?: number; turn: number; open: number; spread: number; mouth: Mouth; tells: number; blink: number; smile: number; hangs: number; lean: number; wow?: number }
export const UNIT = 1.1 / 585; // the sheet is 585 dots high
export function butterfly(c: Pen, s: Skin, o: Flyer, t: number) {
  const k = clamp(o.turn, -1, 1), limp = 1 - o.spread; c.save(); c.rotate(o.lean); c.translate(0, -8);
  const side = (e: number) => { const nearer = e * k < 0, view = nearer ? 1 + 0.12 * abs(k) : 1 - 0.36 * abs(k), w = lerp(0.3 * (0.05 + 0.95 * (o.tuck ?? 1)), o.open * view, o.spread), h = lerp(0.4, nearer ? 1 + 0.05 * abs(k) : 1 - 0.07 * abs(k), o.spread); c.save(); c.translate(e * 12 + 6 * k, 4); c.scale(e, 1); c.rotate(limp * 0.95 - 0.1 * (o.open - 0.8) * o.spread); c.scale(w, h); feather(c, s, limp); c.restore(); };
  if (k > 0) { side(1); side(-1); } else { side(-1); side(1); }
  const back = -0.42 * k * (1 - 0.6 * o.hangs), sway = 0.05 * sin(t * 2.2), tint = col(s.limb); // the body swings back when it turns
  c.save(); c.translate(0, 70); c.rotate(-back + sway); // hind part and legs
  const tail = () => curve(c, [[-60, 0], [-70, 62, -50, 150, 0, 160], [50, 150, 70, 62, 60, 0], [30, -20, -30, -20, -60, 0]]); tail(); fill(c, col(s.stripe)); c.save(); tail(); c.clip(); c.fillStyle = col(s.band); for (const [y, h] of [[40, 42], [122, 60]]) { c.beginPath(); c.moveTo(-80, y - 6); c.quadraticCurveTo(0, y + 12, 80, y - 6); c.lineTo(80, y + h - 6); c.quadraticCurveTo(0, y + h + 12, -80, y + h - 6); c.closePath(); c.fill(); line(c, 4.4); } c.fillStyle = 'rgba(120,60,20,.13)'; c.beginPath(); c.rect(-90, -30, 180, 220); c.moveTo(46, 60); c.ellipse(-12, 60, 58, 112, 0, 0, TAU); c.fill('evenodd'); oval(c, -30, 58, 7, 14, 0.1); fill(c, col(s.shine, 0.9)); c.restore(); tail(); line(c, 6.5);
  for (const e of [-1, 1]) { const w = 5 * sin(t * 3.1 + e * 1.4); limb(c, [[e * 47, 92], [e * 40 + w * 0.5, 138], [e * 47 + w, 178]], 15, tint, 5.5); } c.restore();
  c.save(); c.translate(0, 38); const fluff = () => curve(c, [[-54, -34], [-74, -18, -76, 6, -72, 22], [-66, 18], [-68, 34, -60, 46, -50, 52], [-48, 46], [-36, 66, -20, 70, -10, 68], [0, 74, 8, 72, 14, 66], [30, 66, 44, 56, 49, 45], [52, 50], [62, 42, 70, 30, 68, 16], [74, 18], [78, 2, 72, -20, 54, -34]]); fluff(); fill(c, col(mix(s.face, s.shade, 0.12))); c.save(); fluff(); c.clip(); c.fillStyle = col(s.shade, 0.5); c.beginPath(); c.ellipse(0, -34, 80, 26, 0, 0, 7); c.fill(); c.restore(); fluff(); line(c, 6); c.strokeStyle = col(s.shine); c.lineWidth = 5; for (const x of [-24, -12]) { c.beginPath(); c.moveTo(x, 8); c.lineTo(x + 3, 24); c.stroke(); } c.restore();
  // arms: at rest, telling something with open hands, or up at the case it holds on to
  const T = smooth(o.tells), way = k < 0 ? -1 : 1, wave = sin(t * 3.4) * T; for (const e of [-1, 1]) { const front = e === way, a: P = [e * 45, 40], rest: [P, P] = [[e * 52, 74], [e * 34, 96]], tell: [P, P] = front ? [[e * 82, 78], [e * 128, 36 - 12 * wave]] : [[e * 62, 88], [e * 4, 72 + 8 * wave]], hold: [P, P] = [[e * 176, -40], [e * 104, -196]];
    const to = (i: 0 | 1): P => [lerp(lerp(rest[i][0], tell[i][0], T), hold[i][0], o.hangs), lerp(lerp(rest[i][1], tell[i][1], T), hold[i][1], o.hangs)], el = to(0), ha = to(1); limb(c, [a, el, ha], 15, tint, 5.5);
    if (T > 0.3 && o.hangs < 0.3) { const g = (T - 0.3) / 0.7, d = front ? e : -e; c.save(); c.translate(...ha); c.rotate(front ? -0.35 * d + 0.12 * wave : 0.1 * d); c.scale(d * g, g); for (const pass of [0, 1]) for (const [x, y, r] of [[27, -12, 0], [31, -2, 0], [27, 8, 0], [8, -17, 0]]) { c.beginPath(); c.moveTo(2, r); c.lineTo(x, y); line(c, pass ? 8.5 : 18, pass ? tint : INK); } oval(c, 4, 0, 10, 10); fill(c, tint); c.restore(); } }
  c.save(); c.translate(5 * k, -100); c.rotate(0.035 * sin(t * 1.9) + 0.05 * k); face(c, s, { turn: k, mouth: o.mouth, blink: o.blink, smile: o.smile, wow: o.wow }, t); c.restore(); c.restore();
}

// ------------------------------------------------------------------ the caterpillar; it creeps to the right, its feet are at y = 0, 900 dots are its length
export const LONG = 0.66 / 900;
const BODY: [number, number, number][] = [[-405, 62, 0], [-335, 76, 1], [-250, 88, 1], [-150, 100, 1], [-25, 104, 1], [75, 96, 1], [160, 88, 1]]; // from the tail: where, how thick, and does it stand on feet
export function caterpillar(c: Pen, o: { going: number; way: number; munch: number; blink: number; smile: number; look?: number }, t: number) {
  const s = YOUNGS, green = col(s.face), dark = col(s.shade), foot = col([240, 160, 83]), p = o.going * TAU, breathe = sin(t * 2.4), hump = (x: number) => o.way * 52 * max(0, sin((x + 420) / 600 * PI)) * (0.5 - 0.5 * cos(p)), pull = (x: number) => -o.way * 34 * (0.5 - 0.5 * cos(p)) * (1 - (x + 420) / 700), step = (i: number) => o.way * 13 * sin(p + i * 1.7);
  oval(c, -60, 6, 470, 26); fill(c, 'rgba(40,70,20,.2)');
  const paw = (x: number, y: number, a: number, w = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(w, w); curve(c, [[-22, -34], [-34, 6, -26, 34, -2, 34], [22, 34, 28, 6, 20, -36], [6, -48, -12, -46, -22, -34]]); fill(c, foot); line(c, 7); oval(c, -4, -8, 6, 15, 0.2); fill(c, 'rgba(255,214,150,.55)'); c.restore(); };
  paw(262, -26, -0.5, 0.95); paw(-110, -18 - hump(-110), 0.2, 0.8);
  for (const [i, [x0, r, feet]] of BODY.entries()) { const x = x0 - pull(x0), y = -26 - r * 1.02 - hump(x0) - 2 * breathe * (i / 6), ring = () => oval(c, x, y, r * 0.98, r * 1.1, 0.04); ring(); const g = c.createRadialGradient(x - r * 0.2, y - r * 0.6, r * 0.2, x, y, r * 1.25); g.addColorStop(0, col(s.shine)); g.addColorStop(0.35, green); g.addColorStop(1, green); fill(c, g); c.save(); ring(); c.clip(); oval(c, x + r * 0.1, y + r * 1.42, r * 1.5, r * 0.86); fill(c, dark); oval(c, x + r * 0.1, y + r * 1.52, r * 1.5, r * 0.84); fill(c, col(s.band)); c.restore(); ring(); line(c, 7.5);
    oval(c, x - r * 0.08, y + r * 0.02, r * 0.19, r * 0.29, 0.06); fill(c, col([240, 150, 84])); oval(c, x - r * 0.1, y - r * 0.6, r * 0.22, r * 0.14, -0.3); fill(c, col([250, 222, 119])); oval(c, x + r * 0.28, y - r * 0.44, r * 0.07, r * 0.07); fill(c, col([250, 222, 119])); if (feet && i !== 4) paw(x - 8 + step(i), -26 - hump(x0) * (i === 3 ? 1 : 0.7), 0.12 + 0.02 * step(i), 0.86); }
  // chest and head
  const nod = o.munch * 26 * sin(t * 6.5), chest = () => curve(c, [[132, -250], [104, -160, 120, -40, 210, -16], [270, -8, 326, -50, 330, -120], [334, -180, 318, -240, 300, -262]]); chest(); fill(c, green); c.save(); chest(); c.clip(); curve(c, [[196, -270], [190, -180, 180, -90, 130, -56], [150, 20, 340, 20, 360, -80], [360, -270]]); fill(c, col(s.band)); c.beginPath(); c.moveTo(168, -92); c.quadraticCurveTo(250, -62, 340, -96); line(c, 4, 'rgba(150,104,40,.7)'); c.beginPath(); c.ellipse(230, -250, 130, 48, 0, 0, 7); fill(c, 'rgba(180,120,40,.28)'); c.restore(); chest(); line(c, 7.5);
  paw(214 + step(2), -24, -0.18); paw(316 + 34 * o.munch, -140 + 92 * o.munch + nod * 0.4, -0.9 - 0.25 * o.munch, 0.8); paw(196 + 20 * o.munch, -140 + 66 * o.munch + nod * 0.6, -0.7 - 0.2 * o.munch, 0.95);
  c.save(); c.translate(236 + 66 * o.munch, -352 + 158 * o.munch + nod - 5 * breathe * (1 - o.munch)); c.rotate(0.05 + 0.2 * o.munch + 0.006 * nod); c.scale(1.5, 1.42); face(c, s, { turn: o.look ?? 0.55, mouth: SHUT, blink: o.blink, smile: o.smile, chew: o.munch > 0.4 ? 1 : 0 }, t, 0.3 * sin(t * 4) * o.munch); c.restore();
}

// ------------------------------------------------------------------ the plant, in cat-lengths, y up
const GREENS = { leaf: 'rgb(122,186,66)', light: 'rgb(168,216,96)', dark: 'rgb(84,146,52)', ink: 'rgb(44,84,34)', vein: 'rgba(222,242,160,.95)' };
function blade(c: Pen, l: number, w: number, tone = 0) { // a leaf from (0, 0) to the right
  const shape = () => curve(c, [[0, 0], [l * 0.18, -w * 0.9, l * 0.62, -w, l, 0], [l * 0.66, w * 0.86, l * 0.2, w * 0.8, 0, 0]]); shape(); const g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, tone ? 'rgb(140,196,76)' : GREENS.light); g.addColorStop(0.52, GREENS.leaf); g.addColorStop(0.53, tone ? 'rgb(94,154,54)' : 'rgb(104,168,58)'); g.addColorStop(1, GREENS.dark); fill(c, g);
  c.save(); shape(); c.clip(); c.strokeStyle = 'rgba(60,110,40,.55)'; c.lineWidth = 0.011; for (let i = 1; i < 7; i++) { const x = l * (0.08 + i * 0.125); c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + l * 0.05, -w * 0.5, x + l * 0.14, -w); c.moveTo(x, 0); c.quadraticCurveTo(x + l * 0.05, w * 0.5, x + l * 0.14, w); c.stroke(); } c.restore();
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w * 0.05, l * 0.97, 0); line(c, 0.02, GREENS.vein); shape(); line(c, 0.022, GREENS.ink);
}
/** The leaf the caterpillar sits on, seen from the side and a little from above. */
function table(c: Pen, eaten: number) {
  const { from: a, mid: b, tip: e } = LEAF, up = (d: number) => [[a[0], -a[1]], [b[0] + 0.1, -b[1] - 0.13 + d, b[0] - 0.25, -b[1] - 0.12 + d, e[0], -e[1]]] as number[][], W = 0.27, shape = () => curve(c, [[a[0], -a[1]], [-0.3, -1.12, -0.95, -1.2, e[0], -e[1]], [-1.05, -0.9 + W * 0.36, -0.42, -0.98 + W, a[0], -a[1]]]); void up;
  const bites: [number, number, number][] = []; const N = 7; for (let i = 0; i < N; i++) { const g = clamp(eaten * N - i, 0, 1); if (g > 0) bites.push([e[0] + 0.02 + 0.03 * i + 0.012 * (i % 2), -e[1] - 0.012 + (i % 2 ? 0.05 : -0.035) * 1.0, 0.1 * (0.35 + 0.65 * g)]); } const hole: [number, number, number] = [-0.33, -0.915, 0.036];
  c.save(); for (const [x, y, r] of [...bites, hole]) { c.beginPath(); c.rect(-9, -9, 18, 18); c.arc(x, y, r, 0, 7); c.clip('evenodd'); } shape(); const g = c.createLinearGradient(0, -1.16, 0, -0.76); g.addColorStop(0, GREENS.light); g.addColorStop(0.5, GREENS.leaf); g.addColorStop(1, GREENS.dark); fill(c, g); c.save(); shape(); c.clip(); c.strokeStyle = 'rgba(60,110,40,.5)'; c.lineWidth = 0.011; for (let i = 1; i < 9; i++) { const p = onLeaf(i / 9.5); c.beginPath(); c.moveTo(p.x, -p.y + 0.045); c.quadraticCurveTo(p.x - 0.05, -p.y, p.x - 0.16, -p.y - 0.12); c.moveTo(p.x, -p.y + 0.045); c.quadraticCurveTo(p.x - 0.03, -p.y + 0.12, p.x - 0.14, -p.y + 0.24); c.stroke(); } c.restore();
  c.beginPath(); for (let i = 0; i <= 20; i++) { const p = onLeaf(i / 20); c.lineTo(p.x, -p.y + 0.045 * sin((i / 20) * PI)); } line(c, 0.02, GREENS.vein); shape(); line(c, 0.022, GREENS.ink); c.restore();
  c.save(); shape(); c.clip(); for (const [x, y, r] of [...bites, hole]) { if (r !== hole[2]) { c.save(); for (const o of bites) if (o[0] !== x) { c.beginPath(); c.rect(-9, -9, 18, 18); c.arc(o[0], o[1], o[2] - 0.004, 0, 7); c.clip('evenodd'); } c.beginPath(); c.arc(x, y, r, 0, 7); line(c, 0.022, GREENS.ink); c.restore(); } else { c.beginPath(); c.arc(x, y, r, 0, 7); line(c, 0.014, GREENS.ink); } } c.restore();
}
function plant(c: Pen, eaten: number, t: number) {
  const sway = 0.012 * sin(t * 1.1); oval(c, 0, 0.01, 0.62, 0.085); fill(c, 'rgba(63,106,38,.42)');
  const at = (x: number, y: number, a: number, l: number, w: number, tone = 0) => { c.save(); c.translate(x, y); c.rotate(a + sway * 2 * (1 + l)); blade(c, l, w, tone); c.restore(); }, stem = (w: number, s: string) => { c.beginPath(); c.moveTo(0, 0.02); c.bezierCurveTo(-0.05, -0.6, 0.07, -1.2, 0.02, -2.02); line(c, w, s); };
  at(0, -0.3, -0.5, 0.7, 0.17, 1); at(0, -0.24, PI + 0.42, 0.72, 0.17, 1); at(0.01, -1.92, -1.0, 0.5, 0.14, 1);
  const twig = (w: number, s: string) => { c.beginPath(); c.moveTo(0.02, -1.42); c.quadraticCurveTo(0.34, -1.74, HANG[0], -HANG[1] - 0.03); c.quadraticCurveTo(0.96, -1.78, 1.16, -1.92); line(c, w, s); c.beginPath(); c.moveTo(0.86, -1.785); c.quadraticCurveTo(0.96, -1.72, 1.08, -1.72); line(c, w * 0.7, s); }; twig(0.082, INK); twig(0.05, 'rgb(158,110,68)'); c.save(); c.translate(0, -0.012); twig(0.012, 'rgba(230,186,130,.8)'); c.restore(); at(1.13, -1.9, -0.75, 0.34, 0.1); at(1.05, -1.72, 0.25, 0.3, 0.09, 1);
  stem(0.095, GREENS.ink); stem(0.058, 'rgb(126,176,74)'); at(0.02, -2.0, -2.0, 0.56, 0.15); at(0.02, -2.02, -1.45, 0.52, 0.14); at(0.02, -1.62, PI + 0.42, 0.62, 0.16); at(0.02, -0.66, -0.28, 0.78, 0.18); table(c, eaten);
  for (const [x, l, w] of [[-0.2, 0.2, -0.5], [-0.1, 0.28, -0.15], [0.12, 0.26, 0.2], [0.22, 0.18, 0.5]]) { c.beginPath(); c.moveTo(x - 0.03, 0.03); c.quadraticCurveTo(x, -l * 0.5, x + w * l, -l); c.quadraticCurveTo(x + 0.03, -l * 0.4, x + 0.035, 0.03); c.closePath(); fill(c, 'rgb(128,190,70)'); line(c, 0.014, GREENS.ink); }
}

// ------------------------------------------------------------------ the chrysalis: it hangs from (0, 0); 560 dots are its height
type Case = { crack: number; open: number; glow: number };
const SHELL = (c: Pen) => curve(c, [[0, 34], [52, 40, 120, 96, 138, 178], [154, 262, 116, 392, 62, 492], [40, 536, 16, 560, 0, 562], [-16, 560, -40, 536, -62, 492], [-116, 392, -154, 262, -138, 178], [-120, 96, -52, 40, 0, 34]]);
function caseBack(c: Pen, o: Case) {
  oval(c, 0, 2, 34, 16); fill(c, 'rgba(255,252,236,.95)'); line(c, 4, 'rgba(120,100,70,.7)'); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 44); line(c, 20); if (o.open <= 0) return; SHELL(c); const g = c.createLinearGradient(-130, 0, 130, 0); g.addColorStop(0, 'rgb(126,156,72)'); g.addColorStop(0.5, 'rgb(92,120,58)'); g.addColorStop(1, 'rgb(126,156,72)'); fill(c, g); line(c, 8);
}
function caseFront(c: Pen, o: Case, t: number) {
  const skin = () => { SHELL(c); const g = c.createLinearGradient(-140, 0, 140, 60); g.addColorStop(0, 'rgb(206,230,128)'); g.addColorStop(0.45, 'rgb(172,208,92)'); g.addColorStop(1, 'rgb(128,170,66)'); fill(c, g); c.save(); SHELL(c); c.clip(); c.strokeStyle = 'rgba(92,130,46,.6)'; c.lineWidth = 6; for (const y of [262, 322, 380, 434, 484]) { c.beginPath(); c.moveTo(-160, y - 16); c.quadraticCurveTo(0, y + 26, 160, y - 16); c.stroke(); } oval(c, -72, 168, 20, 58, 0.35); fill(c, 'rgba(250,255,214,.62)');
    c.beginPath(); c.moveTo(-150, 196); c.quadraticCurveTo(0, 246, 150, 196); line(c, 9, 'rgb(214,160,52)'); for (const x of [-104, -62, -20, 22, 64, 106]) { oval(c, x, 222 - (x * x) / 560, 9, 9); fill(c, 'rgb(255,222,104)'); line(c, 3, 'rgba(140,90,30,.8)'); } for (const [x, y] of [[-56, 128], [54, 128], [0, 100], [-60, 350], [62, 350]]) { oval(c, x, y, 9, 12); fill(c, col([240, 150, 84])); } c.restore(); SHELL(c); line(c, 9); };
  const edge = (k: number): P[] => Array.from({ length: 13 }, (_, i) => [(i % 2 ? 1 : -1) * 13 * k, 84 + i * 36] as P);
  if (o.open <= 0) { skin(); if (o.crack > 0.01) { const n = 12 * o.crack, pts = edge(1).filter((_, i) => i <= n + 1); c.save(); c.shadowColor = 'rgba(255,240,150,.95)'; c.shadowBlur = 30; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); line(c, 17, 'rgb(98,66,30)'); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); line(c, 7, `rgba(255,244,170,${0.75 + 0.25 * sin(t * 6)})`); c.restore(); } return; }
  for (const e of [-1, 1]) { c.save(); c.translate(e * 132, 200); c.rotate(-e * 0.2 * o.open); c.scale(1 - 0.72 * o.open, 1); c.translate(-e * 132, -200); c.beginPath(); c.moveTo(0, 20); for (const p of edge(1)) c.lineTo(...p); c.lineTo(0, 580); c.lineTo(e * 220, 580); c.lineTo(e * 220, 20); c.closePath(); c.save(); c.clip(); skin(); c.restore(); c.beginPath(); edge(1).forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); line(c, 8); c.restore(); }
}
const CASE_UNIT = CASE.tall / 562;

const egg = (c: Pen) => { // 200 dots high, stands at (0, 0)
  const shape = () => curve(c, [[0, 0], [-62, 0, -84, -60, -76, -110], [-66, -170, -32, -200, 0, -200], [32, -200, 66, -170, 76, -110], [84, -60, 62, 0, 0, 0]]); shape(); const g = c.createLinearGradient(-70, -160, 70, 0); g.addColorStop(0, 'rgb(255,253,236)'); g.addColorStop(1, 'rgb(244,222,156)'); fill(c, g); c.save(); shape(); c.clip(); c.strokeStyle = 'rgba(206,172,96,.8)'; c.lineWidth = 6; for (const x of [-48, -24, 0, 24, 48]) { c.beginPath(); c.moveTo(x * 0.2, -204); c.quadraticCurveTo(x * 2.0, -100, x * 0.3, 4); c.stroke(); } oval(c, -30, -138, 12, 30, 0.3); fill(c, 'rgba(255,255,255,.85)'); c.restore(); shape(); line(c, 8);
};
// ------------------------------------------------------------------ the picture of the four stages, over the whole picture
/** u: seconds since it began, sec: how long it stays. The stages come one after the other, joined by arrows. */
export function stages(c: Pen, u: number, sec: number, t: number) {
  const { width: w, height: h } = c.canvas, tall = h > w, on = smooth(u / 0.4) * smooth((sec - u) / 0.35); if (on <= 0) return; c.save(); c.lineJoin = c.lineCap = 'round'; c.globalAlpha = on; const bg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, max(w, h) * 0.6); bg.addColorStop(0, 'rgb(255,252,232)'); bg.addColorStop(1, 'rgb(206,234,186)'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const R = tall ? w * 0.178 : w * 0.105, at: P[] = tall ? [[w * 0.263, h * 0.34], [w * 0.737, h * 0.34], [w * 0.737, h * 0.64], [w * 0.263, h * 0.64]] : [0, 1, 2, 3].map(i => [w * (0.137 + i * 0.242), h * 0.5] as P), each = min(0.95, (sec - 1.6) / 4);
  for (let i = 0; i < 4; i++) { const v = u - 0.25 - i * each, k = v <= 0 ? 0 : 1 - Math.exp(-v * 6.5) * cos(v * 11), [x, y] = at[i];
    if (i) { const a = at[i - 1], g = smooth((v + 0.3) / 0.35), d: P = [x - a[0], y - a[1]], l = Math.hypot(...d), n: P = [d[0] / l, d[1] / l], p: P = [a[0] + n[0] * R * 1.08, a[1] + n[1] * R * 1.08], q: P = [x - n[0] * R * 1.08, y - n[1] * R * 1.08], e: P = [lerp(p[0], q[0], g), lerp(p[1], q[1], g)], m = R * 0.14; if (g > 0.05) for (const [lw, s] of [[R * 0.13, INK], [R * 0.075, 'rgb(250,176,72)']] as [number, string][]) { c.beginPath(); c.moveTo(...p); c.lineTo(...e); c.moveTo(e[0] - (n[0] + n[1]) * m, e[1] - (n[1] - n[0]) * m); c.lineTo(...e); c.lineTo(e[0] - (n[0] - n[1]) * m, e[1] - (n[1] + n[0]) * m); line(c, lw, s); } }
    if (k <= 0) continue; c.save(); c.translate(x, y); c.scale(k, k); oval(c, 0, 0, R, R); fill(c, ['rgb(255,240,190)', 'rgb(214,240,250)', 'rgb(255,226,196)', 'rgb(236,222,252)'][i]); c.save(); c.clip(); c.lineJoin = c.lineCap = 'round';
    const leaf = (lx: number, ly: number, a: number, l: number, lw: number) => { c.save(); c.translate(lx * R, ly * R); c.rotate(a); c.scale(R, R); blade(c, l, lw); c.restore(); };
    if (i === 0) { leaf(-1.0, 0.5, -0.1, 2.05, 0.42); c.save(); c.translate(0.02 * R, 0.36 * R); c.scale(R / 270, R / 270); egg(c); c.restore(); }
    if (i === 1) { leaf(1.05, 0.62, PI - 0.02, 2.1, 0.4); c.save(); c.translate(0.06 * R, 0.52 * R); c.scale(R / 640, R / 640); caterpillar(c, { going: t * 0.6, way: 0.5, munch: 0, blink: t % 3.1 > 2.97 ? 1 : 0, smile: 0 }, t); c.restore(); }
    if (i === 2) { c.beginPath(); c.moveTo(-1.1 * R, -0.62 * R); c.quadraticCurveTo(0, -0.84 * R, 1.1 * R, -0.66 * R); line(c, 0.17 * R); c.beginPath(); c.moveTo(-1.1 * R, -0.62 * R); c.quadraticCurveTo(0, -0.84 * R, 1.1 * R, -0.66 * R); line(c, 0.11 * R, 'rgb(158,110,68)'); leaf(0.55, -0.74, 0.5, 0.5, 0.15); c.save(); c.translate(0, -0.68 * R); c.rotate(0.05 * sin(t * 1.8)); c.scale(R / 430, R / 430); caseBack(c, { crack: 0, open: 0, glow: 0 }); caseFront(c, { crack: 0, open: 0, glow: 0 }, t); c.restore(); }
    if (i === 3) { c.save(); c.translate(0, 0.08 * R + 0.03 * R * sin(t * 3)); c.scale(R / 385, R / 385); butterfly(c, YOUNGS, { turn: 0, open: 0.86 + 0.14 * sin(t * 6), spread: 1, mouth: SHUT, tells: 0, blink: 0, smile: 0, hangs: 0, lean: 0 }, t); c.restore(); }
    c.restore(); oval(c, 0, 0, R, R); line(c, R * 0.075, '#fff'); oval(c, 0, 0, R * 1.03, R * 1.03); line(c, R * 0.03); c.restore(); }
  c.restore();
}
/** The light of the passing days over the whole picture. */
export function daylight(c: Pen, scene: Scene, t: number) {
  const o = hourAt(scene, t); if (!o) return; const { width: w, height: h } = c.canvas; c.save(); if (o.gold > 0.01) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,150,96,${0.62 * o.gold})`); g.addColorStop(1, `rgba(255,206,140,${0.42 * o.gold})`); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (o.night > 0.01) { c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(54,70,150,${0.86 * o.night})`); g.addColorStop(1, `rgba(84,104,176,${0.78 * o.night})`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  const disc = (u: number, r: number, light: string, core: string, a: number) => { if (u < -0.1 || u > 1.1 || a < 0.02) return; const tall = h > w, x = lerp(tall ? 0.8 : 0.36, tall ? 0.94 : 1.02, u) * w, y = h * (tall ? 0.25 - 0.16 * sin(clamp(u, 0, 1) * PI) : 0.3 - 0.22 * sin(clamp(u, 0, 1) * PI)), g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 4.5); g.addColorStop(0, light); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'screen'; c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; oval(c, x, y, r, r); fill(c, core); c.globalAlpha = 1; };
  disc(o.up, h * 0.05, 'rgba(255,226,130,.75)', 'rgb(255,240,176)', (1 - o.night) * smooth(t / 0.5) * smooth((scene.duration - t) / 0.5)); disc(o.moon, h * 0.043, 'rgba(190,206,255,.6)', 'rgb(250,248,226)', o.night);
  if (o.night > 0.2) { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < (h > w ? 16 : 26); i++) { const from = h > w ? 0.72 : 0, x = from + (1 - from) * abs((sin(i * 91.7) * 43758.5) % 1), /* upright, the tree fills the left */ y = (sin(i * 37.1) * 24634.6) % 1, g = (o.night - 0.2) / 0.8 * (0.55 + 0.45 * sin(t * 3 + i)); c.fillStyle = `rgba(255,252,226,${0.9 * g})`; c.beginPath(); c.arc(x * w, (y < 0 ? y + 1 : y) * h * 0.26, h * (0.0016 + 0.0014 * (i % 3)), 0, 7); c.fill(); } }
  c.restore();
}

// ------------------------------------------------------------------ on the stage
export interface Sheet { pen: Pen; map: THREE.CanvasTexture; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; used: boolean }
export const paper = (order: number, test: boolean): Sheet => {
  const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter; map.premultiplyAlpha = true;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: test, toneMapped: false, premultipliedAlpha: true, uniforms: { map: { value: map }, deep: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 at; uniform float deep; void main() { at = uv; gl_Position = vec4(position.xy * 2., deep, 1.); }', fragmentShader: 'varying vec2 at; uniform sampler2D map; uniform vec3 tint; void main() { vec4 c = texture2D(map, at); if (c.a < .004) discard; gl_FragColor = vec4(c.rgb * tint, c.a); }' });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; return { pen: e.getContext('2d', { willReadFrequently: true })!, map, mesh, used: false };
};
export class Life {
  group = new THREE.Group(); private low = paper(0, true); private high = paper(3.1, false); private v = new THREE.Vector3();
  constructor() { this.group.add(this.low.mesh, this.high.mesh); }
  /** Prepares a sheet as large as the picture, and gives the pen its place: (0, 0) is at (x, y, z), one unit is `unit` cat-lengths. */
  private at(s: Sheet, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, unit: number, w: number, h: number, near = 0.25) {
    const c = s.pen; if (!s.used) { s.used = true; if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; s.map.dispose(); } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; s.map.needsUpdate = true; s.mesh.visible = true; s.mesh.material.uniforms.deep.value = this.v.set(x, y, z + near).project(cam).z; }
    const p = this.v.set(x, y, z).project(cam), px = ((p.x + 1) / 2) * w, py = ((1 - p.y) / 2) * h, k = (((this.v.set(x, y + 1, z).project(cam).y + 1) / 2) * h - (h - py)) * unit; c.setTransform(k, 0, 0, k, px, py); return c;
  }
  update(scene: Scene, t: number, tint: number, cam: THREE.PerspectiveCamera, w: number, h: number, loud: ((who: string, t: number) => number | null) | undefined, cues: Cue[], all: number) {
    this.low.used = this.high.used = false; const has = (k: string) => scene.things?.some(q => q.kind === k); if (!LIFE.some(has)) { this.low.mesh.visible = this.high.mesh.visible = false; return; }
    cam.updateMatrixWorld(); for (const s of [this.low, this.high]) s.mesh.material.uniforms.tint.value.setHex(tint, THREE.LinearSRGBColorSpace);
    const blink = (n: number, every = 3.4) => ((t + n) % every > every - 0.13 ? 1 : 0), cue = cues.find(q => q.who === PARU && all >= q.start - 0.25 && all < q.end + 0.3), l = loud?.(PARU, all) ?? null, says = cue ? smooth((all - cue.start + 0.25) / 0.3) * smooth((cue.end + 0.3 - all) / 0.3) : 0, dur = cue ? cue.end - cue.start : 1;
    let mouth = SHUT; if (cue && all >= cue.start && all < cue.end) { mouth = mouthOf(cue.text, all - cue.start, dur, 1, l != null); if (l != null) mouth = voiced(mouth, l); }
    for (const q of scene.things ?? []) if (q.kind === 'leafplant') { const c = this.at(this.low, cam, q.x, 0, q.z, q.size ?? 1, w, h, 0.55); if (q.flip) c.scale(-1, 1); plant(c, eatenAt(q, t), t); }
    const worm = wormAt(scene, t); if (worm) this.worm(cam, worm, t, w, h, blink(1.3), Boolean(thingOf(scene, 'leafplant')?.flip));
    const box = caseAt(scene, t), young = youngAt(scene, t), draw = () => { if (!young || (young.out <= 0 && !(box && box.open > 0))) return; const c = this.at(this.high, cam, young.x, young.y, young.z, UNIT * young.size, w, h), q = thingOf(scene, 'newbutterfly')!, sits = max(young.hangs, young.rest * (q.sits ? 1 : 0)), fresh = young.hangs && young.spread < 0.95 ? 1 : 0;
      butterfly(c, YOUNGS, { tuck: young.hangs ? smooth((young.out - 0.1) / 0.45) : 1, turn: young.hangs > 0.5 ? -0.25 * young.spread : lerp(young.way, q.flip ? 0.4 : -0.4, young.rest), open: fresh ? lerp(0.9, 0.96 + 0.04 * sin(t * 2), young.spread) : beat(young, t, sits), spread: young.spread, mouth: SHUT, tells: 0, blink: young.out < 0.55 ? 1 : blink(0.6, 3.1), smile: q.glad && young.out > 0.9 ? 1 : 0, hangs: young.hangs * smooth((young.out - 0.45) / 0.4), lean: 0.16 * young.way * (1 - young.rest) }, t); };
    if (box) { const at = () => { const c = this.at(this.high, cam, box.x, box.y, box.z, CASE_UNIT * box.size, w, h); c.rotate(box.rock); return c; }; caseBack(at(), box); if (young && box.open > 0 && young.out < 0.7) { const c = at(); c.save(); SHELL(c); if (young.out > 0.1) c.rect(-400, 290, 800, 900); else if (young.out > 0.04) c.rect(-80, 470, 160, 900); c.clip(); draw(); c.restore(); caseFront(at(), box, t); } /* nothing sticks out of the case before it slides out */ else { caseFront(at(), box, t); draw(); } } else draw();
    const f = paruAt(scene, t); if (f) { const q = thingOf(scene, 'paru')!, c = this.at(this.high, cam, f.x, f.y, f.z, UNIT * (q.size ?? 1), w, h); butterfly(c, PARUS, { turn: lerp(f.way, q.flip ? 0.5 : -0.5, f.rest), open: beat(f, t, q.sits ? f.rest : 0), spread: 1, mouth, tells: says, blink: blink(0, 3.7), smile: q.glad ? 1 - says : 0, hangs: 0, lean: 0.2 * f.way + 0.03 * sin(t * 2.1) }, t); }
    for (const s of [this.low, this.high]) if (!s.used) s.mesh.visible = false;
  }
  private worm(cam: THREE.PerspectiveCamera, o: Worm, t: number, w: number, h: number, blink: number, flip: boolean) { const c = this.at(this.low, cam, o.x, o.y, o.z, LONG * o.size, w, h); if (!flip) c.scale(-1, 1); c.rotate(-(o.turn > 0 ? PI - o.turn : -PI - o.turn)); caterpillar(c, { going: o.going, way: o.way, munch: o.munch, blink, smile: o.munch < 0.1 ? 0.55 * smooth(o.way * 2) : 0 }, t); }
  /** What lies under a point of the picture. */
  pick(r: THREE.Raycaster, scene: Scene | undefined, t: number, z: number): string | null {
    if (!scene) return null; const hit = (x: number, y: number, d: number, s: number) => d > z - 0.1 && r.ray.intersectsSphere(new THREE.Sphere(new THREE.Vector3(x, y, d), s)); const f = paruAt(scene, t), y = youngAt(scene, t), w = wormAt(scene, t), b = caseAt(scene, t), id = (k: Parameters<typeof thingOf>[1]) => thingOf(scene, k)!.id;
    if (f && hit(f.x, f.y, f.z, 0.5)) return id('paru'); if (y && y.out > 0.5 && hit(y.x, y.y, y.z, 0.35)) return id('newbutterfly'); if (b && hit(b.x, b.y - 0.28, b.z, 0.22)) return id('chrysalis'); if (w && hit(w.x, w.y + 0.2, w.z, 0.28)) return id('caterpillar'); const p = scene.things?.find(q => q.kind === 'leafplant'); return p && (hit(p.x, 0.5, p.z, 0.5) || hit(p.x, 1.4, p.z, 0.5)) ? p.id : null;
  }
}
