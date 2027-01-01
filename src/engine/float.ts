// Does it float or sink? A low glass tub of water, and what the pebble, the mango leaf and the dry coconut do in it.
// Everything is worked out from the second of the scene. Drawn by sets/float.ts. The coconut and the river stone can carry a friend (places.ts asks here how high).
import { clamp, lerp, smooth, type Scene, type Spot, type Thing, type ThingKey } from './types';

const { sin, cos, exp, max, min, hypot, abs } = Math;
/** Half as wide as it is at the rim, and how high the rim, the water and the glass floor are. */
export const TUB = { r: 0.92, rim: 0.7, water: 0.55, floor: 0.05 };
export const STONE = { top: 0.46, half: 0.52 }, MOUND = { half: 0.56, tall: 0.6 };
/** The coconut is half as wide as this. */
export const NUT = 0.25, FLOATS = 0.08; // and its middle lies this much above the water
export const FLOATY: ThingKey[] = ['pebble', 'mangoleaf', 'coconut'];
const FALLS: Partial<Record<ThingKey, number>> = { pebble: 0.55, mangoleaf: 1.25, coconut: 0.55 };
const of = (scene: Scene, k: ThingKey) => scene.things?.filter(q => q.kind === k) ?? [];
export const tubOf = (scene: Scene): Thing | undefined => of(scene, 'tub')[0];
/** "Let something fall": the second after its beginning at which the hands open. */
export const opensAt = (c: { dip?: number }, dur: number) => clamp(c.dip ?? dur - 1.5, 0.6, max(0.6, dur - 0.5));
/** Who holds the leaf in this scene, and in which movement. */
export function holder(scene: Scene, q: Thing) { if (q.kind !== 'mangoleaf' || q.wet) return; for (const a of scene.actors) for (const clip of a.clips) if (clip.action === 'letgo') return { a, clip }; }
/** When it begins to fall into the tub. */
export function fallsAt(scene: Scene, q: Thing): number { if (q.wet || !tubOf(scene)) return Infinity; const h = holder(scene, q); return q.drop?.start ?? (h ? h.clip.start + opensAt(h.clip, h.clip.duration) : Infinity); }
export const landsAt = (scene: Scene, q: Thing) => (q.wet ? -99 : fallsAt(scene, q) + (q.drop?.sec ?? FALLS[q.kind] ?? 0.6));
/** How high the river stone and the little heap of earth are here. */
const stoneAt = (q: Thing, x: number, z: number) => { const k = q.size ?? 1; return abs(x - q.x) < STONE.half * 0.98 * k && abs(z - q.z) < 0.4 * k ? STONE.top * k : 0; };
export function moundAt(q: Thing, x: number): number { const k = q.size ?? 1, u = ((x - q.x) / (MOUND.half * k)) * (q.flip ? -1 : 1); return u < -1 || u > 1 ? 0 : MOUND.tall * k * (u < -0.45 ? smooth((u + 1.02) / 0.5) : smooth((1 - u) / 1.42) ** 0.9); } // steep on the side of the tub, and a long slope on the other
const under = (scene: Scene, x: number, z: number) => max(0, ...of(scene, 'flatstone').map(q => stoneAt(q, x, z)), ...of(scene, 'mound').map(q => (abs(z - q.z) < 0.5 ? moundAt(q, x) : 0)));
const rollFrom = (q: Thing, t: number) => { const p = q.push; if (!p) return { x: q.x, z: q.z }; const d = p.sec, u = clamp(t - p.start, 0, d), e = min(0.28, d / 3), v = 1 / (d - e), k = u < e ? (v * u * u) / (2 * e) : u > d - e ? 1 - (v * (d - u) * (d - u)) / (2 * e) : v * (u - e / 2); /* as fast as the friend who pushes it */ return { x: lerp(q.x, p.to.x, k), z: lerp(q.z, p.to.z, k) }; };

export interface Swims { x: number; y: number; z: number; turn: number; /** in the water, and for how long already */ in: boolean; since: number; tip: number }
/** Up and down in the water: how far its middle is above the surface. s: seconds since it touched it. */
function bobs(s: number) { if (s < 0.26) return lerp(0.2, -0.29, smooth(s / 0.26)); if (s < 1.05) return -0.29 - 0.02 * sin(((s - 0.26) / 0.79) * Math.PI); if (s < 1.34) return lerp(-0.29, 0.3, smooth((s - 1.05) / 0.29)); const v = s - 1.34; return FLOATS + (0.3 - FLOATS) * exp(-2 * v) * cos(6.4 * v); }
const dipped = (q: Thing, t: number) => (q.dips ?? []).reduce((v, d) => { const u = t - d; return u > 0 && u < 3 ? v - 0.13 * exp(-2.1 * u) * sin(6.2 * u) : v; }, 0);
/** Where it is now. hand: where the one who holds it has it. */
export function itemAt(scene: Scene, q: Thing, t: number, hand?: { x: number; y: number; z: number }): Swims {
  const tub = tubOf(scene), k = q.size ?? 1, R = (q.kind === 'coconut' ? NUT : q.kind === 'pebble' ? 0.075 : 0.02) * k, surf = TUB.water * (tub?.size ?? 1);
  const dry = (s: number): Swims => { if (hand) return { ...hand, turn: 0, in: false, since: -1, tip: 1 }; const p = rollFrom(q, s); return { ...p, y: under(scene, p.x, p.z) + R + (q.high ?? 0), turn: -(p.x - q.x) / R, in: false, since: -1, tip: 0 }; };
  const go = fallsAt(scene, q), land = landsAt(scene, q); if (!q.wet && t < go) return dry(t);
  const p0 = q.wet ? undefined : dry(go), base = q.into ?? (tub ? { x: tub.x, z: tub.z } : { x: q.x, z: q.z }), p1: Spot = q.wet ? { x: q.x, z: q.z } : base, end0 = p0 ? p0.turn - (q.kind === 'coconut' ? (p1.x - p0.x) / R : 0) : (q.turned ?? 0);
  if (p0 && t < land) { // through the air
    const u = (t - go) / (land - go);
    if (q.kind === 'mangoleaf') { const w = sin(u * 7.5) * (1 - u * 0.5); return { x: lerp(p0.x, p1.x, smooth(u)) + 0.13 * w, y: lerp(p0.y, surf, u ** 1.25) + 0.03 * abs(w), z: lerp(p0.z, p1.z, u), turn: 0.5 * cos(u * 7.5) * (1 - u), in: false, since: -1, tip: 1 - smooth((u - 0.55) / 0.45) }; }
    const up = (tub ? TUB.rim : 0) + R + 0.1, arc = max(0.12, up - max(p0.y, surf) + 0.1); return { x: lerp(p0.x, p1.x, u), y: lerp(p0.y, surf + (q.kind === 'coconut' ? 0.2 : 0), u) + arc * 4 * u * (1 - u) + (q.kind === 'coconut' ? 0 : 0), z: lerp(p0.z, p1.z, u), turn: lerp(p0.turn, end0, u), in: false, since: -1, tip: 0 };
  }
  const s = t - land, at = q.wet ? rollFrom(q, t) : { ...p1 };
  if (q.kind === 'pebble') { const d = clamp(s / 0.7, 0, 1), low = TUB.floor + R * 0.8; return { ...at, x: at.x + 0.05 * sin(d * 6) * (1 - d), y: s > 90 ? low : lerp(surf, low, d * (0.55 + 0.45 * d)), turn: s > 90 ? 0 : 0.5 * sin(d * 7) * (1 - d), in: true, since: s, tip: 0 }; }
  if (q.kind === 'mangoleaf') { const c = t + (q.phase ?? 0), calm = exp(-1.6 * min(s, 50)); return { x: at.x + 0.035 * sin(c * 0.5), y: surf + 0.012 * sin(c * 1.9) - 0.03 * calm * sin(s * 7), z: at.z + 0.02 * cos(c * 0.43), turn: q.wet ? (q.turned ?? 0.55) + 0.25 * sin(c * 0.4) : 0.7 * (1 - exp(-0.5 * s)), in: true, since: s, tip: 0 }; }
  const c = t + (q.phase ?? 0); return { ...at, y: surf + (q.wet ? FLOATS : bobs(s)) + 0.013 * sin(c * 2.2) + dipped(q, t) - 0.05 * loadOn(scene, q, t), turn: end0 + 0.07 * sin(c * 1.5) + (s < 9 ? 0.5 * exp(-1.1 * s) * sin(3.6 * s) : 0) + 0.5 * dipped(q, t), in: true, since: s, tip: 0 };
}
/** 1 while Kunju sits on it, from the second he lands. */
function loadOn(scene: Scene, q: Thing, t: number) { let v = 0; for (const a of scene.actors) if (a.char === 'kunju') { let at: Spot = a.at, on = hypot(at.x - q.x, at.z - q.z) < 0.3 ? 1 : 0, since = -9; for (const c of [...a.clips].sort((x, y) => x.start - y.start)) if (c.to && c.start + c.duration <= t + 0.02) { at = c.to; const p = rollFrom(q, t), now = hypot(at.x - p.x, at.z - p.z) < 0.3 ? 1 : 0; if (now !== on) since = c.start + c.duration; on = now; } const u = t - since; v = max(v, on ? 1 + 1.6 * exp(-2.4 * u) * sin(6 * max(0, u)) : 0); } return v; }
/** The top of what a friend stands on here: the river stone for everybody, the floating coconut for Kunju. */
export function carries(scene: Scene, char: string, x: number, z: number, t: number): number {
  if (!scene.things?.length) return 0; let y = 0; for (const q of of(scene, 'flatstone')) y = max(y, stoneAt(q, x, z));
  if (char === 'kunju') for (const q of of(scene, 'coconut')) if (t >= landsAt(scene, q)) { const p = itemAt(scene, q, t); if (hypot(p.x - x, p.z - z) < 0.3) y = max(y, p.y + NUT * (q.size ?? 1) * 0.9); } return y;
}
export interface Ring { x: number; z: number; since: number; strong: number }
/** Where the water has been hit: rings run out from there, and drops fly. */
export function hits(scene: Scene, t: number): Ring[] {
  const out: Ring[] = [], add = (x: number, z: number, at: number, strong: number) => { if (t >= at && t < at + 2.6) out.push({ x, z, since: t - at, strong }); };
  for (const q of scene.things ?? []) if (FLOATY.includes(q.kind)) { const at = landsAt(scene, q); if (isFinite(at) && !q.wet) { const p = itemAt(scene, q, at + 0.01); add(p.x, p.z, at, q.kind === 'coconut' ? 1 : q.kind === 'pebble' ? 0.36 : 0.1); if (q.kind === 'coconut') add(p.x, p.z, at + 1.16, 0.34); } for (const d of q.dips ?? []) { const p = itemAt(scene, q, d); add(p.x, p.z, d + 0.05, 0.13); } }
  return out;
}
export const FLOATLOOKS = ['tub', 'coconut'];
/** A coconut floats within reach of the friend who stands at p: the paw then goes over the rim of the tub and onto it. */
export const nutNear = (scene: Scene, p: Spot, t: number) => of(scene, 'coconut').some(q => { if (t < landsAt(scene, q) + 1.3) return false; const n = itemAt(scene, q, t); return abs(n.x - p.x) < 1.9 && abs(n.z - p.z) < 1.8; });
/** Kunju stands on a floating coconut: like a captain, with wings that stay up. */
export const onNut = (scene: Scene, p: Spot, t: number) => of(scene, 'coconut').some(q => { if (t < landsAt(scene, q)) return false; const n = itemAt(scene, q, t); return hypot(n.x - p.x, n.z - p.z) < 0.3; });
/** What a friend looks at who watches the tub, or the coconut. */
export function floatSpot(scene: Scene, what: string, t: number) { const nut = of(scene, 'coconut')[0], q = tubOf(scene); if (what === 'coconut' && nut) { const p = itemAt(scene, nut, t); return { x: p.x, y: p.y, z: p.z }; } return q ? { x: q.x, y: TUB.water, z: q.z } : undefined; }
