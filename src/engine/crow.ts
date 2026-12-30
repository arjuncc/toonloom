// How Kakkachan moves. After film of house crows: he walks with quick, sure steps, the body level and the tail straight behind; he turns his head in
// clear, short movements and rests in between; to call he leans forward, stretches the neck and opens the beak wide; to look at something small he
// bends right down and tilts the head. He is the grown-up of the friends, so everything is a little slower and smaller than with Kunju, and he does
// not bounce about. What the numbers of a pose mean is written at the top of flatchick.ts; what is not here he does like Kunju (chick.ts).
import { pace, type Ctx } from './actions';
import { ON_TUMMY, add, beat, bump, chance, chickAct, hold, jerk, other, part, step, wingL, wingR, wings } from './chick';
import { mix, pose, type Pose } from './pose';
import { clamp, lerp, smooth, type ActionKey } from './types';

const TAU = Math.PI * 2, { sin, cos, abs, max, floor, PI } = Math, CALM = 0.13; // how far his eyelids hang: calm, not sleepy
const breathe = (c: Ctx): Pose => { const w = c.t * 2 + c.seed; return pose({ hy: 0.004 * sin(w), hp: 0.006 * sin(w - 0.6), smile: 0.35, lid: CALM, tailP: 0.03 * sin(w * 0.5) }); };
/** Small looks with long rests; now and then he settles his wings or tilts his head. */
function alive(c: Ctx, k = 1): Partial<Pose> {
  const t = c.t + c.seed * 3.7, n = floor(t / 4.6), v = t - n * 4.6, what = floor(chance(n + 3.5) * 3), a = bump((v - 1.8) / 0.7);
  return { headY: 0.2 * k * jerk(t, 2.3, 1), headR: 0.1 * k * jerk(t, 3.1, 2), headP: 0.04 * k * jerk(t, 2.7, 3), ...(what === 0 ? { flx: 0.09 * a * k, frx: 0.09 * a * k, fly: -0.6 * a, fry: -0.6 * a, hy: 0.008 * a * k } : what === 1 ? { tailF: 0.35 * sin(v * 22) * a * k } : {}) };
}
const stand = (c: Ctx, k = 1) => add(breathe(c), alive(c, k));
const seated = (c: Ctx, k = 1) => add(stand(c, k), { hy: -0.13, hp: -0.05, tailP: 0.16, dip: 0.12 }); // down on his feet, as birds sit
const asleep = (c: Ctx) => { const w = sin(c.t * 1.5); return add(seated(c, 0), { headY: 1.0, headP: 0.4 + 0.01 * w, dip: 0.35 + 0.03 * w, lid: 1 - CALM, squash: 0.004 * w }); };
const rest = (c: Ctx, k = 1) => (c.posture === 'sit' ? seated(c, k) : c.posture === 'lie' ? asleep(c) : stand(c, k));
const TO_BEAK = [1, 0.5, 2.45] as const, SAY = [0.92, -0.02, 0.5] as const;

function walk(c: Ctx): Pose {
  const cycle = 0.62, st = 0.6, ph = c.dist / cycle, w = TAU * ph;
  return add(pose({ side: 1, hy: -0.012 + 0.009 * cos(2 * w - 1.2), hr: 0.055 * sin(w - 0.6), hw: 0.045 * sin(w), hp: 0.09, headP: -0.08, headR: -0.035 * sin(w - 0.6), np: 0.02 + 0.022 * sin(2 * w + 0.6), tailF: 0.3 * sin(w - 0.9), tailP: 0.05, lid: CALM, smile: 0.4 }), step('bl', pace(ph, st, cycle, 0.085, 0, 0.5)), step('br', pace(ph + 0.5, st, cycle, 0.085, 0, 0.5)));
}
/** Both feet together, low and quick, with the wings a little open, as crows hurry over grass. */
function hops(c: Ctx, k: number): Pose {
  const cycle = lerp(0.62, 0.95, k), st = 0.42, ph = c.dist / cycle, q = ph - floor(ph), air = clamp((q - st) / (1 - st), 0, 1), s = bump(air), down = q < st ? sin((PI * q) / st) : 0, f = pace(ph, st, cycle, 0.03, 0, 0.3);
  return add(pose({ side: 1, lift: lerp(0.09, 0.15, k) * s, hy: -0.05 * down, hp: 0.14 + 0.05 * down, headP: -0.12, tailP: 0.12 * (down - s), lid: 0.05, smile: 0.5, blz: f.z, brz: f.z - 0.04 * s, bly: f.y + 0.05 * s, bry: f.y + 0.03 * s, blp: 0.4 * s, brp: 0.4 * s }), wings(lerp(0.2, 0.75, k), lerp(-0.7, 0.05, k) + 0.6 * s * k, -0.5, 0));
}
/** Off the ground, wing beats, and down again. go: how far he tips forward: a long way is flown lying flat, a short one half upright. */
export const FLY = { up: 0.3, down: 0.34 }; // seconds before he leaves the ground, and from touching it until he stands
function fly(c: Ctx): Pose {
  const { u, dur } = c, low = bump(u / (FLY.up + 0.06)), end = dur - FLY.down, on = smooth((u - 0.12) / 0.2) * (1 - smooth((u - end - 0.02) / 0.24)), brake = smooth((u - end + 0.55) / 0.4) * (1 - smooth((u - end) / 0.2)), touch = bump((u - end + 0.02) / 0.36), beatAt = u * TAU * 3.1, soar = smooth((u - FLY.up - 0.7) / 0.4) * (1 - smooth((u - end + 0.7) / 0.3)) * 0.65, w = sin(beatAt), k = on * (1 - soar), flat = on * (1 - brake);
  return add(pose({ side: 0.75, hy: -0.07 * low - 0.06 * touch + 0.03 * -w * k, hp: 0.16 * low + 0.78 * flat - 0.26 * brake + 0.12 * touch, headP: -0.12 * low - 0.68 * flat + 0.2 * brake, tailP: 0.1 * low - 0.1 * flat - 0.35 * brake, lid: 0.04, smile: 0.4, np: 0.03 * flat, blz: -0.2 * flat + 0.13 * brake, brz: -0.24 * flat + 0.09 * brake, bly: 0.3 * flat + 0.1 * brake, bry: 0.27 * flat + 0.08 * brake, blp: 1.35 * flat - 0.5 * brake, brp: 1.35 * flat - 0.45 * brake }),
    wings(max(on, 0.45 * low), lerp(0.25 + 0.95 * w * k + 0.12 * soar, 0.75 + 0.35 * sin(beatAt * 1.15), brake), 0.12 * flat + 0.3 * brake, -0.75 * cos(beatAt) * k + 0.15 * soar));
}
/** Bends down over his feet and looks closely, first with one eye and then with the other. */
const bent = (k: number, tilt = 0): Partial<Pose> => ({ hp: 0.72 * k, headP: 0.22 * k, headR: tilt * k, hz: -0.05 * k, hy: -0.04 * k, np: 0.04 * k, tailP: 0.1 * k, lookY: -0.35 * k });

const ONE_WING = new Set<ActionKey>(['whisper', 'talk', 'wave', 'point', 'tap', 'shy']);
export const crowAct = (a: ActionKey, c: Ctx): Pose => (c.left && ONE_WING.has(a) ? other(moved(a, c)) : moved(a, c));

function moved(a: ActionKey, c: Ctx): Pose {
  const { u, t, dur } = c, k = smooth(u / 0.32) * smooth((dur - u) / 0.32), up = (q = 0.4) => stand({ ...c, posture: 'stand' }, q);
  switch (a) {
    case 'idle': return rest(c); case 'sit': return seated(c); case 'sleep': return asleep(c);
    case 'walk': return walk(c);
    case 'trot': case 'hop': return hops(c, 0);
    case 'run': case 'bounce': return hops(c, 1);
    case 'fly': return fly(c);
    case 'stand': return add(up(), { hy: 0.015 * bump(u / 0.9) }, wings(0.4 * bump(u / 0.9), -0.5));
    case 'look': return add(up(0), { headY: 0.75 * jerk(t, 1.25, 6) * k, headR: 0.16 * jerk(t, 1.7, 7) * k, sp: 0.03 * k, headP: -0.05 * k, lookX: 0.25 * jerk(t, 1.25, 6) * k });
    case 'sniff': return add(up(0.1), bent(k, 0.3 * jerk(t, 1.5, 8)), { aim: 1, headY: 0.12 * jerk(t, 1.5, 8) * k });
    case 'peck': case 'eat': { const T = 1.6, v = u % T, d = hold(v, 0.16, 0.95, 0.2, 0.24) * (dur - u < 0.45 ? smooth((dur - u) / 0.45) : 1), tap = d > 0.9 ? max(0, sin((v - 0.34) * TAU * 3)) : 0; return add(up(0.3 * (1 - d)), { aim: 1, hp: (0.78 + 0.06 * tap) * d, headP: (0.3 + 0.1 * tap) * d, hz: -0.06 * d, hy: -0.13 * d, tailP: 0.1 * d, mouth: 0.4 * max(0, tap - 0.5) }); }
    case 'talk': { // calm and clear: one wing opens now and then, the head nods with the words
      const T = 2.7, n = floor((u + c.seed) / T), v = (u + c.seed) % T, w = floor(chance(n + c.seed * 10) * 3), g = hold(v, 0.2, T - 0.7, 0.4, 0.45) * k, j = 0.07 * beat(u, 0.9);
      return add(rest(c, 0.25), { headP: 0.04 * beat(u, 1.1) * k, headR: 0.06 * beat(u, 0.38) * k, hy: 0.005 * abs(beat(u, 1.1)) * k, hp: 0.04 * k, brow: 0.12 * k }, w === 0 ? wingR(g * SAY[0], SAY[1] + j, SAY[2]) : w === 1 ? { ...wingR(g * 0.9, 0.0 + j, 0.5), ...wingL(g * 0.9, 0.0 - j, 0.5) } : {}); }
    case 'point': { // the wing tip shows the way: to the side, up, or down at something on the ground
      const e = smooth(u / 0.45) * smooth((dur - u) / 0.4), v = 0.05 * beat(u, 1.2), y = c.low ? -0.55 : c.begun ? 1.15 : 0.1; return add(up(0.1), { side: 0.4, hp: (c.low ? 0.2 : 0.05) * e, headP: (c.low ? 0.1 : c.begun ? -0.12 : 0) * e, hr: -0.03 * e, lookY: (c.low ? -0.3 : 0) * e, brow: 0.12 * e }, wingR(e, y + v, c.low ? 2.1 : 1.6)); }
    case 'tap': { // one foot reaches out and pushes gently
      const e = hold(u, 0.18, dur - 0.5, 0.3, 0.32); return add(up(0), { side: -0.35 * e, hp: 0.24 * e, headP: 0.16 * e, lookY: -0.4 * e, hx: 0.03 * e, hz: 0.06 * e, hr: 0.04 * e, brz: 0.62 * e, bry: (0.13 + 0.03 * beat(u, 1.2)) * e, brp: -0.25 * e, tailP: 0.06 * e }, wings(0.1 * e, -0.55, -0.3)); }
    case 'whisper': return add(rest(c, 0.1), { hp: 0.12 * k, headR: 0.1 * k, headP: 0.05 * k, brow: 0.3 * k }, wingR(...part(TO_BEAK, k)));
    case 'sing': { // leans forward and calls, as crows do, with a breath between
      const T = 1.3, v = u % T, e = hold(v, 0.1, 0.72, 0.12, 0.2) * k; return add(rest(c, 0.1), { hp: 0.2 * e, np: 0.09 * e, sp: 0.03 * e, headP: -0.26 * e, tailP: -0.12 * e, mouth: 0.95 * e, squint: 0.4 * e, hy: 0.01 * e }); }
    case 'wave': return add(rest(c, 0.2), { hr: -0.03 * k, headR: 0.07 * k, smile: 0.4 * k, mouth: 0.35 * k }, wingR(k, 0.62 + 0.24 * beat(u, 1.8), 0.15, -0.3 * beat(u, 1.8)));
    case 'dance': { const w = t * 1.5 * TAU / 2, s = sin(w); return add(up(0), { hr: 0.07 * s * k, hx: 0.03 * s * k, headR: -0.09 * s * k, hy: 0.014 * abs(cos(w)) * k, bly: 0.09 * max(0, -s) * k, bry: 0.09 * max(0, s) * k, smile: 0.5 * k }, wingL(0.7 * k, 0.05 + 0.2 * s, 0.1), wingR(0.7 * k, 0.05 - 0.2 * s, 0.1)); }
    case 'cheer': { const f = beat(u, 2.3); return add(up(0), { hy: 0.02 * abs(f) * k, hp: -0.06 * k, headP: -0.05 * k, smile: 0.6 * k, squint: 0.6 * k, mouth: 0.4 * k }, wings(k, 0.55 + 0.25 * f, 0.05, -0.3 * f)); }
    case 'flap': { const f = beat(u, 2.9); return add(up(0), { hp: -0.12 * k, hy: (0.015 - 0.015 * f) * k, tailP: -0.1 * f * k, sp: 0.02 * k }, wings(k, 0.3 + 0.85 * f, -0.1, -0.7 * beat(u - 0.05, 2.9))); }
    case 'laugh': { const h = abs(beat(u, 2.3)) * k; return add(rest(c, 0), { hp: (-0.1 + 0.03 * h) * k, hy: 0.012 * h, headP: (-0.05 - 0.05 * h) * k, headR: 0.05 * beat(u, 0.7) * k, lid: k, squint: k, smile: 0.7 * k, mouth: (0.3 + 0.3 * h) * k }, wingR(...part(ON_TUMMY, 0.95 * k, 0.05 * h))); } // a quiet chuckle, one wing on the tummy
    case 'cry': return add(rest(c, 0), { hp: 0.1 * k, headP: 0.24 * k + 0.02 * beat(u, 0.6) * k, dip: 0.18 * k, tailP: 0.2 * k, lid: 0.25 * k, brow: 0.9 * k, smile: -1 * k, tear: k });
    case 'surprise': { const j = bump(u / 0.5); return add(up(0), { hy: 0.02 * j, hp: -0.1 * j - 0.03 * k, sp: 0.045 * k, lid: (-0.3 - CALM) * k, brow: 0.35 * k, mouth: 0.4 * k, mRound: 0.6 * k, flop: 0.6 * j }, wings(0.5 * j, -0.1)); }
    case 'shy': return add(up(0), { headY: 0.4 * k, headR: 0.12 * k, headP: 0.12 * k, lid: 0.15 * k, smile: 0.3 * k, brow: 0.25 * k });
    case 'hug': return add(up(0), { side: 0.6, headR: 0.16 * k, np: 0.03 * k, lid: hold(u, 0.4, dur - 0.5, 0.2), squint: 1, smile: 0.5 }, wingR(0.95 * k, 0.05, 0.9));
    case 'shake': { const on = hold(u, 0.12, dur - 0.45, 0.2, 0.28), w = beat(u, 5.6); return add(up(0), { headR: 0.16 * w * on, hr: 0.07 * beat(u - 0.05, 5.6) * on, squash: -0.03 * on, tailF: 1.1 * beat(u - 0.1, 5.6) * on, lid: on * (1 - CALM), dip: 0.2 * on }, wings(0.45 * on, -0.6)); }
    case 'wash': { const T = 2.6, n = floor(u / T), v = u - n * T, s = n % 2 ? -1 : 1, on = hold(v, 0.15, T - 0.5, 0.35, 0.35) * k, nib = beat(v, 4) * on; return add(up(0), { headY: 1.3 * s * on, headP: (0.45 + 0.05 * nib) * on, headR: -0.15 * s * on, dip: 0.25 * on, lid: 0.6 * on, mouth: 0.15 * max(0, nib) }, s > 0 ? wingL(0.7 * on, 0.05, 0.9) : wingR(0.7 * on, 0.05, 0.9)); }
    case 'stretch': { const f = u / dur, s = smooth(f / 0.3) * (1 - smooth((f - 0.7) / 0.25)); return add(up(0), { hr: 0.05 * s, hp: 0.12 * s, headP: -0.1 * s, tailP: -0.1 * s, lid: 0.4 * s }, wingL(s, -0.35, -0.35), { flp: 0.2 * s }); } // one wing out and down, as birds stretch
    case 'pounce': { const j = u - (dur - 0.95); return j > 0 ? moved('jump', { ...c, u: j, dur: 0.95 }) : add(up(0), bent(0.75 * smooth(u / 0.45) * smooth(-j / 0.2))); } // looks closely, then jumps
    case 'roll': return moved('laugh', c); // an elder does not roll about
    default: { const q = mix(chickAct(a, { ...c, left: false }), up(0), 0.25); return { ...q, lid: Math.max(q.lid, q.lid < -0.05 ? q.lid : CALM * 0.6) }; }
  }
}
