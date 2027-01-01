import { CHARACTERS } from '../../../shared/catalog.mjs';
import { castOf, edit, useStore } from '../../store';
import { Choice, Field, Section, Timing } from '../bits';
import { cueMover } from '../editing';

const C = CHARACTERS as any;
export function CueDetails({ id: key }: { id: string }) {
  const p = useStore(s => s.project), c = p.cues.find(q => q.id === key)!;
  return <>
    <Section title="Words">
      <Field label="What is said" stack hint={p.hideSubtitles && 'Subtitles are turned off, so these words are not on the picture. Mouths still follow them.'}><textarea autoFocus={!c.text} rows={4} value={c.text} placeholder="ഇവിടെ എഴുതുക" onChange={e => edit(q => { q.cues.find(x => x.id === key)!.text = e.target.value; }, 'text' + key)} /></Field>
      <Choice label="Who says it" value={c.who ?? ''} options={{ '': 'Work it out', narrator: 'The storyteller', ...(p.scenes.some(s => s.things?.some(q => q.kind === 'butterfly')) ? { minnaminni: 'Butterfly of the rainbow film' } : {}), ...(p.scenes.some(s => s.things?.some(q => q.kind === 'paru')) ? { paru: 'Paru the butterfly' } : {}), ...(p.scenes.some(s => s.things?.some(q => q.kind === 'grandpafish')) ? { grandpafish: 'Grandpa Fish' } : {}), ...Object.fromEntries(castOf(p).map(k => [k, C[k].name])) }} onChange={v => edit(q => { q.cues.find(x => x.id === key)!.who = (v || undefined) as any; })} />
    </Section>
    <Section title="Timing"><Timing start={c.start} end={c.end} setStart={v => cueMover(key)('move', v - c.start)} setEnd={v => cueMover(key)('r', v - c.end)} setLength={v => edit(q => { const x = q.cues.find(z => z.id === key)!, next = q.cues.filter(z => z.start > x.start).sort((a, b) => a.start - b.start)[0]; x.end = Math.min(x.start + v, next?.start ?? 1e9); })} /></Section>
  </>;
}
