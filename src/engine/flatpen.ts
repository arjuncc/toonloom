// Lines, shapes and colours that all the flat 2D characters are drawn with.
import { clamp, lerp, smooth } from './types';

export type P = [number, number, number?]; // a third value of 1 makes a sharp corner
export type Pen = CanvasRenderingContext2D;
export const K = 1335, GROUND = 1028, MIDDLE = 560, BOX = { x: -960, y: -1480, w: 3260, h: 2920 }, ROOMY = { x: -1300, y: -1800, w: 3600, h: 3240 }; // K: dots in one cat-length; ROOMY: for Minnu, who carries things around
export const LINE = 14;
/** The colours of one character. iris: light, dark; stripes: striped like Minnu; socks: white lower legs; chub: short and round with thick legs, like Minnu on her model sheets; pup: Mittu, drawn in flatpup.ts. */
export interface Skin { ink: string; fur: string; far: string; lid: string; stripe: string; white: string; beige: string; light: string; shade: string; iris: [string, string]; tip: string; stripes: boolean; socks: boolean; chub?: boolean; pup?: boolean; mum?: 'malu' | 'july'; clear?: boolean; pupil?: 'round' }
export const MINNU: Skin = { ink: 'rgb(98,48,20)', fur: 'rgb(250,168,78)', far: 'rgb(240,152,72)', lid: 'rgb(248,164,74)', stripe: 'rgb(226,122,52)', white: 'rgb(253,244,227)', beige: 'rgb(226,197,170)', light: 'rgb(252,192,120)', shade: 'rgb(228,203,190)', iris: ['rgb(128,226,205)', 'rgb(82,172,157)'], tip: 'rgb(253,244,227)', stripes: true, socks: true, chub: true };
export const SKINS: Record<'minnu' | 'mittu' | 'kunju' | 'chikku' | 'kakkachan' | 'malu' | 'july' | 'kathu2d' | 'kittu2d' | 'appu2d', Skin> = {
  minnu: MINNU,
  mittu: { ...MINNU, ink: 'rgb(91,54,36)', fur: 'rgb(249,242,225)', far: 'rgb(232,208,181)', lid: 'rgb(230,184,125)', stripe: 'rgb(181,131,85)', white: 'rgb(249,242,225)', beige: 'rgb(238,221,202)', light: 'rgb(255,250,240)', shade: 'rgb(228,205,183)', tip: 'rgb(249,242,225)', stripes: false, socks: false, pup: true },
  kakkachan: { ...MINNU, ink: 'rgb(16,20,30)', fur: 'rgb(52,58,74)', far: 'rgb(38,43,57)', lid: 'rgb(82,88,104)', light: 'rgb(92,102,126)', shade: 'rgb(38,43,57)', stripes: false, socks: false, chub: false }, // the crow, drawn in flatcrow.ts
  kunju: { ...MINNU, ink: 'rgb(124,74,34)', fur: 'rgb(254,226,117)', far: 'rgb(238,190,92)', lid: 'rgb(248,212,100)', light: 'rgb(255,240,164)', shade: 'rgb(238,190,92)', stripes: false, socks: false, chub: false }, // the chick, drawn in flatchick.ts
  chikku: { ...MINNU, ink: 'rgb(78,45,28)', fur: 'rgb(181,147,110)', far: 'rgb(146,111,81)', lid: 'rgb(226,203,172)', light: 'rgb(203,174,140)', shade: 'rgb(146,111,81)', stripes: false, socks: false, chub: false }, // the squirrel, drawn in flatchikku.ts
  malu: { ...MINNU, fur: 'rgb(247,163,70)', far: 'rgb(222,128,55)', lid: 'rgb(247,163,70)', stripe: 'rgb(230,118,45)', light: 'rgb(252,188,112)', iris: ['rgb(140,222,205)', 'rgb(88,176,162)'], chub: false, mum: 'malu' }, // the two mothers, drawn in flatmum.ts
  july: { ...MINNU, ink: 'rgb(91,48,30)', fur: 'rgb(250,244,226)', far: 'rgb(232,212,190)', lid: 'rgb(222,170,110)', stripe: 'rgb(184,126,74)', white: 'rgb(250,244,226)', beige: 'rgb(240,224,204)', light: 'rgb(255,250,240)', shade: 'rgb(230,208,188)', tip: 'rgb(250,244,226)', stripes: false, socks: false, chub: false, mum: 'july' },
  kathu2d: { ...MINNU, fur: 'rgb(244,146,44)', far: 'rgb(214,116,34)', lid: 'rgb(244,146,44)', stripe: 'rgb(226,118,28)', white: 'rgb(255,250,242)', beige: 'rgb(255,250,242)', light: 'rgb(255,182,92)', iris: ['rgb(66,204,170)', 'rgb(24,138,122)'], tip: 'rgb(244,146,44)', stripes: false, chub: false, socks: true, clear: true },
  kittu2d: { ink: 'rgb(32,30,50)', fur: 'rgb(88,95,128)', far: 'rgb(66,71,100)', lid: 'rgb(88,95,128)', stripe: 'rgb(68,74,104)', white: 'rgb(250,249,253)', beige: 'rgb(250,249,253)', light: 'rgb(124,133,168)', shade: 'rgb(208,210,224)', iris: ['rgb(112,196,250)', 'rgb(44,122,204)'], tip: 'rgb(250,249,253)', stripes: false, socks: true, clear: true },
  appu2d: { ...MINNU, ink: 'rgb(84,44,20)', fur: 'rgb(206,142,82)', far: 'rgb(178,116,62)', lid: 'rgb(206,142,82)', stripe: 'rgb(138,82,42)', white: 'rgb(255,240,212)', beige: 'rgb(255,240,212)', light: 'rgb(228,172,114)', iris: ['rgb(178,108,48)', 'rgb(116,62,24)'], stripes: false, socks: false, chub: false, clear: true, pupil: 'round' },
};
/** The grown-ups of Minnu's show, drawn in flatmum.ts. */
export const MUMS = new Set<string>(['malu', 'july']);
/** The two little ones of Minnu's show: they share the way they stand in profile, their own actions and the lip-sync. */
export const CUBS = new Set<string>(['minnu', 'mittu']);
export let SKIN: Skin = MINNU, INK = MINNU.ink, FUR = MINNU.fur, STRIPE = MINNU.stripe, WHITE = MINNU.white, BEIGE = MINNU.beige, LIGHT = MINNU.light, SHADE = MINNU.shade;
export function dress(s: Skin) { SKIN = s; INK = s.ink; FUR = s.fur; STRIPE = s.stripe; WHITE = s.white; BEIGE = s.beige; LIGHT = s.light; SHADE = s.shade; }

// ---------------------------------------------------------------- lines
export const mixP = (a: P[], b: P[], t: number): P[] => (t <= 0 ? a : t >= 1 ? b : a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t), p[2]] as P));
export const shift = (a: P[], x: number, y: number): P[] => a.map(p => [p[0] + x, p[1] + y, p[2]] as P);
/** Control points of the smooth curve from point i to i + 1. */
export function bend(p: P[], i: number, closed: boolean) {
  const n = p.length, g = (k: number) => (closed ? p[(k + n) % n] : p[clamp(k, 0, n - 1)]), [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const l = Math.hypot(c[0] - b[0], c[1] - b[1]), way = (q: P, r: P, s: P) => { const k = l / (Math.hypot(r[0] - q[0], r[1] - q[1]) + Math.hypot(s[0] - r[0], s[1] - r[1]) || 1); return [(s[0] - q[0]) * k, (s[1] - q[1]) * k]; };
  const u = b[2] ? [c[0] - b[0], c[1] - b[1]] : way(a, b, c), v = c[2] ? [c[0] - b[0], c[1] - b[1]] : way(b, c, d);
  return [b[0] + u[0] / 3, b[1] + u[1] / 3, c[0] - v[0] / 3, c[1] - v[1] / 3, c[0], c[1]] as const;
}
export function trace(c: Pen, p: P[], closed = false, go = true) { if (go) c.moveTo(p[0][0], p[0][1]); else c.lineTo(p[0][0], p[0][1]); for (let i = 0; i < p.length - (closed ? 0 : 1); i++) c.bezierCurveTo(...bend(p, i, closed)); if (closed) c.closePath(); }
export const area = (c: Pen, p: P[], fill: string) => { c.beginPath(); trace(c, p, true); c.fillStyle = fill; c.fill(); };
export function points(p: P[], each = 7): P[] {
  const o: P[] = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const b = p[i], [x1, y1, x2, y2, x3, y3] = bend(p, i, false); for (let k = 1; k <= each; k++) { const t = k / each, s = 1 - t; o.push([s * s * s * b[0] + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3, s * s * s * b[1] + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3]); } } return o;
}
/** An ink line that can thin out towards its ends, as in the picture. */
export function ink(c: Pen, p: P[], w = LINE, from = 0, to = 0, colour = INK) {
  const q = points(p), n = q.length - 1, a: number[][] = [], b: number[][] = [];
  q.forEach((v, i) => { const u = q[Math.max(0, i - 1)], s = q[Math.min(n, i + 1)], l = Math.hypot(s[0] - u[0], s[1] - u[1]) || 1, t = i / n, k = (w / 2) * Math.min(from ? 0.12 + 0.88 * smooth(t / from) : 1, to ? 0.12 + 0.88 * smooth((1 - t) / to) : 1), nx = (-(s[1] - u[1]) / l) * k, ny = ((s[0] - u[0]) / l) * k; a.push([v[0] + nx, v[1] + ny]); b.push([v[0] - nx, v[1] - ny]); });
  c.fillStyle = colour; c.beginPath(); [...a, ...b.reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  c.beginPath(); for (const [v, thin] of [[q[0], from], [q[n], to]] as [P, number][]) if (!thin) { c.moveTo(v[0] + w / 2, v[1]); c.arc(v[0], v[1], w / 2, 0, 7); } for (const v of p) if (v[2]) { c.moveTo(v[0] + w * 0.45, v[1]); c.arc(v[0], v[1], w * 0.45, 0, 7); } c.fill();
}
export const inside = (c: Pen, path: () => void, draw: () => void) => { c.save(); c.beginPath(); path(); c.clip(); draw(); c.restore(); };
/** Soft shade (or light) along one edge of the shape being painted. */
export const along = (c: Pen, p: P[], w: number, colour: string, dark = true) => { c.save(); if (dark) c.globalCompositeOperation = 'multiply'; c.strokeStyle = colour; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); trace(c, p); c.stroke(); c.restore(); };
export const dim = (c: Pen, draw: () => void) => { c.save(); c.globalCompositeOperation = 'multiply'; draw(); c.restore(); };
/** Carries points along with an edge that has moved: the edge as it was, the edge now, and the place on it. */
export function carry(was: P[], now: P[], at: number) {
  const f = (p: P[]) => { const i = Math.min(Math.floor(at), p.length - 2), k = at - i, a = p[i], b = p[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const [x, y, r] = f(was), [u, v, s] = f(now), co = Math.cos(s - r), si = Math.sin(s - r);
  return (p: P[]): P[] => p.map(q => [u + (q[0] - x) * co - (q[1] - y) * si, v + (q[0] - x) * si + (q[1] - y) * co, q[2]] as P);
}

/** The arm that reaches over the rim of the tub, once more and alone, on a sheet of its own (flat.ts lays that in front of what floats there). pen: where to draw it; top: down to here, in dots of the sheet, it grows out of the body and has no line around it. */
export const REACH: { pen?: Pen; on: boolean; top: number } = { on: false, top: 0 };
export function reachOut(c: Pen, top: number, draw: (c: Pen) => void) { const p = REACH.pen; if (!p) return; const m = c.getTransform(); p.setTransform(m); draw(p); REACH.on = true; REACH.top = m.d * top + m.f; }
