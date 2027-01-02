// Where everyone is at a moment: who walks where and when, and how they stay out of
// each other's way. Two characters never share a place: whoever stands too close moves
// aside, and whoever walks goes around friends and solid things. The project itself is
// not changed, only where things are drawn.
import { ACTIONS, SETS } from '../../shared/catalog.mjs';
import { airOf, leaps, skidOf, type Plan as Build, type Posture } from './actions';
import { DESIGNS } from './cast';
import { dashAt } from './chikku';
import { FLY } from './crow';
import { carries } from './float';
import { trailing } from './flatchikku';
import { MUMS } from './flatpen';
import { BRANCH, groundHeight } from './sets/ground';
import { climbAt, LANDS, onBranch } from './orchard';
import { LOOKS, lifeSpot } from './life';
import { BANK, boatAt, DECK_END, deckZ } from './river';
import { ballAt, bubbleAt } from './toys';
import { clamp, lerp, smooth, yard, type ActionClip, type Actor, type ActionKey, type Scene, type SetKey, type Spot } from './types';

export interface Seg { action: ActionKey; start: number; end: number; from: Spot; to: Spot; posture: Posture; clip?: ActionClip; bend?: Spot[]; run?: number[]; dash?: boolean }
interface Plan { segs: Seg[]; turns: number[] } // turns: the way each part ends up facing
/** The low branch of the small tree (sets/things.ts), where Kakkachan sits: how high he stands there, or 0 beside it. */
export const PERCH = { x: 0.98, y: 1.215, reach: 0.5 };
export function perchAt(scene: Scene, x: number, z: number) { for (const q of scene.things ?? []) if (q.kind === 'lowbranch') { const s = q.size ?? 1; if (Math.abs(x - q.x - (q.flip ? -1 : 1) * PERCH.x * s) < PERCH.reach * s && Math.abs(z - q.z) < 0.45) return PERCH.y * s; } return 0; }
/** Up, through the air in a soft bow, and down on both feet; from the branch to the grass he only glides down. */
function flightAt(g: Seg, scene: Scene, t: number) {
  const d = g.end - g.start, v = clamp((t - g.start - FLY.up) / Math.max(0.2, d - FLY.up - FLY.down), 0, 1), h = (q: Spot) => Math.max(groundHeight(scene.set, q.x, q.z), perchAt(scene, q.x, q.z)), y0 = h(g.from), y1 = h(g.to), len = dist(g.from, g.to);
  return lerp(y0, y1, smooth(v)) + 4 * v * (1 - v) * (0.22 + 0.13 * Math.min(len, 5)) * (y0 > y1 + 0.3 ? 0.55 : 1) * (scene.actors.flatMap(a => a.clips).find(c => c.action === 'fly' && Math.abs(c.start - g.start) < 0.01)?.high ?? 1);
}
export const travels = (a: ActionKey) => Boolean((ACTIONS as any)[a].travels);
export const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** The story of one actor as an unbroken line of parts, resting in between. */
function timeline(a: Actor): Seg[] {
  const out: Seg[] = []; let at = { x: a.at.x, z: a.at.z }, posture: Posture = a.sits ? 'sit' : 'stand', time = 0;
  const rest = (until: number) => { if (until > time + 1e-4 || !out.length) out.push({ action: 'idle', start: time, end: until, from: at, to: at, posture }); time = Math.max(time, until); };
  for (const c of [...a.clips].sort((p, q) => p.start - q.start)) {
    if (c.start > time + 1e-4) rest(c.start);
    if (['sit', 'bat', 'wash', 'roll', 'shy', 'count', 'hide', 'rustle', 'ride', 'listen'].includes(c.action) && !(c.action === 'shy' && MUMS.has(a.char))) posture = 'sit'; else if (c.action === 'sleep') posture = 'lie'; else if (['walk', 'run', 'trot', 'jump', 'fly', 'pounce', 'sniff', 'stand', 'dance', 'cheer', 'eat', 'play', 'stretch', 'bounce', 'slide', 'chase', 'yarn', 'peek', 'tug', 'whisper', 'spin', 'hop', 'peck', 'scratch', 'flap', 'shake', 'tumble', 'nibble', 'bury', 'flick', 'belly', 'pep', 'shy', 'point', 'climb', 'nudge', 'tiptoe', 'tap', 'bow', 'longleaf', 'guide', 'flower', 'clear', 'shrug', 'aside', 'press', 'showpaw', 'shove', 'letgo', 'inpot', 'popout'].includes(c.action)) posture = 'stand';
    const to = travels(c.action) && c.to ? { x: c.to.x, z: c.to.z } : at;
    out.push({ action: c.action, start: Math.max(time, c.start), end: c.start + c.duration, from: at, to, posture, clip: c, dash: a.char === 'chikku' && c.action === 'trot' });
    at = to; time = Math.max(time, c.start + c.duration);
  }
  rest(Infinity); return out;
}
const plans = new WeakMap<Scene, Map<Actor, Plan>>();
export function planOf(a: Actor, scene: Scene): Plan {
  let all = plans.get(scene);
  if (!all) {
    let tidy = Infinity; // usually the first try is clean. If not, other ways of passing are tried and the tidiest is kept
    for (let style = 0; style < 4 && tidy > 0.06; style++) {
      const now = new Map<Actor, Plan>(scene.actors.map(o => [o, { segs: timeline(o), turns: [] }])); plans.set(scene, now); for (const [o, q] of now) q.turns = headings(o, scene, q.segs);
      const mess = scene.placed ? 0 : keepApart(scene, now, style); if (mess < tidy - 0.01) { tidy = mess; all = now; }
    }
    plans.set(scene, all!);
  }
  let p = all!.get(a); if (!p) { all!.set(a, (p = { segs: timeline(a), turns: [] })); p.turns = headings(a, scene, p.segs); }
  return p;
}
export const segAt = (s: Seg[], t: number) => { let i = 0; while (i < s.length - 1 && t >= s[i + 1].start) i++; return i; };
/** Run and skid: quickly up to speed, then the paws lock and she slides on, slower and slower. */
function skidAt(u: number, dur: number) {
  const { lock: B, still: C } = skidOf(dur), A = Math.min(0.1, 0.25 / dur), all = B - A / 2 + (C - B) / 3, far = (x: number) => (x < A ? (x * x) / (2 * A) : x < B ? x - A / 2 : B - A / 2 + ((C - B) / 3) * (1 - (1 - Math.min(1, (x - B) / (C - B))) ** 3));
  return clamp(far(u) / all, 0, 1);
}
export function progress(g: Seg, t: number) {
  if (!isFinite(g.end) || (g.from === g.to && !leaps(g.action))) return 0; // a jump on the spot still goes up
  const d = g.end - g.start, u = clamp(t - g.start, 0, d);
  if (g.action === 'fly') return smooth(clamp((u - FLY.up) / Math.max(0.2, d - FLY.up - FLY.down), 0, 1)) * 0.5 + 0.5 * clamp((u - FLY.up) / Math.max(0.2, d - FLY.up - FLY.down), 0, 1);
  if (leaps(g.action)) return airOf(g.action, u, d);
  if (g.action === 'slide' || g.action === 'belly') return skidAt(u / d, d);
  if (g.dash) return dashAt(u, d).k;
  const e = Math.min(0.28, d / 3), v = 1 / (d - e); // speeds up and slows down over e seconds
  return u < e ? (v * u * u) / (2 * e) : u > d - e ? 1 - (v * (d - u) * (d - u)) / (2 * e) : v * (u - e / 2);
}

// ------------------------------------------------------------- the line someone walks
const hump = (u: number) => { u = Math.abs(u); return u < 1 ? (4 - 6 * u * u + 3 * u * u * u) / 6 : u < 2 ? (2 - u) ** 3 / 6 : 0; };
/** How much bend number i counts at k. A bent line still starts and ends at its own spots. */
const pull = (i: number, n: number, k: number) => { const u = k * (n + 1), q = i + 1; return hump(u - q) - hump(u + q) - hump(u - (2 * (n + 1) - q)); };
function along(g: Seg, k: number): Spot {
  let x = lerp(g.from.x, g.to.x, k), z = lerp(g.from.z, g.to.z, k);
  if (g.bend) for (let i = 0; i < g.bend.length; i++) { const w = pull(i, g.bend.length, k); x += w * g.bend[i].x; z += w * g.bend[i].z; }
  return { x, z };
}
/** The way the body points while walking. */
function course(g: Seg, k: number) { const a = g.bend ? along(g, Math.max(0, k - 0.03)) : g.from, b = g.bend ? along(g, Math.min(1, k + 0.03)) : g.to; return Math.atan2(b.x - a.x, b.z - a.z); }
/** Distance walked, so that feet stay planted on a bent line too. */
export function walked(g: Seg, k: number) {
  if (!g.bend) return dist(g.from, g.to) * k;
  const N = 40; if (!g.run) { g.run = [0]; let p = along(g, 0); for (let i = 1; i <= N; i++) { const q = along(g, i / N); g.run.push(g.run[i - 1] + dist(p, q)); p = q; } }
  const f = clamp(k, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(g.run[i], g.run[i + 1], f - i);
}
const moves = (g: Seg) => g.from !== g.to && dist(g.from, g.to) > 0.02;
/** Where an actor is standing at a time, ignoring height. */
export function spotAt(a: Actor, scene: Scene, t: number): Spot { const s = planOf(a, scene).segs, g = s[segAt(s, t)]; return along(g, progress(g, t)); }
/** The same, but exactly as written in the project. For working out new edits. */
export function writtenSpot(a: Actor, t: number): Spot { const s = timeline(a), g = s[segAt(s, t)]; return along(g, progress(g, t)); }

// ------------------------------------------------------------------ which way they face
function facing(f: string | undefined, from: Spot, scene: Scene, self: Actor, t: number, keep: number): number {
  if (f === 'mango') { const x = LANDS.x - from.x; return Math.abs(x) < 0.3 ? keep : Math.sign(x) * 0.95; }
  if (f === 'sky') return keep; if (f === 'shadow') return Math.abs(keep) > 2 ? 0 : clamp(keep, -0.95, 0.95); // half towards us, for that is where it lies
  if (f === 'ball' || f === 'bubble') { const q = f === 'ball' ? ballAt(scene, t + 0.2) : bubbleAt(scene, t + 0.2), x = q ? q.x - from.x : 0; return Math.abs(x) < 0.25 ? keep : Math.sign(x) * 0.95; }
  if (f === 'boat') { const x = (boatAt(scene, t + 0.2)?.x ?? from.x) - from.x; return Math.abs(x) < 0.25 ? keep : Math.sign(x) * 0.95; }
  if (f && LOOKS.includes(f)) { const x = (lifeSpot(scene, f, t + 0.2)?.x ?? from.x) - from.x; return Math.abs(x) < 0.25 ? keep : Math.sign(x) * 0.95; }
  switch (f) {
    case undefined: case '': return keep;
    case 'camera': return 0; case 'left': return -Math.PI / 2; case 'right': return Math.PI / 2; case 'away': return Math.PI;
  }
  const o = scene.actors.find(a => a.id === f);
  if (!o || o === self) return keep;
  const p = spotAt(o, scene, t); return dist(p, from) < 0.05 ? keep : clamp(Math.atan2(p.x - from.x, p.z - from.z), -1.1, 1.1); // like stage actors, never turn the face away from the audience
}
export const turn = (a: number, b: number, k: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
export const PERFORM = new Set<ActionKey>(['sing', 'dance', 'wave', 'cheer', 'laugh', 'cry', 'spin']);
const startFace = (a: Actor, scene: Scene, s: Seg[]) => facing(a.face, s[0].from, scene, a, 0, 0.5);
/** Drawn from every side, like clay figures, and not turned over like paper ones. */
const ALLROUND = new Set<string>(['kunju', 'chikku', 'kakkachan']);
const BOWL = { x: 0, z: 0.05 };
/** Over the bridge a friend is seen from the side: the bridge leads away from us, and nobody should cross it with their back to the audience. */
const wayOf = (g: Seg, k: number, scene: Scene) => (g.action === 'fly' && Math.abs(g.to.x - g.from.x) > 0.3 ? Math.sign(g.to.x - g.from.x) * Math.min(1, Math.abs(course(g, k))) /* half towards us, so that both wings are seen */ : scene.set === 'river' && Math.min(g.from.x, g.to.x) < DECK_END.x - 0.2 && Math.abs(g.to.x - g.from.x) > 0.3 ? Math.sign(g.to.x - g.from.x) * 1.45 : course(g, k));
function headings(a: Actor, scene: Scene, s: Seg[]) {
  let prev = startFace(a, scene, s);
  return s.map(g => {
    if (g.action === 'climb') prev = 0.9; else if (moves(g)) { if (!(g.action === 'jump' && g.clip?.back)) prev = wayOf(g, 1, scene); } // a jump back: keeps looking where it looked
    else if (g.clip) {
      const f = g.clip.face;
      if (f) prev = facing(f, g.from, scene, a, g.start, prev);
      else if (g.action === 'eat' && scene.set === 'room') prev = Math.atan2(BOWL.x - g.from.x, BOWL.z - g.from.z); // towards the milk bowl
      else if (PERFORM.has(g.action) && Math.abs(turn(0, prev, 1)) > 0.75) prev = Math.sign(Math.sin(prev) || 1) * 0.55; // performers turn towards the audience
    }
    if (ALLROUND.has(a.char) && !moves(g) && !g.clip?.face && g.end - g.start > 0.6 && Math.cos(prev) < 0.5) prev = Math.sign(Math.sin(prev) || 1) * 0.9; // drawn all round, so when it stops it turns half towards the audience
    return prev;
  });
}
function headingAt(a: Actor, scene: Scene, p: Plan, i: number, k: number, t: number) {
  const g = p.segs[i], before = i ? p.turns[i - 1] : startFace(a, scene, p.segs);
  const after = moves(g) && g.bend ? wayOf(g, k, scene) : p.turns[i]; if (ALLROUND.has(a.char)) { const near = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)), was = near(before), p0 = a.char === 'kunju' && i && !moves(g) && p.segs[i - 1].action === 'jump' && Math.cos(was) < 0 ? was - 0.65 * Math.sin(was) : was /* a jump away from us is drawn from the side, so it turns on from there and never shows the back of its head */, p1 = near(after); if (Math.abs(p1 - p0) < 4.4) return p0 + (p1 - p0) * smooth((t - g.start) / 0.34); } // drawn all round: it turns past the audience, not with its back to them
  return turn(before, after, smooth((t - g.start) / (g.action === 'run' || g.action === 'trot' || g.action === 'slide' || g.action === 'belly' || g.action === 'chase' ? 0.2 : 0.34)));
}

/** Position, height and direction of an actor, before any pose is worked out. */
export function bodyAt(a: Actor, scene: Scene, t: number) {
  const plan = planOf(a, scene), s = plan.segs, i = segAt(s, t), g = s[i], set = scene.set;
  const k = progress(g, t), { x, z } = along(g, k), heading = headingAt(a, scene, plan, i, k, t);
  if (g.action === 'climb' && set === 'mango' && g.from !== g.to && isFinite(g.end)) { const c = climbAt(g.from, g.to, t - g.start, g.end - g.start); return { s, i, g, k, x: c.x, y: c.y, z: c.z, heading: c.heading, climb: c }; }
  if (g.action === 'fly') { const f = flightAt(g, scene, t); return { s, i, g, k, x, y: f, z, heading, climb: undefined }; }
  let y: number;
  if (set === 'mango' && g.from !== g.to && onBranch(g.from.z) && !onBranch(g.to.z)) { const q = clamp((t - g.start) / 0.6, 0, 1); return { s, i, g, k, x, y: groundHeight(set, g.from.x, g.from.z) * (1 - q * q), z, heading, climb: undefined }; } // hops down from the branch and is off
  if (leaps(g.action)) {
    const y0 = Math.max(groundHeight(set, g.from.x, g.from.z), carries(scene, a.char, g.from.x, g.from.z, t)), y1 = Math.max(groundHeight(set, g.to.x, g.to.z), carries(scene, a.char, g.to.x, g.to.z, t)), len = dist(g.from, g.to);
    y = lerp(y0, y1, k) + 4 * k * (1 - k) * ((g.action === 'pounce' ? 0.26 : 0.42) + len * 0.1 + Math.abs(y1 - y0) * 0.35);
  } else if (g.from !== g.to) { // average the ground under the body so steps are climbed smoothly
    y = 0; const dx = Math.sin(heading) * 0.28, dz = Math.cos(heading) * 0.28;
    for (let n = -2; n <= 2; n++) y += groundHeight(set, x + (dx * n) / 2, z + (dz * n) / 2) / 5;
    y = lerp(y, groundHeight(set, x, z), Math.max(smooth(1 - k * 12), smooth((k - 0.92) / 0.08)));
  } else y = Math.max(groundHeight(set, x, z), a.char === 'kakkachan' ? perchAt(scene, x, z) : 0, carries(scene, a.char, x, z, t));
  return { s, i, g, k, x, y, z, heading, climb: undefined };
}

// ------------------------------------------------------------------------ keeping apart
/** A body seen from above, as circles along its length: how far forward, how wide, and whether it is off the floor. */
type Round = [number, number, boolean?];
const QUAD: Round[] = [[-0.74, 0.12, true], [-0.44, 0.33], [-0.08, 0.35], [0.38, 0.48, true]], BIPED: Round[] = [[-0.55, 0.24, true], [-0.28, 0.22, true], [0, 0.34]];
const SHAPES: Record<Build, Record<string, Round[]>> = {
  flat: { stand: [[0, 0.8]], sit: [[0, 0.74]], lie: [[0, 0.72]], cheer: [[0, 0.62]], bat: [[0, 0.62], [0.72, 0.24]], eat: [[0, 0.62, true], [0, 0.28]], roll: [[0, 0.78]], play: [[0, 0.97]], sniff: [[0, 0.8], [0.7, 0.44]], yarn: [[0, 0.8], [0.85, 0.42]], tug: [[0, 0.8], [0.6, 0.34]], stretch: [[0, 0.95]], peek: [[0, 0.98]], spin: [[0, 0.9]] }, // a drawing always turns to the camera, so it needs room all round
  upright: { stand: [[0, 0.74]], sit: [[0, 0.7]], bat: [[0, 0.62], [0.72, 0.24]], lie: [[0, 0.72]], cheer: [[0, 0.62]], eat: [[0, 0.62]], play: [[0, 0.97]], sniff: [[0, 0.74], [0.7, 0.44]] },
  quad: { stand: QUAD, sit: [[-0.35, 0.35], [0.08, 0.48]], lie: [[-0.85, 0.12], [-0.38, 0.38], [0.1, 0.44], [0.5, 0.47]], cheer: [[-0.4, 0.33], [0.02, 0.48, true], [0.3, 0.3, true]], eat: [[-0.74, 0.12, true], [-0.44, 0.33], [0, 0.4], [0.4, 0.4, true], [0.72, 0.49, true]] },
  biped: { stand: BIPED, sit: BIPED, lie: [[-0.2, 0.26], [0.2, 0.33], [0.5, 0.34]], cheer: BIPED, eat: BIPED },
};
/** Kunju is drawn round, with short legs; open wings and what it plays with need more room. */
const CHICK: Record<string, Round[]> = { stand: [[0, 0.62]], sit: [[0, 0.62]], lie: [[0, 0.7]], cheer: [[0, 0.95]], flap: [[0, 0.98]], dance: [[0, 0.98]], sing: [[0, 0.98]], wave: [[0, 0.95]], surprise: [[0, 0.9]], talk: [[0, 0.95]], run: [[0, 0.75]], bounce: [[0, 0.85]], jump: [[0, 0.9]], pounce: [[0, 0.9]], slide: [[0, 0.95]], chase: [[0, 0.8], [0.8, 0.35]], peck: [[0, 0.85]], eat: [[0, 0.85]], sniff: [[0, 0.8]], stretch: [[0, 0.95]], scratch: [[0, 0.75]], shake: [[0, 0.75]], spin: [[0, 0.95]], roll: [[0, 0.95]], tumble: [[0, 1.05]], play: [[0, 0.98]], hug: [[0, 0.9]], bat: [[0, 0.95], [0.6, 0.3]], yarn: [[0, 0.85], [0.85, 0.42]], tug: [[0, 0.85], [0.75, 0.3]], peek: [[0, 1.35]] };
/** Chikku without the tail, and then how far to its side the middle of the tail is and how wide it is. The tail goes away from the side it faces, and to the right when it looks at us. */
const SQUIRREL: Record<string, Round[]> = { stand: [[0.03, 0.46]], sit: [[0.03, 0.5]], lie: [[0, 0.92]], run: [[0.3, 0.55]], trot: [[0.3, 0.52]], hop: [[0.3, 0.52]], pounce: [[0.35, 0.6]], slide: [[0.12, 0.55]], belly: [[0.35, 0.65]], sniff: [[0.35, 0.55]], stretch: [[0.2, 0.62]], chase: [[0.1, 0.55], [0.85, 0.35]], bounce: [[0, 0.56]], jump: [[0, 0.58]], cheer: [[0, 0.56]], wave: [[0, 0.56]], sing: [[0, 0.56]], talk: [[0, 0.56]], dance: [[0, 0.58]], surprise: [[0, 0.58]], hug: [[0.05, 0.55]], play: [[0.1, 0.72]], bat: [[0, 0.55], [0.6, 0.3]], yarn: [[0.05, 0.55], [0.85, 0.35]], tug: [[0, 0.55], [0.75, 0.3]], bury: [[0.15, 0.62]], roll: [[0, 0.85]], tumble: [[0, 0.95]], spin: [[0, 1.1]], peek: [[0, 1.3]] };
const TAIL: Record<string, [number, number] | null> = { lie: null, spin: null, peek: null, run: [0.85, 0.4], pounce: [0.8, 0.4], belly: [0.85, 0.42], stand: [0.64, 0.38], roll: [0.7, 0.4], sit: [0.62, 0.4] };
/** The mothers: longer than the little ones, also for their size, and tall when they stand up. */
const MUM: Record<string, Round[]> = { stand: [[0, 0.82]], sit: [[0, 0.76]], lie: [[0, 0.86]], run: [[0, 0.98]], chase: [[0, 0.98], [0.8, 0.35]], trot: [[0, 0.88]], walk: [[0, 0.88]], slide: [[0, 0.98]], bounce: [[0, 0.95]], jump: [[0, 0.97]], pounce: [[0, 0.98]], stretch: [[0, 1]], roll: [[0, 1.02]], tumble: [[0, 1.1], [-1, 0.42]], laugh: [[0, 0.88]], wave: [[0, 0.82]], cheer: [[0, 0.78]], surprise: [[0, 0.95]], talk: [[0, 0.94]], pep: [[0, 0.94]], whisper: [[0, 0.86]], shy: [[0, 0.86]], sniff: [[0, 0.84], [0.65, 0.5]], eat: [[0, 0.84], [0.6, 0.45]], bat: [[0, 0.76], [0.8, 0.3]], yarn: [[0, 0.84], [0.85, 0.42]], tug: [[0, 0.84], [0.7, 0.34]], peek: [[0, 1.1]], spin: [[0, 1]], play: [[0, 0.98]], dance: [[0, 0.88]] };
const ONE_SIDE = new Set(['bat', 'yarn', 'tug', 'stretch', 'bury', 'roll', 'tumble']); // here it is turned to the side it plays on
const drawn = (a: Actor) => DESIGNS[a.char].plan === 'flat' || DESIGNS[a.char].plan === 'upright';
const GAP = 0.07; // air between two friends
/** The first and last steps of a walk count as standing at its ends. */
const few = (g: Seg) => Math.min(0.12, 0.25 / Math.max(dist(g.from, g.to), 0.1));
/** Solid things in each set. Low ones only stop feet. */
const SOLID: Record<SetKey, { x: number; z: number; r: number; low?: boolean }[]> = {
  meadow: [{ x: -3.75, z: -2.75, r: 0.8 }, { x: 3.7, z: -1.5, r: 0.1 }], treehouse: [{ x: -0.7, z: -3.75, r: 2.6 }], room: [{ ...BOWL, r: 0.48, low: true }, { x: -2.55, z: -1.6, r: 0.42 }], garden: [{ x: -3.75, z: -2.6, r: 0.45 }, { x: 3.7, z: -2.7, r: 0.95 }], mango: [{ x: -2.5, z: -1.75, r: 0.6 }, { ...LANDS, r: 0.42, low: true }], river: [], path: [], shore: [], underwater: [], rocks: [], oldtree: [{ x: 4.8, z: -0.35, r: 1.15 }], // and nobody stands where the mango comes down
};
const WALLS: Partial<Record<SetKey, [number, number, number][]>> = { room: [[1, 0, -3.3], [-1, 0, -3.3], [0, 1, -2.4]] }; // nx, nz, least distance along it

interface Disc { x: number; z: number; r: number; up?: boolean }
/** How far a must go along (ux, uz) until it is clear of b. 0: they do not touch. */
function need(a: Disc[], b: Disc[], ux: number, uz: number, gap: number, touch = true) {
  let m = 0, hit = false;
  for (const p of a) for (const q of b) {
    const x = p.x - q.x, z = p.z - q.z, R = p.r + q.r + gap, d2 = x * x + z * z; if (d2 < R * R) hit = true;
    const s = x * ux + z * uz, side = d2 - s * s; if (side < R * R) m = Math.max(m, Math.sqrt(R * R - side) - s);
  }
  return hit || !touch ? m : 0;
}
interface Now { i: number; g: Seg; k: number; stop?: Spot; air: boolean } // at a stop, on the way, or up in a jump
/** Height of a branch or a step under this spot. */
const rise = (set: SetKey, q: Spot) => (set === 'room' || yard(set) || (set === 'meadow' ? dist(q, BRANCH) > BRANCH.r : q.z > 0.6 || Math.abs(q.x) > 2) ? 0 : groundHeight(set, q.x, q.z));

/** Works out everybody's places. Returns how much is still wrong. */
function keepApart(scene: Scene, all: Map<Actor, Plan>, style: number): number {
  const cast = [...all.keys()], set = scene.set, bounds = (SETS as any)[set].bounds, N = Math.ceil(scene.duration / Math.max(0.125, scene.duration / 480));
  const written = new Map<Spot, number>(), ground = new Map<Spot, boolean>(), idle = new Map<Actor, boolean>(cast.map(a => [a, !a.clips.length])), eats = new Map<Spot, boolean>();
  for (const p of all.values()) for (const g of p.segs) for (const q of [g.from, g.to]) { written.set(q, q.x); ground.set(q, rise(set, q) < 0.3); if (g.action === 'eat' && set === 'room' && dist(q, BOWL) < 1.6) eats.set(q, true); }
  const times = Array.from({ length: N + 1 }, (_, n) => (n / N) * scene.duration), table: Now[][] = cast.map(a => { const s = all.get(a)!.segs; return times.map(t => {
    const i = segAt(s, t), g = s[i], k = progress(g, t), go = moves(g), e = few(g); return { i, g, k, stop: !go ? g.from : k <= e ? g.from : k >= 1 - e ? g.to : undefined, air: (leaps(g.action) || g.action === 'climb') && go && k > 0 && k < 1 }; }); });
  const seen: { v: number; d: Disc[] }[][] = cast.map(() => []), edits = cast.map(() => 0); // outlines are only worked out again after a change
  const discs = (n: number, j: number) => { let c = seen[n][j]; if (!c || c.v !== edits[n]) c = seen[n][j] = { v: edits[n], d: outline(n, j) }; return c.d; };
  const outline = (n: number, j: number): Disc[] => {
    const a = cast[n], q = table[n][j], p = along(q.g, q.k), h = headingAt(a, scene, all.get(a)!, q.i, q.k, times[j]), d = DESIGNS[a.char], sx = Math.sin(h), sz = Math.cos(h);
    const own = d.key === 'kunju' || d.key === 'kakkachan' ? CHICK : d.key === 'chikku' ? SQUIRREL : MUMS.has(d.key) ? MUM : SHAPES[d.plan], shape = own[q.g.action] ?? own[q.g.posture], out: Disc[] = shape.map(([f, r, up]) => ({ x: p.x + sx * f * d.scale, z: p.z + sz * f * d.scale, r: r * d.scale, up }));
    if (d.key === 'chikku') { const w = q.g.action in SQUIRREL ? q.g.action : q.g.posture, t = w in TAIL ? TAIL[w] : TAIL.stand; if (t) out.push({ x: p.x + (ONE_SIDE.has(q.g.action) ? (sx < -0.02 ? 1 : -1) : trailing(h)) * Math.max(0.88, Math.abs(sx)) * t[0] * d.scale, z: p.z - 0.1 * d.scale, r: t[1] * d.scale, up: true }); }
    return out;
  };
  const fit = (q: Spot) => { q.x = clamp(q.x, bounds.x[0], bounds.x[1]); q.z = clamp(q.z, set === 'mango' && !onBranch(q.z) ? -0.95 : bounds.z[0], bounds.z[1]); if (set === 'river') { if (q.x < DECK_END.x) q.z = deckZ(q.x); else q.z = Math.min(q.z, BANK); } }; // on the bridge or on the grass, never in the water
  /** Moves a stop or bends a walk, so that the actor is (x, z) further along at that moment. */
  const shift = (n: number, q: Now, x: number, z: number) => {
    edits[n]++; if (q.stop) { q.stop.x += x; q.stop.z += z; fit(q.stop); return; }
    const b = (q.g.bend ??= Array.from({ length: clamp(Math.round(dist(q.g.from, q.g.to) / 0.6), 3, 12) }, () => ({ x: 0, z: 0 }))), w = b.map((_, i) => pull(i, b.length, q.k)), sum = w.reduce((s, v) => s + v * v, 0) || 1;
    b.forEach((c, i) => { c.x += (x * w[i]) / sum; c.z += (z * w[i]) / sum; const l = Math.hypot(c.x, c.z); if (l > 2.6) { c.x *= 2.6 / l; c.z *= 2.6 / l; } });
  };
  const pace = (q: Now): Spot => (q.stop ? { x: 0, z: 0 } : { x: (q.g.to.x - q.g.from.x) / (q.g.end - q.g.start), z: (q.g.to.z - q.g.from.z) / (q.g.end - q.g.start) });
  const cameFrom = (n: number, q: Spot) => { const g = all.get(cast[n])!.segs.find(s => s.to === q && moves(s)); return g ? Math.sign(Math.round((g.from.x - q.x) * 2)) : 0; };
  const same = (p: Now, q: Now) => (p.stop ? p.stop === q.stop : !q.stop && p.g === q.g);
  const gapOf = (p: Now, q: Now) => (p.g.action === 'hug' || q.g.action === 'hug' ? 0.01 : GAP);

  /** The way two of them part, chosen once for each meeting: the least trouble over the whole time they are close. */
  const ways = new Map<string, [number, number]>(), leans = new Map<Seg, number>(), ids = new Map<object, number>(), id = (q: Now) => { const o = q.stop ?? q.g; if (!ids.has(o)) ids.set(o, ids.size); return ids.get(o); };
  const lean = (g: Seg, x: number, z: number) => Math.sign(z * (g.to.x - g.from.x) - x * (g.to.z - g.from.z)), weave = (g: Seg, x: number, z: number) => (lean(g, x, z) === -(leans.get(g) ?? 0) ? 0.7 : 0);
  /** Drawn friends who stand are seen like paper figures, so it is their places from left to right that count. */
  const paper = (a: number, b: number, p: Now, q: Now) => Boolean(p.stop && q.stop && drawn(cast[a]) && drawn(cast[b])), thin = (d: Disc[]) => d.map(o => ({ ...o, x: (o.x * 10) / (10 - o.z), z: o.z * 0.12 })); // the camera stands 10 away, so what is nearer lies further out
  const way = (a: number, b: number, j: number): [number, number] => {
    const p = table[a][j], q = table[b][j], name = id(p) + '/' + id(q), known = ways.get(name); if (known) return known;
    const bent = [p.g.bend, q.g.bend]; if (style % 2) { if (!p.stop) p.g.bend = undefined; if (!q.stop) q.g.bend = undefined; } // judged from the line so far, or from the straight one
    const when = times.map((_, n) => n).filter(n => same(p, table[a][n]) && same(q, table[b][n])), A = when.map(n => outline(a, n)), B = when.map(n => outline(b, n)); [p.g.bend, q.g.bend] = bent;
    const card = paper(a, b, p, q); if (card) { A.forEach((d, i) => (A[i] = thin(d))); B.forEach((d, i) => (B[i] = thin(d))); }
    const cost = (x: number, z: number) => Math.max(...A.map((d, n) => need(d, B[n], x, z, GAP)));
    let list: [number, number][], price: (x: number, z: number) => number;
    if (p.stop && q.stop) { // both stand: side by side is best, so the audience sees both, each on the side where the project has them, or else the side they came from
      const side = clamp(written.get(p.stop)! - written.get(q.stop)!, -0.6, 0.6) * 1.6 + (cameFrom(a, p.stop) - cameFrom(b, q.stop)) * 0.25; list = card ? [[1, 0], [-1, 0]] : Array.from({ length: 16 }, (_, n) => [Math.cos((n * Math.PI) / 8), Math.sin((n * Math.PI) / 8)]); price = (x, z) => cost(x, z) * (1 + 0.9 * Math.abs(z)) - side * x;
    } else { // someone walks: pass on the easier side, in front of a friend if both are as easy
      const u = pace(p), v = pace(q); let x = u.x - v.x, z = u.z - v.z, l = Math.hypot(x, z); if (l < 0.15) { x = u.x; z = u.z; l = Math.hypot(x, z) || 1; }
      const walker = p.stop ? B : A, off = (uz: number, m: number) => Math.max(...walker.map(d => { const e = d[Math.min(2, d.length - 1)].z + (p.stop ? -uz : uz) * m; return Math.max(0, bounds.z[0] + 0.2 - e, e - bounds.z[1] + 0.2); })); // how far that leads off the stage
      const tiny = (cast[a].char === 'kunju' ? 1 : 0) - (cast[b].char === 'kunju' ? 1 : 0); // the small one passes in front, never hidden behind a bigger friend
      list = [[-z / l, x / l], [z / l, -x / l]];
      price = (ux, uz) => { const m = cost(ux, uz); return m - (tiny ? 2.4 * tiny * uz : (style < 2 ? 0.12 : -0.5) * (p.stop ? -uz : uz)) + 4 * off(uz, m) + (p.stop ? 0 : weave(p.g, ux, uz)) + (q.stop ? 0 : weave(q.g, -ux, -uz)); }; // passing several friends on one side beats weaving between them
    }
    let best = list[0], low = Infinity; for (const [x, z] of list) { const c = price(x, z); if (c < low - 1e-6) { low = c; best = [x, z]; } }
    if (!p.stop) leans.set(p.g, lean(p.g, best[0], best[1])); if (!q.stop) leans.set(q.g, lean(q.g, -best[0], -best[1]));
    ways.set(name, best); return best;
  };
  /** One small step to an own place around the milk: the mouth stays over the bowl, the heads part. */
  const seat = (n: number, q: Now, to: number) => {
    const x = q.stop!.x - BOWL.x, z = q.stop!.z - BOWL.z, r = Math.hypot(x, z) || 1, d = DESIGNS[cast[n].char], best = d.plan === 'quad' ? 1.05 * d.scale + 0.23 : d.plan === 'flat' ? 0.8 : d.plan === 'upright' ? 0.75 : 0.95, out = clamp(best - r, -0.03, 0.03);
    shift(n, q, (x / r) * out - (z / r) * 0.025 * to, (z / r) * out + (x / r) * 0.025 * to);
  };

  const climber = set === 'mango' ? cast.findIndex(a => a.clips.some(c => c.action === 'climb')) : -1; // the others leave the foot of the tree free for whoever climbs
  let left = 0; const FIRST = 24, ROUNDS = 90, SOFT = 65; // first everybody finds a place to stand, then the walks are drawn around them
  for (let round = 0; round < ROUNDS; round++) {
    let worst = 0, later = false;
    for (let j = 0; j < times.length; j++) for (let a = 0; a < cast.length; a++) {
      const p = table[a][j];
      for (let b = a + 1; b < cast.length; b++) {
        const q = table[b][j], P = along(p.g, p.k), Q = along(q.g, q.k), card = paper(a, b, p, q); if (yard(set) && Math.min(P.x * Math.sign(Q.x), Math.abs(Q.x)) > 5.4) continue; /* both wait beside the stage, unseen */ if (p.air || q.air || (card ? Math.abs(P.x - Q.x) : dist(P, Q)) > 2.6 || Math.abs(rise(set, P) - rise(set, Q)) > 0.9) continue; // one is up in the air or on the branch
        const A = card ? thin(discs(a, j)) : discs(a, j), B = card ? thin(discs(b, j)) : discs(b, j), gap = gapOf(p, q); if (!need(A, B, 1, 0, gap)) continue;
        if (round < FIRST && !(p.stop && q.stop)) { later = true; continue; }
        if (p.stop && q.stop && eats.get(p.stop) && eats.get(q.stop)) {
          const w = turn(0, Math.atan2(p.stop.z - BOWL.z, p.stop.x - BOWL.x) - Math.atan2(q.stop.z - BOWL.z, q.stop.x - BOWL.x), 1), to = w < 0 ? -1 : 1; seat(a, p, to); seat(b, q, -to); worst = 1; continue;
        }
        const u = way(a, b, j), m = need(A, B, u[0], u[1], gap); worst = Math.max(worst, m);
        const free = (n: number, s: Now, o: Now) => (!s.stop ? 1 : !o.stop || !ground.get(s.stop) ? 0 : idle.get(cast[n]) ? 3 : 1); // those with nothing to do make room first
        let wa = free(a, p, q), wb = free(b, q, p); if (wa + wb === 0) wa = wb = 1; const s = wa + wb;
        shift(a, p, (u[0] * m * wa) / s, (u[1] * m * wa) / s); shift(b, q, (-u[0] * m * wb) / s, (-u[1] * m * wb) / s);
      }
      if (p.air || (round < FIRST && !p.stop && (later = true)) || rise(set, along(p.g, p.k)) > 0.3) continue;
      const A = discs(a, j);
      for (const o of a !== climber && climber >= 0 ? [...SOLID[set], { x: -1.05, z: -0.2, r: 0.95, low: false }] : SOLID[set]) { // trees, the bowl, the toy can
        const body = o.low ? A.filter(d => !d.up) : A; let x = 0, z = 0, deep = 0;
        for (const d of body) { const l = Math.hypot(d.x - o.x, d.z - o.z) || 1e-6, e = d.r + o.r - l; if (e > deep) { deep = e; x = ((d.x - o.x) / l) * e; z = ((d.z - o.z) / l) * e; } }
        if (deep > 0.03) { worst = Math.max(worst, deep); shift(a, p, x, z); }
      }
      for (const [nx, nz, least] of WALLS[set] ?? []) { let e = 0; for (const d of A) if (!d.up || nz === 0) e = Math.max(e, least + d.r - (d.x * nx + d.z * nz)); if (e > 0.03) { worst = Math.max(worst, e); shift(a, p, nx * e, nz * e); } }
    }
    left = round < FIRST ? 0 : worst;
    if (!worst && round < FIRST) { if (!later) break; round = FIRST - 1; } else if (!worst || (round >= SOFT && worst < 0.012)) break;
    if (round < SOFT) for (const p of all.values()) for (const g of p.segs) if (g.bend) { // a relaxed curve instead of a sharp corner
      const b = g.bend, c = b.map(q => ({ ...q })), o = { x: 0, z: 0 }; b.forEach((q, i) => { const l = c[i - 1] ?? o, r = c[i + 1] ?? o; q.x += 0.3 * ((l.x + r.x) / 2 - c[i].x); q.z += 0.3 * ((l.z + r.z) / 2 - c[i].z); });
    }
    for (const [a, p] of all) p.turns = headings(a, scene, p.segs); edits.forEach((_, n) => { edits[n]++; });
  }
  for (const [a, p] of all) { for (const g of p.segs) { g.run = undefined; if (g.bend?.every(q => Math.hypot(q.x, q.z) < 0.01)) g.bend = undefined; if (g.bend) left += 0.2 * Math.max(0, walked(g, 1) / Math.max(dist(g.from, g.to), 0.8) - 1.7); } p.turns = headings(a, scene, p.segs); }
  return left;
}
