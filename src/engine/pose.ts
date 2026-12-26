// A pose is a flat list of numbers, so any two poses can be blended.
// Angles are radians, lengths are cat-lengths, feet are offsets from standing.
// Only drawn by the flat characters: sit, lie, dip (head down and forward), arch (back up, or stretched below 0),
// roll (over onto the back), gaze (eyes to the front of the body), earL, earR, tailF (flicks), rush (the tail streams out behind), palmL, palmR (an open front paw) the butterfly (toy) and
// Minnu's own things: yarn, box, rope, skid and wag (the little lines beside a tail that swings). mRound, mWide, mTeeth and mTongue shape her mouth for the sounds of speech.
// flop: Mittu's loose ears swing out and up (1: straight out); flopS: both to one side, as when the head shakes.
// spin: turned round by so much, seen from above; turns: how far it will go in all; curl: bent into a C, nose to tail. beg: front paws held bent before the chest.
// aim: Kunju turned halfway to the side it plays on. For Kunju the front paws are the wings and some numbers mean other things, see flatchick.ts.
// quad, nut, puff, wrap, fluff, tailB: Chikku's own: on all fours, an acorn in the hands, full cheeks, the tail round the body, the tail bushed up, its curl, earth dug up (heap), the tail hugged in front (clasp), rolled over the shoulder (twist), and the little marks of the sheets: zz, note, tick, whoosh, dust, arcs, swish, boing; see flatchikku.ts.
// Negative pitch raises the front (or leans an upright body back).
export type Foot = 'fl' | 'fr' | 'bl' | 'br';
export const FEET: Foot[] = ['fl', 'fr', 'bl', 'br'];
const BODY = ['hx', 'hy', 'hz', 'hp', 'hw', 'hr', 'sp', 'sw', 'sr', 'cp', 'cw', 'cr', 'np', 'headP', 'headY', 'headR', 'tailP', 'tailC', 'tailS', 'earP', 'lift', 'tilt', 'squash', 'sit', 'lie', 'dip', 'arch', 'roll', 'gaze', 'earL', 'earR', 'tailF', 'toy', 'toyX', 'toyY', 'side', 'rush', 'palmL', 'palmR', 'yarn', 'yarnX', 'box', 'rope', 'taut', 'skid', 'wag', 'flop', 'flopS', 'spin', 'curl', 'turns', 'beg', 'aim', 'quad', 'nut', 'puff', 'wrap', 'fluff', 'tailB', 'heap', 'clasp', 'twist', 'zz', 'note', 'tick', 'whoosh', 'dust', 'arcs', 'swish', 'boing'] as const;
const FACE = ['mouth', 'smile', 'blush', 'lid', 'squint', 'lookX', 'lookY', 'tear', 'brow', 'mRound', 'mWide', 'mTeeth', 'mTongue'] as const;
export type Pose = Record<(typeof BODY)[number] | (typeof FACE)[number], number> & Record<string, number>;
export const KEYS: string[] = [...BODY, ...FACE, ...FEET.flatMap(f => ['x', 'y', 'z', 'p'].map(a => f + a))];
export const REST: Pose = Object.fromEntries(KEYS.map(k => [k, 0])) as Pose;
export const pose = (o: Partial<Pose> = {}): Pose => ({ ...REST, ...o }) as Pose;
export function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a; if (t >= 1) return b;
  const o = {} as Pose; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o;
}
