// How Kunju moves. Measured from film of day-old chicks: quick little steps, the head held still in the air while the body walks on under it and
// then pushed forward; to peck, the whole body tips over the feet with the tail up; the head looks round in small jerks of a tenth of a second
// with a rest after each; a chirp lasts about 0.15 seconds; the wings beat four or five times a second.
// What the numbers of a pose mean for Kunju is written at the top of flatchick.ts.
import { jumpAir, pace, pounceAir, skidOf, type Ctx } from './actions';
import { mix, pose, type Pose } from './pose';
import { HOP } from './toys';
import { clamp, lerp, smooth, type ActionKey } from './types';

const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor, PI } = Math;
export const add = (p: Pose, ...o: Partial<Pose>[]): Pose => { const r = { ...p } as Pose; for (const q of o) for (const k in q) r[k] = (r[k] ?? 0) + (q[k] as number); return r; };
export const wings = (open: number, up = 0, ahead = 0, bend = 0): Partial<Pose> => ({ flx: open, frx: open, fly: up, fry: up, flz: ahead, frz: ahead, flp: bend, frp: bend });
export const wingL = (open: number, up = 0, ahead = 0, bend = 0): Partial<Pose> => ({ flx: open, fly: up, flz: ahead, flp: bend }), wingR = (open: number, up = 0, ahead = 0, bend = 0): Partial<Pose> => ({ frx: open, fry: up, frz: ahead, frp: bend });
export const chance = (n: number) => { const x = sin(n * 127.1 + 11.7) * 43758.5; return x - floor(x); };
/** A look that jumps to a new place, rests there, and jumps again: -1 to 1. */
export function jerk(t: number, every: number, salt: number) { const n = floor(t / every), start = chance(n + salt) * every * 0.45, k = smooth((t - n * every - start) / 0.1); return lerp(chance(n - 1 + salt * 3.1), chance(n + salt * 3.1), k) * 2 - 1; }
/** Goes up quickly and down again: 1 between from and to. */
export const hold = (u: number, from: number, to: number, into = 0.12, out = into) => smooth((u - from) / into) * (1 - smooth((u - to) / out));
export const bump = (x: number) => (x > 0 && x < 1 ? sin(PI * x) : 0);

/** One foot: z ahead, y up, p how the toes hang. */
export const step = (f: 'bl' | 'br', s: { z: number; y: number; p: number }): Partial<Pose> => ({ [f + 'z']: s.z, [f + 'y']: s.y, [f + 'p']: s.p * 0.75 });
/** The head stays where it is while the body moves on under it, then is pushed forward. s: steps taken, long: the length of one. */
const held = (s: number, long: number) => { const q = s - floor(s), R = 0.62; return R * long * (q < R ? 0.5 - q / R : -0.5 + smooth((q - R) / (1 - R))); };

function breathe(c: Ctx): Pose { const w = c.t * 2.6 + c.seed; return pose({ hy: 0.004 * sin(w), hp: 0.008 * sin(w - 0.6), smile: 0.3, tailP: 0.04 * sin(w * 0.5) }); }
/** Never a statue: small quick looks, the head tilted to one side, now and then a wing shuffled or a foot moved. */
function alive(c: Ctx, k = 1): Partial<Pose> {
  const t = c.t + c.seed * 3.7, n = floor(t / 3.4), v = t - n * 3.4, what = floor(chance(n + 5.5) * 4), a = bump((v - 1.2) / 0.5), w = sin(v * 40) * a;
  return { headY: 0.3 * k * jerk(t, 1.35, 1), headR: 0.17 * k * jerk(t, 1.9, 2), headP: 0.07 * k * jerk(t, 1.6, 3), np: 0.02 * k * jerk(t, 1.35, 1), flop: 0.12 * k * bump(((t % 1.35) - 0.5) / 0.4), tailF: 0.35 * k * jerk(t, 0.9, 4) * a,
    ...(what === 0 ? { flx: 0.16 * a * k, frx: 0.16 * a * k, fly: -0.6 * a, fry: -0.6 * a, hr: 0.02 * w * k } : what === 1 ? { bly: 0.04 * a * k, blp: 0.4 * a * k, hr: -0.03 * a * k } : what === 2 ? { bry: 0.04 * a * k, brp: 0.4 * a * k, hr: 0.03 * a * k } : { hr: 0.035 * w * k, tailF: 0.8 * w * k }) };
}
const stand = (c: Ctx, k = 1) => add(breathe(c), alive(c, k));
/** On its bottom with the feet stretched out ahead. */
const seated = (c: Ctx, k = 1) => add(breathe(c), alive(c, k), { sit: 1, lie: 1, hp: -0.2, headP: 0.16, hy: -0.16, tailP: 0.25 });
/** Down on the tummy, the chin on the grass. */
const asleep = (c: Ctx) => { const w = sin(c.t * 1.7); return pose({ lie: 1, hp: 1.12 + 0.018 * w, headP: -1.1 - 0.012 * w, headR: 0.1, hy: -0.12, side: 1, headY: 0.1, lid: 1, tailP: -1.35, blz: 0.1, brz: 0.07, bly: 0.09, bry: 0.09, dip: 0.3 + 0.04 * w, smile: 0.1 }); };
const rest = (c: Ctx, k = 1) => (c.posture === 'sit' ? seated(c, k) : c.posture === 'lie' ? asleep(c) : stand(c, k));

function walk(c: Ctx): Pose {
  const cycle = 0.47, st = 0.6, ph = c.dist / cycle, w = TAU * ph, lag = w - 0.9;
  return add(pose({ side: 1, hy: -0.012 + 0.01 * cos(2 * w - 1.2), hr: 0.075 * sin(w - 0.6), hx: 0.02 * sin(w - 0.6), hw: 0.06 * sin(w), hp: 0.05, headP: -0.05, headR: -0.045 * sin(w - 0.6), np: 0.85 * held(ph * 2 + 0.1, cycle / 2), flop: 0.08 + 0.1 * cos(2 * lag), flopS: 0.1 * sin(lag), tailP: 0.06 * cos(2 * lag), tailF: 0.5 * sin(lag), smile: 0.7, mouth: 0.1 }),
    step('bl', pace(ph, st, cycle, 0.075, 0, 0.5)), step('br', pace(ph + 0.5, st, cycle, 0.075, 0, 0.5)));
}
/** Quick small steps, leaning forward, the wings held a little out and back. */
function scurry(c: Ctx): Pose {
  const cycle = 0.56, st = 0.48, ph = c.dist / cycle, w = TAU * ph, flap = sin(2 * w);
  return add(pose({ side: 1, hy: -0.02 + 0.02 * cos(2 * w - 0.9), hr: 0.06 * sin(w - 0.5), hw: 0.05 * sin(w), hp: 0.2, headP: -0.16, np: 0.035 + 0.4 * held(ph * 2 + 0.1, cycle / 2), flop: 0.35 + 0.12 * cos(2 * w - 1), flopS: 0.06 * sin(w), tailP: 0.12 * cos(2 * w - 1), smile: 0.8, mouth: 0.35 }), wings(0.75, -0.25 + 0.16 * flap, -0.75, 0.2 * flap),
    step('bl', pace(ph, st, cycle, 0.1, -0.01, 0.6)), step('br', pace(ph + 0.5, st, cycle, 0.1, -0.01, 0.6)));
}
/** The bounding run of the sheet: long strides with both feet off the grass in between, wings up and beating. */
function run(c: Ctx): Pose {
  const cycle = 1.2, st = 0.3, ph = c.dist / cycle, w = TAU * ph, half = 2 * ph - floor(2 * ph), up = half < 2 * st ? 0 : sin((PI * (half - 2 * st)) / (1 - 2 * st)), press = half < 2 * st ? sin((PI * half) / (2 * st)) : 0, flap = sin(2 * w - 0.4);
  return add(pose({ side: 1, lift: 0.1 * up, hy: 0.005 - 0.04 * press, hp: 0.2 - 0.04 * up, hr: 0.05 * sin(w - 0.4), hw: 0.07 * sin(w), headP: -0.2, headR: -0.03 * sin(w), np: 0.05 + 0.025 * cos(2 * w), flop: 0.55 + 0.25 * cos(2 * w - 1.2), flopS: 0.05 * sin(w), tailP: 0.15 * cos(2 * w - 1), smile: 1, mouth: 0.75 }), wings(1, 0.45 + 0.5 * flap, -0.35, 0.5 * cos(2 * w - 0.4)),
    step('bl', pace(ph, st, cycle, 0.13, 0, 0.35)), step('br', pace(ph + 0.5, st, cycle, 0.13, 0, 0.35)));
}
/** Hops along with both feet together. high: 0 tiny hops, 1 the big playful bounce. */
function hops(c: Ctx, high: number): Pose {
  const cycle = lerp(0.36, 0.86, high), st = lerp(0.46, 0.34, high), ph = c.dist / cycle, q = ph - floor(ph), air = clamp((q - st) / (1 - st), 0, 1), s = bump(air), down = q < st ? sin((PI * q) / st) : 0, k = lerp(0.6, 1, high), f = pace(ph, st, cycle, 0.03, 0, 0.3), up = air > 0 && air < 1 ? cos(PI * air) : 0;
  return add(pose({ side: 1, lift: lerp(0.085, 0.24, high) * s, hy: -0.075 * k * down + 0.02 * s, hp: 0.06 * down + 0.05 - 0.14 * up * k, headP: -0.05 + 0.08 * up, headR: 0.06 * high * sin(ph * PI), flop: 0.6 * k * (0.3 + 0.7 * bump(air * 1.4 - 0.4)) + 0.25 * down * k, tailP: 0.25 * k * (down - s), smile: 1, mouth: lerp(0.15, 0.8, high), lid: high > 0.5 ? hold(air, 0.02, 0.8, 0.12) : 0, squint: high > 0.5 ? 1 : 0 }), wings(lerp(0.3, 1, high), lerp(-0.7, 0.25, high) + lerp(0.5, 0.9, high) * s, -0.1, 0.4 * up),
    { blz: f.z + 0.08 * s * high, brz: f.z - 0.05 * s * high, bly: f.y + 0.09 * s * high, bry: f.y + 0.05 * s * high, blp: 0.5 * s * (1 - high) - 0.5 * s * high, brp: 0.5 * s * (1 - high) });
}
/** Tips over the feet until the beak is at the ground. k: how far down, tap: the little knocks. */
const tipped = (k: number, tap = 0): Partial<Pose> => ({ hp: (1.02 + 0.09 * tap) * k, headP: (0.12 + 0.12 * tap) * k, hz: -0.07 * k, hy: -0.045 * k, np: 0.01 * k + 0.02 * tap * k, tailP: 0.12 * k, flop: 0.1 * k + 0.12 * tap * k });
function peck(c: Ctx, turn = 0): Pose {
  const { u, dur } = c, T = 1.45, n = floor(u / T), v = u - n * T, last = dur - u < 0.45 ? 1 - smooth((0.45 - (dur - u)) / 0.2) : 1, k = hold(v, 0.12, 0.86, 0.16, 0.2) * last, tap = k > 0.9 ? max(0, sin((v - 0.3) * TAU * 3.6)) : 0, chew = v > 1 ? max(0, sin((v - 1) * TAU * 6)) * 0.3 : 0;
  return add(stand(c, 0.5 * (1 - k)), tipped(k, tap), { aim: 1, mouth: 0.38 * max(0, tap - 0.4) + chew, hw: turn * (n % 2 ? 0.12 : -0.12) * k, headY: 0.2 * jerk(c.t, 1.4, 9) * (1 - k), smile: 0.3 });
}
/** A wing tip lifted to the beak, the cheek or the tummy. */
export const TO_BEAK = [1, 0.42, 2.55] as const, TO_CHEEK = [1, 0.85, 1.72] as const, ON_TUMMY = [0.92, -0.45, 2.45] as const;
export const part = (w: readonly [number, number, number], k: number, j = 0): [number, number, number] => [w[0] * k, w[1] + j, w[2]];
export const beat = (u: number, hz: number) => sin(u * TAU * hz);

/** Chasing its tail: round and round with little steps. */
export function spunChick(u: number, dur: number): Partial<Pose> { const go = clamp((u - 0.25) / max(0.5, dur - 0.65), 0, 1), e = go < 0.12 ? (go * go) / 0.24 : go > 0.88 ? 0.88 - (1 - go) * (1 - go) / 0.24 : go - 0.06, turns = TAU * max(1, Math.round(dur / 1.5)); return { spin: turns * clamp(e / 0.88, 0, 1), turns, curl: 0 }; }

/** The same pose with left and right changed over, so that turned to the other side it still uses the wing we can see. The drawing itself is never turned over. */
export function other(p: Pose): Pose { const r = { ...p }; for (const [a, b] of [['fl', 'fr'], ['bl', 'br']]) for (const k of 'xyzp') { const m = k === 'x' && a === 'bl' ? -1 : 1; r[a + k] = m * (p[b + k] ?? 0); r[b + k] = m * (p[a + k] ?? 0); } for (const k of ['headY', 'headR', 'hr', 'hw', 'hx', 'lookX', 'tailF', 'flopS']) r[k] = -(p[k] ?? 0); return r; }
const ONE_WING = new Set<ActionKey>(['whisper', 'shy', 'cry', 'talk', 'wave', 'point']);
export const chickAct = (a: ActionKey, c: Ctx): Pose => (c.left && ONE_WING.has(a) ? other(moved(a, c)) : moved(a, c));

function moved(a: ActionKey, c: Ctx): Pose {
  const { u, t, dur } = c, k = smooth(u / 0.28) * smooth((dur - u) / 0.28), b = rest(c), up = (o: Ctx = c) => stand({ ...o, posture: 'stand' }, 0.5);
  switch (a) {
    case 'walk': return walk(c);
    case 'trot': return scurry(c);
    case 'run': return run(c);
    case 'hop': return hops(c, 0);
    case 'bounce': return hops(c, 1);
    case 'chase': { const off = smooth((u - dur + 0.45) / 0.45); return add(run(c), { toy: smooth(u / 0.25) * smooth((dur - u) / 0.2), toyX: 0.92 + 0.06 * sin(u * 5.1) + 0.12 * off, toyY: 1.42 + 0.08 * sin(u * 7.3 + 1) + 0.6 * off, headP: -0.16, lookY: 0.25 }); }
    case 'jump': {
      const p = u / dur, air = jumpAir(u, dur), s = bump(air), v = air > 0 && air < 1 ? cos(PI * air) : 0, low = hold(p, 0.02, 0.2, 0.16, 0.07) + hold(p, 0.77, 0.82, 0.05, 0.16), flap = beat(u, 4.6) * smooth(s * 3);
      return add(up(), { side: 1, hy: -0.085 * low, hp: 0.16 * low - 0.16 * v, headP: -0.12 * low + 0.05 * v, flop: 0.4 * low + 0.5 * s, tailP: 0.25 * low - 0.15 * s, squash: 0.03 * s - 0.03 * low, blz: 0.17 * s, brz: -0.14 * s, bly: 0.1 * s, bry: 0.04 * s, blp: -0.35 * s, brp: 0.9 * s, smile: 0.7, mouth: 0.7 * smooth(s * 2) }, wings(max(0.6 * low, smooth(s * 4)), lerp(-0.5, 0.5, smooth(s * 3)) + 0.55 * flap, -0.2 * low, -0.5 * flap));
    }
    case 'pounce': { // low in front with the tail up, a wiggle, then the spring
      const go = dur - 0.95, air = pounceAir(u, dur), s = bump(air), low = smooth(u / 0.3) * (1 - smooth((u - go + 0.02) / 0.1)), wig = beat(u, 2.9) * smooth((u - 0.35) / 0.25) * low, land = smooth((air - 0.9) / 0.1) * (1 - smooth((u - dur + 0.3) / 0.28)), v = air > 0 && air < 1 ? cos(PI * air) : 0, flap = beat(u, 5) * smooth(s * 3);
      return add(up(), { side: 1, hp: 1.12 * low - 0.25 * v + 0.25 * land, headP: -1.16 * low + 0.12 * v, hy: -0.045 * low - 0.09 * land, hz: -0.12 * low, hw: 0.13 * wig, hr: 0.05 * wig, tailP: -0.2 * low, tailF: 0.9 * wig, np: 0.03 * low, blz: 0.18 * s, brz: 0.12 * s, bly: 0.08 * s, bry: 0.06 * s, blp: -0.5 * s, brp: -0.4 * s, flop: 0.45 * s + 0.3 * land, lid: -0.2 * low, smile: 0.6, mouth: 0.25 * low + 0.5 * s }, wings(max(0.85 * low, smooth(s * 4), 0.6 * land), low * 0.6 + 0.6 * smooth(s * 3) + 0.5 * flap, 1.5 * low, -0.3 * flap));
    }
    case 'slide': { // runs, drops on the tummy and slides on with the wings spread
      const { lock, still } = skidOf(dur), v = (u / dur - lock) * dur, end = (1 - lock) * dur, stop = (still - lock) * dur, on = smooth((v + 0.1) / 0.2) * (1 - smooth((v - stop) / (end - stop))), shake = beat(u, 6) * on * clamp(1 - v / (stop + 0.1), 0, 1);
      const flat = add(pose({ side: 1, lie: 1, hp: 1.12 + 0.02 * shake, headP: -1.0, hy: -0.1, headR: 0.04 * shake, tailP: -0.95, tailF: shake, blz: -0.34, brz: -0.26, blp: 1.0, brp: 0.8, bly: 0.03, bry: 0.015, smile: 1, mouth: 0.8, flop: 0.55 * clamp(1 - v / (stop + 0.2), 0, 1) + 0.1 * shake, skid: smooth(v / 0.1) * (1 - smooth((v - stop * 0.7) / (stop * 0.3))) }), wings(1, -0.2 + 0.12 * shake, 0.75, 0.2));
      return on <= 0 ? (v < 0 ? run(c) : up()) : mix(v < 0.3 ? run(c) : up(), flat, on);
    }
    case 'stand': { const s = bump(u / 0.8); return add(up(), { hy: 0.02 * s, sp: 0.05 * s, headP: -0.08 * s, flop: 0.25 * s }, wings(0.7 * s, -0.4 + 0.4 * s)); }
    case 'sit': return b;
    case 'sleep': return asleep(c);
    case 'look': return add(up(), { headY: 0.75 * jerk(t, 0.85, 6) * k, headR: 0.2 * jerk(t, 1.25, 7) * k, sp: 0.045 * k, hy: 0.012 * k, headP: -0.08 * k, lid: -0.1 * k, lookX: 0.25 * jerk(t, 0.85, 6) * k });
    case 'sniff': { const q = jerk(t, 1.1, 8); return add(up(), { aim: 1, hp: 0.5 * k, headP: (-0.2 + 0.1 * jerk(t, 0.8, 4)) * k, headR: 0.34 * q * k, headY: 0.18 * q * k, hy: -0.05 * k, hz: -0.05 * k, np: (0.05 + 0.03 * jerk(t, 0.7, 2)) * k, lookY: -0.3 * k, lid: -0.12 * k, tailP: 0.15 * k, smile: 0.1 }); } // peers at something small, first with one eye and then with the other
    case 'peck': if (c.begun) { const k = 0.46 * hold(c.u, 0.1, c.dur + 1, 0.25, 0.25); return add(stand(c, 0), tipped(k, 0), { aim: 1, smile: 0.3 }); } // up: leans on something low with the beak and holds it there
      return peck(c, 1);
    case 'eat': return peck(c, 0);
    case 'scratch': { // two quick strokes backwards with one foot, then a look at what turned up
      const T = 1.7, n = floor(u / T), v = u - n * T, f = n % 2 ? 'br' : 'bl', s = n % 2 ? -1 : 1, on = hold(v, 0.08, 0.92, 0.14, 0.14) * k, q = clamp((v - 0.16) / 0.38, 0, 1.999), m = q - floor(q), back = v > 0.16 && v < 0.92 ? (m < 0.4 ? lerp(-0.2, 0.14, smooth(m / 0.4)) : lerp(0.14, -0.22, (m - 0.4) / 0.6)) : 0, lift = v > 0.16 && v < 0.92 ? (m < 0.4 ? 0.1 * sin((PI * m) / 0.4) + 0.012 : 0.012) : 0, look = hold(v, 1.02, 1.55, 0.14) * k;
      return add(up(), { aim: 1, hp: 0.3 * on, headP: -0.12 * on, hr: -0.09 * s * on, hx: -0.045 * s * on, hy: -0.02 * on, [f + 'z']: back * on, [f + 'y']: lift * on, [f + 'p']: (m < 0.4 ? 0.7 : 0.15) * on, flop: 0.2 * on * abs(beat(v, 2.6)), tailP: 0.2 * on, tailF: 0.4 * beat(v, 2.6) * on }, wings(0.4 * on, -0.75), tipped(0.62 * look, 0), { headR: 0.25 * s * look, lookY: -0.2 * k });
    }
    case 'flap': { // stands tall and beats the wings; the feet leave the grass a little
      if (c.rim) { const f = beat(u, 1.1), g = beat(u, 2.2); return add(up(), { hy: 0.014 * k - 0.026 * f * k, sp: 0.045 * k, hp: -0.1 * k, headP: -0.04 * k, hr: 0.035 * beat(u, 0.55) * k, flop: 0.12 * k + 0.1 * f * k, tailP: -0.1 * k, smile: 1, mouth: 0.3 * k, lid: 0 }, wings(0.9 * k, 0.95 + 0.12 * g, -0.05, -0.15 * g)); } // captain on a floating coconut: the wings stay up, the feet stay down, and it bobs
      const f = beat(u, 3.8), h = max(0, beat(u - 0.06, 1.9)) * smooth((u - 0.3) / 0.3) * k; return add(up(), { hp: -0.13 * k, hy: 0.018 * k - 0.02 * f * k, sp: 0.03 * k, lift: 0.09 * h, headP: 0.03 * k, flop: 0.3 * k + 0.2 * f * k, tailP: -0.12 * f * k, blp: 0.7 * h, brp: 0.7 * h, blz: 0.03 * h, brz: -0.03 * h, smile: 0.7, mouth: 0.6 * k, lid: 0 }, wings(k, 0.25 + 0.95 * f, -0.12, -0.8 * beat(u - 0.05, 3.8)));
    }
    case 'splash': { // little jumps on the spot, both feet down together
      const f = u / HOP - floor(u / HOP), on = u < floor((dur - 0.02) / HOP) * HOP ? 1 : 0, s = sin(PI * clamp((f - 0.12) / 0.88, 0, 1)) * on, land = (1 - smooth(f / 0.16)) * smooth(u / 0.2); return add(up(), { lift: 0.2 * s, hy: -0.07 * land, headP: -0.05 * s, squash: 0.02 * s - 0.03 * land, flop: 0.4 * s, tailP: 0.15 * land, smile: 1, mouth: 0.75, lid: 0.9 * smooth((s - 0.6) / 0.3), squint: 1, bly: 0.05 * s, bry: 0.05 * s, blp: -0.3 * s, brp: -0.3 * s }, wings(0.9, 0.2 + 0.7 * s, 0.05)); }
    case 'kick': { // one foot swings back and pushes, the wings keep the balance
      const back = smooth(u / 0.28) * (1 - smooth((u - 0.32) / 0.16)), push = smooth((u - 0.34) / 0.16) * (1 - smooth((u - 0.78) / 0.35)), h = back + push; return add(up(), { aim: 0.7 * h, blz: -0.14 * back + 0.4 * push, bly: 0.08 * back + 0.15 * push, blp: 0.5 * back - 0.7 * push, hz: 0.06 * push, hp: 0.1 * back - 0.2 * push, headP: 0.06 * h, lookY: -0.3 * k, hr: -0.06 * h, hx: -0.03 * h, flop: 0.25 * push, smile: 0.7, mouth: 0.5 * push }, wings(0.75 * h, 0.1 + 0.3 * push, -0.1));
    }
    case 'clear': { // the beak takes hold of a twig, lifts it and throws it aside with a flick of the head; or it sticks, and the wings beat while the feet push
      if (c.stuck) { const d = smooth(u / 0.4) * smooth((dur - u) / 0.35), tug = max(0, sin((u - 0.55) * TAU * 1.15)) * smooth((u - 0.5) / 0.15) * smooth((dur - u) / 0.3); return add(up(), tipped(0.8 * d - 0.22 * tug), { aim: d, hz: -0.1 * tug, lid: 0.8 * tug, squint: tug, mouth: 0.12 * d, hr: 0.05 * sin(u * 16) * tug, brow: -0.6 * d, flop: 0.4 * tug, blush: 0.5 * tug }, wings(0.95 * d, 0.1 + 0.55 * abs(sin(u * 13)) * tug, -0.2)); }
      const d = smooth(u / 0.42) * (1 - smooth((u - 0.64) / 0.3)), h = smooth((u - 0.62) / 0.3) * (1 - smooth((u - 1.14) / 0.2)), f = smooth((u - 1.05) / 0.14) * (1 - smooth((u - 1.3) / 0.35)); return add(up(), tipped(0.92 * d), { aim: max(d, h, f), hp: -0.12 * h - 0.22 * f, headP: 0.1 * h - 0.32 * f, hz: -0.03 * f, lookY: -0.3 * d + 0.3 * f, flop: 0.3 * f, tailP: 0.15 * f, smile: 0.6 * k, mouth: 0.14 * h + 0.55 * f, lift: 0.05 * bump((u - 1.1) / 0.3) }, wings(0.4 * h + 0.95 * f, 0.1 + 0.6 * f, -0.1)); }
    case 'stop': { // a small hop, and both feet are against the ball
      const hop = bump(u / 0.36), on = smooth((u - 0.2) / 0.16) * smooth((dur - u) / 0.3); return add(up(), { aim: 0.8 * on, lift: 0.1 * hop, blz: 0.2 * on, brz: 0.17 * on, bly: 0.07 * on, bry: 0.05 * on, blp: -0.7 * on, brp: -0.7 * on, hz: -0.07 * on, hy: -0.05 * on, hp: -0.16 * on, headP: 0.14 * on, lookY: -0.2 * on, flop: 0.4 * hop, tailP: 0.2 * on, smile: 0.9, mouth: 0.6 * on }, wings(0.9 * max(hop, on), 0.2 + 0.25 * hop, 0.1));
    }
    case 'shake': { // fluffs up and shakes from the head to the tail
      const on = hold(u, 0.12, dur - 0.45, 0.18, 0.25), w = beat(u, 6.4), w2 = beat(u - 0.05, 6.4), w3 = beat(u - 0.1, 6.4); return add(up(), { headR: 0.24 * w * on, hr: 0.1 * w2 * on, hw: 0.12 * w2 * on, squash: -0.035 * on, hy: -0.03 * on, flopS: -0.55 * w * on, flop: 0.35 * on, tailF: 1.3 * w3 * on, lid: on, squint: 0.7 * on, dip: 0.25 * on, smile: 0.4 }, wingL(0.85 * on, -0.5 + 0.35 * w2, 0.15), wingR(0.85 * on, -0.5 - 0.35 * w2, 0.15));
    }
    case 'wash': { // smooths the feathers under one wing with the beak
      const T = 2.1, n = floor(u / T), v = u - n * T, s = n % 2 ? -1 : 1, on = hold(v, 0.1, T - 0.35, 0.25, 0.25) * k, nib = beat(v, 5.2) * on; return add(up(), { headY: 1.35 * s * on, hw: -0.35 * s * on, headP: (0.5 + 0.07 * nib) * on, headR: -0.18 * s * on, dip: 0.3 * on, np: -0.02 * on, hp: 0.06 * on, lid: 0.95 * hold(v, 0.4, T - 0.6, 0.15) * k, squint: 0.4 * on, mouth: 0.22 * max(0, nib), tailF: 0.25 * nib, smile: 0.3 }, s > 0 ? wingL(0.95 * on, 0.35 + 0.05 * nib, 0.95) : wingR(0.95 * on, 0.35 + 0.05 * nib, 0.95));
    }
    case 'stretch': { // chest down and tail high with the wings far out ahead, then a small shake
      const f = u / dur, s = smooth(f / 0.24) * (1 - smooth((f - 0.72) / 0.18)), yawn = hold(f, 0.26, 0.56, 0.1), sh = beat(u, 6) * hold(f, 0.88, 0.95, 0.04); return add(up(), { aim: 1, hp: 1.3 * s, headP: -1.34 * s - 0.12 * yawn, hy: (0.0 + 0.004 * beat(u, 6)) * s, hz: -0.16 * s, tailP: -0.35 * s, lid: 0.98 * hold(f, 0.14, 0.7, 0.08), squint: 0.9 * s, mouth: 0.95 * yawn, smile: 0.4, headR: 0.1 * sh, flopS: -0.3 * sh, tailF: 0.6 * sh }, wings(0.98 * s, 0.6 * s, 1.5 * s, 0));
    }
    case 'talk': { // a wing explains, then the other; a small hop of the body on the strong words
      const T = 1.9, n = floor((u + c.seed) / T), v = (u + c.seed) % T, w = floor(chance(n + c.seed * 10) * 4), g = hold(v, 0.1, T - 0.4, 0.22, 0.28) * k, j = 0.12 * beat(u, 1.6), nod = 0.05 * beat(u, 1.6) * k;
      const say = { headP: nod, headR: 0.09 * beat(u, 0.55) * k, hy: 0.008 * abs(beat(u, 1.6)) * k, hp: 0.05 * k, flop: 0.1 * abs(beat(u - 0.08, 1.6)) * k, smile: 0.4, brow: 0.1 }; return add(rest(c, 0.35), say, w === 0 ? wingL(g, 0.1 + j, 0.5) : w === 1 ? { ...wingR(g, 0.1 + j, 0.5), ...wingL(...part(ON_TUMMY, g * 0.95, j)) } : w === 2 ? { ...wingR(g, 0.05 - j, 0.45), ...wingL(g, 0.05 + j, 0.45) } : { ...wingR(g, 1.0 + 2 * j, 0.9, 0.5), brow: -0.45 * g, hp: 0.05 * g }); // the last one: a wing held up, full of courage
    }
    case 'whisper': { const s = sin(u * 2.6); return add(rest(c, 0.2), { hp: 0.09 * k, headR: (0.12 + 0.02 * s) * k, headP: 0.04 * k, lookX: 0.35 * s * smooth(abs(s) * 2) * k, brow: 0.55 * k, lid: 0.14 * k, dip: 0.12 * k, smile: -0.1 }, wingR(...part(TO_BEAK, k, 0.02 * s))); }
    case 'sing': { // eyes shut, wings out, swaying from foot to foot
      const w = t * TAU * 0.95, s = sin(w), l = max(0, s) ** 1.5, r = max(0, -s) ** 1.5; return add(c.posture === 'stand' ? stand(c, 0.1) : rest(c, 0.1), { hr: 0.09 * s * k, hx: 0.03 * s * k, headR: -0.14 * sin(w - 0.4) * k, headP: -0.1 * k, hp: -0.05 * k, hy: 0.018 * abs(cos(w)) * k, bly: 0 * l, flop: 0.2 * abs(sin(w - 0.6)) * k, flopS: -0.2 * sin(w - 0.7) * k, tailF: 0.4 * s * k, lid: hold(u % 5, 0.4, 3.9, 0.12) * k, squint: 1, smile: 0.9 * k, mouth: 0.6 * k }, c.posture === 'stand' ? { bry: 0.11 * l * k, brz: 0.1 * l * k, brp: -0.4 * l * k, bly: 0.11 * r * k, blz: 0.1 * r * k, blp: -0.4 * r * k } : {}, wingL(k, 0.3 + 0.3 * s, 0.15), wingR(k, 0.3 - 0.3 * s, 0.15));
    }
    case 'dance': { // hop, hop, and a flutter
      const w = t * 2, q = w - floor(w), n = floor(w), s = n % 2 ? 1 : -1, h = bump(q * 1.25), d = q > 0.8 ? sin(((q - 0.8) / 0.2) * PI) : 0, tw = lerp(-s, s, smooth(q * 1.2)); return add(up(), { lift: 0.08 * h * k, hy: -0.05 * d * k, hx: 0.05 * tw * k, hr: 0.1 * tw * k, hw: 0.32 * tw * k, headR: -0.12 * tw * k, headY: -0.25 * tw * k, flop: (0.3 * h + 0.3 * d) * k, flopS: 0.3 * (q - 0.5) * s * k, tailF: 0.7 * tw * k, smile: 1, mouth: 0.6 * k, lid: n % 4 === 3 ? hold(q, 0.1, 0.8, 0.1) * k : 0, squint: 1, bly: 0.05 * h * (s > 0 ? 1 : 0) * k, bry: 0.05 * h * (s < 0 ? 1 : 0) * k, blp: 0.4 * h * k, brp: 0.4 * h * k }, wingL(k, 0.35 + 0.55 * h * (s > 0 ? 1 : 0.2), 0.05), wingR(k, 0.35 + 0.55 * h * (s < 0 ? 1 : 0.2), 0.05));
    }
    case 'point': { // one wing reaches out ahead, the body leans after it, with tiny excited hops of the body
      const w = beat(u, 1.5), h = abs(beat(u, 1.5)); if (c.low) { const s = c.begun ? 1 : -1; return add(rest(c, 0.3), { hp: 0.08 * k, headP: 0.16 * k, headY: 0.95 * s * k, headR: 0.04 * beat(u, 0.6) * k, hy: 0.01 * h * k, brow: 0.35 * k, smile: 0.5, lookY: -0.4 * k }, (s > 0 ? wingL : wingR)(k, -0.35 + 0.08 * w, 0, 0.25)); } // facing us: one wing straight out to the side, the head turned that way and down (left; with up: right)
      return add(rest(c, 0.3), { hp: 0.1 * k, sp: 0.03 * k, headP: -0.06 * k, hy: 0.014 * h * k, headR: 0.05 * beat(u, 0.6) * k, flop: 0.12 * h * k, brow: 0.35 * k, lid: -0.08 * k, smile: 0.7 }, wingR(k, 0.3 + 0.07 * w, 0.95, -0.2)); }
    case 'wave': { // both wings up, one foot off the grass, as in the sheet
      const f = beat(u, 2.6), h = 0.5 - 0.5 * cos(u * TAU * 1.3); return add(rest(c, 0.25), { hr: -0.07 * k, headR: 0.09 * k + 0.03 * f * k, hy: 0.02 * h * k, flop: 0.25 * h * k, smile: 1, mouth: 0.75 * k, headP: -0.05 * k }, c.posture === 'stand' ? { bly: (0.12 + 0.03 * h) * k, blz: 0.14 * k, blp: -0.6 * k, hx: -0.035 * k } : {}, wingL(k, 0.75 + 0.42 * f, 0.1, -0.5 * f), wingR(k, 0.4 + 0.12 * f, 0.1));
    }
    case 'cheer': { const w = u * 2.1, q = w - floor(w), h = bump(q * 1.35), d = q > 0.74 ? sin(((q - 0.74) / 0.26) * PI) : 0, f = beat(u, 4.2); return add(up(), { lift: 0.17 * h * k, hy: -0.065 * d * k, hp: -0.1 * k, headP: -0.05 * k, flop: (0.4 * h + 0.3 * d) * k, tailP: 0.2 * d * k, smile: 1, mouth: 0.9 * k, lid: hold(q, 0.12, 0.6, 0.1) * k, squint: 1, blx: 0.05 * h * k, brx: -0.05 * h * k, bly: 0.06 * h * k, bry: 0.06 * h * k, blp: -0.5 * h * k, brp: -0.5 * h * k }, wings(k, 0.85 + 0.35 * f, 0.05, -0.4 * f)); }
    case 'laugh': { const h = abs(beat(u, 3.1)) * k, s = beat(u, 1.05); return add(pose(), mix(up(), seated(c, 0), smooth(u / 0.3) * smooth((dur - u) / 0.3)), { hp: (-0.24 + 0.05 * h) * k, headP: (-0.06 - 0.09 * h) * k, headR: 0.07 * s * k, hy: 0.012 * h, bly: (0.1 + 0.05 * h) * k, bry: (0.05 + 0.05 * abs(s)) * k, blx: 0.05 * k, brx: -0.05 * k, flop: 0.25 * h, lid: k, squint: 1, smile: 1, mouth: (0.6 + 0.35 * h) * k, blush: 0.7 * k }, wingL(...part(ON_TUMMY, k, 0.06 * h)), wingR(...part(ON_TUMMY, k, 0.06 * h))); }
    case 'cry': { const h = beat(u, 2.4) * k; return add(rest(c, 0), { hp: 0.14 * k, headP: 0.17 * k + 0.02 * h, dip: 0.22 * k, hy: -0.02 * k + 0.006 * h, headR: 0.06 * beat(u, 0.5) * k, flop: -0.15 * k, tailP: -0.5 * k, lid: 0.16 * k, lookY: -0.3 * k, brow: 1.2 * k, smile: -1.2 * k, mouth: (0.28 + 0.12 * h) * k, tear: k }, wingL(...part(TO_CHEEK, k * smooth(sin(u * 1.4) * 3 + 1), 0.05 * h)), wingR(0.0)); }
    case 'surprise': { // jumps with the wings thrown up, then holds its cheeks
      const j = bump(u / 0.42), g = hold(u, 0.42, dur - 0.3, 0.16, 0.24), f = beat(u, 5); return add(rest(c, 0), { lift: 0.2 * j, hp: -0.18 * j - 0.04 * g, headP: -0.08 * j, sp: 0.05 * j, flop: 0.8 * j + 0.1 * g, hr: 0.05 * j, lid: -0.3 * k, brow: 0.35 * k, mouth: 0.85 * k, mRound: k, smile: -0.7 * k, headR: 0.02 * beat(u, 7) * g, blx: 0.08 * j, brx: -0.08 * j, bly: 0.07 * j, bry: 0.03 * j, blp: -0.7 * j, brp: -0.5 * j }, wings(clamp(j * 3, 0, 1) * (1 - g) + g, lerp(0.8 + 0.4 * f * j, TO_CHEEK[1], g), lerp(0, TO_CHEEK[2], g)));
    }
    case 'shy': { const s = sin(u * 1.9); return add(rest(c, 0.1), { headR: (0.18 + 0.03 * s) * k, headP: 0.1 * k, headY: 0.12 * k, hw: (-0.1 + 0.1 * s) * k, hr: 0.03 * s * k, dip: 0.15 * k, lookX: 0.4 * k, lookY: 0.12 * k, brow: 0.75 * k, blush: 0.9 * k, lid: 0.1 * k, smile: 0.1 - 0.1 * k, tailF: 0.4 * s * k, ...(c.posture === 'stand' ? { blx: -0.06 * k, brx: 0.06 * k } : {}) }, wingR(...part([1, 0.3, 2.3], k, 0.02 * s))); }
    case 'hug': { const s = sin(u * 3.4); return add(up(), { aim: 0, side: 0.6, hp: 0.16 * k, headP: -0.14 * k, headR: (0.2 + 0.08 * s) * k, np: (0.05 + 0.02 * s) * k, lid: 0.98 * hold(u, 0.35, dur - 0.4, 0.15), squint: 1, smile: 0.9, flop: 0.1 * abs(s) * k, blush: 0.4 * k }, wings(0.95 * k, 0.1, 1.2)); }
    case 'bat': { // a butterfly just above: it follows it with the beak, then flutters up after it
      const T = 1.5, n = floor(u / T), v = u - n * T, h = bump((v - 0.72) / 0.5) * k, d = hold(v, 0.52, 0.72, 0.1, 0.06) * k + hold(v, 1.22, 1.26, 0.05, 0.12) * k, x = 0.5 + 0.12 * sin(u * 1.7) + 0.16 * h, y = 1.62 + 0.08 * sin(u * 3.3 + 1) + 0.16 * h, come = 1 - smooth(u / 0.5), go = smooth((u - dur + 0.5) / 0.5), f = beat(u, 4.8);
      return add(up(), { aim: 1, toy: smooth(u / 0.2) * smooth((dur - u) / 0.2), toyX: x + 0.12 * come, toyY: y + 0.7 * come + 0.9 * go, lift: 0.2 * h, hy: -0.07 * d, hp: -0.1 * k + 0.1 * d, headP: (-0.24 - 0.1 * h) * k, headR: 0.1 * sin(u * 1.7) * k, lookY: 0.3 * k, lookX: 0.1 * k, lid: -0.15 * k, flop: 0.4 * h + 0.2 * d, blz: 0.08 * h, brz: -0.06 * h, bly: 0.04 * h, blp: 0.3 * h, brp: 0.8 * h, smile: 0.8, mouth: 0.2 * k + 0.6 * h }, wings(max(smooth(h * 4), 0.5 * d), lerp(-0.6, 0.4 + 0.7 * f, smooth(h * 3)), 0.1, -0.5 * f * h));
    }
    case 'yarn': { // sits and pats the ball of wool; it rolls off and comes back
      const T = 1.5, n = floor(u / T), v = u - n * T, lift = hold(v, 0.1, 0.36, 0.2, 0.08), hit = hold(v, 0.34, 0.44, 0.08, 0.25), away = smooth((v - 0.42) / 0.3) * (1 - smooth((v - 0.95) / 0.5)), x = 0.6 + 0.13 * away; return add(mix(up(), seated(c, 0.2), k), { aim: 1, yarn: smooth(u / 0.25) * smooth((dur - u) / 0.25), yarnX: x, hp: (0.05 + 0.07 * hit) * k, headP: 0.08 * k, headR: 0.08 * sin(u * 2.4) * k, lookY: -0.2 * k, lookX: 0.15 * k, lid: -0.1 * k, bly: 0.03 * hit * k, smile: 0.9, mouth: (0.45 + 0.35 * hit) * k, flop: 0.2 * hit * k }, wingL(k, (0.35 * lift - 0.55 * hit - 0.15) * k, 1.05), wingR(0.5 * k, -0.8, 0.2)); }
    case 'peek': { // up out of the box, down again, and up
      const inn = smooth((u - 0.2) / 0.35) * smooth((dur - u - 0.15) / 0.35), T = 2.1, v = (u - 0.55) % T, hide = u < 0.55 || dur - u < 0.9 ? 0 : hold(v, 0.8, 1.6, 0.2, 0.14), pop = hide ? 0 : bump((v - 0.02) / 0.4) * smooth(u - 0.4); return add(up(), { aim: 0.55 * inn, box: smooth(u / 0.22) * smooth((dur - u) / 0.18), hy: (0.07 - 0.72 * hide + 0.07 * pop) * inn, headR: 0.1 * sin(u * 3.1) * inn, headP: -0.05 * pop, flop: 0.5 * pop + 0.2 * hide, lid: -0.15 * pop, smile: 0.9, mouth: (0.45 + 0.4 * pop) * inn * (1 - hide) }, wings(0.9 * inn * (1 - hide), 0.35 + 0.3 * pop, 1.15));
    }
    case 'tug': { // the rope in the beak, leaning back, the feet pushing
      const p1 = 0.5 + 0.5 * sin(u * 3.6 - 0.8), pull = p1 * p1 * (3 - 2 * p1), j = beat(u, 5) * pull * 0.02; return add(up(), { aim: 1, rope: smooth((u - 0.15) / 0.2) * smooth((dur - u) / 0.25), taut: pull, hp: (-0.24 - 0.2 * pull) * k + j, hz: (-0.09 - 0.07 * pull) * k, hy: (-0.05 - 0.03 * pull) * k, headP: (0.26 + 0.16 * pull) * k, headR: 0.1 * beat(u, 1.4) * k, blz: 0.13 * k, brz: 0.02 * k, lid: smooth(pull * 1.8 - 0.3) * k, brow: -0.9 * k, squint: 0, smile: -0.3 * k, mouth: 0.13 * k, flop: 0.15 * k + 2 * abs(j), tailP: -0.1 * k, tailF: 8 * j }, wings(0.85 * k, -0.35 + 6 * j, 0.55)); }
    case 'roll': { // over on the back, the feet kicking, the wings wriggling
      const s = beat(u, 1.5) * k, f = beat(u, 2.7) * k; return add(mix(up(), seated(c, 0), k), { aim: 0.9 * k, hp: (-0.82 + 0.1 * s) * k, hr: 0.16 * s, headP: 0.38 * k, headR: 0.18 * k + 0.08 * s, headY: -0.3 * k, bly: (0.1 + 0.07 * f) * k, bry: (0.1 - 0.07 * f) * k, blz: (-0.03 + 0.05 * f) * k, brz: (-0.03 - 0.05 * f) * k, blx: 0.07 * k, brx: -0.09 * k, blp: 0.35 * f, brp: -0.35 * f, flop: 0.3 * k, lid: k, squint: 1, smile: 1, mouth: (0.65 + 0.2 * abs(f)) * k, blush: 0.7 * k }, wingL(k, 0.35 + 0.4 * f, 0.1), wingR(k, 0.35 - 0.4 * f, 0.1)); }
    case 'tumble': { // rolls right over sideways, so the face is seen all the way, and sits there laughing at itself
      const q = clamp((u - 0.35) / 0.95, 0, 1), go = q * q * (3 - 2 * q), on = smooth((u - 0.12) / 0.25), out = smooth((dur - u) / 0.35), down = hold(u, 0.05, 0.35, 0.2, 0.2); return add(mix(up(), seated(c, 0), on * out), { hp: 0.2 * down * (1 - go), hr: u > 1.3 ? 0 : -TAU * go, hx: 0.3 * (smooth((u - 0.3) / 1.0) - 0.5) * on * out, blx: 0.05 * bump(q), brx: -0.05 * bump(q), bly: 0.09 * bump(q), bry: 0.03 * bump(q), blz: -0.06 * bump(q), flop: 0.45 * bump(q) + 0.3 * hold(u, 1.3, 1.4, 0.05, 0.3), headR: 0.14 * beat(u - 1.3, 0.9) * hold(u, 1.35, dur - 0.3, 0.2), lid: hold(u, 0.4, 1.2, 0.1), squint: 0.8, smile: 1, mouth: 0.7 * out * on }, wings(on * out * (1 - 0.75 * bump(q)), 0.3 - 0.9 * bump(q) - 0.7 * smooth((u - 1.3) / 0.2), 0.25)); }
    case 'spin': { const s = beat(u, 2.4) * k; return add(up(), { side: 0, hp: 0.12 * k, headY: 0.75 * k, headP: 0.05 * k, headR: 0.12 * k, hw: 0.18 * k, hy: -0.015 * k + 0.012 * s, tailF: 0.9 * s, flop: 0.25 * k + 0.1 * s, smile: 1, mouth: 0.6 * k }, wingL(0.9 * k, -0.2 + 0.2 * s, -0.4), wingR(k, 0.15 - 0.2 * s, 0)); }
    case 'play': { // hops up to a friend with fluttering wings, a soft peck, and skips back
      const T = 1.8, x = t % T, near = hold(x, 0.35, 0.95, 0.25, 0.3) * k, h = (bump((x - 0.12) / 0.3) + bump((x - 1.0) / 0.3) + 0.6 * bump((x - 1.4) / 0.26)) * k, tap = bump((x - 0.58) / 0.16) * k, f = beat(u, 4.4), g = clamp((c.gap ?? 2) - 1.9, 0, 0.5); return add(up(), { side: 0.75, hz: (0.05 + 0.16 * min(1, g * 3 + 0.4)) * near - 0.02 * k, lift: 0.1 * h, hp: 0.12 * near + 0.18 * tap - 0.08 * h, headP: -0.12 * k + 0.2 * tap, np: 0.05 * tap, headR: 0.1 * beat(u, 0.7) * k, flop: 0.35 * h + 0.2 * tap, tailF: 0.6 * f * near, blz: (0.05 + 0.16 * min(1, g * 3 + 0.4)) * near, brz: (0.05 + 0.16 * min(1, g * 3 + 0.4)) * near, blp: 0.5 * h, brp: 0.5 * h, smile: 1, mouth: 0.6 * k }, wings(0.9 * max(h, 0.35 * k), 0.15 + 0.6 * f * min(1, h * 2) - 0.4 * (1 - min(1, h * 2)), -0.1));
    }
    default: return b;
  }
}
