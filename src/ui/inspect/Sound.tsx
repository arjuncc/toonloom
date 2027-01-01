import { CHARACTERS } from '../../../shared/catalog.mjs';
import type { AudioClip } from '../../engine/types';
import { castOf, edit, useStore } from '../../store';
import { Field, Section, Tick, Timing } from '../bits';
import { soundMover } from '../editing';

const C = CHARACTERS as any;
/** Friends of the story who are things and not characters, and who can speak too. */
const OTHERS = { paru: 'Paru the butterfly', grandpafish: 'Grandpa Fish', minnaminni: 'Butterfly of the rainbow film' } as const, KIND = { paru: 'paru', grandpafish: 'grandpafish', minnaminni: 'butterfly' } as const;
export function SoundDetails({ id: key }: { id: string }) {
  const p = useStore(s => s.project), a = p.audio.find(q => q.id === key)!, up = (fn: (x: AudioClip) => void, k = '') => edit(q => fn(q.audio.find(x => x.id === key)!), k), end = a.start + a.duration;
  const others = (Object.keys(OTHERS) as (keyof typeof OTHERS)[]).filter(k => a.mouths.includes(k) || p.scenes.some(s => s.things?.some(q => q.kind === KIND[k])));
  return <>
    <Section title="Timing"><Timing start={a.start} end={end} least={0.2} setStart={v => soundMover(key)('move', v - a.start)} setEnd={v => soundMover(key)('r', v - end)} setLength={v => soundMover(key)('r', v - a.duration)} hint={a.length - a.duration > 0.05 && `The whole file is ${a.length.toFixed(1)} s long.`} /></Section>
    <Section title="Volume"><Field label={`${Math.round(a.volume * 100)}%`}><input type="range" aria-label="Volume" min={0} max={1.5} step={0.05} value={a.volume} onChange={e => up(x => { x.volume = Number(e.target.value); }, 'vol' + key)} /></Field></Section>
    <Section title="Whose mouth follows this sound?">{[...castOf(p), ...others].map(k => <Tick key={k} on={a.mouths.includes(k)} set={on => up(x => { x.mouths = on ? [...x.mouths, k] : x.mouths.filter(m => m !== k); })}>{C[k]?.name ?? OTHERS[k as keyof typeof OTHERS]}</Tick>)}</Section>
  </>;
}
