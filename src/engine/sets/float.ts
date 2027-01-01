// Draws the glass tub of water, and the pebble, the mango leaf, the dry coconut, the river stone and the small heap of earth.
// The stone, the pebble, the earth and the coconut follow the user's sheets ("Smooth river stone", "Natural, smooth river pebbles", "Small mounds of earth", "Dried coconuts"),
// the leaf follows the one on the ripe mango. A glass tub is on no sheet: it takes its glass from "Glass" (the jar) on the sheet of kitchen things.
// The tub is a real round thing: every ring of it is seen from where the camera is, so it fits the picture from any height.
import * as THREE from 'three';
import { FLOATY, hits, holder, itemAt, MOUND, NUT, STONE, TUB, tubOf, type Ring, type Swims } from '../float';
import { bodyAt } from '../places';
import { DESIGNS } from '../cast';
import { clamp, lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number]; type Eye = { x: number; y: number; z: number };
const { sin, cos, PI, max, min, abs, sqrt, floor, round } = Math, INK = 'rgb(92,58,40)';
const chance = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
const line = (c: Pen, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const path = (c: Pen, p: Q[], shut = true) => { c.beginPath(); p.forEach(q => c.lineTo(...q)); if (shut) c.closePath(); };
/** A soft closed line through the points. */
const blob = (c: Pen, p: Q[]) => { c.beginPath(); const n = p.length, m = (a: Q, b: Q): Q => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(q[0], q[1], ...m(q, p[(i + 1) % n]))); c.closePath(); };

// ------------------------------------------------------------------ what stands still
/** The river stone of the sheet: a low, smooth, warm grey dome with a broad light top, two fine cracks and a few specks. One unit is one cat-length, its foot at y = 0. */
function stone(c: Pen) {
  const w = STONE.half, h = STONE.top; c.beginPath(); c.ellipse(0.03, 0.06, w * 1.14, 0.12, 0, 0, 7); c.fillStyle = 'rgba(52,92,30,.36)'; c.fill();
  const body: Q[] = [[-w * 1.06, -h * 0.3], [-w * 1.0, -h * 0.72], [-w * 0.76, -h * 1.02], [-w * 0.34, -h * 1.2], [w * 0.2, -h * 1.22], [w * 0.66, -h * 1.06], [w * 0.98, -h * 0.74], [w * 1.07, -h * 0.26], [w * 0.84, 0.04], [w * 0.3, 0.11], [-w * 0.36, 0.11], [-w * 0.86, 0.04]];
  blob(c, body); const g = c.createLinearGradient(-w * 0.3, -h * 1.2, w * 0.4, 0.1); g.addColorStop(0, 'rgb(206,201,186)'); g.addColorStop(0.5, 'rgb(176,170,156)'); g.addColorStop(1, 'rgb(128,122,113)'); c.fillStyle = g; c.fill();
  c.save(); blob(c, body); c.clip(); c.beginPath(); c.ellipse(-0.02, -h * 0.98, w * 0.84, 0.11, 0, 0, 7); c.fillStyle = 'rgba(222,218,204,.9)'; c.fill(); c.beginPath(); c.ellipse(-0.08, -h * 1.03, w * 0.52, 0.055, 0, 0, 7); c.fillStyle = 'rgba(236,232,220,.9)'; c.fill();
  c.fillStyle = 'rgba(96,90,84,.28)'; c.beginPath(); c.ellipse(w * 0.55, 0.05, w * 0.75, 0.16, -0.25, 0, 7); c.fill(); for (let i = 0; i < 18; i++) { c.beginPath(); c.ellipse((chance(i) - 0.5) * 1.9 * w, -h * chance(i + 30), 0.01, 0.007, 0, 0, 7); c.fillStyle = 'rgba(92,86,78,.4)'; c.fill(); } c.restore();
  for (const p of [[[-0.36, -0.2], [-0.29, -0.16], [-0.27, -0.09]], [[0.2, -0.3], [0.3, -0.27], [0.36, -0.2]], [[0.26, -0.12], [0.33, -0.1]]] as Q[][]) { path(c, p, false); line(c, 'rgba(92,72,56,.8)', 0.012); }
  blob(c, body); line(c, INK, 0.026);
}
function blades(c: Pen, x: number, y: number, k: number, seed: number) { for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.3 + 0.2 * (chance(seed + i) - 0.5), l = k * (0.8 + 0.5 * chance(seed + i + 9)), X = x + (i - 2.5) * k * 0.14, tx = X + sin(a) * l, ty = y - cos(a) * l; c.beginPath(); c.moveTo(X - 0.016, y); c.quadraticCurveTo(X - 0.012 + sin(a) * l * 0.3, y - l * 0.6, tx, ty); c.quadraticCurveTo(X + 0.02 + sin(a) * l * 0.4, y - l * 0.5, X + 0.016, y); c.closePath(); c.fillStyle = i % 2 ? 'rgb(126,176,62)' : 'rgb(152,200,82)'; c.fill(); line(c, 'rgb(72,110,40)', 0.009); } }
/** The small heap of brown earth: steep towards the tub, with a few stones and two tufts of grass. */
function mound(c: Pen) {
  const w = MOUND.half, h = MOUND.tall; c.beginPath(); c.ellipse(0.02, 0.05, w * 1.16, 0.12, 0, 0, 7); c.fillStyle = 'rgba(52,92,30,.34)'; c.fill();
  blades(c, -w * 0.88, -0.02, 0.26, 3); blades(c, w * 0.7, -0.1, 0.3, 5);
  const top = (u: number) => -h * (u < -0.45 ? smooth((u + 1.02) / 0.5) : smooth((1 - u) / 1.42) ** 0.9), edge: Q[] = []; for (let i = 0; i <= 22; i++) { const u = -1 + i / 11; edge.push([u * w, top(u) + 0.012 * sin(i * 2.3) - 0.01]); }
  const low: Q[] = [[w * 1.08, 0.03], [w * 0.7, 0.1], [w * 0.2, 0.135], [-w * 0.4, 0.125], [-w * 0.86, 0.08], [-w * 1.08, 0.02]], body = [...edge, ...low];
  blob(c, body); const g = c.createLinearGradient(-w, -h, w, 0.1); g.addColorStop(0, 'rgb(172,118,72)'); g.addColorStop(0.5, 'rgb(142,92,54)'); g.addColorStop(1, 'rgb(112,70,42)'); c.fillStyle = g; c.fill(); c.save(); blob(c, body); c.clip();
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((chance(i) - 0.5) * 2 * w, 0.1 - h * chance(i + 40), 0.05 + 0.06 * chance(i + 3), 0.025 + 0.02 * chance(i + 5), chance(i) * 2, 0, 7); c.fillStyle = i % 2 ? 'rgba(192,138,88,.3)' : 'rgba(92,54,30,.24)'; c.fill(); } c.restore();
  for (const [x, y] of [[-0.24, -0.2], [0.05, -0.32], [0.2, -0.1], [-0.06, -0.06], [0.33, -0.18]]) { c.beginPath(); c.arc(x, y, 0.024, PI * 1.1, PI * 1.9); c.arc(x + 0.042, y, 0.02, PI * 1.1, PI * 1.9); line(c, 'rgba(78,44,26,.75)', 0.011); }
  blob(c, body); line(c, INK, 0.026); for (const [x, y, a, b] of [[-0.17, -0.34, 0.06, 0.04], [0.16, -0.24, 0.045, 0.03], [0.3, 0.05, 0.075, 0.05], [-0.33, 0.06, 0.055, 0.036]]) { c.beginPath(); c.ellipse(x, y, a, b, -0.1, 0, 7); c.fillStyle = 'rgb(166,158,148)'; c.fill(); c.beginPath(); c.ellipse(x - a * 0.25, y - b * 0.3, a * 0.5, b * 0.4, -0.1, 0, 7); c.fillStyle = 'rgb(206,200,190)'; c.fill(); c.beginPath(); c.ellipse(x, y, a, b, -0.1, 0, 7); line(c, INK, 0.014); }
}
/** The dry coconut, its middle at (0, 0) and 1 half as wide: brown husk with fine fibres, and the stalk end with its small cap. */
function nut(c: Pen) {
  const p: Q[] = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI, r = 0.98 + 0.035 * cos(a * 3 + 0.4) + 0.012 * sin(a * 7); p.push([cos(a) * r * 1.03, sin(a) * r * 0.97]); }
  blob(c, p); const g = c.createRadialGradient(-0.35, -0.4, 0.1, 0, 0, 1.1); g.addColorStop(0, 'rgb(190,132,84)'); g.addColorStop(0.5, 'rgb(158,102,60)'); g.addColorStop(1, 'rgb(114,68,40)'); c.fillStyle = g; c.fill(); c.save(); blob(c, p); c.clip();
  for (const [b, col, wd] of [[-0.55, 'rgba(88,48,28,.55)', 0.05], [0.12, 'rgba(88,48,28,.5)', 0.045], [0.66, 'rgba(88,48,28,.5)', 0.045]] as [number, string, number][]) { c.beginPath(); c.moveTo(-0.93, -0.12); c.bezierCurveTo(-0.4, b * 1.25, 0.4, b * 1.25, 0.98, 0.04); line(c, col, wd); }
  for (let i = 0; i < 74; i++) { const v = (chance(i) - 0.5) * 2, x = -0.86 + 1.7 * chance(i + 50), bow = v * sqrt(max(0, 1 - x * x)) * 0.96, l = 0.14 + 0.2 * chance(i + 9), x2 = x + l, bow2 = v * sqrt(max(0, 1 - min(1, x2 * x2))) * 0.96; c.beginPath(); c.moveTo(x, bow); c.quadraticCurveTo((x + x2) / 2, (bow + bow2) / 2 - 0.02, x2, bow2); line(c, i % 3 ? 'rgba(96,54,30,.55)' : 'rgba(224,172,116,.6)', 0.02 + 0.012 * chance(i + 4)); } c.restore();
  blob(c, p); line(c, 'rgb(78,44,28)', 0.075); for (let i = 0; i < 20; i++) { const a = i * 0.314 + 0.1 * chance(i), q = 0.99, l = 0.05 + 0.06 * chance(i + 3); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q * 0.96); c.lineTo(cos(a + 0.09) * (q + l), sin(a + 0.09) * (q + l) * 0.96); line(c, 'rgb(104,62,38)', 0.026); } // loose fibres at the edge, or one would not see it roll
  c.beginPath(); c.ellipse(-0.82, -0.12, 0.13, 0.24, 0.14, 0, 7); c.fillStyle = 'rgb(206,160,104)'; c.fill(); line(c, 'rgb(78,44,28)', 0.05); c.beginPath(); c.ellipse(-0.83, -0.12, 0.05, 0.1, 0.14, 0, 7); c.fillStyle = 'rgb(112,68,40)'; c.fill();
}
/** The grey pebble, 1 half as wide. */
function pebble(c: Pen) { const p: Q[] = [[-0.98, 0.16], [-0.82, -0.44], [-0.2, -0.72], [0.46, -0.66], [0.94, -0.2], [0.92, 0.34], [0.42, 0.66], [-0.4, 0.68]]; blob(c, p); const g = c.createLinearGradient(0, -0.7, 0, 0.7); g.addColorStop(0, 'rgb(188,186,184)'); g.addColorStop(1, 'rgb(122,120,124)'); c.fillStyle = g; c.fill(); c.beginPath(); c.ellipse(-0.22, -0.32, 0.36, 0.14, -0.2, 0, 7); c.fillStyle = 'rgba(240,238,232,.85)'; c.fill(); for (const [x, y] of [[0.3, 0.1], [-0.3, 0.3], [0.5, -0.24]]) { c.beginPath(); c.arc(x, y, 0.06, 0, 7); c.fillStyle = 'rgba(88,84,90,.5)'; c.fill(); } blob(c, p); line(c, 'rgb(72,60,60)', 0.15); }
/** A mango leaf, 1 half as long, lying flat: the same green, veins and outline as the leaf on the app's ripe mango (sets/mango.ts), only straight. */
function mango(c: Pen, w = 0.3) {
  const all = () => { c.beginPath(); c.moveTo(-0.94, 0); c.bezierCurveTo(-0.6, -w * 1.25, 0.3, -w * 1.2, 1, 0.02); c.bezierCurveTo(0.3, w * 1.2, -0.6, w * 1.2, -0.94, 0); c.closePath(); }, vein = 'rgb(28,84,30)';
  for (const [col, wd] of [['rgb(62,66,18)', 0.11], ['rgb(122,136,46)', 0.055]] as [string, number][]) { c.beginPath(); c.moveTo(-1.2, 0.05); c.quadraticCurveTo(-1.05, 0.01, -0.9, 0); line(c, col, wd); }
  all(); const g = c.createLinearGradient(-0.9, -w, 0.9, w); g.addColorStop(0, 'rgb(150,196,64)'); g.addColorStop(1, 'rgb(58,142,46)'); c.fillStyle = g; c.fill(); c.save(); all(); c.clip(); c.beginPath(); c.moveTo(-0.94, 0); c.lineTo(1, 0.02); c.lineTo(1, 1); c.lineTo(-1, 1); c.closePath(); c.fillStyle = 'rgba(24,98,38,.3)'; c.fill();
  for (let i = 0; i < 6; i++) { const x = -0.66 + i * 0.25; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 0.1, s * w * 0.4, x + 0.24, s * w * 0.85); line(c, vein, 0.022); } } c.restore(); c.beginPath(); c.moveTo(-0.92, 0); c.lineTo(0.94, 0.015); line(c, vein, 0.035); all(); line(c, 'rgb(24,66,24)', 0.055);
}

// ------------------------------------------------------------------ the tub
/** Turns places in the world into places on the flat card that stands in the middle of the tub (y down). */
const eyeing = (eye: Eye, z0: number) => (x: number, y: number, z: number): Q => { const k = (eye.z - z0) / max(0.5, eye.z - z); return [eye.x + (x - eye.x) * k, -(eye.y + (y - eye.y) * k)]; };
type See = ReturnType<typeof eyeing>;
const N = 44;
interface Tub { x: number; z: number; k: number; see: See }
const wide = (y: number) => TUB.r * (0.86 + 0.14 * clamp(y / TUB.rim, 0, 1.1));
/** A ring of the tub at this height; from a to b, 0 is right, a quarter turn is towards us. */
const ring = (q: Tub, y: number, a = 0, b = 2 * PI, r = wide(y)): Q[] => Array.from({ length: N + 1 }, (_, i) => { const w = lerp(a, b, i / N); return q.see(q.x + cos(w) * r * q.k, y * q.k, q.z + sin(w) * r * q.k); });
const outline = (q: Tub, y1: number, y0: number, whole: boolean): Q[] => [...ring(q, y1, whole ? PI : PI, whole ? 2 * PI : 0), ...ring(q, y0, 0, PI)]; // over the far edge (or the near one) and down along the near side of the floor
function tubBack(c: Pen, q: Tub, rings: Ring[], t: number) {
  const g0 = q.see(q.x, 0, q.z); c.beginPath(); path(c, ring(q, 0, 0, 2 * PI, TUB.r * 1.05)); c.fillStyle = 'rgba(52,92,30,.34)'; c.fill();
  path(c, outline(q, TUB.rim, 0, true)); c.fillStyle = 'rgba(226,243,250,.62)'; c.fill();
  const top = ring(q, TUB.water, 1.5 * PI, 1.5 * PI), W = TUB.water, body = outline(q, W, 0.03, true), g = c.createLinearGradient(0, top[0][1], 0, g0[1] + 0.28); g.addColorStop(0, 'rgba(150,216,240,.9)'); g.addColorStop(1, 'rgba(96,182,224,.92)'); path(c, body); c.fillStyle = g; c.fill();
  path(c, ring(q, 0.05, 0, 2 * PI, wide(0) * 0.94)); c.fillStyle = 'rgba(214,240,246,.5)'; c.fill(); // the light glass floor
  c.save(); path(c, ring(q, W)); c.clip(); path(c, ring(q, W)); c.fillStyle = 'rgba(190,234,248,.55)'; c.fill();
  for (let i = 0; i < 5; i++) { const a = t * 0.35 + i * 1.3, r = 0.3 + 0.12 * i; path(c, ring(q, W, a, a + 0.55, r), false); line(c, 'rgba(255,255,255,.5)', 0.014); }
  for (const h of rings) for (let n = 0; n < 3; n++) { const u = h.since - n * 0.24; if (u < 0) continue; const r = 0.08 + u * 0.62, f = clamp(1 - u / (0.9 + 1.1 * sqrt(h.strong)), 0, 1) * min(1, 0.45 + h.strong); if (f <= 0) continue; const o = { ...q, x: h.x, z: h.z, k: 1 }; path(c, ring(o, W * q.k, 0, 2 * PI, r)); c.save(); c.globalAlpha = f; line(c, 'rgb(255,255,255)', 0.03); c.restore(); }
  c.restore(); path(c, ring(q, W)); line(c, 'rgba(70,150,196,.75)', 0.014);
  path(c, ring(q, TUB.rim, PI, 2 * PI), false); line(c, 'rgba(82,120,142,.9)', 0.05); path(c, ring(q, TUB.rim, PI, 2 * PI), false); line(c, 'rgb(240,250,254)', 0.028);
}
function tubFront(c: Pen, q: Tub, inside: { p: Swims; q: Thing }[], t: number) {
  const W = TUB.water; path(c, [...ring(q, W, PI, 0), ...ring(q, 0.0, 0, PI)]); c.fillStyle = 'rgba(120,200,234,.2)'; c.fill(); path(c, [...ring(q, TUB.rim, PI, 0), ...ring(q, W, 0, PI)]); c.fillStyle = 'rgba(236,249,253,.2)'; c.fill();
  path(c, ring(q, W, 0, PI), false); line(c, 'rgba(255,255,255,.8)', 0.016);
  for (const { p, q: th } of inside) if (th.kind === 'coconut' && th.fizz) for (const [from, sec] of th.fizz) for (let i = 0; i < 16; i++) { const T = 0.75, a = (t - from) / T + chance(i + 3), n = floor(a), u = a - n, born = from + (n - chance(i + 3)) * T; if (born < from || born > from + sec) continue; const s = i % 2 ? 1 : -1, r = (0.015 + 0.021 * chance(i + n * 7)) * (0.6 + 0.4 * u), x = p.x + s * NUT * (0.72 + 0.3 * chance(i + n * 3)) + 0.015 * sin(u * 9 + i), y = lerp(p.y - NUT * 0.7, W * q.k + 0.012, u), z = p.z + NUT * 0.7, at = q.see(x, y, z), pop = clamp((u - 0.9) / 0.1, 0, 1); c.beginPath(); c.arc(...at, r * (1 + 0.6 * pop), 0, 7); c.save(); c.globalAlpha = 1 - pop; c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); line(c, 'rgba(48,120,170,.9)', 0.007); c.beginPath(); c.arc(at[0] - r * 0.3, at[1] - r * 0.3, r * 0.28, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); }
  for (const [a, b, l, w] of [[PI * 0.86, 0.08, 0.9, 0.045], [PI * 0.79, 0.3, 0.72, 0.022], [PI * 0.14, 0.12, 0.86, 0.03]]) { const y = (u: number) => lerp(b, l, u) * TUB.rim, pt = (u: number) => { const r = wide(y(u)); return q.see(q.x + cos(a) * r * q.k, y(u) * q.k, q.z + sin(a) * r * q.k); }; path(c, [pt(0), pt(0.5), pt(1)], false); line(c, 'rgba(255,255,255,.72)', w); }
  const L = (y: number, s: number): Q => { const p = ring(q, y); return s < 0 ? p.reduce((a, b) => (b[0] < a[0] ? b : a)) : p.reduce((a, b) => (b[0] > a[0] ? b : a)); }; for (const s of [-1, 1]) { path(c, [L(TUB.rim, s), L(TUB.rim * 0.5, s), L(0.02, s)], false); line(c, 'rgb(74,112,136)', 0.024); }
  path(c, ring(q, 0.02, 0, PI), false); line(c, 'rgb(74,112,136)', 0.05); path(c, ring(q, 0.035, 0.1, PI - 0.1), false); line(c, 'rgba(236,249,253,.9)', 0.02);
  path(c, ring(q, TUB.rim, 0, PI), false); line(c, 'rgb(74,112,136)', 0.066); path(c, ring(q, TUB.rim, 0, PI), false); line(c, 'rgb(236,249,253)', 0.038);
}
/** Drops that fly up where something fell in. */
function drops(c: Pen, q: Tub, rings: Ring[]) {
  for (const h of rings) { if (h.since > 1.1 || h.strong < 0.2) continue; const n = round(lerp(5, 24, h.strong)); if (h.strong > 0.6 && h.since < 0.42) { const u = h.since / 0.42, up = 0.62 * sin(u * PI) * h.strong, w = 0.34 + 0.24 * u; c.save(); c.globalAlpha = 0.85 * (1 - u * u); const L: Q[] = [], b = (x: number, y: number) => q.see(h.x + x, TUB.water * q.k + y, h.z); for (const [x, y] of [[-w, 0], [-w * 1.15, up * 0.8], [-w * 0.72, up * 0.45], [-w * 0.42, up * 1.1], [-w * 0.12, up * 0.5], [w * 0.2, up * 1.2], [w * 0.5, up * 0.5], [w * 1.1, up * 0.9], [w, 0]]) L.push(b(x, y)); blob(c, L); c.fillStyle = 'rgba(196,236,250,.9)'; c.fill(); line(c, 'rgba(70,150,196,.85)', 0.016); c.restore(); } // the crown of water
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + chance(i), v = (1.5 + 1.7 * chance(i + 5)) * sqrt(h.strong), s = (0.35 + 0.95 * chance(i + 8)) * sqrt(h.strong), y = TUB.water * q.k + v * h.since - 4.6 * h.since * h.since; if (y < (abs(cos(a) * s * h.since) < TUB.r ? TUB.water * q.k - 0.02 : 0)) continue; const r = (0.018 + 0.026 * chance(i + 2)) * (0.6 + 0.6 * h.strong), out = 0.2 * sqrt(h.strong) + s * h.since, p = q.see(h.x + cos(a) * out, y, h.z + sin(a) * out * 0.7), way = Math.atan2(-(v - 9.2 * h.since), cos(a) * s); c.beginPath(); c.moveTo(p[0] - cos(way) * r * 2.3, p[1] - sin(way) * r * 2.3); c.quadraticCurveTo(p[0] - cos(way) * r * 0.6 + sin(way) * r, p[1] - sin(way) * r * 0.6 - cos(way) * r, p[0] + sin(way) * r, p[1] - cos(way) * r); c.arc(p[0], p[1], r, way - PI / 2, way + PI / 2); c.quadraticCurveTo(p[0] - cos(way) * r * 0.6 - sin(way) * r, p[1] - sin(way) * r * 0.6 + cos(way) * r, p[0] - cos(way) * r * 2.3, p[1] - sin(way) * r * 2.3); c.closePath(); c.fillStyle = 'rgb(176,228,248)'; c.fill(); line(c, 'rgba(58,138,188,.9)', 0.01); c.beginPath(); c.arc(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.3, 0, 7); c.fillStyle = '#fff'; c.fill(); } }
}

type Mesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
interface Sheet { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: Mesh }
const DOT = 620;
export class Floating {
  group = new THREE.Group(); private sheets: Sheet[] = []; private n = 0; /** those with a picture that stays, never mixed with the sheets that are drawn anew */ private cards: Mesh[] = []; private m = 0; private still = new Map<string, THREE.CanvasTexture>(); private eye: Eye = { x: 0, y: 3, z: 10 }; private tint = 0xffffff; /** the cartoon garden has a real lawn that would cut off whatever stands on it */ private lawn = false;
  private mesh(map: THREE.Texture) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false })); m.frustumCulled = false; this.group.add(m); return m; }
  /** A card that stands at z and shows the part x0..x1, y0..y1 (y up) of the picture that is right at z; fore: brought nearer to us along the line of sight, so that it covers whoever stands there. */
  private stand(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number, fore: number, over: number) { const e = this.eye, k = 1 - fore / max(1, e.z - z); m.visible = true; m.material.depthTest = !this.lawn; m.renderOrder = over; m.material.color.setHex(this.tint, THREE.LinearSRGBColorSpace); m.position.set(e.x + ((x0 + x1) / 2 - e.x) * k, e.y + ((y0 + y1) / 2 - e.y) * k, z + fore); m.scale.set((x1 - x0) * k, (y1 - y0) * k, 1); }
  /** One that is drawn anew for this picture. */
  private live(x0: number, x1: number, y0: number, y1: number, z: number, fore: number, over: number, draw: (c: Pen) => void, dot = DOT) {
    let s = this.sheets[this.n++]; if (!s) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; this.sheets.push((s = { e, map, mesh: this.mesh(map) })); }
    const w = round((x1 - x0) * dot), h = round((y1 - y0) * dot); if (s.e.width !== w || s.e.height !== h) { s.e.width = w; s.e.height = h; s.map.dispose(); } const c = s.e.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(dot, 0, 0, dot, -x0 * dot, y1 * dot); draw(c); s.map.needsUpdate = true; this.stand(s.mesh, x0, x1, y0, y1, z, fore, over);
  }
  private art(key: string, w: number, h: number, draw: (c: Pen) => void) { let m = this.still.get(key); if (!m) { const e = document.createElement('canvas'); e.width = w * 700; e.height = h * 700; const c = e.getContext('2d')!; c.scale(700, 700); draw(c); m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; this.still.set(key, m); } return m; }
  private put(map: THREE.Texture, x0: number, x1: number, y0: number, y1: number, z: number, fore: number, over: number, flip = false) { const m = (this.cards[this.m++] ??= this.mesh(map)); if (m.material.map !== map) { m.material.map = map; m.material.needsUpdate = true; } this.stand(m, x0, x1, y0, y1, z, fore, over); if (flip) m.scale.x *= -1; m.material.side = THREE.DoubleSide; }
  update(scene: Scene, t: number, tint: number, eye: Eye) {
    this.n = this.m = 0; this.lawn = scene.set === 'garden'; this.eye = { x: eye.x, y: eye.y, z: eye.z }; this.tint = tint; const all = scene.things ?? [];
    for (const q of all) { const k = q.size ?? 1;
      if (q.kind === 'flatstone') this.put(this.art('stone', 1.4, 1, c => { c.translate(0.7, 0.75); stone(c); }), q.x - 0.7 * k, q.x + 0.7 * k, -0.25 * k, 0.75 * k, q.z - 0.05, 0, 0, q.flip);
      if (q.kind === 'mound') this.put(this.art('mound', 1.5, 1.1, c => { c.translate(0.75, 0.85); mound(c); }), q.x - 0.75 * k, q.x + 0.75 * k, -0.25 * k, 0.85 * k, q.z - 0.05, 0, 0, q.flip);
    }
    const things = all.filter(q => FLOATY.includes(q.kind)), at = tubOf(scene); if (!things.length && !at) { this.rest(); return; }
    const seen = things.map(q => { const h = holder(scene, q); if (!h) return { q, p: itemAt(scene, q, t) }; const b = bodyAt(h.a, scene, t), s = DESIGNS[h.a.char].scale, d = sin(b.heading) < 0 ? -1 : 1, hand = { x: b.x + d * HOLDS.ahead * s, y: b.y + HOLDS.up * s, z: b.z + 0.3 }; return { q, p: itemAt(scene, q, t, hand) }; });
    if (at) {
      const k = at.size ?? 1, tub: Tub = { x: at.x, z: at.z, k, see: eyeing({ ...this.eye, x: at.x }, at.z) /* seen from straight in front, wherever it stands, like all the other things */ }, rings = hits(scene, t), R = TUB.r * k, c0 = tub.see(at.x, 0, at.z)[0], x0 = c0 - R * 1.2, x1 = c0 + R * 1.2, rimY = -min(...ring(tub, TUB.rim).map(p => p[1])) + 0.06, low = -max(...ring(tub, 0, 0, 2 * PI, TUB.r * 1.05).map(p => p[1])) - 0.05;
      this.live(x0, x1, low, rimY, at.z, -0.55, 0, c => tubBack(c, tub, rings, t), 480); this.live(x0, x1, low, rimY, at.z, 0.55, 2, c => tubFront(c, tub, seen.filter(s => s.p.in), t)); if (rings.some(h => h.since < 1.1 && h.strong > 0.2)) this.live(x0 - 0.3, x1 + 0.3, low, 1.9, at.z, 0.6, 3, c => drops(c, tub, rings), 480);
    }
    seen.sort((a, b) => a.p.z - b.p.z).forEach(({ q, p }, i) => this.item(q, p, at, i)); this.rest();
  }
  private item(q: Thing, p: Swims, tub: Thing | undefined, i: number) {
    const e = this.eye, k = q.size ?? 1, r = (q.kind === 'coconut' ? NUT : q.kind === 'pebble' ? 0.1 : 0.27) * k, m = r * 1.35, surf = TUB.water * (tub?.size ?? 1), slope = clamp((e.y - p.y) / max(1, e.z - p.z), 0.08, 0.6), fore = p.in ? (tub ? tub.z - 0.35 + 0.012 * i + 0.1 * (p.z - tub.z) - p.z : 0) : q.kind === 'mangoleaf' ? 0.1 : 0.004 * i;
    this.live(p.x - m, p.x + m, p.y - m, p.y + m, p.z, fore, p.in || q.kind === 'coconut' ? 0 : 1, c => {
      c.translate(p.x, -p.y);
      if (q.kind === 'mangoleaf') { c.scale(1, lerp(slope, 1, p.tip)); c.rotate(lerp(p.turn, p.turn * 0.6 + 0.25, p.tip)); c.scale(r, r); mango(c); return; }
      if (q.kind === 'pebble') { c.save(); c.rotate(p.turn); c.scale(r, r); pebble(c); c.restore(); if (p.in) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(96,186,226,.28)'; c.fillRect(-1, -1, 2, 2); const low = clamp(1 - (p.y - TUB.floor - 0.06 * k) / 0.22, 0, 1); /* its shadow on the glass floor, when it is nearly down */ if (low > 0) { c.globalCompositeOperation = 'destination-over'; c.beginPath(); c.ellipse(r * 0.08, r * 0.62, r * 1.2, r * 0.42, 0, 0, 7); c.fillStyle = `rgba(28,84,124,${0.42 * low})`; c.fill(); } } return; }
      if (!p.in && p.y < 1) { c.save(); c.beginPath(); c.ellipse(0.02, r * 0.96, r * 0.86, r * 0.2, 0, 0, 7); c.fillStyle = 'rgba(50,60,24,.3)'; c.fill(); c.restore(); }
      c.save(); c.rotate(-p.turn); c.scale(r, r); nut(c); c.restore(); if (!p.in) return;
      const d = surf - p.y; if (d > r) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(66,112,136,.3)'; c.fillRect(-1, -1, 2, 2); return; } // quite under water
      const w = sqrt(max(0, r * r - d * d)), y = -d, h = w * slope; c.globalCompositeOperation = 'source-atop'; c.beginPath(); c.moveTo(-1, y); c.lineTo(-w, y); c.ellipse(0, y, w, h, 0, PI, 0, true); c.lineTo(1, y); c.lineTo(1, 1); c.lineTo(-1, 1); c.closePath(); c.fillStyle = 'rgba(74,140,170,.36)'; c.fill(); c.globalCompositeOperation = 'source-over'; c.beginPath(); c.ellipse(0, y, w * 1.05, h * 1.12, 0, PI, 0, true); line(c, 'rgba(255,255,255,.92)', 0.016); c.beginPath(); c.ellipse(0, y, w * 1.16, h * 1.4, 0, PI * 0.94, PI * 0.06, true); line(c, 'rgba(255,255,255,.5)', 0.01);
    }, q.kind === 'coconut' ? DOT * 1.2 : DOT);
  }
  private rest() { for (let i = this.n; i < this.sheets.length; i++) this.sheets[i].mesh.visible = false; for (let i = this.m; i < this.cards.length; i++) this.cards[i].visible = false; }
}
/** Where Chikku's hands have the leaf, in his own size: how far ahead of him and how high. */
export const HOLDS = { ahead: 0.56, up: 0.72 };
