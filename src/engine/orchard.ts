// The mango garden (ref-img/backgrounds/mangotree.png): where things are in the picture, how Chikku climbs the tree, and what the mango is doing.
// Nothing is drawn here. The whole place is one picture seen from one spot, so the camera only moves and zooms inside it, as in a drawn film.
import { clamp, lerp, smooth, type ActionKey, type Scene, type SetKey, type Spot } from './types';
import { RIVER } from './river';

/** A place that is one big picture. w, h: its size in dots; x: the dot of x = 0; floor: the dot row of the grass at z = 0; sky: the horizon; s: dots per cat-length at z = 0. The eye is `far` cat-lengths away. */
export interface Pic { w: number; h: number; x: number; floor: number; sky: number; s: number; far: number }
/** The picture of a place, if it is one. */
export const picOf = (set: SetKey): Pic | undefined => (set === 'mango' ? PIC : set === 'river' ? RIVER : set === 'path' ? PATHWAY : set === 'oldtree' ? OLDTREE : set === 'shore' ? SHORE : set === 'underwater' ? UNDERWATER : set === 'rocks' ? ROCKS : undefined);
/** The garden path and the old tree: put together from the garden and the river (data/episodes/mazhavillu/places.js). */
export const PATHWAY: Pic = { w: 2530, h: 1650, x: 1265, floor: 1060, sky: 617, s: 150, far: 10 }, OLDTREE: Pic = { w: 2530, h: 2032, x: 1265, floor: 1250, sky: 760, s: 160, far: 10 };

/** The sandy bank of the quiet river, and the bottom of it (ref-img/backgrounds/river.png and underwater.png, without their right edge). */
export const SHORE: Pic = { w: 2500, h: 1512, x: 1350, floor: 1400, sky: 718, s: 130, far: 10 }, UNDERWATER: Pic = { w: 2500, h: 1512, x: 1370, floor: 1400, sky: 930, s: 210, far: 10 };
/** The rocky hill beside the garden, where the echo lives (data/episodes/dhwani/place.js): the friends stand left of it. */
export const ROCKS: Pic = { w: 2240, h: 2030, x: 710, floor: 1410, sky: 997, s: 150, far: 10 };

/** The picture (the garden as it was given, with more grass painted below it so that there is room under the friends for the words): its size in dots, the dot of x = 0, the dot row of the grass at z = 0, the horizon, and dots per cat-length at z = 0. The eye is 10 cat-lengths away. */
export const PIC: Pic = { w: 2688, h: 2032, x: 860, floor: 1250, sky: 760, s: 160, far: 10 }, EYE = (PIC.floor - PIC.sky) / PIC.s;
/** A place on the stage, as a dot of the picture. The third number: dots per cat-length there. */
export function dot(x: number, y: number, z: number, p = PIC): [number, number, number] { const k = (p.s * p.far) / (p.far - z); return [p.x + x * k, p.sky + ((p.floor - p.sky) / p.s - y) * k, k]; }
const back = (px: number, py: number, z: number) => { const k = (PIC.s * PIC.far) / (PIC.far - z); return { x: (px - PIC.x) / k, y: EYE - (py - PIC.sky) / k }; };

// ------------------------------------------------------------------ the tree
/** How deep the trunk and the branch stand. Whoever is exactly here is up on the branch. */
export const TREE_Z = -1.3, onBranch = (z: number) => z < TREE_Z + 0.05;
type Line = [number, number][];
const BRANCH: Line = [[600, 664], [640, 645], [680, 625], [770, 580], [820, 557], [900, 546], [965, 549], [1040, 552], [1090, 532], [1150, 498]].map(([x, y]) => { const q = back(x, y, TREE_Z); return [q.x, q.y]; });
const TRUNK: Line = [[668, 1168], [648, 1120], [626, 1045], [609, 950], [604, 850], [601, 760], [599, 700], [600, 664]].map(([x, y]) => { const q = back(x, y, TREE_Z); return [q.x, q.y]; });
export function branchTop(x: number) { const b = BRANCH; if (x <= b[0][0]) return b[0][1]; for (let i = 1; i < b.length; i++) if (x < b[i][0]) return lerp(b[i - 1][1], b[i][1], (x - b[i - 1][0]) / (b[i][0] - b[i - 1][0])); return b[b.length - 1][1]; }
const lengths = (l: Line) => { const o = [0]; for (let i = 1; i < l.length; i++) o.push(o[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return o; }, TL = lengths(TRUNK), TALL = TL[TL.length - 1];
function up(k: number) { const d = clamp(k, 0, 1) * TALL; let i = 1; while (i < TL.length - 1 && TL[i] < d) i++; const f = (d - TL[i - 1]) / (TL[i] - TL[i - 1]); return { x: lerp(TRUNK[i - 1][0], TRUNK[i][0], f), y: lerp(TRUNK[i - 1][1], TRUNK[i][1], f) }; }

export interface Climb { x: number; y: number; z: number; heading: number; wall: number; dist: number; part: 'run' | 'up' | 'top' | 'along' }
const parts = (from: Spot, to: Spot) => { const run = Math.hypot(from.x - TRUNK[0][0], from.z - TREE_Z); return [run / 2.7 + 0.12, TALL / 1.75, 0.6, Math.abs(to.x - BRANCH[0][0]) / 1.35 + 0.1]; };
export const climbTime = (from: Spot, to: Spot) => parts(from, to).reduce((a, b) => a + b, 0);
/** Chikku runs to the foot of the tree, up the side of the trunk with its feet on the bark, pulls itself up where the branch begins, looks round and walks out along it. */
export function climbAt(from: Spot, to: Spot, u: number, dur: number): Climb {
  const p = parts(from, to), all = p.reduce((a, b) => a + b, 0); let q = clamp(u / dur, 0, 1) * all; const foot = TRUNK[0], run = Math.hypot(from.x - foot[0], from.z - TREE_Z), left = -Math.PI / 2;
  if (q < p[0]) { const e = Math.min(0.24, p[0] / 3), k = q < e ? (q * q) / (2 * e * (p[0] - e / 2)) : (q - e / 2) / (p[0] - e / 2), h = Math.atan2(foot[0] - from.x, TREE_Z - from.z); return { x: lerp(from.x, foot[0], k), y: Math.max(0, foot[1]) * smooth((k - 0.8) / 0.2), z: lerp(from.z, TREE_Z, k), heading: Math.sin(h) < 0 ? h : lerp(h, left, smooth((k - 0.7) / 0.3)), wall: -Math.PI / 2 * smooth((k - 0.84) / 0.16) * 0.45, dist: run * k, part: 'run' }; }
  q -= p[0];
  if (q < p[1]) { const k = q / p[1], s = up(k); return { ...s, z: TREE_Z, heading: left, wall: (-Math.PI / 2) * lerp(0.45, 1, smooth(k / 0.1)) * (1 - 0.35 * smooth((k - 0.9) / 0.1)), dist: run + TALL * k, part: 'up' }; }
  q -= p[1];
  if (q < p[2]) { const k = q / p[2], x = lerp(BRANCH[0][0], BRANCH[0][0] + 0.12, smooth(k)); return { x, y: branchTop(x), z: TREE_Z, heading: lerp(left, -left, smooth((k - 0.35) / 0.6)), wall: (-Math.PI / 2) * 0.65 * (1 - smooth(k / 0.4)), dist: run + TALL, part: 'top' }; }
  q -= p[2]; const x0 = BRANCH[0][0] + 0.12, k = smooth(q / p[3]) * 0.4 + clamp(q / p[3], 0, 1) * 0.6, x = lerp(x0, to.x, k);
  return { x, y: branchTop(x), z: TREE_Z, heading: to.x > x0 ? -left : left, wall: 0, dist: run + TALL + Math.abs(x - x0), part: 'along' };
}

// ------------------------------------------------------------------ the mango
/** One dot of the drawing of the mango (three times the picture) in cat-lengths, a little smaller than in the picture so that four small friends can stand round it. */
export const MANGO_DOT = 0.85 / 3 / PIC.s, STALK = back(1058, 566, 0), HANG = [62, -425].map(v => v * MANGO_DOT);
export const LANDS: Spot = { x: (1058 - PIC.x) / 160 / (10 / 9.1), z: 0.9 };
export const PUSH = 1.45, CUT = 0.55; // seconds after the push, or after "let us share", begins
const FALL = 1.15, LIE = 1.18, LOW = 0.36; // how long it falls, how far over it lies, how high its middle is then
export interface Mango { is: 'hangs' | 'falls' | 'lies' | 'cut' | 'gone'; x: number; y: number; z: number; turn: number; squash: number; since: number }
/** What the mango does, worked out from what the friends do: it hangs until Chikku pushes it off, and is whole until someone shares it. */
export function mangoAt(scene: Scene, t: number): Mango {
  const first = (a: ActionKey) => Math.min(Infinity, ...scene.actors.flatMap(o => o.clips.filter(c => c.action === a).map(c => c.start))), pushed = first('nudge'), cut = first('share') + CUT, start = scene.mango ?? 'tree';
  const lies = (since: number): Mango => ({ is: 'lies', x: LANDS.x, y: LOW, z: LANDS.z, turn: LIE, squash: 0, since });
  if (start === 'none') return { ...lies(t), is: 'gone' };
  if (start === 'cut' || t >= cut) return { ...lies(start === 'cut' ? t + 9 : t - cut), is: 'cut' };
  if (start === 'grass') return lies(t + 9);
  const u = t - pushed - PUSH, w = t - pushed - 0.45, shake = w > 0 && u < 0 ? Math.sin(w * 13) * 0.16 * smooth(w / 0.25) : 0, a = 0.035 * Math.sin(t * 1.7) + shake, hung = { x: STALK.x + HANG[0] * Math.cos(a) - HANG[1] * Math.sin(a), y: STALK.y + HANG[0] * Math.sin(a) + HANG[1] * Math.cos(a) };
  if (u < 0) return { is: 'hangs', ...hung, z: 0, turn: a, squash: 0, since: t };
  if (u < FALL) { const k = u / FALL, d = k * k; return { is: 'falls', x: lerp(hung.x, LANDS.x, k), y: lerp(hung.y, LOW + 0.1, d), z: LANDS.z * k, turn: 0.75 * smooth(k), squash: 0, since: u }; }
  const v = u - FALL, hop = v < 0.5 ? 0.34 * 4 * (v / 0.5) * (1 - v / 0.5) : v < 0.75 ? 0.08 * 4 * ((v - 0.5) / 0.25) * (1 - (v - 0.5) / 0.25) : 0, tip = lerp(0.75, LIE, smooth(v / 0.6)) + 0.1 * Math.sin(v * 9) * Math.exp(-v * 3.2) * smooth(v / 0.2);
  return { is: 'lies', x: LANDS.x, y: LOW + 0.1 * (1 - smooth(v / 0.6)) + hop, z: LANDS.z, turn: tip, squash: 0.16 * Math.exp(-v * 9) * Math.cos(v * 26) + 0.07 * Math.exp(-Math.abs(v - 0.5) * 22), since: v };
}
