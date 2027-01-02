// The project format. The editor, the story box, preview and export all use it.
export type CharKey = 'kathu' | 'kittu' | 'appu' | 'minnu' | 'mittu' | 'kunju' | 'chikku' | 'malu' | 'july' | 'kakkachan' | 'kathu2d' | 'kittu2d' | 'appu2d';
export type SetKey = 'meadow' | 'treehouse' | 'room' | 'garden' | 'mango' | 'river' | 'path' | 'oldtree' | 'shore' | 'underwater' | 'rocks';
export type ActionKey = 'statue' | 'sneeze' | 'yawn' | 'shut' | 'draw' | 'peer' | 'swim' | 'listen' | 'inpot' | 'popout' | 'puffair' | 'perk' | 'nose' | 'ride' | 'letgo' | 'press' | 'shove' | 'showpaw' | 'shrug' | 'aside' | 'walk' | 'run' | 'jump' | 'idle' | 'stand' | 'sit' | 'sleep' | 'look' | 'sing' | 'talk' | 'dance' | 'wave' | 'eat' | 'hug' | 'cheer' | 'laugh' | 'cry' | 'surprise' | 'pounce' | 'bat' | 'sniff' | 'wash' | 'roll' | 'play' | 'trot' | 'stretch' | 'bounce' | 'slide' | 'chase' | 'yarn' | 'peek' | 'tug' | 'whisper' | 'shy' | 'spin' | 'hop' | 'peck' | 'scratch' | 'flap' | 'shake' | 'tumble' | 'nibble' | 'bury' | 'flick' | 'belly' | 'pep' | 'point' | 'climb' | 'nudge' | 'share' | 'count' | 'hide' | 'rustle' | 'tiptoe' | 'tap' | 'bow' | 'wand' | 'blow' | 'catch' | 'kick' | 'stop' | 'umbrella' | 'splash' | 'drip' | 'longleaf' | 'guide' | 'flower' | 'clear' | 'fly' | 'pickup';
export type Mood = 'happy' | 'calm' | 'sad' | 'surprised' | 'puzzled' | 'cheeky' | 'sleepy';
export interface Spot { x: number; z: number }

export interface ActionClip {
  id: string; action: ActionKey; start: number; duration: number; // seconds within the scene
  to?: Spot;          // where a travelling action ends
  hush?: boolean;     // keeps the mouth shut (cheer, showpaw), when somebody else is speaking
  as?: ActionKey;     // Stand like a statue: in the pose of this movement
  frozen?: number;    // and at which second of it
  thaw?: number;      // Statue: from this second on the movement goes on, out of the frozen pose
  wag?: [number, number][]; // Statue: only the tail swings: [from second, how long]. Stand up (Minnu, Mittu): the tail swings widely with joy
  gaze?: [number, number, number][]; // Stand up (Minnu, Mittu): eyes and head turn. Statue: only the eyes move: [from second, to the side -1 to 1 (to the right of the picture), up 1 or down -1]
  perch?: { lands: number; leaves?: number }; // Statue and sneeze: a butterfly sits down on the nose at this second, and flies away at that one (below 0: it sat there before)
  bean?: 'admire' | 'dig' | 'drop' | 'pat' | 'pull' | 'pour'; // Chikku with the big bean. Nibble: 'admire', only holds it and looks at it lovingly. Hide an acorn: one part of it, 'dig' the hole, 'drop' the bean in (dip: when the hands open), 'pat' the earth; 'pull' reaches for the sprout and stops just before it, 'pour' lets water run off a leaf he holds
  hips?: boolean;     // Stand up (Chikku): both hands on the hips
  grain?: boolean;    // Nibble: a grain of rice instead of the acorn
  back?: boolean;     // Jump: backwards, still looking the same way. Look around, Chikku: turns the head round and looks at his own tail
  steady?: boolean;   // Rest: keeps looking where it faces, and does not glance at whoever is doing something. Run (Chikku): without the speed lines, which cross the face when it runs towards us
  wet?: boolean;      // Show a paw: it is wet, and drops fall from it
  awake?: boolean;    // Yawn: only opens the mouth wide, to let somebody look in; the eyes stay open
  glee?: boolean;     // laughs while doing it (ride)
  face?: string;      // 'camera' | 'left' | 'right' | 'away' | 'mango' | 'ball' | 'bubble' | 'boat' | 'butterfly' | 'paru' | 'newbutterfly' | 'plant' | 'sky' | 'shadow' (its own) | an actor id
  mood?: Mood;
  ball?: { to?: Spot; sec?: number; even?: 'all' | 'out' }; // Push the ball, or the boat with the leaf: where it goes, how long that takes, and whether it keeps its speed or gets faster downhill
  dip?: number;       // Blow bubbles: seconds until the blowing starts. Let something fall: seconds until the hands open
  bubbles?: number;   // and how many come out
  stuck?: boolean;    // Clear a leaf away: it sticks, and the friend pulls in vain
  up?: boolean;       // Point: at something high up
  low?: boolean;      // Point: down at the ground
  high?: number;      // Fly: how high the arc is, 1 as usual
  held?: boolean;     // Push the boat with the leaf: the leaf is already down at the boat when it begins. Let a leaf fall: he has it in his hands already
}
/** beanbed: when what happens, [second, how long]. lies: the bean lies beside the hole until this second; from, aside: how high it falls from, and how far beside the middle of the hole; pats: hands on the earth; fall: the skin slips off the plant and lands on the head of Kunju (Actor.hat: from when he wears it); water: drops fall [second, how long, from x, from y]. What has no time has not happened; without `grow` the plant stands there with its hat. */
export interface Grow { lies?: number; dig?: [number, number]; drop?: number; from?: number; aside?: number; fill?: [number, number]; pats?: number[]; peep?: [number, number]; rise?: [number, number]; open?: [number, number]; fall?: [number, number]; water?: [number, number, number, number] }
export interface Actor { id: string; char: CharKey; at: Spot; face: string; /** Kunju: wears the skin of the bean as a hat from this second on */ hat?: number; /** sits already when the scene begins */ sits?: boolean; clips: ActionClip[]; /** paint on the front paw (Kunju: on the feet) and on the nose: [from second, colour or ''] */ paint?: [number, Hue | ''][]; dab?: [number, Hue | ''][] }
export type Hue = 'blue' | 'yellow' | 'red' | 'green' | 'orange';
/** A print on the paper, measured from the middle of it. turn: 0 points away from us, a quarter turn (1.57) to the right. on: Kunju's feet on top of it; mix: when the colours run into each other, and into which; pulse: seconds at which it is pointed out. */
export interface Print { at: number; foot: 'paw' | 'chick'; x: number; z: number; hue: Hue; size?: number; turn?: number; on?: { at: number; dx: number; dz: number; turn?: number; size?: number; hue: Hue }[]; mix?: { start: number; sec: number; hue: Hue }; pulse?: number[] }
export interface View { pos: [number, number, number]; look: [number, number, number] }
export interface Shot {
  id: string; start: number; // lasts until the next shot
  framing: 'wide' | 'group' | 'full' | 'medium' | 'close';
  target: string;     // actor id, or 'all'
  angle: 'front' | 'frontleft' | 'frontright' | 'left' | 'right';
  height: 'low' | 'eye' | 'high';
  move: 'still' | 'follow' | 'push' | 'pull' | 'orbit';
  custom?: View & { tall?: boolean; to?: View }; // framed by hand, in the tall picture or the wide one; to: where the camera has gone by the end of the shot
}
export type ThingKey = 'bush' | 'lowbush' | 'rock' | 'pot' | 'grass' | 'ball' | 'bubblekit' | 'bubbles' | 'puddle' | 'boat' | 'longleaf' | 'channel' | 'flowerbed' | 'leafheap' | 'drops' | 'butterfly' | 'paru' | 'leafplant' | 'caterpillar' | 'chrysalis' | 'newbutterfly' | 'lifecycle' | 'sunbeams' | 'lowbranch' | 'shiny' | 'grandpafish' | 'goldpebble' | 'ripples' | 'echo' | 'firefly' | 'fireflies' | 'paper' | 'paintbowl' | 'tub' | 'pebble' | 'mangoleaf' | 'coconut' | 'flatstone' | 'mound' | 'leafseat' | 'pinwheel' | 'breeze' | 'shell' | 'claypot' | 'drawstone' | 'waterpic' | 'waterbowl' | 'treeshade' | 'sunshine' | 'roundbowl' | 'touchmenot' | 'sunpatch' | 'beanbed';
/** Something that stands in a flat place, to hide behind. Friends further back than it are behind it. */
export interface Roll { to: Spot; sec?: number; start?: number; even?: 'all' | 'out' }
/** The water in the channel comes from the right. level: how much (0 to 1), head: it has come as far as this x, run: it runs on to `to` (or to the end), rise: there is more of it. */
export interface Flow { level: number; head?: number; run?: { start?: number; sec: number; to?: number }; rise?: { start?: number; sec: number; to: number } }
export interface Thing { id: string; kind: ThingKey; x: number; z: number; grow?: Grow; /** touchmenot: what its leaves do, [second, how long, 'fold' or 'open', which ones of the six (all without)]; flower: it has its pink flower */ leaves?: [number, number, 'fold' | 'open', number[]?][]; /** waterpic: which picture, and when it is drawn with water or dries: [second, how long, 'draw' or 'dry', which parts (all without)] */ shape?: 'fish' | 'chikku'; water?: [number, number, 'draw' | 'dry', string[]?][]; /** shell: when somebody tips it, so that three grains of sand fall out; spilt: they lie there already; rings: when rings of sound drift into it, [from, seconds]; bird: where the little bird sits whose song that is */ tip?: { start: number; sec: number }; spilt?: boolean; rings?: [number, number][]; bird?: { x: number; y: number }; /** breeze and pinwheel: when the air moves, [second in the scene, for how long]; flying leaves only come with a breeze */ gusts?: [number, number][]; /** paper: its prints, and when it is seen straight from above (r: half the width of what is seen) */ prints?: Print[]; above?: { start: number; sec: number; x: number; z: number; r: number; r2?: number }[]; /** pebble, mangoleaf, coconut (float.ts): when it falls into the tub, and where in it; wet: it is in the water from the beginning, at x and z; turned: how far it is turned then; phase: so that it rocks on where the scene before left off; dips: seconds at which somebody taps it; fizz: small bubbles come out of the husk, [from, seconds] */ drop?: { start: number; sec?: number }; into?: Spot; wet?: boolean; turned?: number; phase?: number; dips?: number[]; fizz?: [number, number][]; /** paintbowl: its colour, and where somebody pushes it (the coconut too) */ hue?: Hue; push?: { start: number; sec: number; to: Spot }; flip?: boolean; size?: number; flower?: boolean; roll?: Roll & { then?: Roll[] }; long?: number; flow?: Flow; wilt?: number; wake?: { start?: number; sec: number }; taken?: number; order?: number[]; pile?: Spot; fly?: [number, number, number, number][]; eaten?: number; eat?: { start?: number; sec: number; to?: number }; crawl?: [number, number][]; hatch?: { start?: number; sec: number }; empty?: boolean; from?: number; until?: number; soft?: boolean; spread?: { start?: number; sec: number }; sits?: boolean; tilts?: [number, number][]; beam?: { start?: number; sec: number }; glad?: boolean; show?: { start?: number; sec: number }; high?: number; acts?: [number, number, string][]; looks?: [number, string][]; stir?: { start?: number; sec: number; clear?: number; from?: number }; splashes?: [number, number, number][]; /** echo: [second, who calls, the seconds at which it comes back] */ calls?: [number, string, number[]?][]; /** firefly: seconds in which it glows ([from, until]); without them it glows softly on and off */ glows?: [number, number][]; /** firefly: only its light is seen, it is behind the leaves */ hid?: boolean; /** firefly: the leaf it sits on, and one before it that is shut or gets moved aside */ leaf?: { x: number; high: number; z: number; shut?: boolean; aside?: { start: number; sec: number } }; /** fireflies: how many, and over how wide a place */ count?: number; wide?: number } // acts, looks: what Grandpa Fish does ([second, seconds long, what]) and which way he looks ([from second, left, right or camera]); high: how high he or the pebble is; stir: when the water gets cloudy, how long, and how long it needs to clear; splashes: [second, how far to the side, how strong]; eaten, eat: how much of the big leaf is gone, and when the caterpillar eats it; crawl: [second, place on the leaf from 0 at the stem to 1 at the tip]; hatch: the chrysalis opens and the new butterfly comes out; empty: it is open already; from, until: the caterpillar or the chrysalis is there only from or until this second; soft, spread: its wings are still small, and when they open; sits: it rests on a flower when it stops flying; glad: it laughs; show: when the picture of the four stages is seen; roll: the ball rolls by itself, for instance because it was pushed in the scene before, or the water carries the boat; flower: there is already a flower in the boat; long: how far the channel or the drops reach to the right; wilt: how far the flowers droop, wake: when the water lifts them up again; taken: so many leaves are already on the pile, in which order they are taken (otherwise 0, 1, 2 ...), and where the pile is; fly: the way of the butterfly, [seconds in the scene, x, height, z]
/** A bubble with a way of its own: [seconds in the scene, x, height, z]. It bursts at the end of it, unless it stays. grow: seconds until it has its size. */
export interface Bubble { r: number; path: [number, number, number, number][]; grow?: number; stays?: boolean }
export type Weather = 'sun' | 'clouding' | 'rain' | 'clearing' | 'rainbow' | 'grey' | 'brightening' | 'bow' | 'newbow' | 'dayspass' | 'evening' | 'rainsun';
export interface Scene { id: string; set: SetKey; duration: number; fade: boolean; fadeOut?: number; actors: Actor[]; shots: Shot[]; mango?: 'tree' | 'grass' | 'cut' | 'none'; placed?: boolean; things?: Thing[]; bubbles?: Bubble[]; weather?: Weather; /** 'behind': the low sun stands behind the friends and their long shadows fall towards us. */ light?: 'behind'; dream?: boolean; title?: { text: string; start: number } } // placed: friends stay exactly where they were put, nobody makes room by itself; mango: how it is when a scene in the mango garden begins; dream: something they remember, with a soft white edge; title: large letters that come in at this second
export interface AudioClip { id: string; name: string; asset: string; start: number; offset: number; duration: number; length: number; volume: number; mouths: (CharKey | 'minnaminni' | 'paru' | 'grandpafish')[] }
export interface Cue { id: string; start: number; end: number; text: string; who?: CharKey | 'narrator' | 'minnaminni' | 'paru' | 'grandpafish' } // who: whose words they are; if nobody is named it is worked out
/** The places drawn flat, with room to wait on both sides of the stage. */
export const yard = (k: SetKey) => k === 'garden' || k === 'mango' || k === 'river' || k === 'path' || k === 'oldtree' || k === 'shore' || k === 'underwater' || k === 'rocks';
export type Kind = '2d' | '3d';
export interface Project { version: 1; kind?: Kind; id: string; name: string; fps: number; width: number; height: number; scenes: Scene[]; audio: AudioClip[]; cues: Cue[]; /** The words are kept, and mouths still follow them, but they are not written on the picture. */ hideSubtitles?: boolean;
  /** The .md file this animation was begun from, as it was written. */ storyboard?: { name: string; text: string };
  /** Friends of the story who are not drawn yet. */ newcomers?: Newcomer[] }
/** links: YouTube Shorts that show how this friend should move. */
export interface Newcomer { id: string; name: string; note?: string; links: { url: string; shows?: string }[] }

export const uid = () => Math.random().toString(36).slice(2, 10);
/** The two shapes of a picture: wide for YouTube, tall for Reels and Shorts. A project's width and height say which it has. */
export type Shape = 'wide' | 'tall';
export const SHAPES: Record<Shape, { width: number; height: number }> = { wide: { width: 1280, height: 720 }, tall: { width: 720, height: 1280 } };
export const shapeOf = (p: { width: number; height: number }): Shape => (p.height > p.width ? 'tall' : 'wide');
export const totalDuration = (p: Project) => p.scenes.reduce((s, c) => s + c.duration, 0);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
