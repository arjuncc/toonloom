// What the panels of the details share: names of spots, and what somebody can look at.
import { ANGLES, CHARACTERS, SETS } from '../../../shared/catalog.mjs';
import { shown } from '../../engine/evaluate';
import { clamp, type Scene, type Spot } from '../../engine/types';
import { set } from '../../store';
import { Amount, Icon } from '../bits';

const C = CHARACTERS as any;
export const names = (o: any) => Object.fromEntries(Object.entries(o).map(([k, v]: any) => [k, v.name ?? v]));
export const angles = names(ANGLES) as Record<string, string>;
export const spotsOf = (s: Scene) => (SETS as any)[s.set].spots as Record<string, Spot & { name: string }>;
export const spotName = (s: Scene, q?: Spot) => Object.entries(spotsOf(s)).find(([, p]) => q && Math.hypot(p.x - q.x, p.z - q.z) < 0.02)?.[0] ?? 'custom';
export const spotOptions = (s: Scene, q?: Spot) => ({ ...(spotName(s, q) === 'custom' ? { custom: q ? 'A spot you chose' : 'Stay in place' } : {}), ...names(spotsOf(s)) }) as Record<string, string>;
/** Everything a friend can turn to in this scene. */
export const faces = (s: Scene, self: string, auto: string) => ({ ...(auto ? { '': auto } : {}), camera: 'The audience', left: 'Left', right: 'Right', away: 'Away', sky: 'Up at the sky', shadow: 'Down at the own shadow', ...(s.set === 'mango' ? { mango: 'The mango' } : {}), ...(s.things?.some(q => q.kind === 'ball') ? { ball: 'The ball' } : {}), ...(s.things?.some(q => q.kind === 'boat') ? { boat: 'The boat' } : {}), ...(s.things?.some(q => q.kind === 'butterfly') ? { butterfly: 'The butterfly' } : {}), ...(s.things?.some(q => q.kind === 'firefly') ? { firefly: 'The firefly' } : {}), ...(s.things?.some(q => q.kind === 'paru') ? { paru: 'Paru' } : {}), ...(s.things?.some(q => q.kind === 'tub') ? { tub: 'The tub of water' } : {}), ...(s.things?.some(q => q.kind === 'coconut') ? { coconut: 'The coconut' } : {}), ...(s.things?.some(q => q.kind === 'grandpafish') ? { grandpafish: 'Grandpa Fish' } : {}), ...(s.things?.some(q => q.kind === 'goldpebble') ? { goldpebble: 'The golden pebble' } : {}), ...(s.things?.some(q => q.kind === 'newbutterfly') ? { newbutterfly: 'The new butterfly' } : {}), ...(s.things?.some(q => q.kind === 'leafplant') ? { plant: 'The leafy plant' } : {}), ...(s.things?.some(q => q.kind === 'shiny') ? { shiny: 'The shiny metal', lightspot: 'The bright spot on the ground' } : {}), ...(s.bubbles || s.things?.some(q => q.kind === 'bubbles' || q.kind === 'bubblekit') ? { bubble: 'The bubbles' } : {}), ...Object.fromEntries(shown(s).actors.filter(a => a.id !== self).map(a => [a.id, C[a.char].name])) }) as Record<string, string>;
export const PickButton = ({ kind, id }: { kind: 'to' | 'at' | 'spot'; id: string }) => <button className="wide" onClick={() => { set({ pick: { kind, id }, framing: false }); }}><Icon n="target" />Choose on the picture</button>;
/** The spot in numbers, for small corrections. What you change stays inside the place; the other number is left alone. */
export function Position({ scene, at, move }: { scene: Scene; at: Spot; move: (to: Spot) => void }) {
  const b = (SETS as any)[scene.set].bounds;
  return <div className="xy" title={'How far to the right, and how far to the front, measured in cat-lengths from the middle'}><label><span>Across</span><Amount label="Across, left to right" value={at.x} min={-Infinity} onChange={x => move({ x: clamp(x, b.x[0], b.x[1]), z: at.z })} /></label><label><span>Depth</span><Amount label="Depth, back to front" value={at.z} min={-Infinity} onChange={z => move({ x: at.x, z: clamp(z, b.z[0], b.z[1]) })} /></label></div>;
}
