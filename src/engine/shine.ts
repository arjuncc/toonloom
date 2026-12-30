// The shiny piece of metal: how it is tilted, and where the sunlight that bounces off it falls. The bright spot always lies on the ground, never on
// a friend's face. Drawn by sets/shine.ts.
import { spotAt } from './places';
import { clamp, lerp, smooth, type Scene, type Thing } from './types';

const { sin, PI } = Math;
export const shinyOf = (scene: Scene) => scene.things?.find(q => q.kind === 'shiny');
/** -1 (to the left) to 1 (to the right). Written by hand (tilts: [second, how far]), or else whoever does "Tap gently" beside it rocks it. */
export function tiltAt(q: Thing, scene: Scene, t: number): number {
  const l = q.tilts; let v = 0.035 * sin(t * 1.1);
  if (l?.length) { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; const a = l[i], b = l[i + 1]; return v + (t < a[0] || !b ? a[1] : lerp(a[1], b[1], smooth((t - a[0]) / Math.max(0.05, b[0] - a[0])))); }
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'tap' && t > c.start && t < c.start + c.duration) { const p = spotAt(a, scene, c.start); if (Math.hypot(p.x - q.x, p.z - q.z) > 1.9) continue; const u = (t - c.start) / c.duration; v += (p.x < q.x ? 1 : -1) * sin(u * 2 * PI * Math.max(1, Math.round(c.duration / 2.6))) * smooth(u / 0.12) * smooth((1 - u) / 0.12); }
  return clamp(v, -1.1, 1.1);
}
/** The bright spot on the ground. Tilting the metal a little sends it a long way. */
export const spotOf = (q: Thing, tilt: number) => { const s = q.size ?? 1; return { x: q.x + (q.flip ? -1 : 1) * (0.72 + 1.0 * tilt) * s, z: Math.min(2.55, q.z + 0.85 * s) }; };
/** 1 while the picture shows how the light comes and goes: two soft beams. */
export const beamAt = (q: Thing, t: number) => (q.beam ? smooth((t - (q.beam.start ?? 0)) / 0.7) * smooth(((q.beam.start ?? 0) + q.beam.sec - t) / 0.6) : 0);
export const SHINES = ['shiny', 'lightspot'];
export function shineSpot(scene: Scene, what: string | undefined, t: number) { const q = shinyOf(scene); if (!q) return; if (what === 'shiny') return { x: q.x, y: 0.2, z: q.z }; const p = spotOf(q, tiltAt(q, scene, t)); return { x: p.x, y: 0, z: p.z }; }
