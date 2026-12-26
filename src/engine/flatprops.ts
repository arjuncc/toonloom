// Things Minnu plays with, after her model sheets: a ball of wool, a box to hide in, a rope to pull, and the marks of a skid.
// Everything is in the dots of the sheet, like flatkitten.ts: the ground is at y = 349 and she looks left.
import { clamp } from './types';
import { INK, area, ink, inside, trace, type P, type Pen } from './flatpen';

const LINE = 1.75, WOOL = ['rgb(236,128,150)', 'rgb(250,206,96)', 'rgb(104,190,196)', 'rgb(150,140,206)'];
const poly = (c: Pen, p: number[][], colour: string) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = colour; c.fill(); c.strokeStyle = INK; c.lineWidth = LINE; c.lineJoin = 'round'; c.stroke(); };

export const BALL = 25;
/** A ball of wool lying at x, turned by a, with a loose thread behind it. */
export function wool(c: Pen, x: number, a: number, k: number) {
  const r = BALL * k, y = 347 - r; if (r < 1) return;
  c.beginPath(); c.moveTo(x + r * 0.5, 346); c.bezierCurveTo(x + r * 1.5, 351, x + r * 2, 341, x + r * 2.7, 347); c.strokeStyle = INK; c.lineWidth = 4.2; c.lineCap = 'round'; c.stroke(); c.strokeStyle = WOOL[0]; c.lineWidth = 2.2; c.stroke();
  const round = () => c.arc(x, y, r, 0, 7); c.beginPath(); round(); c.fillStyle = WOOL[0]; c.fill();
  c.save(); c.beginPath(); round(); c.clip(); c.translate(x, y); c.rotate(a); c.scale(k, k); c.lineWidth = 3.1;
  for (let n = 0; n < 4; n++) { c.save(); c.rotate((n * Math.PI) / 2 + 0.3); for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(12, 4, 25 - i * 4.4, 15 - i * 3.4, 0.35, Math.PI * 0.95, Math.PI * 1.85); c.strokeStyle = WOOL[(n + (i > 0 ? 1 : 0)) % 4]; c.stroke(); } c.restore(); }
  c.lineWidth = 0.8; c.strokeStyle = 'rgba(90,40,50,.45)'; for (let n = 0; n < 4; n++) { c.save(); c.rotate((n * Math.PI) / 2 + 0.3); for (let i = -1; i <= 2; i++) { c.beginPath(); c.ellipse(12, 4, 27.2 - i * 4.4, 16.7 - i * 3.4, 0.35, Math.PI * 0.95, Math.PI * 1.85); c.stroke(); } c.restore(); }
  c.restore(); c.beginPath(); round(); c.strokeStyle = INK; c.lineWidth = LINE; c.stroke();
}

/** The cardboard box. RIM is the height of its upper edge; it grows out of the ground with k. */
export const RIM = 256, CARD = { l: 112, r: 254, back: 292, rise: 14 };
const CARDBOARD = ['rgb(214,168,112)', 'rgb(188,140,88)', 'rgb(150,106,64)', 'rgb(226,184,130)'];
export function boxBack(c: Pen, k: number) {
  c.save(); c.translate(0, 349); c.scale(1, k); c.translate(0, -349); const { l, r, back, rise } = CARD, d = back - r;
  poly(c, [[l + d, RIM - rise], [l + d - 26, RIM - rise - 26], [back - 22, RIM - rise - 28], [back, RIM - rise]], CARDBOARD[3]); // the flap at the back
  poly(c, [[l, RIM], [l + d, RIM - rise], [back, RIM - rise], [r, RIM]], CARDBOARD[2]); c.restore();
}
export function boxFront(c: Pen, k: number) {
  c.save(); c.translate(0, 349); c.scale(1, k); c.translate(0, -349); const { l, r, back, rise } = CARD;
  poly(c, [[r, RIM], [back, RIM - rise], [back, 341], [r, 351]], CARDBOARD[1]); poly(c, [[l, RIM], [r, RIM], [r, 351], [l, 351]], CARDBOARD[0]);
  poly(c, [[r, RIM], [back, RIM - rise], [back + 28, RIM + 4], [r + 27, RIM + 20]], CARDBOARD[3]); poly(c, [[l, RIM], [l + 14, RIM - 5], [l - 18, RIM + 8], [l - 31, RIM + 18]], CARDBOARD[3]);
  c.fillStyle = 'rgba(240,206,150,.75)'; c.fillRect((l + r) / 2 - 10, RIM + 1, 20, 24); c.fillStyle = 'rgba(120,80,40,.16)'; c.fillRect(l, RIM + 1, r - l, 7); c.restore();
}

/** A rope through two paws (a: the far one, b: the near one) with a knot and a tassel at each end. pull: how tight it is. */
export function rope(c: Pen, a: P, b: P, k: number, pull: number) {
  const dx = a[0] - b[0], dy = a[1] - b[1], n = Math.hypot(dx, dy) || 1, far: P = [a[0] - 52, a[1] - 20 - 9 * pull], low: P = [b[0] + 13, b[1] + 38 - 6 * pull], line: P[] = [low, [b[0] + 6, b[1] + 15], b, [b[0] + dx * 0.5, b[1] + dy * 0.5 + 1.5 * (1 - pull)], a, [a[0] - 26, a[1] - 12 - 3 * pull], far];
  c.save(); c.globalAlpha *= clamp(k, 0, 1); const path = () => { c.beginPath(); c.moveTo(line[0][0], line[0][1]); for (let i = 1; i < line.length - 1; i++) { const q = line[i], w = line[i + 1]; c.quadraticCurveTo(q[0], q[1], i === line.length - 2 ? w[0] : (q[0] + w[0]) / 2, i === line.length - 2 ? w[1] : (q[1] + w[1]) / 2); } };
  c.lineCap = 'butt'; c.lineJoin = 'round'; path(); c.strokeStyle = INK; c.lineWidth = 11.4; c.stroke(); path(); c.strokeStyle = WOOL[2]; c.lineWidth = 8; c.stroke();
  for (const [i, w] of [WOOL[0], WOOL[1]].entries()) { path(); c.setLineDash([4.6, 9.2]); c.lineDashOffset = i * 4.6; c.strokeStyle = w; c.lineWidth = 8; c.stroke(); } c.setLineDash([]);
  for (const [e, ang] of [[far, Math.atan2(far[1] - a[1], far[0] - a[0])], [low, Math.atan2(low[1] - b[1], low[0] - b[0]) * 0.6 + Math.PI * 0.2]] as [P, number][]) {
    c.save(); c.translate(e[0], e[1]); c.rotate(ang);
    for (let i = -3; i <= 3; i++) ink(c, [[3, i * 1.5], [16, i * 3.4], [27 - Math.abs(i) * 1.6, i * 5.2 + (i % 2)]], 5.4, 0, 0.35); for (let i = -3; i <= 3; i++) ink(c, [[3, i * 1.5], [16, i * 3.4], [26 - Math.abs(i) * 1.6, i * 5.2 + (i % 2)]], 3.2, 0, 0.35, WOOL[(i + 4) % 4]);
    c.beginPath(); c.ellipse(1, 0, 7.4, 9.4, 0, 0, 7); c.fillStyle = WOOL[2]; c.fill(); inside(c, () => c.ellipse(1, 0, 7.4, 9.4, 0, 0, 7), () => { area(c, [[-6, -10], [1, -10], [6, 10], [-1, 10]], WOOL[1]); area(c, [[5, -10], [10, -8], [12, 9], [8, 10]], WOOL[0]); }); c.beginPath(); c.ellipse(1, 0, 7.4, 9.4, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = LINE; c.stroke(); c.restore();
  }
  c.restore();
  return n;
}

/** Mittu's rope: held across the mouth, with a tassel at each end that swings along. q: the mouth, r: how the head leans, floor: the grass. Dots of flatpup.ts. */
export function bitten(c: Pen, q: number[], k: number, pull: number, r: number, t: number, floor: number) {
  const s = 3.6, sway = Math.sin(t * 13) * pull, a = r * 0.5 + 0.12 * sway, at = (x: number, y: number): P => [q[0] + x * Math.cos(a) - y * Math.sin(a), Math.min(q[1] + x * Math.sin(a) + y * Math.cos(a), floor - 16)];
  const line: P[] = [at(-104 - 10 * pull, 46 - 20 * pull + 14 * sway), at(-62, 20 - 8 * pull + 5 * sway), at(-24, 3), at(24, 3), at(62, 16 - 8 * pull - 5 * sway), at(100 + 10 * pull, 34 - 20 * pull - 14 * sway)];
  c.save(); c.globalAlpha *= clamp(k, 0, 1); c.lineCap = 'butt'; c.lineJoin = 'round'; const path = () => { c.beginPath(); trace(c, line); };
  path(); c.strokeStyle = INK; c.lineWidth = 8.4 * s; c.stroke(); path(); c.strokeStyle = WOOL[2]; c.lineWidth = 5.2 * s; c.stroke();
  for (const [i, w] of [WOOL[0], WOOL[1]].entries()) { path(); c.setLineDash([3.6 * s, 7.2 * s]); c.lineDashOffset = i * 3.6 * s; c.strokeStyle = w; c.lineWidth = 5.2 * s; c.stroke(); } c.setLineDash([]);
  for (const [e, f] of [[line[0], line[1]], [line[5], line[4]]] as [P, P][]) {
    c.save(); c.translate(e[0], e[1]); c.rotate(Math.atan2(e[1] - f[1], e[0] - f[0])); c.scale(s * 1.02, s * 1.02);
    for (const [w, off] of [[5.4, 1], [3.2, 0]]) for (let i = -3; i <= 3; i++) ink(c, [[3, i * 1.5], [13, i * 3], [21 + off - Math.abs(i) * 1.6, i * 4.6 + (i % 2)]], w, 0, 0.35, off ? INK : WOOL[(i + 4) % 4]);
    c.beginPath(); c.ellipse(1, 0, 6.6, 8, 0, 0, 7); c.fillStyle = WOOL[1]; c.fill(); c.strokeStyle = INK; c.lineWidth = LINE * 1.2; c.stroke(); c.restore();
  }
  // the lips close over it
  c.lineCap = 'round'; ink(c, [at(-26, -12), at(-20, 6), at(-23, 21)], 4.6, 0.4, 0.4); ink(c, [at(26, -12), at(20, 6), at(23, 21)], 4.6, 0.4, 0.4);
  c.restore();
}

/** Two thin curved lines beside a wagging tail; root is where the tail begins. */
export function wag(c: Pen, root: P, k: number) {
  c.save(); c.globalAlpha *= 0.65 * clamp(k, 0, 1); const x = root[0] + 3 * k, y = root[1];
  const arc = (r: number, from: number, to: number): P[] => Array.from({ length: 6 }, (_, i) => { const a = from + ((to - from) * i) / 5; return [x + 2 + r * Math.cos(a), y - 34 + r * Math.sin(a)]; });
  ink(c, arc(43, -0.36, 0.46), 1.5, 0.3, 0.3); ink(c, arc(51, -0.13, 0.27), 1.4, 0.3, 0.3); c.restore();
}

/** Short lines and little clouds of dust where the paws slide. */
export function skid(c: Pen, front: P, back: P, k: number, t: number) {
  if (k < 0.02) return; c.save(); c.globalAlpha *= clamp(k, 0, 1);
  for (const [i, [x, y]] of [front, back].entries()) for (let n = 0; n < 3; n++) { const f = (t * 3.2 + n / 3 + i * 0.17) % 1, r = 5 + 9 * f; c.beginPath(); c.arc(x + 16 + f * 34 + n * 3, y - 4 - f * 11 - n * 2, r, 0, 7); c.fillStyle = `rgba(236,226,206,${0.85 * (1 - f)})`; c.fill(); }
  for (const [dx, dy, a] of [[-30, -4, 0.15], [-28, -15, 0.55], [-19, -25, 0.95]]) ink(c, [[front[0] + dx, front[1] + dy], [front[0] + dx - 13 * Math.cos(a), front[1] + dy - 13 * Math.sin(a)]], 2, 0.4, 0.4);
  c.restore();
}
