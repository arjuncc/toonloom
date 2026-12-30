// The low sun behind the friends: which way their long shadows fall, where the sun stands in the picture of each place, and the sunbeams that show how a shadow is made.
// Nothing is drawn here (see sets/light.ts and flat.ts), and every moment can be worked out by itself.
import { picOf } from './orchard';
import { skyAt } from './toys';
import { clamp, smooth, type Scene, type SetKey, type Thing } from './types';

/** Where the sun stands in the picture of a place, in the dots of its Pic. Places that are not named here have water or walls where the shadows would lie. */
export const SUN: Partial<Record<SetKey, [number, number]>> = { mango: [1500, 372], path: [1223, 183], oldtree: [560, 190] };
/** Something one cat-length high throws its shadow this far to the right (x) and this far towards us (z). In the picture all shadows run straight away from the sun: below it straight down, beside it aslant. */
export function fall(set: SetKey) { const p = picOf(set), s = SUN[set], z = 1.9; return { x: p && s ? (-(s[0] - p.x) / p.s) * (z / p.far) : 0, z }; }
/** How strong the long shadows are, 0 to 1; 0 if this scene has none. Clouds make them faint. */
export const longShadows = (scene: Scene, t: number) => (scene.light === 'behind' && SUN[scene.set] ? 1 - 0.85 * skyAt(scene, t).cloud : 0);
/** Where the head of somebody's shadow lies, to look at. */
export const shadowSpot = (set: SetKey, x: number, z: number, scale: number) => { const f = fall(set); return { x: x + 0.8 * f.x * scale, y: 0, z: z + 0.8 * f.z * scale }; };
/** How far the sunbeams have come down, 0 to 1, and how clearly they are seen. */
export function beamsAt(q: Thing, t: number, duration: number) { const from = q.show?.start ?? 0, sec = q.show?.sec ?? duration - from, u = t - from; return { down: clamp(u / 1.1, 0, 1), seen: u < 0 || u > sec ? 0 : smooth(u / 0.2) * smooth((sec - u) / 0.35), u }; }
