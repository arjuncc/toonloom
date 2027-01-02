// A pose is a flat list of numbers, so any two poses can be blended.
// Angles are radians, lengths are cat-lengths, feet are offsets from standing.
// Only drawn by the flat characters: sit, lie, dip (head down and forward), arch (back up, or stretched below 0),
// roll (over onto the back), gaze (eyes to the front of the body), earL, earR, tailF (flicks), rush (the tail streams out behind), palmL, palmR (an open front paw) the butterfly (toy) and
// Minnu's own things: yarn, box, rope, skid and wag (the little lines beside a tail that swings). mRound, mWide, mTeeth and mTongue shape her mouth for the sounds of speech.
// frozen: a statue, nothing sways by itself. perch: a butterfly at the nose (perchX, perchY: so far from it, perchT: 1 while the wings beat); cross: both eyes look at the nose.
// gape: the mouth opens much further than for any word (a yawn).
// flop: Mittu's loose ears swing out and up (1: straight out); flopS: both to one side, as when the head shakes.
// spin: turned round by so much, seen from above; turns: how far it will go in all; curl: bent into a C, nose to tail. beg: front paws held bent before the chest.
// aim: Kunju turned halfway to the side it plays on. For Kunju the front paws are the wings and some numbers mean other things, see flatchick.ts.
// quad, nut, puff, wrap, fluff, tailB: Chikku's own: on all fours, an acorn in the hands, full cheeks, the tail round the body, the tail bushed up, its curl, earth dug up (heap), the tail hugged in front (clasp), rolled over the shoulder (twist), and the little marks of the sheets: zz, note, tick, whoosh, dust, arcs, swish, boing; see flatchikku.ts.
// up, plop, fist: the mothers' own: standing on the hind legs, sitting back with the soles in front, a closed paw (1: the far one, -1: the near one), upside down on the shoulders (over), leaning forward on the hind legs with a rope in the paws (haul), and up on the hind legs while going round after the tail (rise); see flatmum.ts.
// wall: the whole friend turned, for going up a tree; food: what Chikku holds is a slice of mango and not an acorn.
// gem: Minnu holds the golden pebble in the far front paw. wand: Minnu holds the bubble wand in the far front paw, wandA: which way it points (0: straight ahead, 1: up to her mouth); drop: a raindrop falls on the nose (0 to 1) and bursts (1 to 2); leaf: Chikku holds a big leaf up as an umbrella; pole: a long leaf, poleA: how far it is lowered to the boat (0: held up, 1: it touches).
// rim: 1 while a front paw reaches over the rim of the tub: the forearm is then shown in front of what floats there (flat.ts).
// reach: 1 while the near front paw stretches out to something that lies nearer to us than the friend stands (drawing with water, dipping into the shell): it may then go below the ground line.
// pot: Chikku is in the clay pot (1: drawn whole, 2: only what is in its mouth, 3: also what is above the middle of it), potK how large, potX, potY moved by, potTail only the tail, potDark in the shade; hole...: the mouth of the pot; see hollow.ts.
// Negative pitch raises the front (or leans an upright body back).
export type Foot = 'fl' | 'fr' | 'bl' | 'br';
export const FEET: Foot[] = ['fl', 'fr', 'bl', 'br'];
const BODY = ['hx', 'hy', 'hz', 'hp', 'hw', 'hr', 'sp', 'sw', 'sr', 'cp', 'cw', 'cr', 'np', 'headP', 'headY', 'headR', 'tailP', 'tailC', 'tailS', 'earP', 'lift', 'tilt', 'squash', 'sit', 'lie', 'dip', 'arch', 'roll', 'gaze', 'earL', 'earR', 'tailF', 'toy', 'toyX', 'toyY', 'side', 'rush', 'palmL', 'palmR', 'yarn', 'yarnX', 'box', 'cover', 'rope', 'taut', 'rim', 'reach', 'skid', 'wag', 'flop', 'flopS', 'spin', 'curl', 'turns', 'beg', 'aim', 'quad', 'nut', 'puff', 'wrap', 'fluff', 'tailB', 'heap', 'clasp', 'twist', 'zz', 'note', 'tick', 'whoosh', 'dust', 'arcs', 'swish', 'wand', 'wandA', 'gem', 'drop', 'leaf', 'pole', 'poleA', 'boing', 'up', 'plop', 'fist', 'over', 'haul', 'rise', 'wall', 'food', 'pot', 'potK', 'potX', 'potY', 'potTail', 'potDark', 'holeX', 'holeY', 'holeA', 'holeB', 'frozen', 'perch', 'perchX', 'perchY', 'perchT'] as const;
const FACE = ['mouth', 'smile', 'blush', 'lid', 'squint', 'lookX', 'lookY', 'tear', 'brow', 'mRound', 'mWide', 'mTeeth', 'mTongue', 'gape', 'cross'] as const;
export type Pose = Record<(typeof BODY)[number] | (typeof FACE)[number], number> & Record<string, number>;
export const KEYS: string[] = [...BODY, ...FACE, ...FEET.flatMap(f => ['x', 'y', 'z', 'p'].map(a => f + a))];
export const REST: Pose = Object.fromEntries(KEYS.map(k => [k, 0])) as Pose;
export const pose = (o: Partial<Pose> = {}): Pose => ({ ...REST, ...o }) as Pose;
export function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a; if (t >= 1) return b;
  const o = {} as Pose; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o;
}
