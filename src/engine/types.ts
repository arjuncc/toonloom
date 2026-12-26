// The project format. The editor, the story box, preview and export all use it.
export type CharKey = 'kathu' | 'kittu' | 'appu' | 'minnu' | 'mittu' | 'kunju' | 'chikku' | 'kathu2d' | 'kittu2d' | 'appu2d';
export type SetKey = 'meadow' | 'treehouse' | 'room' | 'garden';
export type ActionKey = 'walk' | 'run' | 'jump' | 'idle' | 'stand' | 'sit' | 'sleep' | 'look' | 'sing' | 'talk' | 'dance' | 'wave' | 'eat' | 'hug' | 'cheer' | 'laugh' | 'cry' | 'surprise' | 'pounce' | 'bat' | 'sniff' | 'wash' | 'roll' | 'play' | 'trot' | 'stretch' | 'bounce' | 'slide' | 'chase' | 'yarn' | 'peek' | 'tug' | 'whisper' | 'shy' | 'spin' | 'hop' | 'peck' | 'scratch' | 'flap' | 'shake' | 'tumble' | 'nibble' | 'bury' | 'flick' | 'belly' | 'pep';
export type Mood = 'happy' | 'calm' | 'sad' | 'surprised' | 'cheeky' | 'sleepy';
export interface Spot { x: number; z: number }

export interface ActionClip {
  id: string; action: ActionKey; start: number; duration: number; // seconds within the scene
  to?: Spot;          // where a travelling action ends
  face?: string;      // 'camera' | 'left' | 'right' | 'away' | an actor id
  mood?: Mood;
}
export interface Actor { id: string; char: CharKey; at: Spot; face: string; clips: ActionClip[] }
export interface Shot {
  id: string; start: number; // lasts until the next shot
  framing: 'wide' | 'group' | 'full' | 'medium' | 'close';
  target: string;     // actor id, or 'all'
  angle: 'front' | 'frontleft' | 'frontright' | 'left' | 'right';
  height: 'low' | 'eye' | 'high';
  move: 'still' | 'follow' | 'push' | 'pull' | 'orbit';
  custom?: { pos: [number, number, number]; look: [number, number, number]; tall?: boolean }; // framed by hand, in the tall picture or the wide one
}
export interface Scene { id: string; set: SetKey; duration: number; fade: boolean; actors: Actor[]; shots: Shot[] }
export interface AudioClip { id: string; name: string; asset: string; start: number; offset: number; duration: number; length: number; volume: number; mouths: CharKey[] }
export interface Cue { id: string; start: number; end: number; text: string }
export type Kind = '2d' | '3d';
export interface Project { version: 1; kind?: Kind; id: string; name: string; fps: number; width: number; height: number; scenes: Scene[]; audio: AudioClip[]; cues: Cue[] }

export const uid = () => Math.random().toString(36).slice(2, 10);
/** The two shapes of a picture: wide for YouTube, tall for Reels and Shorts. A project's width and height say which it has. */
export type Shape = 'wide' | 'tall';
export const SHAPES: Record<Shape, { width: number; height: number }> = { wide: { width: 1280, height: 720 }, tall: { width: 720, height: 1280 } };
export const shapeOf = (p: { width: number; height: number }): Shape => (p.height > p.width ? 'tall' : 'wide');
export const totalDuration = (p: Project) => p.scenes.reduce((s, c) => s + c.duration, 0);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
