// Things to hide behind: bushes, a rock, a flower pot and tall grass, painted to go with the mango garden. Each is one drawing that
// stands on the grass. A bush shakes, and drops a few leaves, when a friend behind it does "Shake the bush".
import * as THREE from 'three';
import { THINGS } from '../../../shared/catalog.mjs';
import { shakes } from '../actions';
import { spotAt } from '../places';
import { smooth, type Scene, type Thing, type ThingKey } from '../types';
import { rng } from './nature';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const DOT = 330, PAD = 0.16, LEAFINK = 'rgb(38,84,38)', EARTH = 'rgb(84,50,30)'; // dots per cat-length, room around the drawing
const blob = (c: Pen, p: Q[]) => { c.beginPath(); const n = p.length, m = (a: Q, b: Q): Q => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(q[0], q[1], ...m(q, p[(i + 1) % n]))); c.closePath(); };
/** One leaf from the stalk at (x, y), pointing along a. */
function leaf(c: Pen, x: number, y: number, a: number, l: number, w: number, fill: string, line = LEAFINK, lw = 3.4) {
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.25, -w, l * 0.72, -w * 0.8, l, 0); c.bezierCurveTo(l * 0.72, w * 0.8, l * 0.25, w, 0, 0); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); c.beginPath(); c.moveTo(l * 0.08, 0); c.lineTo(l * 0.8, 0); c.lineWidth = lw * 0.55; c.stroke(); } c.restore();
}
function flower(c: Pen, x: number, y: number, r: number, petal: string, deep: string, heart: string, n = 5, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); const petals = (g: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.48 + g, r * 0.36 + g, a, 0, 7); c.fill(); } };
  c.fillStyle = 'rgb(104,44,34)'; petals(2.6); c.fillStyle = petal; petals(0); c.strokeStyle = deep; c.lineWidth = r * 0.07; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25); c.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); c.stroke(); }
  c.beginPath(); c.arc(0, 0, r * 0.2, 0, 7); c.fillStyle = heart; c.fill(); c.strokeStyle = 'rgb(120,64,30)'; c.lineWidth = 2; c.stroke(); c.restore();
}
/** Blades of grass standing at (x, y). */
function tuft(c: Pen, x: number, y: number, k: number, r: () => number, fill = 'rgb(150,204,88)', n = 5) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32 + r() * 0.12; leaf(c, x + (i - (n - 1) / 2) * k * 0.13, y, a, k * (0.75 + r() * 0.5), k * 0.09, fill, 'rgb(92,146,54)', 2); } }
/** Tufts of grass along the foot of a bush. */
const foot = (c: Pen, w: number, r: () => number) => { for (const x of [-0.93, -0.66, -0.3, 0.08, 0.42, 0.7, 0.92]) tuft(c, (x + 0.06 * r()) * w, 9, 34 + 20 * r(), r); };
/** A leafy mass: the outline goes over the points of hull from the left foot to the right one, in small pointed leaves. */
function foliage(c: Pen, hull: Q[], floor: number, r: () => number, size: number, tones: [string, string, string]) {
  const fine: Q[] = []; for (let i = 0; i < hull.length - 1; i++) { const g = (k: number) => hull[Math.max(0, Math.min(hull.length - 1, k))], [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, f = (n: 0 | 1) => 0.5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t * t * t); fine.push([f(0), f(1)]); } } fine.push(hull[hull.length - 1]);
  const marks: Q[] = [fine[0]]; let run = 0, next = size * (0.8 + 0.5 * r()); for (let i = 1; i < fine.length; i++) { run += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]); if (run > next) { marks.push(fine[i]); run = 0; next = size * (0.75 + 0.6 * r()); } } marks.push(fine[fine.length - 1]);
  const jag = marks.map(() => [0.55 + r() * 0.5, r() * 0.5 - 0.25]), mid = (hull[0][0] + hull[hull.length - 1][0]) / 2;
  const path = () => { c.beginPath(); c.moveTo(...marks[0]); for (let i = 1; i < marks.length; i++) { const [x0, y0] = marks[i - 1], [x1, y1] = marks[i], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, h = l * jag[i][0], s = 0.5 + jag[i][1] + (((x0 + x1) / 2 - mid) / 900), tx = x0 + dx * s + nx * h, ty = y0 + dy * s + ny * h; c.quadraticCurveTo(x0 + nx * h * 0.75, y0 + ny * h * 0.75, tx, ty); c.quadraticCurveTo(x1 + nx * h * 0.75, y1 + ny * h * 0.75, x1, y1); } const [ex] = marks[marks.length - 1], [sx] = marks[0], n = 9; for (let i = 1; i <= n; i++) c.quadraticCurveTo(ex + ((sx - ex) * (i - 0.5)) / n, floor + 9, ex + ((sx - ex) * i) / n, i === n ? marks[0][1] : floor - 4); c.closePath(); };
  const top = Math.min(...fine.map(q => q[1])), H = floor - top, left = Math.min(...fine.map(q => q[0])), W = Math.max(...fine.map(q => q[0])) - left;
  path(); const s = c.createLinearGradient(0, top, 0, floor); s.addColorStop(0, tones[0]); s.addColorStop(0.55, tones[1]); s.addColorStop(1, tones[2]); c.fillStyle = s; c.fill();
  c.save(); path(); c.clip();
  for (let i = 0; i < 46; i++) { // heaps of leaves, light where the sun falls and dark in between
    const x = left + r() * W, y = top + r() * H, k = size * (0.7 + r() * 0.9), v = (y - top) / H, light = r() > 0.35 + v * 0.45; c.fillStyle = light ? `rgba(206,224,92,${0.34 * (1 - v)})` : `rgba(28,96,52,${0.14 + 0.2 * v})`; c.beginPath(); for (let n = 0; n < 7; n++) { const a = (n / 7) * 6.28; c.moveTo(x, y); c.ellipse(x + Math.cos(a) * k * 0.7, y + Math.sin(a) * k * 0.45, k * 0.5, k * 0.3, a, 0, 7); } c.fill('nonzero');
  }
  for (let i = 0; i < W * H / 5200; i++) { const x = left + r() * W, y = top + H * (0.05 + 0.85 * r()), v = (y - top) / H; leaf(c, x, y, r() * 6.28, size * (0.34 + r() * 0.2), size * 0.13, v < 0.5 ? `rgba(222,234,120,${0.75 - v})` : `rgba(120,184,82,${0.8 - v * 0.5})`, '', 0); }
  for (let i = 0; i < W * H / 26000; i++) leaf(c, left + W * (0.08 + 0.84 * r()), top + H * (0.2 + 0.66 * r()), 0.5 + r() * 2, size * 0.62, size * 0.26, r() < 0.5 ? 'rgb(104,172,72)' : 'rgb(84,152,66)', LEAFINK, 2.6);
  const d = c.createLinearGradient(0, floor - H * 0.3, 0, floor); d.addColorStop(0, 'rgba(20,74,44,0)'); d.addColorStop(1, 'rgba(20,74,44,.42)'); c.fillStyle = d; c.fillRect(left - 60, floor - H * 0.3, W + 120, H * 0.3 + 12); c.restore();
  path(); c.strokeStyle = LEAFINK; c.lineWidth = 6; c.stroke();
}
type Toy = 'beanbed' | 'shell' | 'claypot' | 'pinwheel' | 'breeze' | 'leafseat' | 'tub' | 'pebble' | 'mangoleaf' | 'coconut' | 'flatstone' | 'mound' | 'paper' | 'paintbowl' | 'ball' | 'bubblekit' | 'bubbles' | 'puddle' | 'boat' | 'longleaf' | 'channel' | 'flowerbed' | 'leafheap' | 'drops' | 'butterfly' | 'paru' | 'leafplant' | 'caterpillar' | 'chrysalis' | 'newbutterfly' | 'lifecycle' | 'sunbeams' | 'shiny' | 'grandpafish' | 'goldpebble' | 'ripples' | 'echo' | 'firefly' | 'fireflies' | 'drawstone' | 'waterpic' | 'waterbowl' | 'treeshade' | 'sunshine' | 'roundbowl' | 'touchmenot' | 'sunpatch'; // these are drawn in water.ts, toys.ts, brook.ts, life.ts and light.ts
const DRAW: Record<Exclude<ThingKey, Toy>, (c: Pen, w: number, h: number, r: () => number) => void> = { // the grass is at y = 0, the middle at x = 0; w: half as wide, h: as high as the thing
  bush: (c, w, h, r) => {
    foliage(c, [[-w * 0.9, -6], [-w * 0.97, -h * 0.26], [-w * 0.78, -h * 0.55], [-w * 0.52, -h * 0.74], [-w * 0.2, -h * 0.93], [w * 0.14, -h * 0.95], [w * 0.48, -h * 0.8], [w * 0.76, -h * 0.58], [w * 0.95, -h * 0.28], [w * 0.9, -6]], 0, r, 46, ['rgb(164,204,74)', 'rgb(104,168,66)', 'rgb(52,124,58)']);
    for (const [x, y, k, a] of [[-0.55, 0.44, 40, 0.2], [0.02, 0.72, 43, 0.9], [0.5, 0.5, 41, 0.5], [-0.12, 0.36, 38, 0], [0.7, 0.2, 34, 0.3], [-0.76, 0.17, 33, 0.7]]) { flower(c, x * w, -y * h, k, 'rgb(236,88,80)', 'rgb(190,44,52)', 'rgb(150,30,42)', 5, a); c.strokeStyle = 'rgb(240,186,72)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x * w, -y * h); c.quadraticCurveTo(x * w + k * 0.3, -y * h - k * 0.35, x * w + k * 0.65, -y * h - k * 0.45); c.stroke(); }
    for (const [x, y] of [[-0.3, 0.6], [0.28, 0.42], [-0.42, 0.18], [0.3, 0.14], [0.28, 0.8]]) flower(c, x * w, -y * h, 19, 'rgb(255,252,244)', 'rgb(222,216,204)', 'rgb(248,180,60)', 5, x * 3);
    foot(c, w, r);
  },
  lowbush: (c, w, h, r) => {
    foliage(c, [[-w * 0.9, -5], [-w * 0.88, -h * 0.3], [-w * 0.66, -h * 0.62], [-w * 0.36, -h * 0.78], [-w * 0.05, -h * 0.94], [w * 0.28, -h * 0.84], [w * 0.6, -h * 0.66], [w * 0.88, -h * 0.32], [w * 0.92, -5]], 0, r, 38, ['rgb(140,196,82)', 'rgb(104,172,76)', 'rgb(66,138,66)']);
    for (const [x, y, k] of [[-0.62, 0.34, 21], [-0.26, 0.55, 23], [0.12, 0.66, 22], [0.44, 0.38, 23], [0.7, 0.24, 19], [-0.02, 0.26, 20]]) flower(c, x * w, -y * h, k, 'rgb(255,252,244)', 'rgb(222,216,204)', 'rgb(248,180,60)', 6, x * 5);
    foot(c, w, r);
  },
  rock: (c, w, h, r) => {
    const p: Q[] = [[-w * 0.99, 4], [-w * 0.97, -h * 0.36], [-w * 0.8, -h * 0.68], [-w * 0.46, -h * 0.95], [-w * 0.02, -h * 1.06], [w * 0.38, -h * 1.0], [w * 0.72, -h * 0.76], [w * 0.95, -h * 0.4], [w * 0.99, 4]];
    blob(c, p); const s = c.createLinearGradient(-w * 0.4, -h, w * 0.4, 0); s.addColorStop(0, 'rgb(206,198,184)'); s.addColorStop(0.5, 'rgb(168,160,150)'); s.addColorStop(1, 'rgb(122,116,112)'); c.fillStyle = s; c.fill(); c.save(); blob(c, p); c.clip();
    c.fillStyle = 'rgba(236,230,214,.6)'; blob(c, [[-w * 0.72, -h * 0.55], [-w * 0.5, -h * 0.86], [-w * 0.05, -h * 0.98], [w * 0.2, -h * 0.86], [-w * 0.1, -h * 0.76], [-w * 0.42, -h * 0.6]]); c.fill();
    c.fillStyle = 'rgba(84,78,84,.3)'; blob(c, [[w * 0.3, -h * 0.72], [w * 1.0, -h * 0.75], [w * 1.0, 10], [-w * 0.7, 10], [-w * 0.2, -h * 0.16], [w * 0.24, -h * 0.34]]); c.fill();
    c.fillStyle = 'rgba(116,166,70,.75)'; for (const [x, y, k] of [[0.52, 0.84, 34], [0.66, 0.72, 26], [0.38, 0.93, 24], [-0.86, 0.12, 40], [-0.7, 0.05, 34]]) { c.beginPath(); c.ellipse(x * w, -y * h, k, k * 0.55, x, 0, 7); c.fill(); } // moss
    for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse((r() * 1.7 - 0.85) * w, -r() * h * 0.85, 4 + r() * 6, 3 + r() * 3, 0, 0, 7); c.fillStyle = 'rgba(92,86,84,.28)'; c.fill(); } c.restore();
    c.strokeStyle = 'rgb(84,76,74)'; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 3.6; for (const l of [[[-0.42, 0.62], [-0.3, 0.5], [-0.34, 0.36], [-0.22, 0.24]], [[0.36, 0.6], [0.44, 0.46], [0.38, 0.34]]]) { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x * w, -y * h) : c.moveTo(x * w, -y * h))); c.stroke(); }
    blob(c, p); c.lineWidth = 6.4; c.strokeStyle = 'rgb(78,66,62)'; c.stroke(); for (const x of [-0.86, -0.5, -0.08, 0.34, 0.8]) tuft(c, x * w, 8, 46 + 20 * r(), r);
  },
  pot: (c, w, h, r) => {
    const top = -h * 0.54, clay = (a: string, b: string, d: string) => { const s = c.createLinearGradient(-w * 0.7, 0, w * 0.75, 0); s.addColorStop(0, a); s.addColorStop(0.35, b); s.addColorStop(1, d); return s; }; c.lineJoin = 'round'; c.strokeStyle = EARTH; c.lineWidth = 6;
    c.beginPath(); c.moveTo(-w * 0.72, top); c.lineTo(-w * 0.52, -4); c.quadraticCurveTo(0, 14, w * 0.52, -4); c.lineTo(w * 0.72, top); c.closePath(); c.fillStyle = clay('rgb(196,104,64)', 'rgb(222,136,88)', 'rgb(160,76,48)'); c.fill(); c.stroke(); c.fillStyle = 'rgba(110,46,26,.3)'; c.fillRect(-w * 0.68, top + h * 0.11, w * 1.36, h * 0.05);
    c.beginPath(); c.moveTo(-w * 0.84, top - h * 0.05); c.lineTo(-w * 0.8, top + h * 0.1); c.quadraticCurveTo(0, top + h * 0.17, w * 0.8, top + h * 0.1); c.lineTo(w * 0.84, top - h * 0.05); c.closePath(); c.fillStyle = clay('rgb(208,116,74)', 'rgb(234,152,102)', 'rgb(172,86,54)'); c.fill(); c.stroke();
    const tones = ['rgb(74,140,60)', 'rgb(104,170,66)', 'rgb(150,200,74)']; for (let row = 0; row < 3; row++) for (let i = 0; i < 13 - row * 2; i++) { const n = 13 - row * 2, a = -Math.PI * (0.02 + (0.96 * i) / (n - 1)), k = 1 - row * 0.2; leaf(c, Math.cos(a) * w * 0.32, top - h * 0.05 + Math.sin(a) * h * 0.06, a + (r() - 0.5) * 0.2, w * 0.72 * k, w * 0.15, tones[row], LEAFINK, 3); }
    for (const [x, y, k] of [[-0.5, 0.68, 22], [-0.18, 0.86, 24], [0.24, 0.9, 22], [0.54, 0.7, 23], [0.05, 0.7, 25], [-0.24, 0.62, 19], [0.34, 0.62, 19]]) flower(c, x * w, -y * h, k, 'rgb(250,186,160)', 'rgb(222,136,112)', 'rgb(246,176,62)', 5, x * 4); for (const x of [-0.6, 0.55]) tuft(c, x * w, 8, 36, r);
  },
  lowbranch: (c, w, h, r) => { // the trunk stands a little left of the middle; the bare low branch reaches to the right, 1.27 cat-lengths up (PERCH in places.ts)
    const D = DOT, at = (x: number, y: number): Q => [x * D, -y * D], BARK = 'rgb(82,50,30)', wood = c.createLinearGradient(-0.75 * D, 0, 0.1 * D, 0); wood.addColorStop(0, 'rgb(150,102,62)'); wood.addColorStop(0.45, 'rgb(176,126,80)'); wood.addColorStop(1, 'rgb(124,80,48)'); c.lineJoin = c.lineCap = 'round';
    foliage(c, [at(-1.5, 3.0), at(-1.6, 3.5), at(-1.25, 3.95), at(-0.6, 4.2), at(0.1, 4.22), at(0.8, 4.05), at(1.3, 3.65), at(1.35, 3.15), at(0.9, 2.85), at(0.3, 2.78)], -2.75 * D, r, 40, ['rgb(58,118,52)', 'rgb(88,156,60)', 'rgb(134,194,76)']);
    const limb = (from: Q, bend: Q, to: Q, a: number, b: number) => { const n = 22, up: Q[] = [], low: Q[] = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * from[0] + 2 * u * t * bend[0] + t * t * to[0], y = u * u * from[1] + 2 * u * t * bend[1] + t * t * to[1], dx = u * (bend[0] - from[0]) + t * (to[0] - bend[0]), dy = u * (bend[1] - from[1]) + t * (to[1] - bend[1]), l = Math.hypot(dx, dy) || 1, k = (a + (b - a) * t) * (1 + 0.05 * Math.sin(i * 1.7)); up.push([x + (dy / l) * k, y - (dx / l) * k]); low.push([x - (dy / l) * k, y + (dx / l) * k]); } return [...up, ...low.reverse()]; };
    const path = (p: Q[]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, wooden = (p: Q[]) => { path(p); c.fillStyle = wood; c.fill(); c.strokeStyle = BARK; c.lineWidth = 6.5; c.stroke(); };
    wooden(limb(at(-0.3, 2.3), at(0.1, 2.75), at(0.5, 3.15), 0.12 * D, 0.06 * D)); wooden(limb(at(-0.4, 2.35), at(-0.75, 2.8), at(-1.0, 3.2), 0.12 * D, 0.05 * D));
    const branch = limb(at(-0.3, 0.98), at(0.35, 1.2), at(1.52, 1.21), 0.13 * D, 0.045 * D); path(branch); c.fillStyle = 'rgb(158,110,68)'; c.fill(); c.strokeStyle = BARK; c.lineWidth = 6.5; c.stroke(); c.strokeStyle = 'rgba(214,168,116,.8)'; c.lineWidth = 7; c.beginPath(); c.moveTo(...at(0.05, 1.14)); c.quadraticCurveTo(...at(0.5, 1.23), ...at(1.35, 1.225)); c.stroke();
    const trunk: Q[] = [at(-0.86, -0.02), at(-0.62, 0.22), at(-0.58, 0.8), at(-0.6, 1.6), at(-0.55, 2.4), at(-0.5, 2.95), at(-0.2, 2.95), at(-0.16, 2.4), at(-0.1, 1.6), at(-0.1, 0.8), at(-0.02, 0.25), at(0.24, -0.02), at(-0.06, 0.03), at(-0.32, -0.03), at(-0.56, 0.03)]; blob(c, trunk); c.fillStyle = wood; c.fill(); c.strokeStyle = BARK; c.lineWidth = 6.5; c.stroke();
    path(limb(at(-0.26, 1.0), at(-0.14, 1.05), at(-0.03, 1.09), 0.115 * D, 0.108 * D)); c.fillStyle = 'rgb(158,110,68)'; c.fill(); // no line where the branch grows out of the trunk
    c.strokeStyle = 'rgba(98,60,34,.55)'; c.lineWidth = 4.2; for (const [x, y, l] of [[-0.48, 0.45, 0.3], [-0.3, 0.3, 0.22], [-0.42, 1.35, 0.34], [-0.24, 1.55, 0.3], [-0.46, 2.0, 0.26], [-0.28, 2.2, 0.24]]) { c.beginPath(); c.moveTo(...at(x, y)); c.quadraticCurveTo(...at(x + 0.03, y + l / 2), ...at(x - 0.01, y + l)); c.stroke(); }
    foliage(c, [at(-1.35, 2.75), at(-1.42, 3.05), at(-1.0, 3.35), at(-0.35, 3.42), at(0.4, 3.35), at(0.95, 3.2), at(1.2, 2.95), at(0.95, 2.7), at(0.2, 2.62), at(-0.6, 2.6)], -2.6 * D, r, 38, ['rgb(74,140,58)', 'rgb(112,178,68)', 'rgb(160,212,92)']);
    for (const [x, y, a] of [[1.5, 1.22, -0.5], [1.47, 1.24, -1.3], [1.42, 1.19, 0.5]]) leaf(c, x * D, -y * D, a, 0.24 * D, 0.065 * D, 'rgb(126,188,72)'); for (const x of [-0.85, -0.55, -0.2, 0.14]) tuft(c, x * D, 8, 38 + 14 * r(), r);
  },
  grass: (c, w, h, r) => {
    for (const [n, k, fill] of [[13, 1, 'rgb(88,152,62)'], [12, 0.84, 'rgb(122,184,72)'], [11, 0.62, 'rgb(164,212,92)']] as [number, number, string][]) for (let i = 0; i < n; i++) { const f = (i / (n - 1)) * 2 - 1, x = f * w * 0.52, l = h * k * (0.96 - 0.3 * f * f) * (0.86 + r() * 0.16), a = -Math.PI / 2 + f * 0.5 + (r() - 0.5) * 0.14; c.save(); c.translate(x, 6); c.beginPath(); const b = 15, tx = Math.cos(a) * l, ty = Math.sin(a) * l, bend = f * l * 0.1; c.moveTo(-b, 0); c.quadraticCurveTo(tx * 0.3 - b, ty * 0.6, tx + bend, ty); c.quadraticCurveTo(tx * 0.3 + b, ty * 0.55, b, 0); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = LEAFINK; c.lineWidth = 3.6; c.lineJoin = 'round'; c.stroke(); c.restore(); }
  },
};
const T = THINGS as Record<ThingKey, { name: string; leafy: boolean; wide: number; tall: number; toy?: boolean }>, textures = new Map<ThingKey, THREE.CanvasTexture>();
function picture(k: ThingKey) {
  let m = textures.get(k); if (m) return m; const { wide, tall } = T[k], e = document.createElement('canvas'); e.width = Math.round((wide + 2 * PAD) * DOT); e.height = Math.round((tall + 2 * PAD) * DOT);
  const c = e.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; c.translate(e.width / 2, (tall + PAD) * DOT); DRAW[k as Exclude<ThingKey, Toy>](c, (wide * DOT) / 2, tall * DOT, rng(k.length * 7 + 3)); m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; textures.set(k, m); return m;
}
/** The drawing of a thing, for the buttons of the app. */
export const thingPicture = (k: ThingKey) => picture(k).image as HTMLCanvasElement;
/** How hard this thing shakes now, and for how long the shaking has gone on: whoever does "Shake the bush" shakes the leafy thing nearest to them. */
export function shakeOf(q: Thing, scene: Scene, t: number) {
  if (!T[q.kind]?.leafy) return { hard: 0, since: -1 };
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'rustle' && t >= c.start && t < c.start + c.duration + 1.4) {
    const p = spotAt(a, scene, c.start), near = (scene.things ?? []).filter(o => T[o.kind]?.leafy).map(o => ({ o, d: Math.hypot(o.x - p.x, o.z - p.z) })).sort((m, n) => m.d - n.d)[0];
    if (near && near.o.id === q.id && near.d < 1.8) return { hard: shakes(t - c.start, c.duration), since: t - c.start };
  }
  return { hard: 0, since: -1 };
}
const flat = (map: THREE.Texture | null, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, toneMapped: false, fog: false, ...more });
interface Piece { root: THREE.Group; card: THREE.Mesh; blot: THREE.Mesh; bits: THREE.Mesh[]; kind: ThingKey; id?: string }
export class Things {
  group = new THREE.Group(); private pool: Piece[] = []; private bit?: THREE.CanvasTexture;
  private make(kind: ThingKey): Piece {
    const { wide, tall } = T[kind], card = new THREE.Mesh(new THREE.PlaneGeometry(wide + 2 * PAD, tall + 2 * PAD).translate(0, tall / 2, 0), flat(picture(kind))), blot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3f6a26, transparent: true, opacity: 0.36, toneMapped: false, depthWrite: false }));
    if (!this.bit) { const e = document.createElement('canvas'); e.width = 64; e.height = 40; leaf(e.getContext('2d')!, 5, 20, 0, 54, 17, 'rgb(142,198,78)', LEAFINK, 3); this.bit = new THREE.CanvasTexture(e); this.bit.colorSpace = THREE.SRGBColorSpace; }
    const bits = T[kind].leafy ? Array.from({ length: 6 }, () => new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.106), flat(this.bit!))) : [], root = new THREE.Group(); blot.position.y = 0.007; blot.scale.set(wide * 0.52, 1, kind === 'bush' ? 0.26 : 0.17); card.frustumCulled = blot.frustumCulled = false; for (const b of bits) b.frustumCulled = false; root.add(blot, card, ...bits); this.group.add(root); return { root, card, blot, bits, kind };
  }
  /** The thing under a ray, if it stands further to the front than z. The empty corners of its picture do not count. */
  pick(r: THREE.Raycaster, z: number) {
    const list = this.pool.filter(p => p.root.visible && p.root.position.z > z).sort((a, b) => b.root.position.z - a.root.position.z);
    return list.find(p => { const hit = r.intersectObject(p.card)[0]?.point, { wide, tall } = T[p.kind]; return hit && Math.hypot((hit.x - p.root.position.x) / (wide / 2), Math.max(0, hit.y) / tall) < 1.02; })?.id ?? null;
  }
  /** eye: where the camera stands, for places seen from more than one side. */
  update(scene: Scene, t: number, eye: THREE.Vector3 | null) {
    const free = [...this.pool]; for (const p of this.pool) p.root.visible = false;
    for (const q of scene.things ?? []) {
      if (!T[q.kind] || T[q.kind].toy) continue; const i = free.findIndex(p => p.kind === q.kind), p = i >= 0 ? free.splice(i, 1)[0] : this.make(q.kind); if (i < 0) this.pool.push(p);
      const { hard, since } = shakeOf(q, scene, t), w = Math.sin(t * 27) * hard, { wide, tall } = T[q.kind], breeze = T[q.kind].leafy ? 0.006 * Math.sin(t * 1.3 + q.x) : 0;
      p.id = q.id; p.root.visible = true; p.root.position.set(q.x, 0, q.z); p.root.rotation.y = eye ? Math.atan2(eye.x - q.x, eye.z - q.z) : 0; p.root.scale.x = q.flip ? -1 : 1; p.card.matrixAutoUpdate = false; p.card.matrix.set(1 + 0.02 * Math.abs(w), 0.11 * w + breeze, 0, 0, 0.02 * w, 1 - 0.03 * Math.abs(w), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); p.card.matrixWorldNeedsUpdate = true; // leans to and fro, the foot stays where it is
      p.bits.forEach((b, n) => { const v = since - 0.12 - n * 0.17, u = v / 1.15; b.visible = since >= 0 && u > 0 && u < 1; if (!b.visible) return; const s = n % 2 ? 1 : -1; b.position.set(s * wide * (0.22 + 0.05 * n + 0.2 * u), tall * (0.72 + 0.05 * n) + 0.42 * u - 1.5 * tall * u * u * 0.95, 0.05 + 0.01 * n); b.rotation.z = s * (0.5 + 5 * u); (b.material as THREE.MeshBasicMaterial).opacity = 1 - smooth((u - 0.8) / 0.2); });
    }
  }
}
