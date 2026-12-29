// How Mittu moves. Measured from film of puppies: a Shih Tzu runs in quick small bounds, about three or four a second, with both
// hind paws landing together, and a trotting puppy takes short steps with diagonal paws together. The loose ears fly up as the
// body drops and flap down as it rises, a moment late, and the plumed tail wags from its root. A puppy bows with the chest on the
// grass and the hips up before it springs, and pulls a rope with its mouth.
// What is not here is done as Minnu does it, with the ears trailing behind.
import { act, foot, pace, posture, skidOf, pounceAir, jumpAir, type Ctx } from './actions';
import { FEET, mix, pose, type Foot, type Pose } from './pose';
import { clamp, smooth, type ActionKey } from './types';

const TAU = Math.PI * 2, { sin, cos, max, min, abs, PI } = Math;
const add = (p: Pose, o: Partial<Pose>): Pose => { const r = { ...p } as Pose; for (const k in o) r[k] = (r[k] ?? 0) + (o[k] as number); return r; };
const steps = (p: Pose, f: (f: Foot, front: boolean) => { z: number; y: number; p: number }): Pose => { for (const k of FEET) p = { ...p, ...foot(k, f(k, k[0] === 'f')) } as Pose; return p; };

/** Short quick steps. The hips and the tail swing, the ears rock. */
function walk(c: Ctx): Pose {
  const cycle = 0.58, st = 0.6, ph = c.dist / cycle, w = TAU * ph, off: Record<Foot, number> = { bl: 0, fr: 0.1, br: 0.5, fl: 0.6 };
  return steps(pose({ side: 1, hy: 0.006 + 0.011 * cos(w * 2 - 0.5), hp: 0.022 * sin(w * 2 + 0.4), arch: 0.04 * sin(w * 2), dip: 0.07 + 0.03 * sin(w * 2 - 0.9), headP: 0.03 * sin(w * 2 + 0.7), headR: 0.045 * sin(w), flop: 0.05 + 0.05 * cos(w * 2 + 0.9), flopS: 0.09 * sin(w - 0.8), tailS: 0.8, tailP: 0.05 * sin(w), smile: 1, mouth: 0.42 }), (f, front) => pace(ph + off[f], st, cycle, front ? 0.075 : 0.055, front ? 0.03 : 0, 0.6));
}
/** The happy trot of the four puppies in the film: diagonal paws together with a hop at every beat. */
function trot(c: Ctx): Pose {
  const cycle = 0.78, st = 0.44, ph = c.dist / cycle, beat = TAU * ph * 2, off: Record<Foot, number> = { bl: 0, fr: 0.03, br: 0.5, fl: 0.53 };
  return steps(pose({ side: 1, rush: 0.1, hy: 0.022 + 0.026 * sin(beat - 0.6), hp: 0.025 * sin(beat + 0.7) - 0.02, arch: 0.05 * sin(beat), dip: 0.04 + 0.03 * sin(beat - 0.9), headP: -0.04 + 0.03 * sin(beat + 0.3), headR: 0.035 * sin(beat / 2), flop: 0.24 + 0.17 * cos(beat - 0.6), flopS: 0.05 * sin(beat / 2 - 0.8), tailS: 0.75, smile: 0.95, mouth: 0.42 }), (f, front) => pace(ph + off[f], st, cycle, front ? 0.1 : 0.08, front ? 0.04 : 0));
}
/** The run: pushes off with both hind legs, flies stretched out with the ears streaming, lands on the front paws and gathers up. */
function run(c: Ctx): Pose {
  const cycle = 1.02, st = 0.25, ph = c.dist / cycle, w = TAU * ph, at = (peak: number) => cos(w - TAU * peak), fly = smooth(0.5 + 0.75 * at(0.36)), tuck = smooth(0.5 + 0.9 * at(0.86)), off: Record<Foot, number> = { bl: 0, br: 0.975, fl: 0.48, fr: 0.43 };
  return steps(pose({ side: 1, rush: 0.75 + 0.25 * at(0.4), hy: -0.01 + 0.075 * fly + 0.02 * tuck, hp: 0.03 - 0.13 * at(0.12) + 0.05 * at(0.7), arch: 0.5 * tuck - 0.3 * fly, dip: 0.1 + 0.1 * at(0.72), headP: -0.08 * at(0.15), flop: 0.6 + 0.36 * at(0.52), flopS: 0.05 * at(0.2), tailP: 0.16 * at(0.88), tailS: 0.25, smile: 1, mouth: 0.62 }), (f, front) => { const q = pace(ph + off[f], st, cycle, front ? 0.11 : 0.09, front ? 0.07 : -0.02, front ? 1.05 : 1.15), g = fly * smooth(q.y / 0.05); return { ...q, z: q.z + (front ? 0.15 : -0.16) * g, y: q.y + (front ? 0.06 : 0.08) * g }; });
}
/** Ears that follow the body: they lift as it drops, hang as it rises, and swing after a shake of the head. */
export function trail(a: ActionKey, c: Ctx): Pose {
  const D = 0.075, p = act(a, { ...c, pup: false }), q = act(a, { ...c, pup: false, u: c.u - D, t: c.t - D }), high = (o: Pose) => o.hy + o.lift - 0.4 * o.dip - 0.55 * o.hp, fall = (high(q) - high(p)) / D;
  return add(p, { flop: clamp(0.16 * fall, -0.05, 0.75), flopS: clamp((-0.16 * (p.headR - q.headR)) / D, -0.35, 0.35), tailS: 0.25 });
}

/** Standing on the hind legs like the puppy in the film: straight up, looking up, paws bent before the chest, and small steps to stay in balance. k: how far up. */
function upright(k: number, t: number, right = 0, left = 0): Partial<Pose> {
  const w = t * TAU * 1.7, st = smooth((k - 0.8) / 0.2), l = max(0, sin(w)) * st, r = max(0, -sin(w)) * st, sway = sin(w + 0.4) * st;
  return { hp: -1.3 * k + 0.03 * sin(w * 0.5) * st, hz: 0.02 * k + 0.012 * sway, hy: 0.09 * k - 0.012 * abs(sin(w)) * st, dip: 0.16 * k, headP: -0.12 * k, headR: 0.03 * sway, blz: (0.07 + 0.03 * sway) * k, brz: (0.04 - 0.03 * sway) * k, bly: 0.035 * l, bry: 0.035 * r, beg: k > 0.5 ? smooth((k - 0.5) / 0.3) * 0.5 + 0.501 : 0,
    ...(k > 0.5 ? { frz: right, flz: left, fry: 0.12 * sin(w + 1) * st * (1 - right), fly: 0.12 * sin(w + 2.6) * st * (1 - left) } : { frz: 0.02 * k, flz: 0.04 * k, fry: 1.25 * k, fly: 1.25 * k, frp: -0.4 * k, flp: -0.4 * k }), tailP: -0.1 * k, tailS: 0.3 * k };
}

export function pupAct(a: ActionKey, c: Ctx): Pose {
  const { u, dur } = c, inOut = smooth(u / 0.3) * smooth((dur - u) / 0.3), stand = () => posture({ ...c, posture: 'stand' });
  switch (a) {
    case 'walk': return walk(c);
    case 'trot': return trot(c);
    case 'run': return run(c);
    case 'chase': { const off = smooth((u - dur + 0.45) / 0.45); return add(run(c), { toy: smooth(u / 0.25) * smooth((dur - u) / 0.2), toyX: 1.05 + 0.07 * sin(u * 5.1) + 0.12 * off, toyY: 1.2 + 0.09 * sin(u * 7.3 + 1) + 0.6 * off, lookY: 0.22, gaze: 0.12, headP: -0.12 }); }
    case 'bounce': { // the hop of the sheet: both front paws come up together
      const cycle = 0.8, ph = c.dist / cycle, w = TAU * ph, off: Record<Foot, number> = { bl: 0, br: 0.06, fl: 0.5, fr: 0.45 }, at = (x: number) => cos(w - TAU * x);
      return steps(pose({ side: 1, hy: 0.028 + 0.03 * cos(2 * (w - TAU * 0.4)) + 0.02 * at(0.3), hp: -0.07 - 0.16 * at(0.18), arch: 0.05 - 0.12 * at(0.3), dip: 0.04 + 0.05 * at(0.68), headP: -0.06 * at(0.25), headR: 0.05 * sin(w * 0.5), flop: 0.4 + 0.32 * at(0.5), tailP: 0.08 * at(0.9), tailS: 0.8, wag: smooth(3 * at(0.13) - 2), smile: 1, mouth: 0.6 }), (f, front) => pace(ph + off[f], front ? 0.36 : 0.46, cycle, front ? 0.17 : 0.08, front ? 0.1 : -0.02, 0.8));
    }
    case 'slide': { // runs, locks the front paws and slides on, ears flying forward
      const { lock, still } = skidOf(dur), v = (u / dur - lock) * dur, end = (1 - lock) * dur, stop = (still - lock) * dur, after = smooth((v - stop) / (end - stop)), s = smooth((v + 0.04) / 0.16) * (1 - after), shake = sin(u * 31) * s;
      const skids = add(stand(), { hy: -0.03 + 0.004 * shake, hz: -0.07, hp: 0.16, arch: 0.2, dip: 0.14, headP: -0.1, flz: 0.36 + 0.01 * shake, frz: 0.27 - 0.01 * shake, blz: 0.12, brz: 0.1, lid: -0.28, mouth: 0.75, smile: 0.4, flop: 0.8 * smooth(1 - v / (stop + 0.2)) + 0.05 * shake, tailS: -0.3, tailP: 0.1, skid: smooth(v / 0.1) * (1 - smooth((v - stop * 0.7) / (stop * 0.3))) });
      return v < 0.2 ? mix(run(c), skids, smooth((v + 0.04) / 0.16)) : mix(skids, stand(), after);
    }
    case 'jump': { const air = jumpAir(u, dur), s = sin(PI * air); return add(act(a, { ...c, pup: false }), { flop: air > 0 && air < 1 ? 0.5 * s + 0.4 * smooth(air * 1.6 - 0.5) * s : 0.5 * smooth((u / dur - 0.76) / 0.04) * (1 - smooth((u / dur - 0.84) / 0.12)), rush: 0.5 * s, hp: -0.16 * s, flz: 0.2 * s, fly: 0.24 * s, flp: 0.5 * s, frz: 0.1 * s, fry: 0.13 * s, frp: 0.3 * s, smile: 0.3 * s, mouth: 0.4 * s }); } // the front paws reach up
    case 'pounce': { // the play bow: chest on the grass, hips up and wagging, then a spring
      const go = dur - 0.95, air = pounceAir(u, dur), s = sin(PI * air), low = smooth(u / 0.32) * (1 - smooth((u - go + 0.02) / 0.1)), up = air > 0 && air < 1 ? cos(PI * air) : 0, wiggle = sin(u * 17) * smooth((u - 0.35) / 0.25) * low, land = smooth((air - 0.9) / 0.1) * (1 - smooth((u - dur + 0.32) / 0.3));
      return add(stand(), { hy: 0.11 * low - 0.05 * land, hx: 0.022 * wiggle, hz: -0.07 * low, hp: 0.55 * low - 0.5 * up * s + 0.1 * land, arch: -0.3 * low - 0.5 * s + 0.3 * land, dip: 0.26 * low + 0.12 * s + 0.3 * land, headR: 0.05 * wiggle, headP: -0.1 * low, squash: 0.03 * s - 0.03 * land, flz: 0.37 * low + 0.34 * s + 0.08 * land, frz: 0.3 * low + 0.36 * s + 0.1 * land, fly: 0.15 * s, fry: 0.18 * s, blz: -0.04 * low - 0.27 * s, brz: -0.03 * low - 0.23 * s, bly: 0.05 * s, bry: 0.05 * s, blp: 0.8 * s, brp: 0.8 * s, flop: 0.06 * abs(wiggle) + 0.75 * s, flopS: 0.1 * wiggle, tailS: 0.7 * low, tailP: 0.1 * low, wag: 0.9 * low, rush: 0.7 * s, lid: -0.12 * low, mouth: 0.45 * low + 0.6 * s, smile: 0.3 });
    }
    case 'shake': { // from the head to the tail, the ears flying
      const on = smooth((u - 0.1) / 0.18) * smooth((dur - 0.35 - u) / 0.25), w = sin(u * 31), w2 = sin(u * 31 - 0.7); return add(stand(), { headR: 0.2 * w * on, headP: 0.05 * on, hx: 0.016 * w2 * on, hy: -0.025 * on, flop: (0.55 + 0.3 * abs(w)) * on, flopS: 0.55 * w2 * on, tailF: 0.9 * w2 * on, tailS: 0.4 * on, lid: on, squint: 0.7 * on, smile: 0.5 * on });
    }
    case 'bow': { // chest down, hips up and wagging, the ears bouncing, and a happy open mouth
      const k = smooth(u / 0.25) * smooth((dur - u) / 0.3), wiggle = sin(u * 17) * k, hop = Math.abs(sin(u * 5.2)) * k;
      return add(stand(), { hy: (0.11 + 0.025 * hop) * k, hx: 0.022 * wiggle, hz: -0.07 * k, hp: (0.53 + 0.03 * hop) * k, arch: -0.3 * k, dip: 0.16 * k, headR: 0.06 * wiggle, headP: -0.16 * k, flz: 0.37 * k, frz: 0.3 * k, blz: -0.04 * k, brz: -0.02 * k, flop: 0.2 * k + 0.35 * hop, flopS: 0.08 * wiggle, tailS: 0.5 * k, tailF: 0.7 * wiggle, wag: 0.8 * k, smile: 0.6 * k, mouth: 0.55 * k });
    }
    case 'stretch': { // the bow again, long and slow, with a yawn, and a good shake at the end
      const f = u / dur, k = smooth(f / 0.22) * (1 - smooth((f - 0.62) / 0.14)), deep = smooth((f - 0.2) / 0.2) * (1 - smooth((f - 0.55) / 0.12)), yawn = smooth((f - 0.24) / 0.14) * (1 - smooth((f - 0.52) / 0.1)), sh = smooth((f - 0.76) / 0.05) * (1 - smooth((f - 0.94) / 0.05)), shake = sin(u * 30) * sh, q = sin(u * 38) * deep * 0.005;
      return add(stand(), { hy: 0.12 * k + q, hz: -0.1 * k - 0.02 * deep, hp: (0.57 + 0.03 * deep) * k, arch: -0.35 * k, dip: 0.27 * k + 0.1 * sh, headP: -0.12 * yawn, headR: 0.03 * k + 0.16 * shake, hx: 0.008 * shake, flz: (0.4 + 0.03 * deep) * k, frz: (0.33 + 0.03 * deep) * k, blz: -0.04 * k, brz: -0.03 * k, lid: 0.95 * max(smooth((f - 0.1) / 0.1) * (1 - smooth((f - 0.58) / 0.08)), sh), squint: 0.9 * max(yawn, 0.7 * sh), mouth: 0.9 * yawn + 0.25 * sh, smile: 0.4, flop: 0.35 * sh + 0.35 * abs(shake), flopS: -0.45 * sin(u * 30 - 0.9) * sh, tailS: 0.3 * k, tailF: 0.8 * shake });
    }
    case 'tug': { // braced on all four legs with the rope in the mouth, leaning back and shaking the head
      const k = smooth(u / 0.35) * smooth((dur - u) / 0.35), T = 1.7, v = (u % T) / T, pull = smooth(v / 0.2) * (1 - smooth((v - 0.78) / 0.2)), shake = sin(u * 13) * pull;
      return add(stand(), { rope: smooth((u - 0.08) / 0.18) * smooth((dur - u) / 0.22), taut: pull, hz: (-0.06 - 0.07 * pull) * k + 0.006 * shake, hy: (0.05 - 0.03 * pull) * k, hp: (0.32 + 0.06 * pull) * k, arch: -0.12 * k, dip: (0.3 + 0.06 * pull) * k, headR: 0.13 * shake * k, headY: 0.25 * shake * k, headP: -0.06 * pull * k, flz: (0.13 + 0.03 * pull) * k, frz: (0.1 + 0.03 * pull) * k, blz: 0.03 * k, brz: 0.02 * k, brow: -0.7 * pull * k, lid: 0.18 * pull * k, squint: 0.3 * pull * k, smile: -0.35 * k, mouth: 0, flop: (0.1 + 0.16 * abs(shake)) * k, flopS: -0.32 * sin(u * 13 - 0.9) * pull * k, tailS: 0.4 * k, wag: 0.8 * pull * k });
    }
    case 'spin': { // after the tail, round and round, seen from all sides: how far round is worked out in spun(), the drawing is in pupturn.ts
      const w = u * TAU * 3.4, near = 0.5 + 0.5 * sin(u * TAU * 1.25);
      return add(stand(), { hy: (0.006 + 0.012 * sin(w)) * inOut, flop: (0.3 + 0.1 * sin(w - 1)) * inOut, tailC: 0.12 * inOut, tailS: 0.3 * inOut, mouth: (0.45 + 0.4 * near) * inOut, mTongue: 0.7 * inOut, squint: 0.9 * inOut, lid: 0.95 * inOut, smile: 0.6 * inOut });
    }
    case 'sniff': return add(trail(a, c), { hy: 0.07 * inOut, hp: 0.2 * inOut, arch: -0.15 * inOut, dip: 0.3 * inOut }); // nose to the grass and the hips high
    case 'whisper': return add(trail(a, c), { frz: -0.17 * inOut, fry: 0.02 * inOut, headR: -0.02 * inOut }); // the paw beside the mouth, on the near cheek
    case 'idle': case 'stand': if (c.posture === 'stand') { // never a statue: breathes, shifts its weight, tilts the head now and then
      const g = c.t + (c.seed ?? 0) * 7, tip = smooth((sin(g * 0.9) - 0.55) / 0.3) * (sin(g * 0.37) > 0 ? 1 : -1), shift = sin(g * 0.75), wagging = smooth((sin(g * 0.6 + 1) + 0.1) / 0.4);
      return add(act(a, { ...c, pup: false }), { hy: 0.005 * sin(g * 3.1), hx: 0.012 * shift, hp: 0.012 * sin(g * 3.1 - 0.5), headR: 0.13 * tip, headY: 0.12 * sin(g * 0.52), headP: 0.03 * sin(g * 1.3), flopS: 0.08 * tip, flop: 0.03 + 0.03 * sin(g * 3.1 - 1), tailS: 0.35 * wagging });
    } return act(a, { ...c, pup: false });
    case 'sit': case 'sleep': return act(a, { ...c, pup: false });
    case 'play': { // after the film of a Shih Tzu: a crouch, a quick push up to stand straight on the hind legs, small steps to balance while the paws pat, then down on the front paws
      const T = 2.3, seed = ((c.seed ?? 0) % 1 + 1) % 1, v = (((c.t + seed * T) % T) + T) % T, low = smooth(v / 0.18) * (1 - smooth((v - 0.42) / 0.14)), up = smooth((v - 0.46) / 0.26) * (1 - smooth((v - 1.84) / 0.22)), land = smooth((v - 1.98) / 0.08) * (1 - smooth((v - 2.06) / 0.2)), pat = (n: number) => up * max(0, sin((v - 0.72) * TAU * 1.9 + n * PI)), back = clamp(2 - (c.gap ?? 2), 0, 0.8) / 2, wag = sin(u * 16) * low;
      return mix(stand(), add(add(stand(), upright(up, c.t, 0.55 * pat(0), 0.95 * pat(1))), { hy: -0.05 * low - 0.05 * land, hp: 0.16 * low + 0.1 * land, dip: 0.3 * low + 0.3 * land, hx: 0.012 * wag, tailF: 0.4 * wag, flop: 0.45 * land + 0.3 * smooth((v - 0.46) / 0.1) * (1 - smooth((v - 0.7) / 0.2)), mouth: 0.3 * up + 0.35 * low, smile: 0.4, hz: -back, flz: up > 0.5 ? 0 : -back, frz: up > 0.5 ? 0 : -back, blz: -back, brz: -back }), inOut);
    }
    case 'cheer': { // the same stand with both paws up, and little hops
      const h = abs(sin(u * 6.5)) * inOut, k = smooth(u / 0.32) * smooth((dur - u) / 0.36), show = smooth((k - 0.55) / 0.35), p = upright(k, c.t, 0.1, 0.25);
      return add(add(stand(), p), { lift: 0.13 * h, fly: (0.85 + 0.12 * sin(u * 13)) * show, fry: (0.8 + 0.12 * sin(u * 13 + 1.6)) * show, palmL: show, palmR: show, flop: 0.3 * h + 0.2 * abs(sin(u * 6.5 - 0.6)) * inOut, mouth: 0.8 * inOut, smile: 0.5 * inOut, headP: -0.08 * inOut });
    }
    case 'surprise': { const j = sin(PI * clamp(u / 0.35, 0, 1)); return add(trail(a, c), { flop: 0.55 * j + 0.3 * smooth((u - 0.2) / 0.1) * inOut * (1 - 0.6 * smooth((u - 0.5) / 0.4)) }); }
    case 'dance': return add(trail(a, c), { tailS: 0.3, wag: 0 });
    default: return trail(a, c);
  }
}
/** How far round Mittu has gone while chasing the tail, and how far bent. Whole rounds of about 1.6 seconds, faster at every lunge for the tail. */
export function spun(u: number, dur: number) {
  const n = max(1, Math.round((dur - 0.3) / 1.45)), f = clamp((u - 0.2) / max(dur - 0.5, 0.4), 0, 1), r = 0.1, e = (f < r ? (f * f) / (2 * r) : f > 1 - r ? 1 - r - (1 - f) ** 2 / (2 * r) : f - r / 2) / (1 - r), spin = TAU * n * e;
  return { spin: spin + 0.1 * sin(spin * 2) * smooth(f / 0.1) * smooth((1 - f) / 0.1), turns: TAU * n, curl: smooth(u / 0.4) * smooth((dur - u) / 0.36) };
}
