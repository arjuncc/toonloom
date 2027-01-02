// Project + time -> everything needed to draw that instant. No state is kept, so
// playing, jumping to a time and exporting always give the same picture.
import { creeps, holeNear, pops } from './hollow';
import { nutNear, onNut } from './float';
import { ACTIONS, ANGLES, SETS, isOn } from '../../shared/catalog.mjs';
import { act, finish, leaps, type Ctx } from './actions';
import { DESIGNS } from './cast';
import { CUBS, MUMS } from './flatpen';
import { spunChick } from './chick';
import { spunChikku } from './chikku';
import { spun } from './puppy';
import { spunMalu } from './mum';
import { mix, type Pose } from './pose';
import { bodyAt, dist, PERFORM, progress, spotAt, turn, walked } from './places';
import { mouthOf, voiced } from './visemes';
import { climbTime, mangoAt, picOf } from './orchard';
import { LOOKS, lifeSpot } from './life';
import { dipsInto, drawsAt } from './water';
import { SHINES, shinyOf } from './shine';
import { nosePaint, pawPaint } from './paint';
import { seatNear } from './sets/seat';
import { PONDS, pondSpot } from './fish';
import { shadowSpot } from './light';
import { boatAt, RIVER } from './river';
import { ballAt, bubbleAt, wandAt, wandClip } from './toys';
import { clamp, lerp, smooth, yard, type Actor, type ActionKey, type Cue, type Project, type Scene, type SetKey, type Shot, type Spot } from './types';
import { groundHeight } from './sets/ground';

export interface ActorState { x: number; y: number; z: number; heading: number; pose: Pose; still?: boolean } // still: not on the way anywhere
export interface CameraState { pos: [number, number, number]; look: [number, number, number]; fov: number }
export type Loudness = (char: string, t: number) => number | null; // null: no sound is driving this mouth

/** What the drawn friends do side-on. */
const SIDE = new Set<ActionKey>(['walk', 'run', 'trot', 'jump', 'pounce', 'sniff', 'play', 'bounce', 'slide', 'chase', 'hop', 'belly', 'tiptoe', 'shove']);
/** Actions in which somebody speaks the words of the subtitle. */
const SPEAKS = new Set<ActionKey>(['talk', 'sing', 'whisper', 'shy', 'pep', 'shrug']);
export interface Speech { text: string; u: number; dur: number }
/** The words this friend is saying now: those of a subtitle that runs while they talk or sing, or that starts together with something else they do when nobody is talking. */
export function speechOf(a: Actor, scene: Scene, cues: Cue[], local: number, absolute: number): Speech | undefined {
  const now = cues.filter(c => absolute >= c.start && absolute < c.end), q = now.find(c => c.who === a.char) ?? now[0]; if (!q?.text.trim()) return; // when all call out together, everybody has words
  if (q.who) return q.who === a.char ? { text: q.text, u: absolute - q.start, dur: q.end - q.start } : undefined;
  const at = q.start + local - absolute, starts = (o: Actor) => o.clips.some(c => Math.abs(c.start - at) < 0.15 && c.start + c.duration > local && c.action !== 'sleep'), says = (o: Actor) => o.clips.some(c => SPEAKS.has(c.action) && local >= c.start && local < c.start + c.duration);
  const others = scene.actors.filter(o => o !== a), mine = says(a) ? starts(a) || !others.some(o => says(o) && starts(o)) : starts(a) && !others.some(says); // whoever talks or sings goes first
  return mine ? { text: q.text, u: absolute - q.start, dur: q.end - q.start } : undefined;
}
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 1000; };

/** How fast they go, compared with the others: Kunju's legs are short, Chikku dashes. */
const PACE: Record<string, Partial<Record<ActionKey, number>>> = { kunju: { walk: 0.86, trot: 0.68, run: 0.64, bounce: 0.75, slide: 0.8, chase: 0.68 }, chikku: { walk: 0.88, trot: 1.5, chase: 0.82 }, kakkachan: { walk: 0.92, trot: 0.8, run: 0.62 } };
export function suggestedDuration(a: ActionKey, from: Spot, to?: Spot, who?: string) {
  const d = (ACTIONS as any)[a];
  if (!d.travels || !to) return d.dur as number;
  if (a === 'climb') return Math.round(climbTime(from, to) * 20) / 20;
  const len = dist(from, to);
  if (a === 'pounce') return clamp(1.9 + len * 0.1, 1.9, 2.3);
  if (a === 'fly') return Math.max(1.3, Math.round((len / d.speed + 0.75) * 20) / 20);
  if (a === 'jump') return clamp(0.75 + len * 0.22, 0.8, 1.6);
  return Math.max(0.5, Math.round((len / (d.speed * (PACE[who ?? '']?.[a] ?? 1)) + (who === 'chikku' && a === 'trot' && len > 2 ? 0.95 : 0.25)) * 20) / 20);
}

/** Where the middle of the head is, closely enough to aim a camera at it. az: the side the camera looks from. */
export function headAt(a: Actor, scene: Scene, t: number, az = 0) {
  const { g, k, x, y, z, heading } = bodyAt(a, scene, t), d = DESIGNS[a.char], rise = g.action === 'jump' ? 0.8 * k * (1 - k) : g.action === 'pounce' ? 0.5 * k * (1 - k) : 0;
  if (d.key === 'kunju') { const act = g.action, [h, f] = (({ peck: [0.62, 0.42], eat: [0.62, 0.42], sniff: [0.78, 0.3], stretch: [0.72, 0.4], walk: [0.97, 0.12], run: [1.02, 0.2], trot: [0.95, 0.2], chase: [1.12, 0.2], bat: [1.3, 0.15], bounce: [1.1, 0.12], hop: [1.02, 0.12], slide: [0.8, 0.3], pounce: [0.8, 0.25], laugh: [0.8, 0], yarn: [0.85, 0], roll: [0.62, -0.1], tumble: [0.7, 0], peek: [1.05, 0], cheer: [1.1, 0] }) as Record<string, number[]>)[act] ?? (g.posture === 'sit' ? [0.82, 0] : g.posture === 'lie' ? [0.42, 0.3] : [0.97, 0.05]), o = f * d.scale * (act in { peck: 1, eat: 1, sniff: 1, stretch: 1 } ? 0.7 : 1); return { x: x + Math.sin(heading) * o, y: y + (h + rise) * d.scale, z: z + Math.cos(heading) * o * 0.4, s: d.scale }; }
  if (d.key === 'kakkachan') { const act = g.action, [h, f] = (({ peck: [0.5, 0.5], eat: [0.5, 0.5], sniff: [0.62, 0.42], walk: [1.04, 0.2], run: [1, 0.25], trot: [1, 0.25], hop: [1, 0.25], fly: [0.95, 0.4] }) as Record<string, number[]>)[act] ?? (g.posture === 'sit' ? [0.93, 0.08] : g.posture === 'lie' ? [0.6, 0.1] : [1.06, 0.1]), o = f * d.scale; return { x: x + Math.sin(heading) * o, y: y + (h + rise) * d.scale, z: z + Math.cos(heading) * o * 0.4, s: d.scale }; }
  if (d.key === 'chikku') { const act = g.action, [h, f] = (({ run: [0.72, 0.42], trot: [0.66, 0.42], hop: [0.66, 0.42], pounce: [0.6, 0.42], slide: [0.9, 0], belly: [0.45, 0.5], sniff: [0.5, 0.45], stretch: [0.45, 0.35], bury: [0.72, 0.25], walk: [1.02, 0.15], chase: [1.1, 0.25], bounce: [1.18, 0.1], bat: [1.1, 0.1], roll: [0.5, -0.25], tumble: [0.7, 0], laugh: [0.92, 0], spin: [0.78, 0], peek: [1.0, 0], cheer: [1.12, 0], look: [1.1, 0.05] }) as Record<string, number[]>)[act] ?? (g.posture === 'sit' ? [0.92, 0.03] : g.posture === 'lie' ? [0.4, 0.3] : [1.03, 0.07]), o = f * d.scale * (act === 'stretch' ? 0.7 : 1); return { x: x + Math.sin(heading) * o, y: y + (h + rise) * d.scale, z: z + Math.cos(heading) * o * 0.4, s: d.scale }; }
  if (MUMS.has(d.key)) { // her head is in front of the body on four feet, and nearly above it when she sits or stands up
    const act = g.action, [h, f] = (({ sniff: [0.62, 0.62], eat: [0.62, 0.62], stretch: [0.8, 0.6], pounce: [0.85, 0.5], run: [1, 0.45], trot: [1.06, 0.42], walk: [1.02, 0.44], chase: [1.02, 0.45], bounce: [1.16, 0.4], slide: [1, 0.4], wave: [1.19, 0.03], cheer: [1.4, 0.03], surprise: [1.28, 0.34], play: [1.2, 0.15], tug: d.key === 'malu' ? [1.3, 0.38] : [0.95, 0.45], yarn: [1.06, 0.2], laugh: [1.06, 0.1], sing: [1.08, 0.2], roll: [0.84, 0.5], tumble: [0.85, 0.4], peek: [1.12, 0.05], spin: d.key === 'malu' ? [1.24, 0.1] : [1.05, 0.1] }) as Record<string, number[]>)[act] ?? (g.posture === 'sit' ? [1.06, 0.2] : g.posture === 'lie' ? [0.44, 0.33] : [1.14, 0.38]), away = g.from === g.to ? Math.sin(heading) : Math.sin(heading - az), o = (away > 0.12 ? 1 : -1) * f * d.scale;
    return { x: x + o * Math.cos(az), y: y + (h + rise) * d.scale, z: z - o * Math.sin(az), s: d.scale };
  }
  const [h, f] = d.plan === 'flat' || d.plan === 'upright' ? (g.action === 'eat' && d.plan === 'flat' ? [0.72, 0.1] : g.action === 'sniff' ? [0.75, 0.3] : g.action === 'walk' || g.action === 'run' || g.action === 'trot' || g.action === 'bounce' || g.action === 'slide' || g.action === 'chase' ? [0.95, 0.35] : g.action === 'play' ? [1.15, 0.2] : g.action === 'roll' ? [0.75, 0] : g.posture === 'lie' ? [0.62, 0] : [1.1, 0]) : d.plan === 'biped' ? (g.posture === 'sit' ? [0.82, 0.06] : g.posture === 'lie' ? [0.42, 0.6] : [1.02, 0.08])
    : g.action === 'cheer' ? [1.56, 0.21] : g.action === 'eat' ? [0.5, 0.68] : g.posture === 'sit' ? [1.23, 0.29] : g.posture === 'lie' ? [0.6, 0.6] : [1.05, 0.5];
  if (CUBS.has(d.key) && g.posture === 'stand' && g.from === g.to && g.action !== 'laugh') { // on her feet she is drawn from the side, with the head in front of the body
    const [up, out] = (d.key === 'mittu' ? ({ tug: [0.86, 0.45], pounce: [0.85, 0.45], stretch: [0.78, 0.5], spin: [0.95, 0.1], play: [1.3, 0.05], catch: [1.42, 0], cheer: [1.45, 0] } as Record<string, number[]>)[g.action] : undefined) ?? ({ cheer: [1.42, 0.15], tug: [1.4, 0.2], peek: [1.15, 0.12], stretch: [0.85, 0.5], sniff: [0.72, 0.5], eat: [0.68, 0.5], yarn: [0.98, 0.5], play: [1.2, 0.4] } as Record<string, number[]>)[g.action] ?? [1.08, 0.48]; const o = (Math.sin(heading) > 0.12 ? 1 : -1) * out * d.scale; return { x: x + o * Math.cos(az), y: y + (up + rise) * d.scale, z: z - o * Math.sin(az), s: d.scale };
  }
  return { x: x + Math.sin(heading) * f * d.scale, y: y + (h + rise) * d.scale, z: z + Math.cos(heading) * f * d.scale, s: d.scale };
}

export function evaluateActor(a: Actor, scene: Scene, t: number, absolute: number, loud?: Loudness, speech?: Speech): ActorState {
  const { s, i, g, x, y, z, heading, climb } = bodyAt(a, scene, t), design = DESIGNS[a.char], drawn = design.plan === 'flat' || design.plan === 'upright', seed = hash(a.id + a.char), set = scene.set;
  const raw = (n: number): Pose => {
    const q = s[n], len = dist(q.from, q.to), u = t - q.start, dur = isFinite(q.end) ? q.end - q.start : 1e6;
    const c: Ctx = { u: n < i ? Math.min(u, dur) : u, dur, t: absolute, dist: walked(q, progress(q, t)) / design.scale, seed, posture: q.posture, plan: design.plan, small: CUBS.has(design.key), pup: design.key === 'mittu', chick: design.key === 'kunju', crow: design.key === 'kakkachan', squirrel: design.key === 'chikku', mum: MUMS.has(design.key) ? design.key as 'malu' | 'july' : undefined, left: (design.key === 'kunju' || design.key === 'kakkachan' || design.key === 'chikku' || q.action === 'listen') && Math.sin(bodyAt(a, scene, q.start + 0.36).heading) < -0.15, side: drawn && q.action === 'idle' && n > 0 && SIDE.has(s[n - 1].action) && isFinite(q.end) && q.end - q.start < 0.9 && SIDE.has(s[n + 1]?.action) };
    c.go = len > 0.02; if (q.clip && (q.action === 'blow' || q.action === 'wand')) { Object.assign(c, wandClip(scene, q.clip)); c.dip = q.clip.dip; }
    if (q.action === 'guide' || q.action === 'pickup' || q.action === 'letgo' || q.action === 'inpot' || q.action === 'count' || q.action === 'yawn' || q.action === 'shut') c.begun = q.clip?.held; if (q.action === 'yawn') { c.low = q.clip?.awake; c.stuck = q.clip?.stuck; } if (q.action === 'shut' || q.action === 'hide') c.low = q.clip?.low; if (q.action === 'look' && q.clip?.back) { c.low = true; c.begun = q.clip.held; c.stuck = q.clip.stuck; } if (q.action === 'peck') c.begun = q.clip?.up; if (q.action === 'letgo' || q.action === 'spin') c.dip = q.clip?.dip; if (q.action === 'tap' || q.action === 'press' || q.action === 'listen' || q.action === 'count') c.low = q.clip?.low; if (q.action === 'aside') c.low = seatNear(scene, q.from.x, q.from.z); if (q.action === 'clear') c.stuck = q.clip?.stuck; if (q.action === 'point') { c.begun = q.clip?.up; c.low = q.clip?.low; }
    if (q.action === 'bury' || q.action === 'nibble') { c.bean = q.clip?.bean; c.dip = q.clip?.dip; c.begun = q.clip?.held; } if (q.action === 'stand') c.hips = q.clip?.hips; if (q.action === 'statue') { c.as = q.clip?.as; c.frozen = q.clip?.frozen; c.wag = q.clip?.wag; c.thaw = q.clip?.thaw; } if (q.action === 'sneeze') { c.dip = q.clip?.dip; c.begun = q.clip?.held; }
    if (q.action === 'stop' && design.key === 'chikku') { const b = ballAt(scene, t), p = bodyAt(a, scene, q.start + 0.36); c.toward = !b || Math.sin(p.heading) * (b.x - p.x) > 0; }
    if ((q.action === 'stop' || q.action === 'tap') && scene.things?.some(o => o.kind === 'coconut')) c.rim = nutNear(scene, q.from, t);
    if (q.action === 'flap' && a.char === 'kunju' && scene.things?.some(o => o.kind === 'coconut')) c.rim = onNut(scene, q.from, t);
    let act_ = q.action;
    if (act_ === 'tap' && CUBS.has(design.key)) { const m = shinyOf(scene), p = q.from; if (m && Math.hypot(m.x - p.x, m.z - p.z) < 1.9) { act_ = 'point'; c.low = true; } } // the paw goes down to the shiny metal
    if (act_ === 'play') { const mate = scene.actors.find(o => o.id === q.clip?.face); if (mate) { const p = bodyAt(mate, scene, t), wide = Math.abs(p.x - x); c.gap = (wide > 0.5 ? wide : Math.hypot(p.x - x, p.z - z)) / design.scale; } }
    if ((act_ === 'walk' || act_ === 'run' || act_ === 'trot' || act_ === 'bounce' || act_ === 'slide' || act_ === 'chase' || act_ === 'hop' || act_ === 'belly' || act_ === 'tiptoe' || act_ === 'shove') && len < 0.02) { c.dist = (u * (ACTIONS as any)[act_].speed * (PACE[design.key]?.[act_] ?? 1)) / design.scale; } // marching on the spot
    if (act_ === 'climb') { if (climb && n === i) { c.dist = climb.dist / design.scale; c.part = climb.part; } else act_ = 'idle'; }
    if (n < i && leaps(act_)) act_ = 'idle';
    const p = finish(act(act_, c), q.clip?.mood, absolute, seed, act_ === 'peer', act_ === 'statue'); if (q.clip?.hush) { p.mouth = 0; p.mRound = 0; }
    if ((act_ === 'draw' || (act_ === 'press' && c.low)) && CUBS.has(design.key)) { // the paw is where the wet line grows, or in the water of the shell
      const b = { x, z, dir: Math.sin(heading) < 0 ? -1 : 1 }, home = design.key === 'mittu' ? 0.2 : 0.22, s = design.scale;
      if (act_ === 'draw') { const r = drawsAt(scene, t, b); if (r) { const k = smooth(u / 0.3) * smooth((dur - u) / 0.3), o = r.ahead / s - home; p.frz = clamp(o, -0.25, 1) * k; p.fry = (r.up / s) * k + 0.14 * k * (1 - k) * 4; p.reach = k; p.hz += clamp(o - 0.35, 0, 0.5) * 0.35 * k; p.hp += 0.1 * clamp(-r.up * 4, 0, 1) * k; } }
      else { const r = dipsInto(scene, b); if (r) { const away = dur - u, high = smooth(u / 0.18) * smooth(away / 0.18), k = smooth((u - 0.04) / 0.3) * smooth((away - 0.04) / 0.3), down = smooth((u - 0.28) / 0.2) * smooth((away - 0.28) / 0.2), o = r.ahead / s - home; p.frz = clamp(o, 0, 1.1) * k; p.fry = lerp(r.up / s + 0.3, r.up / s - 0.08, down) * high; p.reach = k; p.hz += clamp(o - 0.35, 0, 0.5) * 0.35 * k; p.hp += 0.06 * k; } }
    }
    if (act_ === 'tap' && !c.rim && CUBS.has(design.key) && scene.things?.some(o => o.kind === 'touchmenot' && Math.hypot(o.x - x, o.z - z) < 1.7)) p.rim = 0.86 * smooth(u / 0.2) * smooth((dur - u) / 0.2); // the paw is seen in front of the leaf it touches
    if (act_ === 'stand' && q.clip?.wag && CUBS.has(design.key)) { const g = q.clip.wag.reduce((m, [from, long]) => Math.max(m, smooth((u - from) / 0.2) * smooth((from + long - u) / 0.2)), 0), w = Math.sin(u * 12.5) * g; p.tailS *= 1 - g; p.rush = 0.72 * g; p.tailP += -0.3 * g + 0.5 * w; p.tailF += 0.35 * w; p.hx += 0.014 * w; p.hr += 0.012 * w; } // so happy that the whole tail swings
    if ((act_ === 'statue' || (act_ === 'stand' && CUBS.has(design.key))) && q.clip?.gaze) { const G = q.clip.gaze, n_ = G.reduce((m, w, j) => (u >= w[0] ? j : m), -1), now = G[n_], was = G[n_ - 1] ?? [0, 0, 0]; if (now) { const k = smooth((u - now[0]) / 0.14); p.lookX = 0.45 * lerp(was[1], now[1], k); p.lookY = 0.4 * lerp(was[2], now[2], k); if (act_ === 'stand') { p.headY += 0.95 * lerp(was[1], now[1], k); p.headP -= 0.1 * lerp(was[2], now[2], k); } } } // the eyes only
    if (q.clip?.perch) { const { lands, leaves = 1e6 } = q.clip.perch, r = 1.7, i_ = clamp((lands - u) / r, 0, 1), o_ = Math.max(0, u - leaves) / 0.85; if (o_ < 1 && u > lands - r) { const wob = Math.sin(u * 7); p.perch = 1 - 0.45 * o_; p.perchT = Math.max(smooth(i_ * 8), smooth(o_ * 12)); p.perchX = 0.75 * i_ ** 1.2 + 0.07 * wob * Math.min(1, i_ * 4) + 0.42 * o_ + 0.06 * wob * Math.min(1, o_ * 4); p.perchY = 1.0 * i_ ** 1.3 + 0.05 * Math.cos(u * 9) * Math.min(1, i_ * 4) + 0.78 * o_; const sits = smooth((u - lands + 0.1) / 0.25) * (1 - smooth((u - leaves) / 0.08)); if (act_ === 'statue') { p.cross = sits; p.lookX *= 1 - sits; p.lookY = lerp(p.lookY, -0.34, sits); } } }
    if (q.clip?.glee) { const k = Math.min(1, u / 0.25), h = Math.abs(Math.sin(absolute * 9.7 + seed)); p.mouth = (0.55 + 0.35 * h) * k; p.lid = Math.max(p.lid, 0.85 * k); p.squint = k; p.smile = Math.max(p.smile, 0.8); p.headP -= 0.06 * h * k; }
    return p;
  };
  const full = (n: number): Pose => {
    const u = t - s[n].start, fade = leaps(s[n].action) ? 0.12 : s[n].posture !== (s[n - 1]?.posture ?? s[n].posture) ? 0.5 : 0.28;
    return n === 0 || u >= fade ? raw(n) : mix(full(n - 1), raw(n), smooth(u / fade));
  };
  const pose = { ...full(i) } as Pose;

  // heads and eyes turn towards the person being spoken to, or the audience
  const others = scene.actors.filter(o => o !== a), act0 = g.action;
  let target: { x: number; y: number; z: number } | null = null;
  const lookAt = (o: Actor) => headAt(o, scene, t);
  const named = others.find(o => o.id === g.clip?.face);
  const busy = drawn && act0 === 'idle' && !named && !g.clip?.steady ? others.map(o => ({ o, c: o.clips.find(c => t >= c.start + 0.2 && t < c.start + c.duration && c.action !== 'sleep' && c.action !== 'sit') })).filter(q => q.c).sort((p, q) => q.c!.start - p.c!.start)[0]?.o : undefined; // whoever waits watches the friend who is doing something
  if (named) target = lookAt(named); else if (g.clip?.face === 'mango' && scene.set === 'mango') { const m = mangoAt(scene, t); target = { x: m.x, y: m.y, z: m.z + 0.4 }; }
  else if (g.clip?.face === 'boat') { const q = boatAt(scene, t); if (q) target = { x: q.x, y: q.y + 0.25, z: q.z }; }
  else if (LOOKS.includes(g.clip?.face ?? '')) { const q = lifeSpot(scene, g.clip?.face, t); if (q) target = { x: q.x, y: q.y, z: q.z + 0.4 }; }
  else if (PONDS.includes(g.clip?.face ?? '')) { const q = pondSpot(scene, g.clip!.face!, t); if (q) target = { x: q.x, y: q.y, z: q.z + 0.4 }; }
  else if (g.clip?.face === 'shadow') target = shadowSpot(set, x, z, design.scale); // its own, on the grass
  else if (g.clip?.face === 'sky') target = { x: x + 0.9 * Math.sign(Math.sin(heading) || 1), y: y + 3.2, z: z + 1.6 };
  else if (g.clip?.face === 'ball' || g.clip?.face === 'bubble') { const q = g.clip.face === 'ball' ? ballAt(scene, t) : bubbleAt(scene, t) ?? bubbleAt(scene, t - 0.7); if (q) target = { x: q.x, y: q.y, z: q.z + 0.4 }; }
  else if (busy) { target = lookAt(busy); if (target) target = { ...target, z: Math.max(target.z, z + 0.4 * Math.abs(target.x - x)) }; } // a friend further back is watched from the side, so the face stays in the picture
  else if (PERFORM.has(act0) || act0 === 'idle' || act0 === 'sit' || act0 === 'talk' || act0 === 'pep' || act0 === 'stand' || act0 === 'splash' || act0 === 'ride' || act0 === 'statue' || act0 === 'sneeze') target = { x: x * 0.5, y: 1.1 + y, z: z + 7 };
  if (target && act0 !== 'look') {
    const blend = (g.clip?.face === 'shadow' || act0 === 'statue') && g.start < 0.05 ? 1 : smooth((t - g.start) / 0.4), hy = y + design.headMid * design.scale, d = Math.hypot(target.x - x, target.z - z);
    let yaw = turn(0, Math.atan2(target.x - x, target.z - z) - heading, 1);
    const behind = smooth((Math.PI - Math.abs(yaw)) / 0.8);
    yaw = clamp(yaw, -1.15, 1.15) * behind * blend;
    const open = Math.abs(heading) < 1.3 ? clamp(heading + yaw, -1.2, 1.2) - heading : yaw; // the eyes may look back, the face stays visible
    pose.headY += open * 0.8; if (act0 !== 'statue' || !g.clip?.gaze) pose.lookX += clamp(yaw * 0.28, -0.35, 0.35);
    const pitch = clamp(-Math.atan2(target.y - hy, Math.max(d, 0.4)), g.clip?.face === 'sky' ? (g.posture === 'sit' && CUBS.has(design.key) ? -0.28 : -0.95) : ['mango', 'bubble', ...LOOKS].includes(g.clip?.face ?? '') ? -0.7 : -0.45, g.clip?.face === 'shadow' || SHINES.includes(g.clip?.face ?? '') ? 0.8 : 0.45) * blend;
    pose.headP += pitch * (g.clip?.face === 'shadow' || (g.clip?.face === 'sky' && design.key === 'mittu') ? 1.0 : 0.7); pose.lookY += g.clip?.face === 'sky' ? 0.6 * blend : g.clip?.face === 'shadow' ? -0.9 * blend : SHINES.includes(g.clip?.face ?? '') ? -0.7 * blend : clamp(-pitch * 0.4, -0.25, 0.25);
    if ((g.clip?.face === 'shadow' || SHINES.includes(g.clip?.face ?? '')) && CUBS.has(design.key)) { pose.dip += 0.42 * blend; pose.lid += 0.3 * blend; } // the kitten and the puppy lower the whole head to it
  }
  const l = loud?.(a.char, absolute);
  if (l != null && act0 !== 'sleep' && act0 !== 'yawn' && act0 !== 'sneeze') { pose.mouth = act0 === 'sing' || act0 === 'talk' || act0 === 'pep' || act0 === 'shrug' || act0 === 'point' ? l : Math.max(l, pose.mouth * 0.3); }
  else if (act0 === 'point' && !speech) pose.mouth = 0; else if (act0 !== 'puffair' && act0 !== 'yawn' && act0 !== 'sneeze' && loud && others.some(o => [-0.15, 0, 0.15].some(d => loud(o.char, absolute + d) != null))) pose.mouth *= 0.08; // while somebody else has the word, also between two syllables, only the speaker's mouth moves
  if ((CUBS.has(design.key) || MUMS.has(design.key) || design.key === 'kunju' || design.key === 'kakkachan' || design.key === 'chikku') && act0 !== 'sleep' && act0 !== 'yawn' && act0 !== 'sneeze') { // the mouth takes the shapes of the sounds
    const says = SPEAKS.has(act0) && act0 !== 'shy' && t - g.start < (isFinite(g.end) ? g.end - g.start : 1e6), here = speech ?? (says || (l ?? 0) > 0.04 ? { text: '', u: t - g.start, dur: isFinite(g.end) ? g.end - g.start : 1e6 } : undefined);
    if (here && (l == null ? speech || (says && !(loud && others.some(o => loud(o.char, absolute) != null))) : true) && !(act0 === 'blow' && (l ?? 0) < 0.04 && !speech)) { let m = mouthOf(here.text, here.u, here.dur, act0 === 'sing' ? 1.7 : 1, l != null); if (l != null) m = voiced(m, l); if ((act0 === 'cheer' || act0 === 'wave') && (l ?? 0) > 0.04) m = { ...m, open: Math.max(m.open, clamp(0.35 + 1.2 * l!, 0, 0.95)) }; const small = act0 === 'whisper' ? 0.6 : act0 === 'shy' ? 0.7 : 1; pose.mouth = m.open * small; pose.mRound = m.round; pose.mWide = m.wide; pose.mTeeth = m.teeth; pose.mTongue = m.tongue; }
  }
  if (act0 === 'spin' && (design.key === 'mittu' || MUMS.has(design.key))) Object.assign(pose, (design.key === 'malu' ? spunMalu : spun)(t - g.start, g.end - g.start)); else if (act0 === 'spin' && design.key === 'kunju') Object.assign(pose, spunChick(t - g.start, g.end - g.start)); else if (act0 === 'spin' && design.key === 'chikku') Object.assign(pose, spunChikku(t - g.start, g.end - g.start, g.clip?.dip)); else pose.spin = pose.turns = pose.curl = pose.rise = 0; // never blended, or the turns would run backwards
  if (act0 === 'wand' || act0 === 'blow') { const q = wandClip(scene, g.clip!), w = wandAt(g.clip!, t - g.clip!.start, g.clip!.duration, q.begun, q.open); pose.wand = w.hold; pose.wandA = clamp(w.up, 0, 1); } else pose.wand = 0; // the wand is in the paw or in the bottle, never half
  pose.paint = pawPaint(a, t); pose.dab = nosePaint(a, t); pose.wall = climb?.wall ?? 0; if (a.clips.some(c => c.steady && c.action === 'run' && t >= c.start && t < c.start + c.duration + 1)) pose.whoosh = 0; pose.hat = a.hat != null && t >= a.hat ? 1 : 0; pose.hatU = a.hat != null ? Math.max(0, t - a.hat) : 0; pose.food = g.clip?.bean === 'pour' ? 4 : g.clip?.bean ? 3 : act0 === 'nibble' && g.clip?.grain ? 2 : scene.set === 'mango' ? 1 : 0;
  const hole = act0 === 'inpot' || act0 === 'popout' ? holeNear(scene, x, z) : undefined, q = hole && (act0 === 'inpot' ? creeps(t - g.start, Boolean(g.clip?.held), Boolean(g.clip?.low), absolute, hole, x) : pops(t - g.start, hole, x)), sc = design.scale;
  if (hole && q) Object.assign(pose, { pot: q.cut + 1, potK: q.k, potX: q.dx / sc, potY: q.dy / sc, potTail: q.tail ? 1 : act0 === 'popout' ? 0.25 : 0, potDark: q.dark, holeX: (hole.x - x) / sc, holeY: hole.y / sc, holeA: hole.rx / sc, holeB: hole.ry / sc }); else pose.pot = pose.potTail = 0;
  if (act0 === 'statue') { pose.mouth = Math.min(0.42, pose.mouth * 0.6); if (pose.mouth > 0.04) pose.mTeeth = Math.max(pose.mTeeth, 0.9); pose.mTongue = 0; } // speaks with the teeth together
  pose.mouth = clamp(pose.mouth, 0, 1);
  return { x, y, z, heading, pose, still: g.from === g.to };
}

// ---------------------------------------------------------------------- cameras
export const FOV = 30;
export const shotAt = (scene: Scene, t: number) => { let r: Shot | undefined; for (const s of [...scene.shots].sort((a, b) => a.start - b.start)) if (s.start <= t + 1e-6 || !r) r = s; return r; };
const WIDE: Record<SetKey, { look: [number, number, number]; r: number }> = { meadow: { look: [0, 1.15, 0], r: 3.1 }, treehouse: { look: [0, 1.45, 0], r: 2.9 }, room: { look: [0, 1.05, 0], r: 2.05 }, garden: { look: [0, 1.3, 0], r: 2.7 }, mango: { look: [-0.28, 3.09, 0], r: 4.72 }, river: { look: [-0.9, 1.34, 0], r: 5.9 }, path: { look: [0, 1.55, 0], r: 4.4 }, shore: { look: [0, 2.6, 0], r: 4.3 }, underwater: { look: [0, 2.2, 0], r: 3.4 }, rocks: { look: [0.8, 1.7, 0], r: 5 }, oldtree: { look: [0.4, 2.3, 0], r: 4.4 } };

/** Turns the camera just enough that no friend stands in front of the one being filmed. The same for the whole shot, so it never swings. */
function clearAngle(scene: Scene, me: Actor, az: number, D: number, times: number[], circling: boolean) {
  const near = times.flatMap(t => { const h = headAt(me, scene, t); return scene.actors.filter(o => o !== me).map(o => { const q = headAt(o, scene, t); return { x: q.x - h.x, z: q.z - h.z, r: 0.48 * h.s + (DESIGNS[o.char].plan === 'biped' ? 0.36 : 0.48) * q.s + 0.06 }; }); });
  const hidden = (a: number) => near.reduce((m, o) => { const d = o.x * Math.sin(a) + o.z * Math.cos(a), side = Math.abs(o.x * Math.cos(a) - o.z * Math.sin(a)); return d > 0.15 && d < D + 0.6 ? Math.max(m, o.r - side) : m; }, 0);
  const cover = (a: number) => (circling ? Math.max(hidden(a - 0.35), hidden(a), hidden(a + 0.35)) : hidden(a)); let best = az, least = cover(az);
  for (let n = 1; n <= 24 && least > 0; n++) for (const q of [az - Math.sign(az || 1) * n * 0.07, az + Math.sign(az || 1) * n * 0.07]) { if (Math.abs(q) > 1.35) continue; const c = cover(q); if (c < least - 0.02) { least = c; best = q; } }
  return best;
}
/** A tall picture has no room for a whole row of friends. It shows whoever is doing something: standing still when their whole part fits, gliding along with them when it does not. */
interface Track { t0: number; step: number; x: number[]; r: number[]; part: number[]; z: number; top: number }
const tracks = new WeakMap<Shot, Track>();
function tallTrack(scene: Scene, shot: Shot, cast: Actor[], t0: number, t1: number, aspect: number): Track {
  const had = tracks.get(shot); if (had) return had;
  const one = cast.length === 1, step = 0.1, n = Math.max(2, Math.ceil((t1 - t0) / step) + 1), lo: number[] = [], hi: number[] = []; let top = 0, z = 0, count = 0;
  const near = (a: Actor, q: number) => Math.abs(spotAt(a, scene, q).x) < 4.2; // on the way in, someone counts once they are nearly on stage
  for (let i = 0; i < n; i++) {
    const q = Math.min(t0 + i * step, t1 - 0.01), on = (a: Actor) => a.clips.find(c => q >= c.start - 0.2 && q < c.start + c.duration);
    let who = one ? cast : cast.filter(a => on(a) && near(a, q));
    if (!who.length) { // nobody is busy: stay with who was last, or wait for who is first
      const here = cast.filter(a => near(a, q)), by = (here.length ? here : cast).map(a => { const past = a.clips.filter(c => c.start + c.duration <= q).map(c => q - c.start - c.duration), soon = a.clips.filter(c => c.start > q).map(c => 50 + c.start - q); return { a, d: Math.min(1e3, ...past, ...soon) }; }).sort((p, k) => p.d - k.d);
      who = by.filter(o => o.d <= by[0].d + 0.4).map(o => o.a);
    }
    if (!one) for (const a of [...who]) { const mate = cast.find(o => o.id === on(a)?.face); if (mate && !who.includes(mate) && near(mate, q)) who.push(mate); } // and the friend they turn to
    let l = 1e9, h = -1e9;
    for (const a of who) { const p = bodyAt(a, scene, q), head = headAt(a, scene, q), s = head.s, w = (a.char === 'kunju' || a.char === 'kakkachan' ? 0.92 : a.char === 'chikku' ? 1.08 : 0.62) * s, x = clamp(p.x, -3.9, 3.9), hx = clamp(head.x, -4.3, 4.3); const tail = CUBS.has(DESIGNS[a.char].key) || MUMS.has(a.char) ? 0.95 * s : w, right = head.x >= p.x; l = Math.min(l, x - (right ? tail : w), hx - 0.46 * s); h = Math.max(h, x + (right ? w : tail), hx + 0.46 * s); top = Math.max(top, head.y + (a.char === 'july' ? 0.7 : 0.55) * s); z += p.z; count++; }
    lo.push(l); hi.push(h);
  }
  // when the next one to act stands somewhere else, the picture cuts to them, as between two shots
  const cuts = [0]; for (let i = 1; i < n; i++) if ((lo[i] > hi[i - 1] + 0.1 || hi[i] < lo[i - 1] - 0.1) && i - cuts[cuts.length - 1] >= 10 && n - i >= 10) cuts.push(i);
  const room = (w: number) => (w / 2 / aspect) * 1.12, least = Math.max(one ? 1.6 : 2.3, (top / 2) * 1.3), x: number[] = [], r: number[] = [], part: number[] = [];
  cuts.forEach((from, c) => {
    const l = lo.slice(from, cuts[c + 1] ?? n), h = hi.slice(from, cuts[c + 1] ?? n), m = l.length, L = Math.min(...l), H = Math.max(...h);
    if (room(H - L) <= (one ? 2.7 : 3.4)) { for (let i = 0; i < m; i++) { x.push((L + H) / 2); r.push(Math.max(least, room(H - L))); part.push(c); } return; }
    // glide: the edges reach out a little before they are needed and come back a little after, all of it smoothed
    const W = 8, V = 5, reach = (v: number[], f: (...q: number[]) => number) => v.map((_, i) => f(...v.slice(Math.max(0, i - V), i + V + 1))), soft = (v: number[]) => v.map((_, i) => { let s = 0, k = 0; for (let d = -W; d <= W; d++) { const w = 1 + Math.cos((d / (W + 1)) * Math.PI); s += w * v[clamp(i + d, 0, m - 1)]; k += w; } return s / k; });
    const a = soft(reach(l, Math.min)), b = soft(reach(h, Math.max)); for (let i = 0; i < m; i++) { x.push((a[i] + b[i]) / 2); r.push(Math.max(least, room(b[i] - a[i]))); part.push(c); }
  });
  const track = { t0, step, x, r, part, z: z / count, top }; tracks.set(shot, track); return track;
}
export function evaluateCamera(scene: Scene, t: number, aspect: number): CameraState {
  const shot = shotAt(scene, t);
  const tall = aspect < 1;
  if (shot?.custom) { // framed in the other shape: step back so the sides are not lost, or come closer again
    const { tall: was = false, to } = shot.custom, k = was === tall ? 1 : tall ? 1.5 : 1 / 1.5, end = to ? Math.min(scene.duration, ...scene.shots.filter(s => s.start > shot.start).map(s => s.start)) : 0, m = to ? smooth((t - shot.start) / Math.max(0.01, end - shot.start)) : 0, go = (a: number[], b?: number[]) => a.map((q, i) => (b ? lerp(q, b[i], m) : q)) as CameraState['pos'], pos = go(shot.custom.pos, to?.pos), look = go(shot.custom.look, to?.look); return { pos: pos.map((v, i) => (i === 1 ? Math.max(0.15, look[1] + (v - look[1]) * k) : look[i] + (v - look[i]) * k)) as CameraState['pos'], look, fov: FOV };
  }
  const next = [...scene.shots].filter(s => shot && s.start > shot.start).sort((a, b) => a.start - b.start)[0];
  const t0 = shot?.start ?? 0, t1 = Math.min(next?.start ?? scene.duration, scene.duration), k = clamp((t - t0) / Math.max(t1 - t0, 0.01), 0, 1);
  const framing = shot?.framing ?? 'wide', move = shot?.move ?? 'still', all = framing === 'wide' || framing === 'group' || shot?.target === 'all';
  const garden = yard(scene.set), off = (a: Actor) => [t0, lerp(t0, t1, 0.5), t1 - 0.01].every(q => Math.abs(spotAt(a, scene, q).x) > (MUMS.has(a.char) ? 5.7 : 4.5)), seen = garden ? scene.actors.filter(a => !off(a)) : scene.actors; // who still waits beside the stage is not filmed
  const cast = all ? (seen.length ? seen : scene.actors) : scene.actors.filter(a => a.id === shot?.target), edge = garden && cast.length > 1 ? (all && cast.length > 4 && cast.some(a => MUMS.has(a.char)) ? 1.4 : 3.4) : 1.2;
  if (!all && framing === 'full') for (const c of cast[0]?.clips ?? []) if (c.action === 'play' && c.start < t1 - 0.2 && c.start + c.duration > t0 + 0.2) { const mate = scene.actors.find(a => a.id === c.face); if (mate && !cast.includes(mate)) cast.push(mate); } // two friends playing are filmed together
  const set = scene.set, bounds = (SETS as any)[set].bounds;
  const from = ((ANGLES as any)[shot?.angle ?? 'front'].deg * Math.PI) / 180;
  let look: [number, number, number], r: number, watch: number[] | null = null;
  if (set === 'mango' && shot?.target === 'mango' && !all) { const m = mangoAt(scene, move === 'follow' ? t : t0); look = [m.x, m.y, m.z]; r = framing === 'close' ? 0.95 : framing === 'medium' ? 1.4 : 2.1; }
  else if (tall && !(picOf(set) && framing === 'wide') && shot && cast.length && framing !== 'close' && framing !== 'medium') {
    const q = tallTrack(scene, shot, cast, t0, t1, aspect), at = clamp((t - q.t0) / q.step, 0, q.x.length - 1), i = Math.floor(at), n = q.part[i + 1] === q.part[i] ? i + 1 : i, near = lerp(q.r[i], q.r[n], at - i); r = framing === 'wide' ? Math.max(near, WIDE[set].r * 1.25) : near;
    look = [lerp(q.x[i], q.x[n], at - i), q.top / 2 + Math.max(0, r - 1.8) * 0.15, q.z]; if (cast.length === 1 && Math.max(...q.x) - Math.min(...q.x) < 0.01) watch = [t0, lerp(t0, t1, 0.25), lerp(t0, t1, 0.5), lerp(t0, t1, 0.75), t1 - 0.01];
  }
  else if (framing === 'wide' || !cast.length) { look = [...WIDE[set].look]; r = WIDE[set].r * (tall ? 1.4 : 1); if (move === 'follow' && cast.length) look[0] = clamp(cast.reduce((s, a) => s + spotAt(a, scene, t).x, 0) / cast.length, -3, 3);
    else if (!tall && cast.some(a => MUMS.has(a.char))) { // the mothers are large: with the whole family on stage the picture is wider
      const sides = cast.flatMap(a => [t0, t1 - 0.01].map(q => ({ x: clamp(spotAt(a, scene, q).x, -5.6, 5.6), w: 0.9 * DESIGNS[a.char].scale }))), l = Math.min(...sides.map(s => s.x - s.w)), h = Math.max(...sides.map(s => s.x + s.w)), need = Math.min(3.7, ((h - l) / 2 / aspect) * (move === 'push' || move === 'pull' ? 1.18 : 1.03)); if (need > r) r = need; const half = (r * aspect) / 1.03; look[0] = h - l < 2 * half ? clamp(look[0], h - half, l + half) : (l + h) / 2; look[0] = clamp(look[0], -0.9, 0.9); }
  }
  else {
    // frame everything the subject does during the shot, unless the camera follows
    const marks = cast.flatMap(a => a.clips.flatMap(c => [c.start, c.start + c.duration / 2, c.start + c.duration])).filter(q => q > t0 && q < t1);
    const times = move === 'follow' ? [t] : [t0, lerp(t0, t1, 0.5), t1, ...marks], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; if (cast.length === 1) watch = [t0, lerp(t0, t1, 0.25), lerp(t0, t1, 0.5), lerp(t0, t1, 0.75), t1 - 0.01, ...marks];
    for (const a of cast) for (const q of times) {
      const p = bodyAt(a, scene, q), head = headAt(a, scene, q, from), s = head.s, tight = framing === 'close' || framing === 'medium';
      const c = tight ? head : p, x = clamp(c.x, bounds.x[0] + edge, bounds.x[1] - edge);
      const [b, w] = framing === 'close' ? [head.y - 0.52 * s, a.char === 'july' ? 0.5 : 0.36] : framing === 'medium' ? [head.y - 0.68 * s, 0.42] : [p.y, a.char === 'kunju' || a.char === 'kakkachan' ? 0.92 : a.char === 'chikku' ? 1.08 : MUMS.has(a.char) ? 0.8 : 0.62]; // Kunju's open wings reach far for its size, and Chikku has its tail
      [x - w * s, b, c.z - w * s].forEach((v, n) => { lo[n] = Math.min(lo[n], v); }); [x + w * s, a.char === 'chikku' && !tight ? Math.max(head.y + 0.5 * s, p.y + 1.45 * s) : head.y + (a.char === 'kunju' ? 0.6 : a.char === 'july' ? 0.68 : 0.5) * s, c.z + w * s].forEach((v, n) => { hi[n] = Math.max(hi[n], v); });
      if (!tight) { const e = 0.42 * s, hx = clamp(head.x, bounds.x[0] + edge - 0.6, bounds.x[1] - edge + 0.6); lo[0] = Math.min(lo[0], hx - e); hi[0] = Math.max(hi[0], hx + e); lo[2] = Math.min(lo[2], head.z - e); hi[2] = Math.max(hi[2], head.z + e); } // the head reaches past the body
    }
    look = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    const halfH = (hi[1] - lo[1]) / 2, halfW = Math.hypot(hi[0] - lo[0], (hi[2] - lo[2]) * 0.5) / 2 / aspect;
    r = tall ? Math.max(halfH * 1.22, halfW * 1.12) : Math.max(halfH, halfW) * (framing === 'close' ? 1.22 : 1.3);
  }
  if (set === 'river' && framing !== 'close' && framing !== 'medium' && framing !== 'wide' && cast.some(a => a.clips.some(c => (c.action === 'guide' || c.action === 'flower' || c.face === 'boat') && c.start < t1 - 0.2 && c.start + c.duration > t0 + 0.2))) { // whoever has to do with the boat is filmed together with it
    const eye = (RIVER.floor - RIVER.sky) / RIVER.s, far = (x: number, y: number, z: number) => { const q = RIVER.far / (RIVER.far - z); return [x * q, eye - (eye - y) * q, q]; }, [X, Y, q] = far(...look), R = r * q; let l = X - R * aspect, h = X + R * aspect, low = Y - R; const top = Y + R;
    for (const m of [t0, lerp(t0, t1, 0.5), t1 - 0.01]) { const b = boatAt(scene, m); if (b) { const [bx, by, n] = far(b.x, b.y, b.z); l = Math.min(l, bx - 0.62 * n); h = Math.max(h, bx + 0.62 * n); low = Math.min(low, by - 0.3); } }
    r = Math.min(WIDE.river.r, Math.max((top - low) / 2, (h - l) / 2 / aspect)); look = [(l + h) / 2, Math.max(low, top - 2 * r) + r, 0];
  }
  let D = r / Math.tan((FOV * Math.PI) / 360), az = from;
  const e = smooth(k); if (watch && scene.actors.length > 1) az = clearAngle(scene, cast[0], az, D, watch, move === 'orbit');
  if (watch && (cast[0].char === 'kunju' || cast[0].char === 'chikku') && move === 'still') { // Kunju and Chikku are small, so a bigger friend's face can be cut by the edge: look a little to the other side
    const half = D * Math.tan((FOV * Math.PI) / 360) * aspect, ax = Math.cos(az), azz = -Math.sin(az); let left = 0, right = 0;
    for (const o of scene.actors) if (o !== cast[0]) for (const q of watch) {
      const h = headAt(o, scene, q), w = 0.45 * h.s, off = (h.x - look[0]) * ax + (h.z - look[2]) * azz;
      if (off > 0 && off + w > half && off - w < half) right = Math.max(right, half - off + w); if (off < 0 && off - w < -half && off + w > -half) left = Math.max(left, half + off + w);
    }
    const by = right && left ? 0 : left - right; if (Math.abs(by) < 0.34 * half) { look[0] += by * ax; look[2] += by * azz; }
  }
  if (move === 'push') D *= lerp(1.18, tall ? 0.96 : 0.86, e); if (move === 'pull') D *= lerp(tall ? 0.96 : 0.86, 1.2, e); if (move === 'orbit') az += lerp(-0.35, 0.35, e);
  if (picOf(set)) return { pos: [look[0], look[1] + (shot?.height === 'low' ? 0.3 : shot?.height === 'high' ? -0.3 : 0) * r, look[2] + D], look: [look[0], look[1] + (shot?.height === 'low' ? 0.3 : shot?.height === 'high' ? -0.3 : 0) * r, look[2]], fov: FOV }; // one big drawing: from below means more of the tree
  const el = shot?.height === 'low' ? -0.02 : shot?.height === 'high' ? 0.52 : 0.14;
  const pos: [number, number, number] = [look[0] + Math.sin(az) * Math.cos(el) * D, look[1] + Math.sin(el) * D, look[2] + Math.cos(az) * Math.cos(el) * D];
  if (set === 'room') { pos[0] = clamp(pos[0], -3.05, 3.05); pos[1] = clamp(pos[1], 0.2, 2.9); }
  pos[1] = Math.max(pos[1], groundHeight(set, pos[0], pos[2]) + 0.22);
  return { pos, look, fov: FOV };
}

const views = new WeakMap<Scene, Scene>();
/** The scene without the friends who are switched off. They stay in the saved project. */
export function shown(s: Scene): Scene { if (s.actors.every(a => isOn(a.char))) return s; let v = views.get(s); if (!v) views.set(s, (v = { ...s, actors: s.actors.filter(a => isOn(a.char)) })); return v; }
export function sceneAt(p: Project, t: number): { scene: Scene; index: number; local: number; start: number } {
  let start = 0;
  for (let i = 0; i < p.scenes.length; i++) { const s = p.scenes[i]; if (t < start + s.duration || i === p.scenes.length - 1) return { scene: s, index: i, local: clamp(t - start, 0, s.duration), start }; start += s.duration; }
  throw new Error('Project has no scenes');
}
/** 0 = clear picture, 1 = fully dark. */
export function fadeAt(p: Project, t: number) {
  const { scene, index, local } = sceneAt(p, t), next = p.scenes[index + 1], F = 0.35;
  return Math.max(scene.fade ? 1 - smooth(local / F) : 0, next?.fade ? 1 - smooth((scene.duration - local) / F) : 0, scene.fadeOut ? smooth((local - scene.duration + scene.fadeOut) / scene.fadeOut) : 0); // fadeOut: the film goes dark at its end
}
