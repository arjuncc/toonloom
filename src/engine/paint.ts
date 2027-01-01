// Finger paint: a large paper on the grass with paw and foot prints that stay, bowls of paint, and which friend has which colour on a foot or on the nose.
// Everything is worked out from the second of the scene. Drawn by sets/paint.ts.
import { clamp, lerp, smooth, type Actor, type Hue, type Print, type Scene, type Spot, type Thing } from './types';

export const HUES: Hue[] = ['blue', 'yellow', 'red', 'green', 'orange'];
export const PAINTS: Record<Hue, string> = { blue: 'rgb(52,146,232)', yellow: 'rgb(255,205,28)', red: 'rgb(230,58,50)', green: 'rgb(72,180,64)', orange: 'rgb(250,136,28)' };
export const DEEPS: Record<Hue, string> = { blue: 'rgb(30,104,186)', yellow: 'rgb(222,160,8)', red: 'rgb(176,32,32)', green: 'rgb(42,132,42)', orange: 'rgb(206,96,8)' };
/** What two colours make. */
export function blendOf(a: Hue, b: Hue): Hue { const s = new Set([a, b]); if (a === b) return a; if (s.has('blue') && s.has('yellow')) return 'green'; if (s.has('red') && s.has('yellow')) return 'orange'; return b; }
/** How large the paper is: across and to the back. */
export const paperSize = (q: Thing) => ({ w: 3.6 * (q.size ?? 1), d: 2.5 * (q.size ?? 1) });
/** 0 to 5: the number of the colour at this second (see HUES), 0 for none. Written as [second, colour]. */
const at = (l: [number, Hue | ''][] | undefined, t: number) => { let v = 0; for (const [s, h] of l ?? []) if (t >= s) v = h ? HUES.indexOf(h) + 1 : 0; return v; };
export const pawPaint = (a: Actor, t: number) => at(a.paint, t); export const nosePaint = (a: Actor, t: number) => at(a.dab, t);
export const hueOf = (n: number | undefined): Hue | undefined => (n ? HUES[Math.round(n) - 1] : undefined);
/** Where a bowl stands; push: somebody moves it there in this scene. */
export function bowlAt(q: Thing, t: number): Spot & { way: number } { const p = q.push; if (!p) return { x: q.x, z: q.z, way: 0 }; const k = clamp((t - p.start) / p.sec, 0, 1), s = smooth(k); return { x: lerp(q.x, p.to.x, s), z: lerp(q.z, p.to.z, s), way: k > 0 && k < 1 ? Math.sign(p.to.x - q.x) : 0 }; }
/** The prints one can see, each with how far its colours have run into each other (0 to 1). */
export const printsAt = (q: Thing, t: number): { p: Print; mixed: number }[] => (q.prints ?? []).filter(p => t >= p.at).map(p => ({ p, mixed: p.mix ? clamp((t - p.mix.start) / p.mix.sec, 0, 1) : 0 }));
/** The paper seen straight from above, while this lasts. */
export const fromAbove = (scene: Scene, t: number) => { for (const q of scene.things ?? []) if (q.kind === 'paper') for (const v of q.above ?? []) if (t >= v.start && t < v.start + v.sec) return { q, v, k: (t - v.start) / v.sec }; };
/** One small round dot of paint, for a nose. */
export function dab(c: CanvasRenderingContext2D, x: number, y: number, r: number, hue: Hue) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = PAINTS[hue]; c.fill(); c.strokeStyle = DEEPS[hue]; c.lineWidth = r * 0.28; c.stroke(); c.beginPath(); c.arc(x - r * 0.32, y - r * 0.34, r * 0.26, 0, 7); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.restore(); }
