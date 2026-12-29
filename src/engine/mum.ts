// How the two mothers move, after their model sheets: Malu the cat (ref-img/malu) and July the Shih Tzu (ref-img/july).
// On four feet they go as Minnu does, and July's long ears trail behind as Mittu's do. They sing sitting, greet and take fright on two
// legs, whisper and are shy with a paw at the mouth, and sleep curled up. up, plop, roll, sit and lie are the poses of flatmum.ts.
import { act, posture, type Ctx } from './actions';
import { pupAct, trail } from './puppy';
import { mix, type Pose } from './pose';
import { clamp, smooth, type ActionKey } from './types';

const TAU = Math.PI * 2, { sin, cos, max, abs, PI, floor } = Math;
const add = (p: Pose, o: Partial<Pose>): Pose => { const r = { ...p } as Pose; for (const k in o) r[k] = (r[k] ?? 0) + (o[k] as number); return r; };
const chatter = (t: number, seed: number) => clamp((0.5 + 0.5 * sin(t * 13 + seed)) * 0.75 * (0.35 + 0.5 + 0.5 * sin(t * 7.3 + seed * 2 + 1)), 0, 0.85);

/** Malu after her own tail: a quick round on four feet, and in the last round, when her back is to us, she comes up on the hind legs and reaches for the tail. */
export function spunMalu(u: number, dur: number) {
  const n = max(1, Math.round((dur - 0.3) / 1.45)), f = clamp((u - 0.2) / max(dur - 0.5, 0.4), 0, 1), r = 0.08, e = (f < r ? (f * f) / (2 * r) : f > 1 - r ? 1 - r - (1 - f) ** 2 / (2 * r) : f - r / 2) / (1 - r), last = 1.75, w = e * (n - 1 + last), A = 0.8, F = 4.26;
  const own = max(0, w - (n - 1)) / last, v = own * TAU, spin = w < n - 1 ? w * TAU : (n - 1) * TAU + v - A * (sin(v - F) + sin(F)); return { spin, turns: TAU * n, curl: smooth(u / 0.4) * smooth((dur - u) / 0.36), rise: smooth((1.35 - abs(v - F)) / 0.8) };
}

export function mumAct(a: ActionKey, given: Ctx): Pose {
  const july = given.mum === 'july', c: Ctx = { ...given, mum: undefined, small: true }, { u, dur, t } = c, k = smooth(u / 0.32) * smooth((dur - u) / 0.32), slow = smooth(u / 0.5) * smooth((dur - u) / 0.5);
  const same = (q = a) => (july ? trail(q, c) : act(q, c)), still = (p: Ctx['posture']) => { const o = posture({ ...c, posture: p }); return july ? add(o, { tailS: 0.35, flop: 0.02 + 0.02 * sin(t * 2.2 - 0.8) }) : o; }, ears = (v: number): Partial<Pose> => (july ? { flop: v } : {}), low = (p: Pose): Pose => ({ ...p, flop: p.flop * 0.55 }) as Pose; // the ears only fly right up when she runs or takes fright; when she skids they hang
  /** On the hind legs, with small steps to stay in balance. */
  const tall = (v: number): Partial<Pose> => { const w = t * TAU * 0.9; return { up: v, hx: 0.012 * sin(w) * v, headR: 0.03 * sin(w + 0.5) * v, bly: 0.02 * max(0, sin(w)) * v, bry: 0.02 * max(0, -sin(w)) * v, tailS: 0.2 * v }; };
  switch (a) {
    case 'wave': { // up on two legs, with the open paw beside the cheek
      const w = sin(u * 9.5) * k; return add(add(still('stand'), tall(k)), { flz: ((july ? 0.41 : 0.31) + 0.05 * w) * k, fly: ((july ? 0.36 : 0.38) - 0.03 * w) * k, palmL: k, frz: 0.02 * k, fry: 0.02 * w, headR: (-0.06 + 0.02 * w) * k, headP: -0.05 * k, smile: 0.4 * k, mouth: 0.6 * k * (0.75 + 0.25 * sin(u * 6)), ...ears(0.05 * abs(w)) });
    }
    case 'cheer': { // the same with both paws up, and little hops
      const h = abs(sin(u * 6.5)), w = sin(u * 13); return add(add(still('stand'), tall(k)), { lift: 0.16 * h * k, flz: ((july ? 0.43 : 0.3) + 0.03 * w) * k, fly: (0.45 + 0.05 * h) * k, frz: ((july ? -0.47 : -0.36) - 0.03 * w) * k, fry: (0.45 + 0.05 * h) * k, palmL: k, palmR: k, headP: -0.1 * k, mouth: 0.85 * k, smile: 0.5 * k, ...ears(0.3 * h * k) });
    }
    case 'surprise': { // "Playful startle": ducks for a blink, leaps straight up off all four feet and lands on the front paws first. Then "Surprise" of the speaking sheet: up on the hind legs with both paws before the chest and an open mouth
      const first = 0.13, one = 0.5, f = clamp((u - first) / one, 0, 1), air = 4 * f * (1 - f), up = smooth(air * 2.2), gasp = dur > 1.2 ? smooth((u - first - one - 0.05) / 0.26) * smooth((dur - u) / 0.3) : 0, tip = up * cos(PI * f), end = smooth((dur - u) / 0.3), wide = smooth(u / 0.12) * end;
      const duck = smooth(u / 0.08) * (1 - smooth((u - first + 0.03) / 0.06)), land = (at: number) => smooth((u - at + 0.02) / 0.05) * (1 - smooth((u - at - 0.05) / 0.2)), soft = max(duck, land(first + one)), shiver = sin(u * 30) * 0.004 * end * (1 - up) * smooth((u - first) / 0.1);
      const legs: Partial<Pose> = july ? { flz: 0.44 * up, fly: 0.27 * up, frz: 0.31 * up, fry: 0.17 * up, blz: -0.12 * up, bly: 0.09 * up, brz: -0.24 * up, bry: 0.07 * up, blp: 0.5 * up, brp: 0.7 * up } : { flz: 0.19 * up, fly: 0.3 * up, frz: 0.04 * up, fry: 0.2 * up, blz: -0.02 * up, bly: 0.06 * up, brz: -0.05 * up, bry: 0.01 * up, blp: 0.3 * up, brp: 0.4 * up };
      return add(add(still('stand'), tall(gasp)), { ...legs, lift: 0.34 * air, hy: -0.06 * soft + 0.02 * up, hp: (july ? -0.03 : -0.1) * up - (july ? 0.08 : 0.12) * tip + 0.05 * soft, arch: (july ? -0.15 : 0.3) * up + 0.25 * soft, dip: 0.2 * soft - 0.1 * up, hx: shiver, headP: -0.14 * wide + 0.1 * soft, headR: 0.05 * up, mouth: (july ? 0.7 : 0.6) * wide, mRound: july ? gasp : wide, smile: (july ? 0.4 - 0.8 * gasp : -0.3) * wide, lid: -0.34 * wide, brow: 0.35 * wide, earP: july ? 0 : -0.25 * wide, tick: smooth((u - 0.08) / 0.1) * (1 - smooth((u - first - one - 0.1) / 0.3)) * end, tailP: 0.12 * up, tailF: 0.3 * sin(u * 14) * wide, tailS: 0.4 * wide, wag: 0.45 * wide, ...ears(0.95 * up + 0.35 * land(first + one)) });
    }
    case 'laugh': { // Malu sits back with her soles in front; July sits and wags
      const h = sin(t * 17), face = { mouth: (0.78 + 0.16 * h) * slow, lid: 0.95 * slow, squint: slow, smile: 0.6 * slow, blush: 0.45 * slow }; if (!july) return add(still('sit'), { ...face, plop: slow, headP: (-0.06 + 0.03 * h) * slow, headR: 0.07 * sin(t * 2.4) * slow, squash: 0.012 * h * slow, flz: 0.012 * h * slow, frz: -0.012 * h * slow, blz: 0.016 * sin(t * 5) * slow, bry: 0.02 * sin(t * 5 + 1) * slow, bly: 0.02 * max(0, sin(t * 5 + 2)) * slow });
      return add(still('sit'), { ...face, headP: (-0.12 + 0.03 * h) * slow, headR: 0.07 * sin(t * 2.4) * slow, squash: 0.014 * h * slow, flop: 0.08 * abs(h) * slow, wag: 0.5 * slow });
    }
    case 'sing': { const g = given.posture === 'lie' ? 'lie' : 'sit', beat = t * PI, s = sin(beat), shut = smooth(0.5 + 2.4 * sin(beat * 0.5)); return add(still(g), { headR: 0.11 * s, headP: -0.12 - 0.04 * abs(sin(beat * 2)), headY: 0.1 * sin(beat * 0.5), mouth: 0.15 + 0.85 * chatter(t * 0.7, c.seed), smile: 0.35, lid: 0.92 * shut, squint: 0.95 * shut, tailS: 0.35, ...(july ? { flopS: 0.1 * sin(beat - 0.7), flop: 0.05 } : {}) }); }
    case 'sleep': { const br = sin(t * 1.9 + c.seed); return { ...still('lie'), lid: 1, smile: 0.35, mouth: 0.04 + 0.04 * br, tailS: 0.05, squash: 0.012 * br, headP: 0.03 * br, zz: smooth((u - 0.8) / 0.6) * smooth((dur - u) / 0.4), ...ears(0) }; }
    case 'shy': { // on three legs, small, with a paw at the mouth and the ears down
      const s = sin(u * 1.9), look = smooth(sin(u * 1.9 + 0.6) * 2); return add(still('stand'), { flz: ((july ? 0.17 : 0.24) + 0.006 * s) * k, fly: ((july ? 0.66 : 0.7) + 0.01 * s) * k, hy: -0.03 * k, dip: 0.12 * k, headP: (0.13 - 0.1 * look) * k, headR: (0.1 + 0.03 * s) * k, earP: 1.0 * k, brow: k, lid: (0.12 - 0.08 * look) * k, lookY: 0.2 * look * k, lookX: 0.2 * s * k, blush: 0.8 * k, smile: -1.1 * k, mouth: 0.12 * k, tailP: -0.35 * k, tailF: 0.35 * sin(u * 3) * k });
    }
    case 'peek': { const p = same(), high = p.hy + 0.07 * clamp(-p.hp / 1.08, 0, 1); return july ? { ...p, hy: high } : { ...p, hy: high + 0.1 * smooth((-p.hy - 0.5) / 0.5), tailP: p.tailP * 0.3 }; } // Malu's ears still look over the edge when she hides
    case 'whisper': { const s = sin(u * 2.6); return add(still('stand'), { flz: ((july ? 0.13 : 0.22) + 0.006 * s) * k, fly: ((july ? 0.61 : 0.67) + 0.01 * s) * k, palmL: july ? 0 : k, frz: 0.03 * k, headR: (0.06 + 0.02 * s) * k, headP: 0.04 * k, dip: 0.05 * k, lookX: 0.32 * s * smooth(abs(s) * 2) * k, lid: 0.16 * k, brow: 0.45 * k, smile: -0.2 * k, mouth: 0.2 * k, earP: 0.1 * k, tailS: 0.2 * k }); }
    case 'pep': { // on three legs with a closed paw held up: you can do it
      const h = abs(sin(u * 5.2)), w = sin(u * 5.2); return add(still('stand'), { flz: ((july ? 0.4 : 0.375) + 0.02 * w) * k, fly: (0.6 + 0.07 * h) * k, fist: k, hp: (-0.06 - 0.02 * h) * k, hy: 0.008 * h * k, frz: 0.03 * k, headP: (-0.07 + 0.04 * h) * k, headR: 0.04 * w * k, mouth: chatter(t, c.seed), smile: 0.45 * k, brow: -0.4 * k, tailP: 0.1 * k, tailS: 0.3, ...ears(0.08 * h * k) });
    }
    case 'talk': if (given.posture !== 'stand') return same(); { // tells it with an open paw held out, and puts it down again in between
      const v = (u + 0.9) % 3.4, g = smooth((v - 0.7) / 0.35) * (1 - smooth((v - 2.6) / 0.4)) * smooth(u / 0.3) * smooth((dur - u) / 0.35), w = sin(u * 5.3); return add(still('stand'), { headP: 0.045 * sin(t * 5.1 + c.seed), headR: 0.06 * sin(t * 2.3 + c.seed) - 0.04 * g, headY: 0.05 * sin(t * 1.7), mouth: chatter(t, c.seed), smile: 0.25, tailS: 0.3, flz: (0.44 + 0.04 * w) * g, fly: (0.56 + 0.06 * w) * g, palmL: smooth(g * 2 - 0.5), hp: -0.04 * g, frz: 0.03 * g });
    }
    case 'tug': if (july) return pupAct(a, c); { // on the hind legs with the rope over both paws, leaning forward, then back with a pull
      const v = smooth(u / 0.4) * smooth((dur - u) / 0.35), p = 0.5 + 0.5 * sin(u * 3.6 - 0.8), pull = p * p * (3 - 2 * p), jerk = sin(u * 27) * pull * 0.008; return add(still('stand'), { haul: v, rope: smooth((u - 0.2) / 0.2) * smooth((dur - u) / 0.25), taut: pull, hz: -0.12 * pull * v, hp: -0.42 * pull * v + jerk, flz: 0.03 * pull * v + jerk, fly: -0.05 * pull * v, frz: 0.03 * pull * v + jerk, fry: -0.04 * pull * v, headR: (0.02 + 0.06 * pull) * v, headP: 0.04 * (1 - pull) * v, lookY: -0.12 * v, lid: 0.3 * pull * v, brow: -0.5 * pull * v, mouth: 0.22 * pull * v, mTeeth: smooth(pull * 1.5) * v, smile: 0.5 * v, earP: 0.25 * pull * v, tailF: 0.3 * sin(u * 5) * v });
    }
    case 'yarn': { // sits and pats the ball of wool with the far paw; it rolls off a little and comes back
      const T = 1.5, v = u % T, lift = smooth((v - 0.06) / 0.24) * (1 - smooth((v - 0.4) / 0.08)), hit = smooth((v - 0.4) / 0.08) * (1 - smooth((v - 0.56) / 0.3)), away = smooth((v - 0.46) / 0.3) * (1 - smooth((v - 1) / 0.45)), hover = max(0.62, lift, hit);
      return add(still('sit'), { side: 1, yarn: smooth(u / 0.25) * smooth((dur - u) / 0.25), yarnX: 0.74 + 0.13 * away, flz: (0.27 * hover + 0.03 * lift + 0.1 * hit) * k, fly: (0.42 * hover + 0.07 * lift - 0.13 * hit) * k, hp: (0.05 + 0.07 * hit) * k, headP: (0.08 + 0.04 * hit) * k, headR: 0.05 * sin(u * 2.4) * k, gaze: 0.22 * k, lookY: -0.26 * k, lid: -0.1 * k, smile: 0.45 * k, mouth: (0.12 + 0.35 * hit) * k, arcs: max(hit, 0.7 * lift) * k, earP: july ? 0 : -0.12 * lift * k, tailF: 0.45 * sin(u * 5) * k, ...ears(0.06 * hit * k) });
    }
    case 'play': { // crouches, comes up on the hind legs and pats, then drops down again
      const T = 2.3, seed = ((c.seed ?? 0) % 1 + 1) % 1, v = (((t + seed * T) % T) + T) % T, low = smooth(v / 0.2) * (1 - smooth((v - 0.46) / 0.14)), up = smooth((v - 0.46) / 0.28) * (1 - smooth((v - 1.84) / 0.24)), land = smooth((v - 2.0) / 0.08) * (1 - smooth((v - 2.08) / 0.2)), pat = (n: number) => up * max(0, sin((v - 0.75) * TAU * 1.9 + n * PI)), back = clamp(2 - (c.gap ?? 2), 0, 0.8) / 2, wag = sin(u * 16) * low;
      return mix(still('stand'), add(still('stand'), { up, hx: 0.012 * wag, hy: -0.07 * low - 0.05 * land, hp: (0.14 * low + 0.08 * land) * (1 - up), arch: 0.2 * low, dip: 0.4 * low + 0.25 * land, headR: 0.05 * sin(v * 6) * up, flz: 0.02 * low + (0.2 + 0.2 * pat(0)) * up - back * (1 - up), fly: (0.22 + 0.16 * pat(0)) * up, frz: 0.05 * low + (0.12 + 0.24 * pat(1)) * up - back * (1 - up), fry: (0.14 + 0.18 * pat(1)) * up, hz: -back, blz: -back, brz: -back, bly: 0.03 * max(0, sin(v * 9)) * up, bry: 0.03 * max(0, -sin(v * 9)) * up, tailF: 0.5 * wag, tailS: 0.4, smile: 0.5, mouth: 0.35 * up + 0.2 * low, ...ears(0.4 * land + 0.25 * smooth((v - 0.46) / 0.1) * (1 - smooth((v - 0.7) / 0.2))) }), k);
    }
    case 'roll': { // over onto the back with the paws in the air, laughing, and up again
      const v = smooth((u - 0.1) / 0.6) * smooth((dur - u - 0.05) / 0.6), w = sin(u * 5.2) * v, p1 = sin(u * 7) * v, p2 = sin(u * 7 + 2.2) * v; return add(still('sit'), { roll: 1.5 * v, hx: 0.02 * w, headR: 0.05 * w, flz: 0.03 * p1, fly: 0.04 * p2, frz: 0.03 * p2, fry: 0.04 * p1, blz: 0.03 * p2, bly: 0.05 * p1, brz: 0.03 * p1, bry: 0.05 * p2, tailF: 0.4 * w, mouth: (0.6 + 0.16 * p1) * v, smile: 0.4 * v, lid: 0.95 * v, squint: v, blush: 0.4 * v, ...ears(0.04 * abs(p1)) });
    }
    case 'tumble': { // down on the shoulder, upside down with the crown on the grass and kicking paws, onto the haunches, and up with a shake
      const f = u / dur, low = smooth(f / 0.12) * (1 - smooth((f - 0.16) / 0.14)), r = smooth((f - 0.12) / 0.16) * (1 - smooth((f - 0.64) / 0.15)), over = smooth((f - 0.2) / 0.17) * (1 - smooth((f - 0.57) / 0.13)), s = smooth((f - 0.56) / 0.1) * (1 - smooth((f - 0.82) / 0.13)), kick = sin(u * 15) * r, kick2 = sin(u * 15 + 2.4) * r, sh = smooth((f - 0.8) / 0.05) * (1 - smooth((f - 0.96) / 0.04)), shake = sin(u * 30) * sh;
      return add(still('stand'), { hy: -0.09 * low, hp: 0.32 * low, dip: 0.75 * low, frz: 0.1 * low, roll: 1.5 * r, over, palmL: july ? 0 : over, sit: max(s, r > 0 ? smooth(r * 2) * 0.999 : 0), flz: 0.05 * kick, fly: 0.06 * kick2, fry: 0.06 * kick, bly: 0.09 * kick, blz: 0.05 * kick2, bry: 0.09 * kick2, brz: 0.05 * kick, headR: 0.06 * kick + 0.12 * shake, hx: 0.008 * shake, mouth: 0.65 * max(r, s * 0.7), lid: max(0.92 * r, 0.9 * sh), squint: max(r, 0.6 * sh), smile: 0.5, tailF: 0.5 * kick + 0.6 * shake, ...ears(0.12 * abs(kick) + 0.3 * sh), ...(july ? { flopS: -0.4 * sin(u * 30 - 0.9) * sh } : {}) } as Partial<Pose>);
    }
    case 'wash': { // licks a paw, then rubs it over the cheek and the ear
      const T = 2.1, v = (u % T) / T, rub = smooth((v - 0.36) / 0.1) * (1 - smooth((v - 0.94) / 0.06)), r = sin(((v - 0.4) / 0.56) * TAU * 2) * rub, lick = (1 - rub) * (0.5 + 0.5 * sin(u * 13)); return add(still('sit'), { frz: (0.1 - 0.24 * rub - 0.03 * r) * k, fry: (0.78 + 0.18 * rub + 0.08 * r - 0.02 * lick) * k, headR: (0.02 + 0.09 * rub + 0.04 * r) * k, headP: (0.1 + 0.04 * r + 0.05 * lick) * k, lid: (0.25 + 0.72 * rub) * k, squint: 0.55 * rub * k, mouth: 0.3 * lick * k, mTongue: 0.8 * (1 - rub) * k, earR: 0.4 * max(0, r) * k, gaze: 0.1 * k, lookY: -0.2 * k, ...ears(0.05 * max(0, r) * k) });
    }
    case 'bat': { // sits and pats at a butterfly
      const p = same(), T = 1.3, n = floor(u / T), v = u - n * T, hit = (at: number) => smooth((v - at) / 0.11) * (1 - smooth((v - at - 0.13) / 0.24)), s = max(hit(0.42), hit(0.8)), far = n % 3 === 2, f = far ? 'fl' : 'fr'; return { ...p, toyX: p.toyX + 0.2, toyY: p.toyY + 0.12, frz: 0, fry: 0, flz: 0, fly: 0, [f + 'z']: ((far ? 0.16 : 0.3) + 0.24 * s) * k, [f + 'y']: (0.36 + 0.3 * s) * k };
    }
    case 'spin': if (!july) { const p = pupAct(a, c), r = spunMalu(u, dur).rise; return { ...p, wag: 0, lid: p.lid * (1 - r) - 0.08 * r, squint: p.squint * (1 - r), mouth: p.mouth * (1 - 0.35 * r), mTongue: p.mTongue * (1 - r) }; } return pupAct(a, c);
    case 'stretch': case 'pounce': case 'bounce': case 'slide': { const p = july || a === 'pounce' || a === 'stretch' ? pupAct(a, c) : same(); return july ? (a === 'slide' ? { ...p, flop: p.flop * 0.14 } as Pose : low(p)) : { ...p, wag: 0.5 * p.wag }; }
    case 'run': case 'chase': return july ? add(same(), { flop: (a === 'run' ? 0.6 : 0.28) + 0.18 * sin((c.dist / 1.5) * TAU - 1.7) }) : same(); // the long ears stream behind
    case 'jump': return july ? low(pupAct(a, c)) : same();
    default: return same();
  }
}
