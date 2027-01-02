// What each action looks like. Every function is a pure function of its inputs.
import { nearest } from '../../shared/catalog.mjs';
import { chickAct } from './chick';
import { chikkuAct } from './chikku';
import { crowAct } from './crow';
import { mumAct } from './mum';
import { pupAct } from './puppy';
import { FEET, mix as mix2, pose, type Foot, type Pose } from './pose';
import { LETGO } from './river';
import { HOP, wandAt } from './toys';
import { clamp, lerp, smooth, type ActionKey, type Mood } from './types';

export type Posture = 'stand' | 'sit' | 'lie';
/** flat: a drawn cat. upright: a drawn animal on two legs, which moves like a biped. */
export type Plan = 'quad' | 'biped' | 'flat' | 'upright';
export interface Ctx { bean?: 'admire' | 'dig' | 'drop' | 'pat' | 'pull' | 'pour'; hips?: boolean; u: number; dur: number; t: number; dist: number; seed: number; posture: Posture; plan: Plan; side?: boolean; gap?: number; small?: boolean; pup?: boolean; chick?: boolean; squirrel?: boolean; crow?: boolean; mum?: 'malu' | 'july'; left?: boolean; go?: boolean; begun?: boolean; low?: boolean; stuck?: boolean; /** a coconut floats in the tub in front: over the rim and onto it; for Kunju's flap: it stands on the coconut */ rim?: boolean; open?: boolean; as?: ActionKey; frozen?: number; thaw?: number; wag?: [number, number][]; dip?: number; toward?: boolean; part?: 'run' | 'up' | 'top' | 'along' }
const seedOf = (c: Ctx) => Math.abs(c.seed * 7.31);
const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor } = Math;
const BEAT = 2; // beats per second for dancing and singing
const add = (p: Pose, o: Partial<Pose>): Pose => { const r = { ...p } as Pose; for (const k in o) r[k] = (r[k] ?? 0) + (o[k] as number); return r; };
const set = (p: Pose, o: Partial<Pose>): Pose => ({ ...p, ...o }) as Pose;

/** A foot that stays planted while the body passes over it, then swings forward. */
function step(phase: number, stance: number, cycle: number, lift: number) {
  const p = phase - floor(phase), stride = cycle * stance;
  if (p < stance) return { z: stride * (0.5 - p / stance), y: 0, p: 0 };
  const s = (p - stance) / (1 - stance);
  return { z: stride * (smooth(s) - 0.5), y: lift * sin(Math.PI * s), p: 0.7 * sin(Math.PI * s) * (1 - s) - 0.25 * sin(Math.PI * s) * s };
}
export const foot = (f: Foot, s: { z: number; y: number; p: number }) => ({ [f + 'z']: s.z, [f + 'y']: s.y, [f + 'p']: s.p });

// ---------------------------------------------------------------- standing still
export function posture(c: Ctx): Pose {
  const b = sin(c.t * 2.2 + c.seed); // breathing
  if (c.side) return pose({ side: 1, dip: 0.16 + 0.01 * b, hy: 0.003 * b, tailS: 0.6, tailP: 0.08, smile: 0.6, frz: 0.05, flz: -0.04, blz: 0.04, brz: -0.06 });
  if (c.plan === 'flat') return pose({ sit: c.posture === 'sit' ? 1 : 0, lie: c.posture === 'lie' ? 1 : 0, squash: b * 0.007, headP: 0.012 * sin(c.t * 2.2 + c.seed - 0.7), tailS: c.posture === 'lie' ? 0.3 : 0.55, earP: c.posture === 'lie' ? 0.15 : 0, smile: 0.6 });
  if (c.plan === 'quad') {
    if (c.posture === 'sit') return pose({
      hy: -0.265, hz: 0.1, hp: -0.72, sp: -0.06, cp: 0.1, np: -0.05, squash: b * 0.006, headP: 0.02,
      flz: -0.1, frz: -0.1, blz: 0.28, brz: 0.28, blx: 0.05, brx: -0.05, tailP: 0.95, tailC: 0.12, tailS: 0.35, smile: 0.6,
    });
    if (c.posture === 'lie') return pose({
      hy: -0.345, hp: 0.03, sp: 0.03, cp: 0.03, np: 0.42, squash: b * 0.012, headP: 0.12, headR: 0.1,
      flz: 0.26, frz: 0.26, flx: 0.05, frx: -0.03, blz: 0.24, brz: 0.24, blx: 0.09, brx: -0.09, tailP: -0.5, tailC: -0.16, tailS: 0.12, earP: 0.35, smile: 0.4,
    });
    return pose({ hy: -0.012 + b * 0.005, cp: b * 0.01, tailS: 0.32, tailC: 0.05, smile: 0.6, headP: 0.02 });
  }
  if (c.plan === 'upright') return pose({ sit: c.posture === 'sit' ? 1 : 0, lie: c.posture === 'lie' ? 1 : 0, squash: b * 0.008, headP: 0.012 * sin(c.t * 2.2 + c.seed - 0.7), tailS: c.posture === 'lie' ? 0.15 : 0.35, smile: 0.6 });
  const arms = { flx: -0.05, frx: 0.05, flz: 0.02, frz: 0.02, fly: 0.05, fry: 0.05 };
  if (c.posture === 'sit') return pose({ hy: -0.19, hp: -0.12, sp: 0.06, cp: 0.05, blz: 0.24, brz: 0.24, blx: 0.05, brx: -0.05, blp: -0.7, brp: -0.7, bly: 0.03, bry: 0.03, flx: -0.03, frx: 0.03, flz: 0.06, frz: 0.06, fly: -0.13, fry: -0.13, squash: b * 0.007, tailS: 0.2, smile: 0.6 });
  if (c.posture === 'lie') return pose({ hy: -0.2, hp: 1.05, sp: 0.2, cp: 0.12, np: -0.2, headP: 0.2, headR: 0.15, blz: -0.05, brz: -0.05, fly: -0.32, fry: -0.32, flz: 0.42, frz: 0.42, flx: -0.09, frx: 0.09, tailP: -0.55, tailC: 0.12, tailS: 0.08, earP: 0.3, smile: 0.4, squash: b * 0.012 });
  return pose({ hy: -0.006 + b * 0.004, ...arms, tailS: 0.22, smile: 0.6 });
}

// ---------------------------------------------------------------------- walking
/** A step of the drawn cats. The paw leaves the ground still moving back with it, swings through and is already coming back
 *  when it lands, so it never stops in the air. mid: where the paw is, on average, under the joint. */
export function pace(phase: number, stance: number, cycle: number, lift: number, mid: number, swing = 0.8) {
  const p = phase - floor(phase), half = (cycle * stance) / 2;
  if (p < stance) return { z: mid + half - cycle * p, y: 0, p: 0 };
  const s = (p - stance) / (1 - stance), m = -cycle * (1 - stance) * swing, q = 1 - s, e = s * s * (3 - 2 * s);
  return { z: mid + lerp(-half, half, e) + m * (s * q * q - s * s * q), y: lift * sin(Math.PI * s ** 0.85), p: 1.1 * sin(Math.PI * min(1, s * 1.25)) * (1 - s * 0.6) - 0.3 * smooth((s - 0.65) / 0.35) * (1 - smooth((s - 0.9) / 0.1)) };
}
/** The drawn cats on the move, seen from the side. Measured from film of kittens: in a walk each paw reaches half a trunk
 *  forward and pushes as far back, diagonal legs follow each other, the back stays level and the tail trails behind. */
function prowl(c: Ctx, run: boolean): Pose {
  if (run) return gallop(c);
  const cycle = c.small ? 0.76 : 0.86, st = 0.62, ph = c.dist / cycle, w = TAU * ph;
  const off: Record<Foot, number> = { bl: 0, fl: 0.78, br: 0.5, fr: 0.28 }; // a hind paw steps first, the front paw on the same side follows about a fifth of a round later
  const low = 0.5 + 0.5 * clamp(1.7 * sin(c.t * 1.25 + c.seed) + 0.5, -1, 1); // now and then the head comes up to look
  let p = pose({ side: 1, hy: -0.008 + 0.014 * cos(w * 2 + 0.4), hp: 0.035 * sin(w * 2 + 0.6), arch: 0.06 + 0.1 * sin(w * 2), dip: 0.08 + 0.1 * low + 0.035 * sin(w * 2 - 0.5), headP: 0.05 * sin(w * 2 + 0.9) - 0.05 * (1 - low), lookY: -0.1 * low, tailP: 0.1 * sin(w) + 0.04, tailC: 0.05 * sin(w - 1), tailS: 0.6, smile: 0.55 });
  for (const f of FEET) p = set(p, foot(f, pace(ph + off[f], st, cycle, f[0] === 'f' ? (c.small ? 0.1 : 0.072) : 0.055, f[0] === 'f' ? 0.05 : 0.0, 0.6)));
  return p;
}
/** The dash of the kitten in the film (6:37). The hind legs land together and push: the front comes up and the cat flies, stretched
 *  long. Then it lands on the front paws, the back rounds and the hind legs swing past them for the next leap. */
function gallop(c: Ctx): Pose {
  if (c.small) return bound(c);
  const cycle = 1.5, st = 0.29, ph = c.dist / cycle, w = TAU * ph, at = (peak: number, times = 1) => cos(times * (w - TAU * peak));
  const off: Record<Foot, number> = { bl: 0, br: 0.93, fl: 0.5, fr: 0.43 };
  let p = pose({ side: 1, rush: 1, hy: 0.045 + 0.04 * at(0.42, 2) + 0.03 * at(0.72), hp: 0.15 * at(0.72), arch: 0.3 + 0.62 * at(0.95), dip: 0.2 + 0.1 * at(0.75), headP: -0.1 * at(0.72), tailP: -0.02 + 0.16 * at(0.85), tailC: 0.06 * at(0.1), tailS: 0.15, earP: 0.55, smile: 0.9, mouth: 0.12 });
  for (const f of FEET) p = set(p, foot(f, pace(ph + off[f], st, cycle, f[0] === 'f' ? 0.13 : 0.12, f[0] === 'f' ? 0.07 : 0.0, f[0] === 'f' ? 1.05 : 1.15)));
  return p;
}
/** The run of Minnu's model sheet: she pushes off with both hind legs, flies stretched out long and low with all four paws off
 *  the ground, lands on the front paws one after the other and gathers up again. */
function bound(c: Ctx): Pose {
  const cycle = 1.5, st = 0.25, ph = c.dist / cycle, w = TAU * ph, at = (peak: number, times = 1) => cos(times * (w - TAU * peak)), fly = smooth(0.5 + 0.75 * at(0.38)), tuck = smooth(0.5 + 0.9 * at(0.88));
  const off: Record<Foot, number> = { bl: 0, br: 0.95, fl: 0.47, fr: 0.4 };
  let p = pose({ side: 1, rush: 1, hy: -0.035 + 0.075 * fly + 0.02 * tuck, hp: 0.05 - 0.13 * at(0.12) + 0.05 * at(0.7), arch: 0.72 * tuck - 0.42 * fly, dip: 0.16 + 0.12 * at(0.72), headP: -0.09 * at(0.15), tailP: 0.14 * at(0.9), tailC: 0.05 * at(0.1), tailS: 0.14, earP: 0.45, smile: 0.9, mouth: 0.45 });
  for (const f of FEET) { const front = f[0] === 'f', q = pace(ph + off[f], st, cycle, front ? 0.12 : 0.1, front ? 0.1 : -0.03, front ? 1.05 : 1.2); p = set(p, foot(f, { ...q, z: q.z + (front ? 0.14 : -0.2) * fly * smooth(q.y / 0.05), y: q.y + (front ? 0.06 : 0.1) * fly * smooth(q.y / 0.05) })); }
  return p;
}
/** The quick trot of the orange kitten in the film (8:16): diagonal paws swing together, two beats to a round, the back stays
 *  long and level with a small bounce at each beat, the head is up and forward and the tail slopes down behind. */
function trot(c: Ctx): Pose {
  const cycle = c.small ? 1 : 1.14, st = 0.46, ph = c.dist / cycle, w = TAU * ph, beat = w * 2;
  let p = pose({ rush: 0.18, side: 1, hy: 0.012 + 0.022 * sin(beat - 0.6), hp: 0.03 * sin(beat + 0.7) - 0.03, arch: 0.05 + 0.1 * sin(beat), dip: 0.1 + 0.03 * sin(beat - 0.9), headP: -0.05 + 0.04 * sin(beat + 0.3), tailP: -0.16 + 0.07 * sin(beat - 0.8), tailC: 0.1, tailS: 0.3, earP: 0.05, smile: 0.75 });
  const off: Record<Foot, number> = { bl: 0, fr: 0.03, br: 0.5, fl: 0.53 };
  for (const f of FEET) p = set(p, foot(f, pace(ph + off[f], st, cycle, f[0] === 'f' ? 0.13 : 0.1, f[0] === 'f' ? 0.05 : -0.01)));
  return p;
}
function travel(c: Ctx, run: boolean): Pose {
  if (c.plan === 'flat' || c.plan === 'upright') return prowl(c, run);
  if (c.plan === 'quad') {
    const cycle = run ? 1.45 : 0.78, st = run ? 0.42 : 0.62, ph = c.dist / cycle;
    const off: Record<Foot, number> = run ? { bl: 0, br: 0.12, fl: 0.5, fr: 0.62 } : { bl: 0, fl: 0.25, br: 0.5, fr: 0.75 };
    const w = TAU * ph;
    let p = run
      ? pose({ hy: -0.03 + 0.055 * sin(w * 1 + 2.2), hp: 0.13 * sin(w + 0.6), sp: -0.11 * sin(w + 0.2), cp: -0.13 * sin(w), headP: 0.05 * sin(w), np: 0.08, tailP: -0.35, tailC: -0.06, tailS: 0.3, earP: 0.4, smile: 0.9 })
      : pose({ hy: -0.022 + 0.012 * cos(w * 2), hr: 0.05 * sin(w), hw: 0.06 * cos(w), sw: -0.05 * cos(w), cr: -0.05 * sin(w), cw: -0.03 * cos(w), headR: 0.035 * sin(w), headP: 0.03 + 0.025 * sin(w * 2), tailS: 0.4, tailC: 0.06, smile: 0.65 });
    for (const f of FEET) p = set(p, foot(f, step(ph + off[f], st, cycle, run ? 0.13 : 0.085)));
    return p;
  }
  const cycle = run ? 0.95 : 0.56, st = run ? 0.42 : 0.6, ph = c.dist / cycle, w = TAU * ph, k = run ? 1 : 0.55;
  return set(pose({
    hy: -0.015 + (run ? 0.035 : 0.014) * cos(w * 2), hr: 0.06 * sin(w), hw: 0.1 * cos(w), cw: -0.14 * cos(w), hp: run ? 0.22 : 0.05, headR: 0.05 * sin(w), headP: 0.03,
    flz: -0.17 * k * cos(w) + 0.02, frz: 0.17 * k * cos(w) + 0.02, fly: 0.05 + 0.06 * k, fry: 0.05 + 0.06 * k, flx: -0.03, frx: 0.03, tailP: run ? -0.4 : 0, tailS: 0.35, smile: 0.7,
  }), { ...foot('bl', step(ph, st, cycle, 0.075)), ...foot('br', step(ph + 0.5, st, cycle, 0.075)) });
}

/** Height of a jump between 0 and 1, with the moments on the ground at each end. */
export const jumpAir = (u: number, dur: number) => clamp((u / dur - 0.24) / 0.54, 0, 1);
/** The same for a pounce: crouch, wiggle, then a short and fast spring. */
export const pounceAir = (u: number, dur: number) => clamp((u - (dur - 0.95)) / 0.42, 0, 1);
/** Run and skid: when the paws lock and when she stands still again, as parts of the whole. A long run does not make the skid longer. */
export const skidOf = (dur: number) => { const s = min(0.55, 1 / dur); return { lock: 1 - s, still: 1 - s * 0.27 }; };
export const leaps = (a: ActionKey) => a === 'jump' || a === 'pounce';
export const airOf = (a: ActionKey, u: number, dur: number) => (a === 'pounce' ? pounceAir(u, dur) : jumpAir(u, dur));
function pounce(c: Ctx): Pose {
  const { u, dur } = c, air = pounceAir(u, dur), go = dur - 0.95, s = sin(Math.PI * air), up = air > 0 && air < 1 ? cos(Math.PI * air) : 0;
  const low = smooth(u / 0.35) * (1 - smooth((u - go + 0.02) / 0.1)), sway = sin(u * 15) * smooth((u - 0.45) / 0.3) * low, land = smooth((air - 0.9) / 0.1) * (1 - smooth((u - dur + 0.32) / 0.3));
  const base = posture({ ...c, plan: 'flat', posture: 'stand' });
  return add(base, { side: 1,
    hy: -0.13 * low - 0.07 * land, hx: 0.028 * sway, hp: 0.16 * low - 0.62 * up * s + 0.1 * land, arch: 0.35 * low - 0.9 * s + 0.4 * land, dip: 0.55 * low + 0.2 * s + 0.35 * land, squash: 0.03 * s - 0.03 * land,
    flz: 0.09 * low + 0.42 * s + 0.1 * land, frz: 0.16 * low + 0.46 * s + 0.12 * land, fly: 0.16 * s, fry: 0.2 * s, blz: 0.06 * low - 0.36 * s, brz: 0.02 * low - 0.3 * s, bly: 0.05 * s + max(0, sway) * 0.02, bry: 0.05 * s + max(0, -sway) * 0.02, blp: 0.8 * s, brp: 0.8 * s,
    tailP: -0.7 * low - 0.8 * s, tailS: -0.3 * low, tailF: 0.9 * sin(u * 9) * low, earP: -0.15 * low + 0.5 * s, gaze: 0.35 * low + 0.2 * s, lid: -0.28 * low, smile: 0.2 * low + 0.3 * s, mouth: 0.3 * s,
  });
}
function jump(c: Ctx): Pose {
  const p = c.u / c.dur, air = jumpAir(c.u, c.dur), crouch = smooth(p / 0.2) * (1 - smooth((p - 0.2) / 0.1)), land = smooth((p - 0.76) / 0.07) * (1 - smooth((p - 0.84) / 0.16));
  const s = sin(Math.PI * air), up = air > 0 && air < 1 ? cos(Math.PI * air) : 0, side = c.plan === 'flat' || c.plan === 'upright', q = c.plan === 'quad' || side, d = crouch + land * 0.8;
  const tuck = 0.1 * s;
  return set(posture({ ...c, plan: side ? 'flat' : c.plan, posture: 'stand' }), q ? { ...(side ? { side: 1, dip: 0.15, arch: 0.4 * d - 0.7 * s } : {}),
    hy: -0.15 * d, hp: -0.42 * up * s * 1.6 + 0.08 * crouch, sp: 0.1 * crouch - 0.08 * s, squash: -0.07 * d + 0.07 * s, headP: -0.12 * up,
    fly: tuck, fry: tuck, flz: 0.22 * s, frz: 0.18 * s, flp: 0.5 * s, frp: 0.5 * s, bly: tuck * 0.6, bry: tuck * 0.6, blz: -0.2 * s, brz: -0.16 * s, blp: 0.7 * s, brp: 0.7 * s,
    tailP: -0.5 * s, tailC: -0.05, earP: 0.45 * s, smile: 0.9, mouth: 0.4 * s,
  } : {
    hy: -0.13 * d, hp: 0.25 * crouch + 0.1 * s, squash: -0.08 * d + 0.08 * s, fly: -0.05 * crouch + 0.34 * s, fry: -0.05 * crouch + 0.34 * s, flx: 0.05 * s, frx: -0.05 * s, flz: -0.1 * crouch, frz: -0.1 * crouch,
    bly: tuck, bry: tuck, blp: 0.6 * s, brp: 0.6 * s, tailP: -0.4 * s, smile: 0.9, mouth: 0.4 * s,
  });
}

// ------------------------------------------------------------------- performances
/** Looks one way, holds, then snaps to the next, as kittens do. */
const glance = (u: number, dur: number) => {
  const n = max(2, Math.round(dur / 0.85)), at = clamp(u / dur, 0, 0.9999) * n, i = floor(at), to = (k: number) => (k < 0 || k >= n - 1 ? 0 : [-1, 0.95, -0.55, 0.7][k % 4]);
  return lerp(to(i - 1), to(i), smooth(((at - i) * dur) / n / 0.2));
};
const chatter = (t: number, seed: number) => { // mouth shapes when there is no sound to follow
  const a = 0.5 + 0.5 * sin(t * 13 + seed), b = 0.5 + 0.5 * sin(t * 7.3 + seed * 2 + 1);
  return clamp(a * 0.75 * (0.35 + b), 0, 0.85);
};
const raise = (c: Ctx, side: 'l' | 'r', up: number, out: number, fwd: number): Partial<Pose> => {
  const s = side === 'l' ? 1 : -1, f = 'f' + side;
  return c.plan === 'quad' ? { [f + 'x']: s * out, [f + 'y']: up, [f + 'z']: fwd, [f + 'p']: -1.25 * smooth(up * 3) } : { [f + 'x']: s * (out * 0.75), [f + 'y']: up * 0.95, [f + 'z']: fwd * 0.4, [f + 'p']: -0.9 };
};

/** How hard a bush shakes: two bursts with a rest between them. */
export const shakes = (u: number, dur: number) => { const one = (at: number) => smooth((u - at) / 0.08) * (1 - smooth((u - at - dur * 0.22) / (dur * 0.14))); return u < 0 || u > dur ? 0 : one(0.05) + one(dur * 0.52); };
export function act(a: ActionKey, c: Ctx): Pose {
  const { u, t, dur, plan } = c, q = plan === 'quad' || plan === 'flat', drawn = plan === 'flat' || plan === 'upright', flat = plan === 'flat', b = posture(c), beat = t * BEAT * Math.PI, inOut = smooth(u / 0.3) * smooth((dur - u) / 0.3);
  if (a === 'hide' && c.squirrel && c.low) return chikkuAct('hide', c);
  if (a === 'hide' || a === 'rustle') { // makes itself small and keeps still, with quick looks to the sides; or shakes what it hides in, twice
    const o: Ctx = { ...c, posture: 'sit' }, own = c.crow ? crowAct('sit', o) : c.chick ? chickAct('sit', o) : c.squirrel ? chikkuAct('sit', o) : c.mum ? mumAct('sit', o) : c.pup ? pupAct('sit', o) : posture(o), k = smooth(u / 0.3), g = sin(t * 1.9 + c.seed), look = smooth(abs(g) * 2.5 - 1) * Math.sign(g), w = a === 'rustle' ? shakes(u, dur) * sin(u * 26) : 0, v = (u - 1.2) % 4, tw = c.squirrel && v > 0 && v < 0.55 ? sin((v / 0.55) * TAU) * sin((v / 0.55) * Math.PI) : 0; // now and then Chikku's tail gives him away
    return add(own, { hy: (c.chick ? -0.01 : -0.05) * k, squash: -0.05 * k, headP: 0.07 * k, headY: (0.16 * look + 0.1 * w), lookX: 0.3 * look * k, earP: 0.35 * k, hx: 0.035 * w, headR: 0.08 * w, smile: 0.35 * k, brow: 0.3 * k, ...(c.squirrel ? { tailF: 0.9 * tw, tailB: 0.35 * Math.abs(tw) } : {}) });
  }
  if (a === 'listen') { // sits, leans over and lays one ear on what stands beside it; the eyes go from side to side, close, and open wide
    const o: Ctx = { ...c, posture: 'sit' }, own = c.mum ? mumAct('sit', o) : c.pup ? pupAct('sit', o) : posture(o), k = smooth(u / 0.45) * smooth((dur - u) / 0.35), g = sin(u * 1.9), shut = smooth(Math.sin(u * 1.5 - 0.9) * 4 - 1);
    return add(own, { headR: (c.left ? -1 : 1) * (c.low ? 0.7 : 0.62) * k, dip: (c.low ? 0.9 : 0.5) * k, hz: 0.1 * k, headP: 0.02 * sin(u * 2.4) * k, lookX: 0.25 * g * k, lid: 0.55 * shut * k, brow: 0.2 * k, mouth: -own.mouth, smile: 0.1 * k, earP: -0.1 * k, tailF: 0.2 * sin(u * 3) * k });
  }
  if (a === 'catch') { // reaches and jumps for a bubble: the same as with the butterfly, or up on the hind legs
    if (c.chick || c.crow || c.squirrel || c.mum) return { ...(c.crow ? crowAct('bat', c) : c.chick ? chickAct('bat', c) : c.squirrel ? chikkuAct('bat', c) : mumAct('bat', c)), toy: 0 };
    const v = c.pup ? pupAct('cheer', c) : act('play', { ...c, gap: 2.4 }); const rear = c.pup ? 0 : clamp(-v.hp / 0.6, 0, 1) * inOut; return add(v, { fly: 0.34 * rear, fry: 0.3 * rear, flz: -0.06 * rear, frz: -0.04 * rear, headP: -0.1 * inOut, lookY: 0.25 * inOut });
  }
  if (a === 'ride') { // sits and rocks from side to side, one way and back in a second; everybody in the same rhythm, as in a little train
    const own = act('sit', { ...c, posture: 'sit' }), k = inOut, s = sin(TAU * t) * k, hop = abs(sin(TAU * t)) * k; return add(own, { hr: -0.17 * s, hp: c.plan === 'flat' ? (c.mum ? -0.18 : -0.26) * s : 0, hx: 0.065 * s, headR: (c.chick || c.squirrel || c.crow ? -0.08 : 0.08) * s, hy: 0.02 * hop, tailF: 0.35 * sin(TAU * t - 0.7) * k, flop: c.pup || c.chick || c.squirrel ? 0.12 * hop : 0, smile: 0.35 * k });
  }
  if (a === 'puffair') { // a breath in with the head up, then leaning forward with a round little mouth and full cheeks, blowing
    const rests = c.posture === 'sit' ? 'sit' : 'stand', own = c.chick ? chickAct(rests, c) : c.squirrel ? chikkuAct(rests, c) : c.mum ? mumAct(rests, c) : c.pup ? pupAct(rests, c) : posture(c);
    const before = smooth(u / 0.25) * (1 - smooth((u - 0.4) / 0.18)), out = smooth((u - 0.4) / 0.18) * smooth((dur - u) / 0.3), pant = 0.85 + 0.15 * sin(u * 11);
    return add(own, { headP: -0.1 * before + 0.08 * out, hp: -0.05 * before + 0.08 * out, hz: 0.05 * out, mouth: 0.1 * before + 0.42 * out * pant, mRound: out, smile: -0.5 * out, blush: 0.7 * out, puff: c.squirrel ? 0.5 * before + 0.9 * out : 0, lid: -0.1 * before + 0.28 * out, tailS: 0.4 * out });
  }
  if (a === 'yawn') { // opens slowly, stays wide open with the eyes shut and the head back, and ends quickly with a small round mouth. begun: wide open from the start; stuck: still wide open at the end (the next scene goes on with it); low: only says "aah", the eyes stay open
    const rests = c.posture === 'sit' ? 'sit' : 'stand', own = c.crow ? crowAct(rests, c) : c.chick ? chickAct(rests, c) : c.squirrel ? chikkuAct(rests, c) : c.mum ? mumAct(rests, c) : c.pup ? pupAct(rests, c) : posture(c);
    const slow = c.low ? 0.35 : min(0.9, dur * 0.36), shutting = c.low ? 0.2 : 0.42, k = (c.begun ? 1 : smooth(u / slow)) * (c.stuck ? 1 : smooth((dur - u) / shutting)), breath = c.begun ? 1 : smooth(u / (slow * 0.8)), fall = c.low ? 0 : smooth((u - dur + shutting) / 0.16) * smooth((dur - u) / 0.1), eyes = c.low ? 0 : (c.begun ? 1 : smooth((u - slow * 0.25) / (slow * 0.5))) * smooth((dur - 0.02 - u) / 0.16), q = sin(u * 30) * k * (c.low ? 0 : 1);
    const lifts = c.chick ? { flop: 0.25 * k } : c.pup ? { flop: c.low ? 0 : 0.18 * k } : { earP: -0.35 * k };
    return add(own, { ...lifts, hy: (0.022 * breath + 0.002 * q) * k, headP: c.low ? -0.1 * k : -0.24 * k + 0.07 * fall, headR: c.low ? 0 : 0.07 * k + 0.004 * q, lid: eyes, squint: 0.1 * eyes, mouth: k, gape: (c.low ? 0.7 : 1) * smooth((k - 0.35) / 0.65), mRound: 0.9 * fall, smile: c.low ? 0 : -0.62 * (c.begun ? 1 : smooth(u / 0.22)) * smooth((dur - u) / 0.25), brow: c.low ? 0 : 0.5 * k, tailS: 0.3 * k });
  }
  if (a === 'statue') { // nothing moves, not even the breath: her own pose has one front paw in the air; the others stop in the middle of another movement. Only the tail may swing
    const on = max(0, u - (c.thaw ?? 1e9)), o: Ctx = { ...c, u: (c.frozen ?? 0.6) + on, t: 0.4 + on, dur: 4, dist: 0, posture: c.posture === 'sit' && !c.as ? 'sit' : 'stand' }, as = c.as ?? (c.small ? undefined : 'stand');
    const own = as && as !== 'statue' ? act(as, o) : add(c.pup ? pupAct('stand', o) : posture(o), { frz: 0.52, fry: 0.3, frp: 0.1, headP: -0.03 });
    const g = (c.wag ?? []).reduce((m, [from, long]) => max(m, smooth((u - from) / 0.2) * smooth((from + long - u) / 0.2)), 0), w = sin(u * 9.5) * g;
    return set(own, { frozen: on > 0 ? 0 : 1, lift: own.lift + (on > 0 ? 0.13 * abs(sin(on * 7.5)) : 0), tailS: 0, tailF: (c.chick ? 1.6 : 0.45) * w, tailP: own.tailP + (c.chick ? 0.45 * (1 + w) * g : 0.85 * w), mouth: 0, zz: 0, note: 0, tick: 0, whoosh: 0, arcs: 0, swish: 0, boing: 0, wag: 0 });
  }
  if (a === 'sneeze') { // two little breaths in, the head further back each time and the eyes nearly shut; then it bursts out: the head shoots forward and all paws leave the ground. dip: the second when it bursts
    const rests = c.posture === 'sit' ? 'sit' : 'stand', own = c.crow ? crowAct(rests, c) : c.chick ? chickAct(rests, c) : c.squirrel ? chikkuAct(rests, c) : c.mum ? mumAct(rests, c) : c.pup ? pupAct(rests, c) : posture(c);
    const at = c.dip ?? 1.3, one = smooth(u / (at * 0.28)) * (1 - 0.55 * smooth((u - at * 0.34) / (at * 0.14))), two = smooth((u - at * 0.5) / (at * 0.3)), inn = max(0.6 * one, two) * (1 - smooth((u - at + 0.05) / 0.08)), v = u - at, out = smooth((v + 0.03) / 0.07) * (1 - smooth((v - 0.3) / 0.35)), up = v > 0 && v < 0.42 ? sin(Math.PI * (v / 0.42)) : 0, land = v > 0.4 ? Math.exp(-(v - 0.4) * 7) * smooth((v - 0.4) / 0.05) : 0, q = sin(u * 34) * inn;
    const paw = c.small && rests === 'stand' ? { frz: 0.52 * (c.begun ? 1 - smooth((u - at) / 0.12) : inn) + 0.16 * up, fry: 0.3 * (c.begun ? 1 - smooth((u - at) / 0.12) : inn) + 0.14 * up, flz: 0.18 * up, fly: 0.1 * up, blz: -0.1 * up, brz: -0.07 * up, bly: 0.05 * up, bry: 0.07 * up } : {};
    return add(own, { ...paw, lift: 0.24 * up, squash: -0.05 * land + 0.02 * inn, hy: -0.03 * land, headP: -0.26 * inn + 0.004 * q + 0.3 * out, headR: 0.05 * inn, dip: c.small ? 0.2 * out : 0, lid: max(0.72 * inn, out, 0.25 * land), squint: 0.9 * out + 0.2 * inn, brow: 0.6 * inn, mouth: max(0.5 * inn, 0.95 * out), gape: 0.25 * out, mRound: 0.5 * inn, smile: -0.7 * inn - 0.3 * out, earP: -0.25 * inn + 0.7 * out, blush: 0.5 * out + 0.3 * smooth(v / 0.5), flop: 0.6 * up, tailS: -0.3 * inn, tailF: 0.35 * out, tailP: 0.2 * up });
  }
  if (a === 'perk' || a === 'nose') { // ears up: it has understood. Nose: stretches the nose towards what it looks at, with two little pushes
    const rests = c.posture === 'sit' ? 'sit' : 'stand', own = c.mum ? mumAct(rests, c) : c.pup ? pupAct(rests, c) : posture(c);
    const k = smooth(u / 0.22) * smooth((dur - u) / 0.3), pop = sin(Math.PI * clamp(u / 0.32, 0, 1));
    if (a === 'perk') return add(own, { earP: k * (0.9 * sin(Math.PI * clamp(u / 0.28, 0, 1)) * (u < 0.28 ? 1 : 0) - 0.9 * smooth((u - 0.26) / 0.12) + 0.55 * sin(Math.PI * clamp((u - 0.62) / 0.24, 0, 1))), lid: -0.34 * k, headP: -0.1 * k, lift: 0.07 * pop, squash: 0.03 * pop, smile: 0.5 * k, mouth: 0.18 * k, tailS: 0.5 * k });
    const push = 1 + 0.4 * sin(u * 6.5); if (c.small && rests === 'sit') return add(own, { hp: 0.045 * k * push, hz: 0.02 * k * push, headP: -0.02 * k, headR: 0.05 * k, earP: -0.25 * k, lid: -0.2 * k, tailS: 0.5 * k, tailF: 0.4 * sin(u * 9) * k }); // sitting, the head must not leave the shoulders
    return add(own, { hz: 0.1 * k * push, hp: 0.13 * k * push, headP: -0.24 * k * push, earP: -0.25 * k, lid: -0.2 * k, tailS: 0.5 * k, tailF: 0.4 * sin(u * 9) * k });
  }
  if (a === 'peer' && c.small) { // the nose very close to something on the ground, the eyes wide open and round, quite still
    const rests = c.posture === 'sit' ? 'sit' : 'stand', own = c.pup ? pupAct(rests, c) : posture(c), k = smooth(u / 0.45) * smooth((dur - u) / 0.35), tip = sin(u * 1.7) * k;
    return add(own, { dip: 0.62 * k, hz: 0.07 * k, hp: 0.14 * k, headP: 0.14 * k, headR: 0.045 * tip, lid: -0.3 * k, brow: 0.45 * k, lookY: -0.55 * k, lookX: 0.08 * tip, earP: -0.12 * k, tailS: -0.2 * k, smile: -0.25 * k, mRound: 0.35 * k });
  }
  if (a === 'draw' && c.small) { // one front paw, wet, goes about on the stone; the head follows it
    const k = smooth(u / 0.3) * smooth((dur - u) / 0.3), w = u * 7.4, sway = sin(w) * k, lift = max(0, sin(w * 0.5 + 1)) * k;
    return add(posture({ ...c, posture: 'stand' }), { frz: (0.6 + 0.17 * sin(w)) * k, fry: (0.05 + 0.04 * max(0, cos(w)) + 0.03 * lift) * k, hz: (0.05 + 0.035 * sin(w)) * k, hp: 0.12 * k, hy: -0.035 * k, arch: 0.1 * k, dip: 0.44 * k, headP: 0.13 * k + 0.02 * sway, headR: 0.04 * sway, lookY: -0.6 * k, lookX: 0.12 * sway, lid: 0.1 * k, tailP: 0.18 * k, tailS: 0.5 * k, tailF: 0.35 * sin(u * 3.2) * k, flop: c.pup ? 0.14 * k : 0, smile: 0.65 * k });
  }
  if (c.crow) return crowAct(a, c);
  if (c.chick) return chickAct(a, c);
  if (c.squirrel) return chikkuAct(a, c);
  if (a === 'share') a = 'talk'; // the mango is cut while it is being said
  if (a === 'point' && c.small) { const k = smooth(c.u / 0.35) * smooth((c.dur - c.u) / 0.35), w = sin(c.u * 5) * k; return add(posture({ ...c, posture: 'stand' }), { flz: ((c.begun ? 0.46 : c.low ? 0.5 : 0.6) + (c.low ? 0.03 : 0.02) * w) * k, fly: ((c.begun ? 1.02 : c.low ? 0.2 : 0.72) + (c.low ? -0.03 : 0.03) * w) * k, palmL: (c.low ? 0.1 : 0.55) * k, hp: (c.begun ? -0.12 : c.low ? 0.05 : -0.07) * k, headP: (c.begun ? -0.16 : c.low ? 0.16 : -0.04) * k, dip: (c.low ? 0.3 : 0) * k, frz: 0.04 * k, tailS: 0.4 * k, smile: 0.4 * k, mouth: chatter(c.t, c.seed) * k }); }
  if (a === 'count' && c.small) { // sits with both paws over the eyes, nodding with the numbers; at the end one paw slips down and an eye peeps out
    // low: keeps them there to the end; begun: they are there already (both for a wait that goes over a cut)
    const k = c.low ? smooth(u / 0.35) : c.begun ? smooth((dur - u) / 0.3) : inOut, peep = c.low ? 0 : smooth((u - (c.begun ? 0.25 : dur - 1.15)) / 0.25) * (1 - smooth((u - dur + 0.3) / 0.2)), nod = sin(u * 5.6) * (1 - peep), base = posture({ ...c, posture: 'sit' });
    return add(base, { cover: k, flz: (c.pup ? 0.12 : 0.185) * k, fly: (0.83 - 0.17 * peep) * k, frz: 0.03 * k, fry: (0.83 - (c.begun ? 0 : 0.17) * peep) * k, headP: (0.1 + 0.035 * nod) * k, headR: (0.05 * sin(u * 2.8) - 0.09 * peep) * k, lid: (1 - 1.1 * peep) * k, squint: 0.3 * k * (1 - peep), lookX: 0.25 * peep, smile: 0.35 * k, tailF: 0.5 * sin(u * 5.6) * k, hp: 0.02 * k });
  }
  if (a === 'flower' && c.small) { // reaches out with a flower and lets it go
    const k = inOut, go = smooth((u - LETGO + 0.3) / 0.3) * (1 - smooth((u - LETGO - 0.25) / 0.4)); return add(posture({ ...c, posture: 'stand' }), { flz: (0.6 + 0.04 * go) * k, fly: (0.56 - 0.12 * go) * k, hz: 0.04 * k + 0.03 * go, hp: 0.05 * go, lookY: -0.28 * k, headP: 0.05 * k, smile: 0.7 * k, tailS: 0.4 * k, tailF: 0.3 * sin(u * 5) * k });
  }
  if (a === 'press' && c.small && c.low) { // a paw into a bowl: up over the rim, down into the paint, a moment there, and out the same way
    const away = dur - u, high = smooth(u / 0.18) * smooth(away / 0.18), k = smooth((u - 0.04) / 0.3) * smooth((away - 0.04) / 0.3), down = smooth((u - 0.28) / 0.2) * smooth((away - 0.28) / 0.2);
    return add(posture({ ...c, posture: 'stand' }), { frz: 0.7 * k, fry: lerp(0.47, 0.08, down) * high, hp: 0.05 * k + 0.05 * down, arch: 0.06 * k, dip: 0.2 * k + 0.2 * down, headP: 0.1 * k, headR: 0.03 * k, lookY: -0.6 * k, lid: 0.12 * k, tailP: 0.12 * k, tailS: 0.5 * k, tailF: 0.2 * sin(u * 4) * k, flop: c.pup ? 0.18 * k : 0, smile: 0.5 });
  }
  if (a === 'press' && c.small) { // a paw print: after a film of a kitten that feels for water. The shoulders sink, the hind end stays up, one leg goes down almost straight, the head follows the paw
    const get = smooth(u / 0.42), off = smooth((u - dur + 0.42) / 0.4), k = get * (1 - off), lift = sin(Math.PI * clamp(u / 0.42, 0, 1)) * 0.17 + sin(Math.PI * clamp((u - dur + 0.42) / 0.42, 0, 1)) * 0.2, press = smooth((u - 0.4) / 0.1) * (1 - smooth((u - dur + 0.5) / 0.12));
    return add(posture({ ...c, posture: 'stand' }), { frz: 0.45 * k, fry: lift, hp: 0.1 * k + 0.02 * press, hy: -0.035 * k, arch: 0.1 * k, dip: 0.42 * k + 0.05 * press, headP: 0.12 * k, headR: 0.03 * k, lookY: -0.6 * k, lid: 0.12 * k, tailP: 0.12 * k, tailS: 0.5 * k, tailF: 0.2 * sin(u * 4) * k, flop: c.pup ? 0.18 * k : 0, smile: 0.5 });
  }
  if (a === 'showpaw' && c.small) { // one front paw held out with the clean pads towards us, proudly
    const k = smooth(u / 0.35) * smooth((dur - u) / 0.32), w = sin(u * 4.2) * k; return add(posture({ ...c, posture: 'stand' }), { flz: (0.52 + 0.015 * w) * k, fly: (0.56 + 0.03 * w) * k, palmL: k, hp: -0.06 * k, headP: -0.07 * k, headR: 0.05 * w, frz: 0.03 * k, tailS: 0.6 * k, tailF: c.pup ? 0.5 * sin(u * 12) * k : 0.15 * w, smile: 0.7 * k, lid: 0.12 * k, flop: c.pup ? 0.05 * k : 0, mouth: 0.4 * k });
  }
  if (a === 'tap' && c.small) { // one paw forward, two soft touches
    const k = inOut, pat = max(0, sin((u - 0.35) * TAU * 1.5)) * smooth((u - 0.35) / 0.1) * (1 - smooth((u - dur + 0.45) / 0.15));
    return add(posture({ ...c, posture: 'stand' }), { rim: c.rim ? 0.9 * k : 0, frz: (c.rim ? k * k : k) * ((c.rim ? 0.72 : 0.5) + 0.05 * pat), fry: ((c.rim ? 0.64 : c.low ? 0.42 : 0.6) - (c.rim ? 0.14 : 0.16) * pat) * k, hz: 0.05 * k, hp: 0.02 * k, dip: 0.1 * k, lookY: -0.1 * k, headR: 0.05 * k, smile: 0.5 * k, mouth: 0.25 * k, tailS: 0.4 * k });
  }
  if ((a === 'wand' || a === 'blow') && c.small) { // the far paw takes the wand out of the bottle, dips it, holds it in front of the mouth and she blows
    const w = wandAt({ action: a, dip: c.dip }, u, dur, Boolean(c.begun), Boolean(c.open)), arm = (c.begun ? 1 : smooth(u / 0.35)) * (c.open ? 1 : smooth((dur - u) / 0.3)), k = clamp(w.up, 0, 1), low = 1 - k, stir = sin(u * 9) * low * w.hold, puff = w.blow * (0.8 + 0.2 * sin(u * 11));
    return add(posture({ ...c, posture: 'stand' }), { flz: (lerp(0.5, 0.45, k) + 0.012 * stir) * arm, fly: (lerp(0.45, 0.4, k) + 0.3 * sin(Math.PI * clamp(k / 0.9, 0, 1)) ** 2 + 0.015 * stir + 0.012 * sin(u * 2.1) * k) * arm, palmL: 0, frz: 0.03 * arm, wand: w.hold, wandA: k, dip: (0.12 * low + 0.05 * w.blow) * arm, hp: 0.02 * low * arm, headP: (0.1 * low - 0.02 * k) * arm, headR: (0.05 * low - 0.03 * k * (1 - w.blow)) * arm, lookY: (-0.3 * low - 0.05 * k) * arm, lookX: 0.1 * k, tailS: 0.4 * arm, tailF: 0.2 * sin(u * 3), smile: 0.5 * (1 - w.blow), mouth: 0.42 * puff, mRound: w.blow, blush: 0.25 * w.blow, lid: 0.12 * w.blow });
  }
  if (a === 'kick' && c.small) { // one front paw swings back and pushes the ball
    const back = smooth(u / 0.3) * (1 - smooth((u - 0.34) / 0.18)), push = smooth((u - 0.38) / 0.17) * (1 - smooth((u - 0.8) / 0.4)); return add(posture({ ...c, posture: 'stand' }), { frz: -0.12 * back + 0.44 * push, fry: 0.12 * back + 0.13 * push, hz: -0.05 * back + 0.07 * push, hp: -0.03 * back + 0.05 * push, dip: 0.08 * (back + push), headP: 0.05 * (back + push), lookY: -0.25 * inOut, tailS: 0.5 * inOut, flop: c.pup ? 0.2 * push : 0, smile: 0.6 * inOut, mouth: 0.45 * push });
  }
  if (a === 'pickup' && c.small) { // the far paw goes down to the pebble, takes it, and lifts it up in front of her chest
    const get = c.begun ? 1 : smooth(u / 0.6), up = c.begun ? 1 : smooth((u - 0.95) / 0.75), low = get * (1 - up), sway = sin(u * 2.1) * up;
    return add(posture({ ...c, posture: 'stand' }), { flz: lerp(0.5, 0.44, up) * get, fly: (lerp(0.03, 0.36, up) + 0.16 * sin(Math.PI * get) * (1 - up) + 0.012 * sway) * get, palmL: 0, frz: 0.03 * get, gem: c.begun || u > 0.85 ? 1 + 0.1 * u : 0, dip: 0.3 * low, hp: 0.04 * low, headP: 0.2 * low + 0.05 * up, lookY: -0.5 * low - 0.25 * up, tailS: 0.4 * get, tailF: 0.2 * sin(u * 3), smile: 0.3 + 0.4 * up });
  }
  if (a === 'clear' && c.small) { // one front paw takes a leaf out of the channel, lifts it and throws it aside; or the leaf sticks, and she leans back and pulls
    if (c.stuck) { const k = smooth(u / 0.45) * smooth((dur - u) / 0.35), tug = max(0, sin((u - 0.55) * TAU * 1.15)) * smooth((u - 0.5) / 0.15) * smooth((dur - u) / 0.3); return add(posture({ ...c, posture: 'stand' }), { frz: (0.5 - 0.14 * tug) * k, fry: (0.12 + 0.1 * tug) * k, hz: 0.05 * k - 0.16 * tug, hp: 0.05 * k - 0.1 * tug, dip: 0.3 * k - 0.1 * tug, headP: 0.08 * k - 0.12 * tug, headR: 0.09 * tug, lookY: -0.35 * k, lid: 0.85 * tug, squint: tug, brow: -0.6 * k, tailS: 0.6 * k, tailF: 0.7 * sin(u * 11) * k, earL: 0.2 * tug, earR: 0.2 * tug, flop: c.pup ? 0.35 * tug : 0, mouth: 0.3 * k, mWide: 0.8 * tug, mTeeth: tug, blush: 0.5 * tug }); }
    const down = smooth(u / 0.45) * (1 - smooth((u - 0.62) / 0.28)), up = smooth((u - 0.6) / 0.3) * (1 - smooth((u - 1.1) / 0.18)), toss = smooth((u - 1.04) / 0.16) * (1 - smooth((u - 1.34) / 0.32));
    return add(posture({ ...c, posture: 'stand' }), { frz: 0.5 * down + 0.55 * up + 0.38 * toss, fry: 0.1 * down + 0.46 * up + 0.74 * toss, hz: 0.07 * down + 0.03 * up - 0.03 * toss, hp: 0.07 * down - 0.02 * up - 0.09 * toss, dip: 0.36 * down + 0.08 * up, headP: 0.08 * down - 0.02 * up - 0.1 * toss, headR: -0.05 * up, lookY: -0.35 * down - 0.1 * up + 0.25 * toss, tailS: 0.5 * inOut, tailF: 0.35 * sin(u * 7) * inOut, flop: c.pup ? 0.25 * toss : 0, smile: 0.6 * inOut, mouth: 0.15 * up + 0.5 * toss });
  }
  if (a === 'stop' && c.small && c.rim) { // one paw over the rim of the tub, and it stays on the floating coconut
    const k = inOut, w = sin(u * 2.2); return add(posture({ ...c, posture: 'stand' }), { rim: k, frz: (0.9 + 0.006 * w) * k * k, fry: (0.5 + 0.012 * w + 0.22 * sin(Math.PI * clamp(u / 0.4, 0, 1))) * k, hp: 0.02 * k, dip: 0.02 * k, headY: k, lookY: -0.15 * k, tailS: 0.5 * k, tailF: 0.4 * sin(u * 4) * k, smile: 0.7 * k });
  }
  if (a === 'stop' && c.small) { // both front paws out, low, to hold the ball
    const k = inOut, hop = sin(Math.PI * clamp(u / 0.35, 0, 1)); return add(posture({ ...c, posture: 'stand' }), { flz: 0.44 * k, frz: 0.36 * k, fly: 0.13 * k + 0.1 * hop, fry: 0.11 * k + 0.08 * hop, hy: -0.05 * k, hz: -0.04 * k, hp: 0.12 * k - 0.1 * hop, dip: 0.2 * k, headP: 0.02 * k, lookY: -0.3 * k, tailS: 0.6 * k, tailF: 0.6 * sin(u * 9) * k, flop: c.pup ? 0.35 * hop : 0, smile: 0.7 * k, mouth: 0.4 * k });
  }
  if (a === 'splash' && c.small) { // little jumps on the spot, all paws down together
    const f = u / HOP - floor(u / HOP), on = u < floor((dur - 0.02) / HOP) * HOP ? 1 : 0, s = sin(Math.PI * clamp((f - 0.12) / 0.88, 0, 1)) * on, land = (1 - smooth(f / 0.16)) * smooth(u / 0.2); return add(posture({ ...c, posture: 'stand' }), { lift: 0.2 * s, hy: -0.07 * land, hp: -0.12 * s * cos(Math.PI * f), arch: 0.2 * land - 0.2 * s, flz: 0.14 * s, frz: 0.09 * s, fly: 0.1 * s, fry: 0.12 * s, blz: -0.05 * s, brz: -0.03 * s, bly: 0.04 * s, bry: 0.05 * s, headP: -0.06 * s + 0.06 * land, tailS: 0.7, tailF: 0.5 * sin(u * 14), flop: c.pup ? 0.6 * smooth(clamp(f * 2 - 0.9, 0, 1)) * on + 0.1 * land : 0, smile: 1, mouth: 0.75, lid: 0.9 * smooth((s - 0.6) / 0.3), squint: 1 });
  }
  if (a === 'drip') { // a raindrop lands on the nose: she squints at it, blinks twice and laughs
    const hit = 0.5, v = u - hit, k = smooth(v / 0.12) * smooth((dur - u) / 0.3), blink = smooth(v / 0.05) * (1 - smooth((v - 0.12) / 0.1)) + smooth((v - 0.55) / 0.06) * (1 - smooth((v - 0.66) / 0.1)) + smooth((v - 0.95) / 0.06) * (1 - smooth((v - 1.06) / 0.1)); const o = posture(c);
    return add(o, { drop: u < hit ? smooth(u / hit) ** 1 * (u / hit) : 1 + clamp(v / 0.45, 0, 1), headP: -0.07 * smooth(u / 0.4) * (1 - k) + 0.06 * Math.exp(-max(0, v) * 6) * k, headR: 0.05 * k * sin(v * 5), hy: -0.02 * Math.exp(-max(0, v) * 8) * k, lid: blink - 0.15 * k * (1 - blink), brow: 0.3 * k, lookY: -0.35 * k * (1 - smooth((v - 0.9) / 0.3)), squint: 0.3 * blink, mouth: 0.35 * k * (1 - smooth((v - 0.8) / 0.3)), mRound: k * (1 - smooth((v - 0.8) / 0.3)), earP: 0.2 * Math.exp(-max(0, v) * 4) * k, smile: 0.5 * smooth((v - 0.9) / 0.3) });
  }
  if (a === 'shove' && c.small) { // walks with the head low, the nose against something, and leans into it
    const k = smooth(u / 0.25) * smooth((dur - u) / 0.25), w = act('walk', c), step = sin(c.dist * 7); return add(w, { dip: 0.95 * k, hp: 0.1 * k, headP: (0.12 + 0.03 * step) * k, arch: 0.08 * k, lookY: -0.4 * k, tailS: 0.5 * k, tailF: 0.4 * sin(u * 11) * k, smile: 0.4 * k, flop: c.pup ? (0.2 + 0.06 * step) * k : 0 });
  }
  if (a === 'tiptoe' && c.small) { // slow high steps, each paw set down with care, the head low and the ears up
    const cycle = 0.62, st = 0.6, ph = c.dist / cycle, w = TAU * ph, off: Record<Foot, number> = { bl: 0, fl: 0.78, br: 0.5, fr: 0.28 };
    let p = pose({ side: 1, hy: -0.03 + 0.022 * cos(w * 2 + 0.4), hp: 0.04 * sin(w * 2 + 0.6), arch: 0.28 + 0.12 * sin(w * 2), dip: 0.3 + 0.04 * sin(w * 2 - 0.5), headP: -0.06, headR: 0.04 * sin(w), tailP: 0.14 + 0.08 * sin(w), tailS: 0.5, smile: 0.95, lid: -0.06, brow: 0.2, flop: c.pup ? 0.06 + 0.05 * cos(w * 2) : 0 });
    for (const f of FEET) p = set(p, foot(f, pace(ph + off[f], st, cycle, f[0] === 'f' ? 0.17 : 0.11, f[0] === 'f' ? 0.06 : 0, 0.5))); return p;
  }
  if (a === 'point') a = 'wave';
  if (c.mum) return mumAct(a, c);
  if (c.pup) return pupAct(a, c);
  if (!c.small) a = nearest(a, '') as ActionKey; // some are only for Minnu
  if (!drawn) a = ({ pounce: 'jump', bat: 'wave', sniff: 'look', wash: 'idle', roll: 'laugh', play: 'dance' } as Partial<Record<ActionKey, ActionKey>>)[a] ?? a; // these are only drawn
  switch (a) {
    case 'walk': return travel(c, false);
    case 'run': return travel(c, true);
    case 'trot': return trot(c);
    case 'jump': return jump(c);
    case 'pounce': return pounce(c);
    case 'bounce': { // a rocking hop: the front paws come up together, she lands on them and the hind legs follow
      const cycle = 0.92, ph = c.dist / cycle, w = TAU * ph, off: Record<Foot, number> = { bl: 0, br: 0.14, fl: 0.5, fr: 0.44 }, at = (x: number) => cos(w - TAU * x);
      let p = pose({ side: 1, rush: 0.12, hy: 0.03 + 0.05 * cos(2 * (w - TAU * 0.4)) * 0.6 + 0.02 * at(0.3), hp: -0.06 - 0.17 * at(0.18), arch: 0.12 - 0.15 * at(0.3), dip: 0.08 + 0.05 * at(0.68), headP: -0.07 * at(0.25), headR: 0.05 * sin(w * 0.5), tailP: 0.1 * at(0.9), tailC: 0.07 * at(0.15), tailS: 0.7, wag: smooth(3 * at(0.13) - 2), earP: 0.12 * at(0.7), smile: 0.95, mouth: 0.5 });
      for (const f of FEET) { const front = f[0] === 'f'; p = set(p, foot(f, pace(ph + off[f], front ? 0.36 : 0.46, cycle, front ? 0.22 : 0.09, front ? 0.12 : -0.02, 0.8))); }
      return p;
    }
    case 'slide': { // runs, locks the front paws and slides on with wide eyes
      const { lock, still } = skidOf(dur), v = (u / dur - lock) * dur, end = (1 - lock) * dur, stop = (still - lock) * dur, s = smooth((v + 0.04) / 0.16) * (1 - smooth((v - stop) / (end - stop))), shake = sin(u * 31) * s, after = smooth((v - stop) / (end - stop)), run = gallop(c), rest = posture({ ...c, posture: 'stand' });
      const skids = add(rest, { side: 1, hy: -0.05 + 0.004 * shake, hz: -0.1, hp: 0.1, arch: 0.42, dip: 0.24, headP: -0.12, flz: 0.42 + 0.012 * shake, frz: 0.33 - 0.012 * shake, blz: 0.14, brz: 0.1, lid: -0.3, mouth: 0.6, smile: 0.4, earP: -0.1, tailS: 0.4, tailP: -0.12, tailF: 0.3 * shake, skid: smooth(v / 0.1) * (1 - smooth((v - stop * 0.7) / (stop * 0.3))) });
      return v < 0.2 ? mix2(run, skids, smooth((v + 0.04) / 0.16)) : mix2(skids, rest, after);
    }
    case 'chase': { // the run, with a butterfly just out of reach
      const p = gallop(c), off = smooth((u - dur + 0.45) / 0.45);
      return add(p, { toy: smooth(u / 0.25) * smooth((dur - u) / 0.2), toyX: 1.02 + 0.07 * sin(u * 5.1) + 0.12 * off, toyY: 1.24 + 0.09 * sin(u * 7.3 + 1) + 0.6 * off, lookY: 0.22, gaze: 0.12, headP: -0.14 });
    }
    case 'stretch': { // front paws far out, chest down to the grass, hips high, eyes shut and a big yawn; then a small shake
      const f = u / dur, k = smooth(f / 0.24) * (1 - smooth((f - 0.74) / 0.18)), deep = smooth((f - 0.2) / 0.25) * (1 - smooth((f - 0.66) / 0.12)), quiver = sin(u * 38) * deep * 0.006, yawn = smooth((f - 0.26) / 0.14) * (1 - smooth((f - 0.62) / 0.12)), shake = sin(u * 26) * smooth((f - 0.86) / 0.04) * (1 - smooth((f - 0.96) / 0.04));
      return add(b, { hy: 0.035 * k + quiver, hz: -0.09 * k - 0.03 * deep, hp: (0.42 + 0.05 * deep) * k, arch: (-0.35 - 0.15 * deep) * k, dip: 0.12 * k, headP: -0.12 * yawn, headR: 0.03 * k + 0.1 * shake, flz: (0.47 + 0.05 * deep) * k, frz: (0.38 + 0.05 * deep) * k, blz: -0.05 * k, brz: -0.04 * k, tailP: 0.12 * k, tailC: 0.05 * k, tailS: 0.4 * k, tailF: 0.3 * quiver * 100, lid: 0.95 * smooth((f - 0.1) / 0.12) * (1 - smooth((f - 0.7) / 0.1)), squint: 0.9 * yawn, mouth: 0.95 * yawn, smile: 0.4 * yawn, earP: 0.25 * yawn });
    }
    case 'yarn': { // taps the ball of wool with one paw after the other; it rolls away and she pulls it back
      const T = 1.5, n = floor(u / T), v = u - n * T, k = inOut, near = n % 2 === 0, f = near ? 'fr' : 'fl', o = near ? 'fl' : 'fr', up = smooth((v - 0.12) / 0.2) * (1 - smooth((v - 0.36) / 0.09)), hit = smooth((v - 0.36) / 0.09) * (1 - smooth((v - 0.52) / 0.25)), away = smooth((v - 0.42) / 0.3) * (1 - smooth((v - 0.95) / 0.5)), s = max(up, hit), x = 0.97 + 0.17 * away;
      return add(posture({ ...c, posture: 'stand' }), { side: 1, yarn: smooth(u / 0.25) * smooth((dur - u) / 0.25), yarnX: x, hp: (-0.14 * up + 0.05 * hit - 0.03) * k, hz: (0.05 * hit - 0.03 * up) * k, hy: (-0.03 - 0.03 * hit) * k, arch: 0.12 * k, dip: (0.26 + 0.08 * hit) * k, headR: 0.05 * sin(u * 2.4) * k, headP: -0.06 * up * k, gaze: 0.22 * k, lookY: -0.24 * k, lid: -0.12 * k, mouth: (0.35 + 0.3 * hit) * k, smile: 0.35 * k, tailF: 0.5 * sin(u * 6) * k, earP: -0.12 * up,
        [f + 'z']: ((near ? 0.42 : 0.26) * up + (near ? 0.52 : 0.33) * hit) * k, [f + 'y']: (0.42 * up + 0.2 * hit) * k, [o + 'z']: (near ? -0.02 : 0.08) * k, blz: 0.03 * k, brz: -0.05 * k });
    }
    case 'peek': { // a box with somebody in it: ears first, then the whole face, and down again
      const inn = smooth((u - 0.2) / 0.35) * smooth((dur - u - 0.15) / 0.35), T = 2.1, v = (u - 0.55) % T, hide = u < 0.55 || dur - u < 0.9 ? 0 : smooth((v - 0.85) / 0.22) * (1 - smooth((v - 1.62) / 0.16)), pop = hide ? 0 : max(0, sin(clamp((v - 0.02) / 0.4, 0, 1) * Math.PI)) * smooth(u - 0.4), sway = sin(u * 3.1);
      return add(posture({ ...c, posture: 'stand' }), { side: 1, box: smooth(u / 0.22) * smooth((dur - u) / 0.18), hp: -1.08 * inn, hz: 0.3 * inn, hy: (-0.44 - 0.75 * hide + 0.05 * pop) * inn, dip: 0.42 * inn, arch: 0.15 * inn, blz: 0.2 * inn, brz: 0.26 * inn, flz: 0.1 * inn, fly: 0.63 * (1 - hide) * inn, frz: -0.36 * inn, fry: 0.69 * (1 - hide) * inn, headR: 0.09 * sway * inn, headP: -0.08 * pop, lid: -0.2 * pop, mouth: (0.45 + 0.35 * pop) * inn * (1 - hide), smile: 0.4 * inn, tailP: 0.35 * inn, tailF: 0.7 * sin(u * 7) * inn, earP: 0.1 * hide });
    }
    case 'tug': { // up on the hind legs with a rope in both paws, leaning back with all her weight
      const k = smooth(u / 0.4) * smooth((dur - u) / 0.35), p1 = 0.5 + 0.5 * sin(u * 3.6 - 0.8), pull = p1 * p1 * (3 - 2 * p1), jerk = sin(u * 27) * pull * 0.008;
      return add(posture({ ...c, posture: 'stand' }), { side: 1, rope: smooth((u - 0.15) / 0.2) * smooth((dur - u) / 0.25), taut: pull, hp: (-0.94 - 0.24 * pull) * k + jerk, hz: (0.3 - 0.06 * pull) * k, hy: (-0.17 - 0.03 * pull) * k, dip: (0.42 + 0.08 * pull) * k, arch: 0.15 * k, blz: 0.24 * k, brz: 0.2 * k, flz: (0.44 - 0.12 * pull) * k + jerk, fly: (0.74 + 0.03 * pull) * k, frz: (0.46 - 0.13 * pull) * k + jerk, fry: (0.68 + 0.03 * pull) * k, headR: (0.05 + 0.07 * pull) * k, lid: 0.95 * smooth(pull * 1.6 - 0.2) * k, squint: 0.4 * pull * k, brow: -0.8 * pull * k, mouth: 0.35 * k, mTeeth: smooth(pull * 1.7) * k, mWide: 0.4 * pull * k, smile: -1.1 * k, earP: 0.35 * pull * k, tailP: -0.25 * k, tailF: 0.3 * sin(u * 5) * k });
    }
    case 'whisper': { // a paw beside the mouth, the eyes to the side
      const k = inOut, s = sin(u * 2.6);
      return add(posture({ ...c, posture: 'stand' }), { frz: 0.27 * k, fry: (0.77 + 0.012 * s) * k, hp: -0.03 * k, flz: 0.03 * k, headR: (0.09 + 0.02 * s) * k, headP: 0.05 * k, dip: 0.06 * k, lookX: 0.32 * s * smooth(abs(s) * 2) * k, lid: 0.16 * k, brow: 0.55 * k, smile: -0.25 * k, mouth: 0.2 * k, earP: 0.12 * k, tailS: 0.2 * k });
    }
    case 'shy': { // sits small, ears down, one paw at the mouth, and looks up now and then
      const k = inOut, s = sin(u * 1.9), up = smooth(sin(u * 1.9 + 0.6) * 2);
      return add(posture({ ...c, posture: 'sit' }), { frz: (0.22 + 0.01 * s) * k, fry: (0.5 + 0.015 * s) * k, headP: (0.17 - 0.13 * up) * k, headR: (0.12 + 0.03 * s) * k, headY: 0.1 * s * k, earP: 1.1 * k, earL: 0.7 * k, earR: 0.7 * k, brow: k, lid: (0.12 - 0.08 * up) * k, lookY: 0.2 * up * k, lookX: 0.2 * s * k, blush: 0.8 * k, smile: -1.4 * k, mouth: 0.2 * k, squash: -0.02 * k, tailF: 0.35 * sin(u * 3) * k });
    }
    case 'bat': { // sits and hits at a butterfly: the paw waits at the chest, then flicks out
      const k = inOut, T = 1.3, n = floor(u / T), v = u - n * T, hit = (at: number) => smooth((v - at) / 0.11) * (1 - smooth((v - at - 0.13) / 0.24)), a1 = hit(0.42), a2 = hit(0.8), far = n % 3 === 2, s = max(a1, a2);
      const x = 0.64 + 0.06 * sin(u * 2.1) + 0.1 * smooth((v - 0.48) / 0.2) * (1 - smooth((v - 1) / 0.3)), y = 0.86 + 0.06 * sin(u * 3.3 + 1) + 0.16 * smooth((v - 0.46) / 0.16) * (1 - smooth((v - 0.95) / 0.35)), arrive = 1 - smooth(u / 0.5), leave = smooth((u - dur + 0.5) / 0.5);
      const toy = { toy: smooth(u / 0.2) * smooth((dur - u) / 0.2), toyX: x + 0.1 * arrive + 0.05 * leave, toyY: y + 0.7 * arrive + 0.9 * leave }, face = { headP: (-0.05 - 0.05 * s) * k, headR: (0.05 * sin(u * 2.1) - 0.05 * s) * k, gaze: 0.42 * k, lookY: (0.02 + (y - 0.86) * 1.2) * k, lid: -0.18 * k, mouth: 0.3 * s * k, smile: 0.3 * k, tailF: 0.5 * sin(u * 5) * k };
      if (!flat) return add(b, { ...toy, ...face, hp: 0.1 * s * k, frz: (0.12 + 0.2 * s) * k, fry: (0.1 + 0.26 * s) * k, flz: (0.1 + 0.12 * a2) * k, fly: (0.08 + 0.18 * a2) * k });
      const paw = { z: 0.27 + 0.3 * s, y: 0.31 + 0.27 * s }, f = far ? 'fl' : 'fr';
      return add(posture({ ...c, posture: 'sit' }), { ...toy, ...face, dip: 0.07 * s * k, hp: -0.05 * s * k, [f + 'z']: (paw.z - (far ? 0.2 : 0)) * k, [f + 'y']: paw.y * k });
    }
    case 'sniff': { // as in the film: a paw reaches out, the body leans over it, the nose searches the ground, then the head comes up to look
      const f = u / dur, down = smooth(f / 0.14) * (1 - smooth((f - 0.66) / 0.13)), out = smooth((f - 0.1) / 0.17), back = 1 - smooth((f - 0.9) / 0.1), lift = sin(Math.PI * clamp((f - 0.08) / 0.2, 0, 1)), lean = smooth((f - 0.2) / 0.16) * back, look = smooth((f - 0.7) / 0.12) * back, quick = sin(t * 21) * (0.4 + 0.6 * abs(sin(t * 2.3))) * down;
      return pose({ side: 1, hz: 0.1 * lean, hy: -0.03 * lean, hp: 0.12 * down * lean - 0.05 * look, arch: 0.12 * down, dip: 0.98 * down - 0.12 * look + 0.05 * sin(u * 1.9) * down, headP: 0.05 * quick - 0.35 * look + 0.08 * sin(u * 1.3) * look, tailP: 0.12 * sin(u * 0.9), tailS: 0.5, earP: -0.1 * down, lookY: -0.25 * down + 0.25 * look, lid: 0.12 * down, smile: 0.35,
        frz: (-0.1 + 0.36 * out) * back, fry: 0.12 * lift, frp: 0.8 * lift, flz: -0.13 * out * back, brz: -0.13 * out * back, blz: 0.08 * back });
    }
    case 'play': { // two of them, as in the film: one crouches, rears up on the hind legs and pats the other, then drops down again
      const T = 2.3, v = (((t + (seedOf(c) % 1) * T) % T) + T) % T, k = inOut, low = smooth(v / 0.2) * (1 - smooth((v - 0.5) / 0.14)), up = smooth((v - 0.52) / 0.26) * (1 - smooth((v - 1.82) / 0.24)), fall = smooth((v - 1.84) / 0.16) * (1 - smooth((v - 2.08) / 0.22)), wag = sin(u * 16) * low;
      const back = clamp(2 - (c.gap ?? 2), 0, 0.8) / 2; // standing closer than planned, both keep back
      const pat = (n: number) => up * max(0, sin((v - 0.75) * TAU * 2.1 + n * Math.PI)), p1 = pat(0), p2 = pat(1), dab = low * max(0, sin(v * 13)), hop = up * (1 - up) * 4; // hop: the hind legs jump along while the body comes up
      return mix2(posture({ ...c, plan: 'flat', posture: 'stand' }), add(pose({ side: 1, hy: -0.09 * low - 0.05 * up - 0.03 * fall, hx: 0, hz: 0.35 * up + 0.012 * wag, hp: 0.13 * low - 0.98 * up + 0.05 * (p1 - p2) + 0.06 * fall, arch: 0.3 * low + 0.12 * up, dip: 0.5 * low + 0.34 * up + 0.3 * fall, headP: 0.08 * sin(v * 9) * up, tailP: 0.35 * wag + 0.1, tailF: 0.5 * wag, tailS: 0.5, earP: 0.3 * up, smile: 0.6, mouth: 0.25 * up + 0.2 * dab, lid: -0.12 * low,
        frz: 0.05 * low + 0.12 * dab + (0.46 + 0.26 * p1) * up + 0.08 * fall, fry: 0.09 * dab + (0.52 + 0.15 * p1) * up, flz: 0.02 * low + (0.45 + 0.25 * p2) * up + 0.05 * fall, fly: (0.5 + 0.15 * p2) * up, frp: 0.6 * up, flp: 0.6 * up, blz: 0.05 * low + 0.39 * up, brz: -0.05 * low + 0.26 * up, bly: 0.05 * hop, bry: 0.05 * hop }), { hz: -back, flz: -back, frz: -back, blz: -back, brz: -back }), k);
    }
    case 'wash': { // licks a paw, then rubs it over the cheek and the ear
      const k = inOut, T = 2.1, v = (u % T) / T, rub = smooth((v - 0.36) / 0.1) * (1 - smooth((v - 0.94) / 0.06)), r = sin(((v - 0.4) / 0.56) * TAU * 2) * rub, lick = (1 - rub) * (0.5 + 0.5 * sin(u * 13));
      if (!flat) return add(b, { fly: (0.44 + 0.06 * r) * k, fry: (0.44 - 0.06 * r) * k, flz: 0.02 * k, frz: 0.02 * k, headP: (0.12 + 0.05 * r) * k, lid: 0.9 * rub * k, squint: 0.5 * rub * k, mouth: 0.25 * lick * k });
      return add(posture({ ...c, posture: 'sit' }), { frz: (0.15 - 0.2 * rub - 0.03 * r) * k, fry: (0.665 + 0.12 * rub + 0.075 * r - 0.02 * lick) * k, headR: (0.02 + 0.1 * rub + 0.05 * r) * k, headP: (0.13 + 0.05 * r + 0.05 * lick) * k, lid: (0.25 + 0.72 * rub) * k, squint: 0.55 * rub * k, mouth: 0.3 * lick * k, earR: 0.5 * max(0, r) * k, smile: 0.1 * k, gaze: 0.1 * k, lookY: -0.2 * k });
    }
    case 'roll': { // over onto the back, paws in the air, and up again
      const k = smooth((u - 0.1) / 0.5) * smooth((dur - u - 0.05) / 0.5), w = sin(u * 5.2) * k, p1 = sin(u * 7) * k, p2 = sin(u * 7 + 2.2) * k;
      if (!flat) return add(posture({ ...c, posture: 'sit' }), { roll: (1.62 + 0.12 * w / max(k, 0.01)) * k, fly: (0.16 + 0.07 * p1) * k, fry: (0.16 + 0.07 * p2) * k, flz: 0.22 * k, frz: 0.24 * k, blz: 0.06 * p2, brz: 0.06 * p1, mouth: 0.45 * k, smile: 0.4 * k, squint: 0.35 * k });
      return add(posture({ ...c, posture: 'sit' }), { roll: 1.66 * k + 0.13 * w, flz: (0.24 + 0.1 * p1) * k, fly: (0.22 + 0.1 * p2) * k, frz: (0.33 + 0.08 * p2) * k, fry: (0.36 + 0.08 * p1) * k, headR: -0.1 * w, headP: -0.05 * k, tailF: 0.4 * w, mouth: (0.35 + 0.12 * p1) * k, smile: 0.4 * k, squint: 0.3 * k, blush: 0.4 * k, gaze: 0.2 * p1 });
    }
    case 'idle': if (drawn && !c.side && c.posture === 'stand' && dur > 4.5) { // a long wait: sits down after a while and now and then licks a paw, like the kittens on the bench in the film
      const from = 1.3 + (seedOf(c) % 1) * 1.6, k = smooth((u - from) / 0.6) * smooth((dur - u - 0.1) / 0.5), v = u - from - 2.6, n = floor(v / 9), w = v - n * 9, lick = v > 0 && u - w + 4.2 < dur - 1 ? smooth(w / 0.4) * (1 - smooth((w - 3.8) / 0.4)) : 0;
      const rest = mix2(b, posture({ ...c, posture: 'sit' }), k); return add(lick ? mix2(rest, act('wash', { ...c, u: w, dur: 4.2, posture: 'sit' }), lick) : rest, { headR: 0.04 * sin(t * 0.9 + c.seed), headY: 0.07 * sin(t * 0.6 + c.seed), tailS: 0.2 * k });
    } // falls through
    case 'stand': case 'sit': return add(b, { headR: 0.04 * sin(t * 0.9 + c.seed), headY: 0.07 * sin(t * 0.6 + c.seed) });
    case 'sleep': return set(b, { lid: 1, smile: 0.35, mouth: 0.05 + 0.05 * sin(t * 2.2 + c.seed), tailS: 0.05 });
    case 'look': {
      if (drawn) { const g = glance(u, dur), s = abs(g); return add(b, { headY: 0.95 * g, headR: 0.1 * g, headP: -0.08 * s, lookX: 0.34 * g, lid: -0.12 * s, earP: -0.12 * s, hp: -0.03 * s, smile: -0.1 }); }
      const k = sin((u / max(dur, 0.1)) * TAU) * inOut;
      return add(b, { headY: 0.85 * k, headP: -0.12 * abs(k), headR: 0.12 * k, lookX: 0.32 * k, cw: 0.14 * k, sw: 0.08 * k, smile: -0.1 });
    }
    case 'sing': {
      const s = sin(beat * 0.5);
      return add(b, { headR: 0.13 * s, headP: -0.13 - 0.05 * abs(sin(beat)), headY: 0.1 * sin(beat * 0.25), cr: 0.05 * s, hy: -0.012 * abs(sin(beat)), mouth: chatter(t * 0.7, c.seed), smile: 0.35, tailS: 0.35, ...(c.small ? { lid: 0.92 * smooth(0.5 + 2.4 * sin(beat * 0.25)), squint: 0.95 * smooth(0.5 + 2.4 * sin(beat * 0.25)) } : {}), ...(q ? {} : { fly: 0.1 + 0.05 * s, fry: 0.1 - 0.05 * s, flx: 0.05, frx: -0.05 }) });
    }
    case 'talk': if (c.small && c.posture === 'stand') { // tells it with an open paw held out in front, and puts it down again in between
      const T = 3.4, v = (u + 0.9) % T, g = smooth((v - 0.7) / 0.35) * (1 - smooth((v - 2.6) / 0.4)) * smooth(u / 0.3) * smooth((dur - u) / 0.35), w = sin(u * 5.3);
      return add(b, { headP: 0.045 * sin(t * 5.1 + c.seed), headR: 0.06 * sin(t * 2.3 + c.seed) - 0.04 * g, headY: 0.05 * sin(t * 1.7), mouth: chatter(t, c.seed), smile: 0.25, tailS: 0.3, flz: (0.56 + 0.04 * w) * g, fly: (0.5 + 0.07 * w) * g, palmL: smooth(g * 2 - 0.5), hp: -0.04 * g, frz: 0.03 * g });
    } return add(b, { headP: 0.045 * sin(t * 5.1 + c.seed), headR: 0.07 * sin(t * 2.3 + c.seed), headY: 0.05 * sin(t * 1.7), mouth: chatter(t, c.seed), smile: 0.2, ...(q ? {} : { fly: 0.08 + 0.05 * sin(t * 4), fry: 0.08 + 0.05 * sin(t * 3.3 + 1), flz: 0.04, frz: 0.04 }) });
    case 'spin': case 'dance': {
      const s = sin(beat * 0.5), k = abs(sin(beat * 0.5)), lead = smooth(max(0, s) * 1.6), other = smooth(max(0, -s) * 1.6), base = posture({ ...c, posture: 'stand' });
      if (q) return add(base, { hr: 0.13 * s, hx: 0.045 * s, hw: 0.1 * s, cr: -0.1 * s, cx: 0, hy: -0.03 - 0.035 * abs(sin(beat)), headR: -0.2 * s, headP: -0.07, headY: 0.14 * s, tailS: 0.5, smile: 0.4, squint: 0.35, ...{ fly: 0.17 * lead, flz: 0.1 * lead, flx: 0.05 * lead, flp: 0.5 * lead, fry: 0.17 * other, frz: 0.1 * other, frx: -0.05 * other, frp: 0.5 * other }, squash: 0.025 * k });
      if (plan === 'upright') return add(base, { hx: 0.05 * s, hr: 0.2 * s, hy: 0.02 * k, headR: -0.14 * s, bly: 0.07 * lead, bry: 0.07 * other, flz: 0.16 + 0.03 * s, fly: 0.24 + 0.12 * s, frz: -0.26 - 0.06 * s, fry: 0.24 - 0.12 * s, smile: 0.4, squint: 0.3, tailS: 0.7, squash: -0.02 * k });
      return add(base, { hx: 0.05 * s, hr: 0.14 * s, cr: -0.12 * s, hy: -0.03 - 0.03 * abs(sin(beat)), headR: -0.16 * s, hw: 0.3 * s, bly: 0.06 * lead, bry: 0.06 * other, fly: 0.3 + 0.12 * s, fry: 0.3 - 0.12 * s, flx: 0.07, frx: -0.07, smile: 0.4, squint: 0.35, tailS: 0.35 });
    }
    case 'wave': {
      const k = inOut, w = sin(u * 11) * k;
      if (plan === 'upright') return add(b, { frz: -0.37 * k - 0.05 * w, fry: (0.37 - 0.02 * w) * k, headR: -0.08 * k, headP: -0.05 * k, smile: 0.4 * k, mouth: 0.4 * k * (0.6 + 0.4 * sin(u * 6)) });
      if (c.small) return add(posture({ ...c, posture: 'stand' }), { // as on her sheet: on three legs, with the open paw beside the cheek
        flz: (0.5 + 0.045 * w) * k, fly: (0.75 - 0.05 * w) * k, palmL: k, hp: -0.05 * k, headR: (-0.08 + 0.02 * w) * k, headP: -0.05 * k, frz: 0.03 * k, tailS: 0.4 * k, smile: 0.4 * k, mouth: 0.6 * k * (0.75 + 0.25 * sin(u * 6)) });
      if (flat) return add(posture({ ...c, posture: 'sit' }), { // sits and lifts the front paw forward, beside the cheek; a cat's leg cannot go back over its shoulder
        flz: (0.31 + 0.06 * w) * k, fly: (0.63 - 0.03 * w) * k, hp: -0.05 * k, headR: 0.07 * k, headP: -0.05 * k, gaze: 0.12 * k, smile: 0.4 * k, mouth: 0.4 * k * (0.6 + 0.4 * sin(u * 6)) });
      return add(b, { ...raise(c, 'r', (c.posture === 'stand' && q ? 0.42 : 0.5) * k, 0.14 * k + 0.07 * w, 0.2 * k), headR: 0.13 * k, headP: -0.05 * k, cr: 0.07 * k, hx: q ? 0.035 * k : 0, smile: 0.4 * k, mouth: 0.3 * k * (0.6 + 0.4 * sin(u * 6)) });
    }
    case 'eat': {
      const k = inOut, lap = 0.5 + 0.5 * sin(t * 9);
      if (flat) return add(posture({ ...c, posture: 'stand' }), { dip: (0.97 + 0.03 * lap) * k, headP: 0.07 * lap * k, headR: 0.02 * sin(t * 1.3) * k, hp: 0.08 * k, arch: 0.1 * k, mouth: 0.4 * lap * k, lid: 0.45 * k, lookY: -0.2 * k, tailP: -0.4 * k, tailS: -0.1 });
      if (plan === 'upright') return add(b, { fly: (0.4 + 0.012 * lap) * k, flz: -0.07 * k, fry: (0.42 + 0.012 * lap) * k, frz: 0.03 * k, headP: (0.12 + 0.05 * lap) * k, mouth: 0.3 * lap * k, squint: 0.3 * k });
      if (!q) return add(b, { fly: 0.32 * k, fry: 0.32 * k, flx: -0.15 * k, frx: 0.15 * k, flz: 0.1 * k, frz: 0.1 * k, headP: 0.18 * k, mouth: 0.35 * lap * k, squint: 0.3 * k });
      return add(posture({ ...c, posture: 'stand' }), { cp: 0.3 * k, sp: 0.2 * k, hp: 0.1 * k, hy: -0.03 * k, np: 0.95 * k, headP: (0.5 + 0.05 * lap) * k, fly: 0, flz: 0.05 * k, frz: 0.05 * k, flx: 0.05 * k, frx: -0.05 * k, mouth: 0.4 * lap * k, lid: 0.3 * k, tailP: -0.2 * k, tailS: 0.15 });
    }
    case 'hug': {
      const k = inOut, s = sin(u * 4.2);
      return add(b, { headR: (0.32 + 0.1 * s) * k, headP: 0.1 * k, np: 0.12 * k, cp: 0.06 * k, hz: 0.05 * k, lid: 0.92 * k, squint: 0.5 * k, smile: 0.4 * k, blush: 0.9 * k, ...(q ? {} : { flz: 0.2 * k, frz: 0.2 * k, fly: 0.2 * k, fry: 0.2 * k }) });
    }
    case 'cheer': {
      const k = inOut, h = abs(sin(u * 6.5)), base = posture({ ...c, posture: 'stand' });
      if (c.small) return add(posture({ ...c, posture: 'stand' }), { // her joyful leap: up on the hind legs with both paws open in the air
        lift: 0.24 * h * k, hp: (-1.08 - 0.05 * h) * k, hz: 0.3 * k, hy: (-0.17 + 0.05 * h) * k, dip: 0.42 * k, arch: 0.15 * k, blz: (0.24 - 0.05 * h) * k, brz: (0.3 - 0.06 * h) * k, bly: 0.03 * h * k, bry: 0.03 * h * k, flz: (0.36 + 0.04 * sin(u * 13)) * k, fly: (1.04 + 0.05 * h) * k, frz: (-0.62 - 0.03 * sin(u * 13)) * k, fry: (0.93 + 0.05 * h) * k, palmL: k, palmR: k, headP: -0.12 * k, mouth: 0.85 * k, smile: 0.5 * k, tailP: -0.3 * k });
      if (flat) return add(posture({ ...c, posture: 'sit' }), { lift: 0.14 * h * k, squash: (0.05 * h - 0.02) * k, flz: 0.23 * k, fly: (0.6 + 0.08 * h) * k, frz: 0.29 * k, fry: (0.44 + 0.1 * h) * k, hp: -0.07 * k, headP: -0.14 * k, mouth: 0.8 * k, smile: 0.5 * k, squint: 0.2 * k });
      if (plan === 'upright') return add(base, { lift: 0.13 * h * k, flz: 0.17 * k, fly: (0.36 + 0.05 * h) * k, frz: -0.37 * k, fry: (0.37 + 0.05 * h) * k, headP: -0.1 * k, mouth: 0.75 * k, smile: 0.5, squint: 0.3 * k, tailS: 0.2 });
      if (q) return add(base, { hp: -0.78 * k, hy: (-0.06 + 0.05 * h) * k, hz: 0.13 * k, sp: -0.12 * k, cp: 0.05 * k, headP: -0.12 * k, lift: 0.1 * h * k, ...raise(c, 'l', (0.66 + 0.1 * h) * k, 0.12 * k, 0.05 * k), ...raise(c, 'r', (0.66 + 0.1 * h) * k, 0.12 * k, 0.05 * k), blz: 0.12 * k, brz: 0.12 * k, mouth: 0.75 * k, smile: 0.5, squint: 0.4 * k, tailP: 0.6 * k, tailS: 0.3 });
      return add(base, { lift: 0.13 * h * k, fly: (0.5 + 0.05 * h) * k, fry: (0.5 + 0.05 * h) * k, flx: 0.06 * k, frx: -0.06 * k, headP: -0.12 * k, mouth: 0.75 * k, smile: 0.5, squint: 0.4 * k });
    }
    case 'laugh': {
      const k = inOut, h = sin(t * 17);
      if (c.small) return add(posture({ ...c, posture: 'sit' }), { headP: (-0.16 + 0.03 * h) * k, squash: 0.014 * h * k, hp: -0.05 * k, mouth: (0.74 + 0.16 * h) * k, lid: 0.9 * k, squint: k, smile: 0.6 * k, blush: 0.45 * k, headR: 0.08 * sin(t * 2.4) * k, flz: 0.1 * k, fly: (0.27 + 0.012 * h) * k, frz: 0.2 * k, fry: (0.25 - 0.012 * h) * k }); // sits and holds the belly
      return add(b, { headP: (-0.2 + 0.035 * h) * k, cp: -0.05 * k, squash: 0.012 * h * k, mouth: (0.68 + 0.2 * h) * k, lid: 0.86 * k, squint: k, smile: 0.6 * k, blush: 0.5 * k, headR: 0.08 * sin(t * 2.4) * k });
    }
    case 'cry': {
      const k = inOut, h = max(0, sin(t * 8));
      return add(b, { headP: 0.24 * k, np: 0.1 * k, squash: -0.012 * h * k, smile: -1.4 * k, mouth: (0.3 + 0.18 * h) * k, lid: 0.22 * k, squint: 0.3 * k, brow: k, earP: 0.85 * k, tear: k, tailP: -0.4 * k, ...(q ? {} : { fly: 0.34 * k, fry: 0.34 * k, flx: -0.09 * k, frx: 0.09 * k, flz: 0.06 * k, frz: 0.06 * k }) });
    }
    case 'surprise': {
      const k = inOut, j = sin(Math.PI * clamp(u / 0.35, 0, 1));
      if (c.small) { const up = smooth((u - 0.3) / 0.25) * k, face = { mouth: 0.75 * k, mRound: k, smile: -0.4 * k, lid: -0.34 * k, earP: -0.25 * k, headP: -0.1 * k, tailS: -0.2 }; // jumps up, then paws on the cheeks, or on all fours when she stands
        return c.posture === 'sit' ? add(b, { ...face, lift: 0.1 * j, squash: 0.05 * j, flz: 0.17 * up, fly: 0.62 * up, frz: 0.02 * up, fry: 0.62 * up }) : add(b, { ...face, lift: 0.19 * j, hy: 0.03 * j - 0.02 * up, hz: -0.05 * up, arch: 0.35 * k, flz: 0.22 * j + 0.04 * up, fly: 0.12 * j, frz: 0.12 * j + 0.05 * up, fry: 0.07 * j, blz: -0.05 * j, brz: -0.14 * j, bly: 0.04 * j, bry: 0.07 * j, frp: 0.5 * j, flp: 0.5 * j, tailP: 0.1 * k, tailF: 0.4 * sin(u * 12) * k }); }
      return add(b, { lift: 0.13 * j, headP: -0.13 * k, cp: -0.06 * k, mouth: 0.6 * k, smile: -0.5 * k, lid: -0.3 * k, earP: -0.3 * k, squash: 0.05 * j, tailP: 0.3 * k, tailS: -0.2, ...(q ? {} : { fly: 0.24 * k, fry: 0.24 * k, flx: 0.04 * k, frx: -0.04 * k }) });
    }
    default: return b; // only for Kunju or Chikku, see chick.ts and chikku.ts
  }
}

const MOOD: Record<Mood, Partial<Pose>> = {
  happy: { smile: 0.4, lid: 0.03 }, calm: { smile: -0.2 }, cheeky: { smile: 0.45, brow: -0.35, lid: 0.24, squint: 0.35, headR: 0.09 },
  sad: { smile: -1.35, lid: 0.14, brow: 0.9, earP: 0.6, headP: 0.12, tailP: -0.3 }, surprised: { lid: -0.25, smile: -0.35, earP: -0.2 }, puzzled: { smile: -0.75, brow: 0.6, lid: -0.12, headR: 0.13 }, sleepy: { brow: 0.3, lid: 0.5, smile: -0.2, headP: 0.1, earP: 0.25 },
};
export function finish(p: Pose, mood: Mood | undefined, t: number, seed: number, stares = false, frozen = false): Pose {
  const r = mood ? add(p, MOOD[mood]) : { ...p } as Pose;
  if (frozen) return r; // a statue does not blink
  // blinking, at uneven but repeatable moments
  const slot = 3.1, n = floor((t + seed) / slot), at = 0.4 + 2.2 * (abs(sin(n * 91.7 + seed * 13)) % 1), x = (t + seed) - n * slot - at;
  const blink = max(0, 1 - abs(x - 0.08) / 0.08) * clamp((t - 0.3) / 0.2, 0, 1); // the opening picture has open eyes
  if (!stares) r.lid = min(1, lerp(r.lid, 1, smooth(blink * 1.4)));
  // now and then one ear twitches or the tip of the tail flicks (drawn characters)
  const flick = (every: number, k: number, long: number) => { const m = floor((t + seed * k) / every), y = (t + seed * k) - m * every - (every - long) * (abs(sin(m * 57.3 + seed * k)) % 1); return y > 0 && y < long ? [sin((y / long) * Math.PI) * sin((y / long) * TAU * 1.5 + 0.6), m] : [0, m]; };
  const [e, side] = flick(2.3, 1.7, 0.36), [f] = flick(1.9, 2.9, 0.9); if (side % 2) r.earL += e; else r.earR += e; r.tailF += 0.45 * f;
  return r;
}
