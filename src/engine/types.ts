// The project format. The editor, the story box, preview and export all use it.
export type CharKey = 'kathu' | 'kittu' | 'appu' | 'minnu' | 'mittu' | 'kunju' | 'chikku' | 'malu' | 'july' | 'kakkachan' | 'kathu2d' | 'kittu2d' | 'appu2d';
export type SetKey = 'meadow' | 'treehouse' | 'room' | 'garden' | 'mango' | 'river' | 'path' | 'oldtree' | 'shore' | 'underwater';
export type ActionKey = 'walk' | 'run' | 'jump' | 'idle' | 'stand' | 'sit' | 'sleep' | 'look' | 'sing' | 'talk' | 'dance' | 'wave' | 'eat' | 'hug' | 'cheer' | 'laugh' | 'cry' | 'surprise' | 'pounce' | 'bat' | 'sniff' | 'wash' | 'roll' | 'play' | 'trot' | 'stretch' | 'bounce' | 'slide' | 'chase' | 'yarn' | 'peek' | 'tug' | 'whisper' | 'shy' | 'spin' | 'hop' | 'peck' | 'scratch' | 'flap' | 'shake' | 'tumble' | 'nibble' | 'bury' | 'flick' | 'belly' | 'pep' | 'point' | 'climb' | 'nudge' | 'share' | 'count' | 'hide' | 'rustle' | 'tiptoe' | 'tap' | 'bow' | 'wand' | 'blow' | 'catch' | 'kick' | 'stop' | 'umbrella' | 'splash' | 'drip' | 'longleaf' | 'guide' | 'flower' | 'clear' | 'fly' | 'pickup';
export type Mood = 'happy' | 'calm' | 'sad' | 'surprised' | 'puzzled' | 'cheeky' | 'sleepy';
export interface Spot { x: number; z: number }

export interface ActionClip {
  id: string; action: ActionKey; start: number; duration: number; // seconds within the scene
  to?: Spot;          // where a travelling action ends
  face?: string;      // 'camera' | 'left' | 'right' | 'away' | 'mango' | 'ball' | 'bubble' | 'boat' | 'butterfly' | 'paru' | 'newbutterfly' | 'plant' | 'sky' | 'shadow' (its own) | an actor id
  mood?: Mood;
  ball?: { to?: Spot; sec?: number; even?: 'all' | 'out' }; // Push the ball, or the boat with the leaf: where it goes, how long that takes, and whether it keeps its speed or gets faster downhill
  dip?: number;       // Blow bubbles: seconds until the blowing starts
  bubbles?: number;   // and how many come out
  stuck?: boolean;    // Clear a leaf away: it sticks, and the friend pulls in vain
  up?: boolean;       // Point: at something high up
  low?: boolean;      // Point: down at the ground
  high?: number;      // Fly: how high the arc is, 1 as usual
  held?: boolean;     // Push the boat with the leaf: the leaf is already down at the boat when it begins
}
export interface Actor { id: string; char: CharKey; at: Spot; face: string; clips: ActionClip[] }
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
export type ThingKey = 'bush' | 'lowbush' | 'rock' | 'pot' | 'grass' | 'ball' | 'bubblekit' | 'bubbles' | 'puddle' | 'boat' | 'longleaf' | 'channel' | 'flowerbed' | 'leafheap' | 'drops' | 'butterfly' | 'paru' | 'leafplant' | 'caterpillar' | 'chrysalis' | 'newbutterfly' | 'lifecycle' | 'sunbeams' | 'lowbranch' | 'shiny' | 'grandpafish' | 'goldpebble' | 'ripples';
/** Something that stands in a flat place, to hide behind. Friends further back than it are behind it. */
export interface Roll { to: Spot; sec?: number; start?: number; even?: 'all' | 'out' }
/** The water in the channel comes from the right. level: how much (0 to 1), head: it has come as far as this x, run: it runs on to `to` (or to the end), rise: there is more of it. */
export interface Flow { level: number; head?: number; run?: { start?: number; sec: number; to?: number }; rise?: { start?: number; sec: number; to: number } }
export interface Thing { id: string; kind: ThingKey; x: number; z: number; flip?: boolean; size?: number; flower?: boolean; roll?: Roll & { then?: Roll[] }; long?: number; flow?: Flow; wilt?: number; wake?: { start?: number; sec: number }; taken?: number; order?: number[]; pile?: Spot; fly?: [number, number, number, number][]; eaten?: number; eat?: { start?: number; sec: number; to?: number }; crawl?: [number, number][]; hatch?: { start?: number; sec: number }; empty?: boolean; from?: number; until?: number; soft?: boolean; spread?: { start?: number; sec: number }; sits?: boolean; tilts?: [number, number][]; beam?: { start?: number; sec: number }; glad?: boolean; show?: { start?: number; sec: number }; high?: number; acts?: [number, number, string][]; looks?: [number, string][]; stir?: { start?: number; sec: number; clear?: number; from?: number }; splashes?: [number, number, number][] } // acts, looks: what Grandpa Fish does ([second, seconds long, what]) and which way he looks ([from second, left, right or camera]); high: how high he or the pebble is; stir: when the water gets cloudy, how long, and how long it needs to clear; splashes: [second, how far to the side, how strong]; eaten, eat: how much of the big leaf is gone, and when the caterpillar eats it; crawl: [second, place on the leaf from 0 at the stem to 1 at the tip]; hatch: the chrysalis opens and the new butterfly comes out; empty: it is open already; from, until: the caterpillar or the chrysalis is there only from or until this second; soft, spread: its wings are still small, and when they open; sits: it rests on a flower when it stops flying; glad: it laughs; show: when the picture of the four stages is seen; roll: the ball rolls by itself, for instance because it was pushed in the scene before, or the water carries the boat; flower: there is already a flower in the boat; long: how far the channel or the drops reach to the right; wilt: how far the flowers droop, wake: when the water lifts them up again; taken: so many leaves are already on the pile, in which order they are taken (otherwise 0, 1, 2 ...), and where the pile is; fly: the way of the butterfly, [seconds in the scene, x, height, z]
/** A bubble with a way of its own: [seconds in the scene, x, height, z]. It bursts at the end of it, unless it stays. grow: seconds until it has its size. */
export interface Bubble { r: number; path: [number, number, number, number][]; grow?: number; stays?: boolean }
export type Weather = 'sun' | 'clouding' | 'rain' | 'clearing' | 'rainbow' | 'grey' | 'brightening' | 'bow' | 'newbow' | 'dayspass';
export interface Scene { id: string; set: SetKey; duration: number; fade: boolean; actors: Actor[]; shots: Shot[]; mango?: 'tree' | 'grass' | 'cut' | 'none'; placed?: boolean; things?: Thing[]; bubbles?: Bubble[]; weather?: Weather; /** 'behind': the low sun stands behind the friends and their long shadows fall towards us. */ light?: 'behind'; dream?: boolean; title?: { text: string; start: number } } // placed: friends stay exactly where they were put, nobody makes room by itself; mango: how it is when a scene in the mango garden begins; dream: something they remember, with a soft white edge; title: large letters that come in at this second
export interface AudioClip { id: string; name: string; asset: string; start: number; offset: number; duration: number; length: number; volume: number; mouths: (CharKey | 'minnaminni' | 'paru' | 'grandpafish')[] }
export interface Cue { id: string; start: number; end: number; text: string; who?: CharKey | 'narrator' | 'minnaminni' | 'paru' | 'grandpafish' } // who: whose words they are; if nobody is named it is worked out
/** The places drawn flat, with room to wait on both sides of the stage. */
export const yard = (k: SetKey) => k === 'garden' || k === 'mango' || k === 'river' || k === 'path' || k === 'oldtree' || k === 'shore' || k === 'underwater';
export type Kind = '2d' | '3d';
export interface Project { version: 1; kind?: Kind; id: string; name: string; fps: number; width: number; height: number; scenes: Scene[]; audio: AudioClip[]; cues: Cue[]; /** The words are kept, and mouths still follow them, but they are not written on the picture. */ hideSubtitles?: boolean }

export const uid = () => Math.random().toString(36).slice(2, 10);
/** The two shapes of a picture: wide for YouTube, tall for Reels and Shorts. A project's width and height say which it has. */
export type Shape = 'wide' | 'tall';
export const SHAPES: Record<Shape, { width: number; height: number }> = { wide: { width: 1280, height: 720 }, tall: { width: 720, height: 1280 } };
export const shapeOf = (p: { width: number; height: number }): Shape => (p.height > p.width ? 'tall' : 'wide');
export const totalDuration = (p: Project) => p.scenes.reduce((s, c) => s + c.duration, 0);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
