// The tiny shell and the big clay pot one can hear the "sea" in (Episode 17). Here is where they are and how Chikku gets into the pot; they are drawn in sets/hollow.ts.
import { clamp, lerp, smooth, type Scene, type Thing } from './types';

/** The mouth of the clay pot lying on its side: its middle and half its width and height, in cat-lengths from the foot of the pot. */
export const MOUTH = { x: -0.4, y: 0.6, rx: 0.4, ry: 0.47 };
export interface Hole { x: number; y: number; rx: number; ry: number; z: number }
/** The mouth of the pot nearest to this spot. */
export function holeNear(scene: Scene, x: number, z: number): Hole | undefined {
  const at = (q: Thing): Hole => { const k = q.size ?? 1; return { x: q.x + (q.flip ? -1 : 1) * MOUTH.x * k, y: MOUTH.y * k, rx: MOUTH.rx * k, ry: MOUTH.ry * k, z: q.z }; };
  return (scene.things ?? []).filter(q => q.kind === 'claypot').map(at).filter(h => Math.hypot(h.x - x, h.z - z) < 1.4).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
}
/** How Chikku is drawn while in the pot. k: how large; dx, dy: moved by; cut: 0 whole, 1 only what is in the mouth, 2 also what is above its middle; tail: only the tail is there; dark: how far the body is in the dark (the tail stays in the light). */
export interface InPot { k: number; dx: number; dy: number; cut: 0 | 1 | 2; tail: boolean; dark: number }
const IN = 1.15, tail = (mx: number, h: Hole, down: number, w: number): InPot => ({ k: 0.56, dx: mx - 0.19, dy: h.y - h.ry - 0.15 - down + w, cut: 1, tail: true, dark: 1 }); // small and on the far side of the opening, so that an ear has room beside it
/** held: only the tail is left, and he turns round inside; settled: it has been there for a while. x: where he stands, in front of the mouth and with his back to us. He steps over the rim on all fours, his body goes into the dark, and the tail is left standing behind the rim. */
export function creeps(u: number, held: boolean, settled: boolean, t: number, h: Hole, x: number): InPot {
  const mx = h.x - x, v = held ? 99 : u, up = smooth(v / 0.45), deep = smooth((v - 0.45) / 0.65), floor = h.y - h.ry + 0.06;
  if (v < IN) return { k: lerp(1, 0.68, up) - 0.06 * deep, dx: mx * up, dy: floor * up + 0.1 * Math.sin(Math.PI * clamp(v / 0.45, 0, 1)) + 0.04 * deep, cut: v < 0.43 ? 0 : 1, tail: false, dark: deep };
  return tail(mx, h, held && settled ? 0 : 0.6 * (1 - smooth((held ? u : v - IN) / 0.4)), 0.02 * Math.sin(t * 5));
}
/** The tail slips in, and then the head comes out. */
export function pops(u: number, h: Hole, x: number): InPot {
  const mx = h.x - x; if (u < 0.22) return tail(mx, h, 0.7 * smooth(u / 0.2), 0);
  const o = smooth((u - 0.22) / 0.3), over = 0.07 * Math.sin(Math.PI * clamp((u - 0.4) / 0.35, 0, 1)); return { k: 0.9, dx: mx, dy: lerp(-1.1, h.y - 0.72, o) + over, cut: 2, tail: false, dark: 0 };
}
