// Height of the walkable surface in each set. No drawing here, so timing code can use it.
import { branchTop, onBranch } from '../orchard';
import { deckHeight } from '../river';
import type { SetKey } from '../types';

const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g;
}
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Open land: flat where the characters play, rolling hills further away. */
export function land(x: number, z: number) {
  const r = Math.hypot(x * 0.75, z), far = ss(8, 34, r);
  return far * (vnoise(x * 0.055 + 3.1, z * 0.055 + 8.4) * 6.2 - 1.6) + ss(4.5, 9, r) * (vnoise(x * 0.22, z * 0.22) - 0.45) * 0.5;
}
export const BRANCH = { x: -2.62, z: -2.35, y: 1.36, r: 0.34 };
export const STEPS = [{ x: -0.75, z: -0.15, y: 0.4, rx: 0.95, rz: 0.62 }, { x: -0.1, z: -0.7, y: 0.84, rx: 0.9, rz: 0.55 }];
export const DOOR = { x: -0.45, z: -1.35, y: 1.2, w: 0.62 };

export function groundHeight(set: SetKey, x: number, z: number): number {
  if (set === 'mango') return onBranch(z) ? branchTop(x) : 0;
  if (set === 'river') return deckHeight(x);
  if (set === 'room' || set === 'garden' || set === 'shore' || set === 'underwater' || set === 'rocks') return 0;
  let y = land(x, z);
  if (set === 'meadow') { if (Math.hypot(x - BRANCH.x, z - BRANCH.z) < BRANCH.r) y = Math.max(y, BRANCH.y); }
  else {
    for (const s of STEPS) if (((x - s.x) / s.rx) ** 2 + ((z - s.z) / s.rz) ** 2 < 0.8) y = Math.max(y, s.y);
    if (Math.abs(x - DOOR.x) < DOOR.w && z < -1.12 && z > -3) y = Math.max(y, DOOR.y);
  }
  return y;
}
