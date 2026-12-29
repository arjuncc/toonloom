// The hair on the two mothers, after the painted sheets: soft ragged edges on the patches, and fine short hairs in little groups.
import { clamp } from './types';
import { points, type P } from './flatpen';

const { sin, hypot, floor } = Math;
/** Always the same "chance" for the same number, so that no hair ever flickers. */
export const chance = (i: number) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); };
/** A closed shape with a furry edge: every few dots a small lock of hair leaves it, all combed the same way (cx, cy). */
export function ragged(p: P[], size: number, step: number, cx: number, cy: number, seed = 0): P[] {
  const q = points([...p, p[0]], 6), out: P[] = []; let turn = 0, gone = 0, n = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; turn += a[0] * b[1] - b[0] * a[1]; } const o = turn > 0 ? 1 : -1;
  for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], l = hypot(dx, dy); if (!l) continue; gone += l; if (gone < step * (0.7 + 0.6 * chance(n + seed))) continue; gone = 0; n++;
    const nx = (dy / l) * o, ny = (-dx / l) * o, along = nx * cx + ny * cy, s = size * (0.5 + 0.9 * chance(n * 3 + seed)) * clamp((along - 0.1) / 0.5, 0, 1); if (s < 0.6) { out.push([q[i][0], q[i][1]]); continue; } out.push([q[i][0], q[i][1], 1], [q[i][0] + (nx * 0.55 + cx) * s, q[i][1] + (ny * 0.55 + cy) * s, 1]); if (along > 0.3) out.push([q[i][0] + (dx / l) * step * 0.3 - nx * s * 0.35, q[i][1] + (dy / l) * step * 0.3 - ny * s * 0.35, 1]); }
  return out;
}
/** Groups of two or three fine hairs inside a box, combed towards (cx, cy); keep: where they may grow; one: all bent to the same side. */
export function hairs(count: number, box: [number, number, number, number], long: number, cx: number, cy: number, seed: number, keep: (x: number, y: number) => boolean = () => true, one?: number): P[][] {
  const out: P[][] = [], side = Math.ceil(Math.sqrt(count)); for (let i = 0; i < side * side; i++) { const x = box[0] + ((i % side) + 0.15 + 0.7 * chance(i + seed)) / side * (box[2] - box[0]), y = box[1] + (floor(i / side) + 0.15 + 0.7 * chance(i * 7 + seed)) / side * (box[3] - box[1]); if (!keep(x, y)) continue;
    const bow = (0.1 + 0.12 * chance(i * 9 + seed)) * (one ?? 1) * (chance(i * 5 + seed) > 0.5 || one ? 1 : -1); for (let k = 0; k < 2 + (chance(i * 11 + seed) > 0.6 ? 1 : 0); k++) { const l = long * (1 - 0.3 * k) * (0.75 + 0.5 * chance(i * 3 + k + seed)), a = x + k * long * 0.3 * cy, b = y + k * long * (0.3 - 0.3 * cx); out.push([[a, b], [a + (cx * 0.5 - cy * bow) * l, b + (cy * 0.5 + cx * bow) * l], [a + cx * l, b + cy * l]]); } }
  return out;
}
