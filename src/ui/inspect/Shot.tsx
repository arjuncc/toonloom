import { CHARACTERS, FRAMINGS, HEIGHTS, MOVES } from '../../../shared/catalog.mjs';
import { shown } from '../../engine/evaluate';
import type { Shot } from '../../engine/types';
import { edit, findShot, sceneStart, useStore } from '../../store';
import { Choice, Icon, Section, Timing } from '../bits';
import { frameShot, shotMover } from '../editing';
import { angles } from './common';

const C = CHARACTERS as any;
export function ShotDetails({ id }: { id: string }) {
  const p = useStore(s => s.project), framing = useStore(s => s.framing), f = findShot(p, id)!, s = f.shot, up = (fn: (c: Shot) => void) => edit(q => fn(findShot(q, id)!.shot)), everyone = s.framing === 'wide' || s.framing === 'group';
  const list = [...f.scene.shots].sort((a, b) => a.start - b.start), i = list.findIndex(q => q.id === id), t0 = sceneStart(p, f.scene.id), start = t0 + s.start;
  return <>
    <Section title="Timing"><Timing start={start} end={t0 + (list[i + 1]?.start ?? f.scene.duration)} setStart={i ? v => shotMover(id)?.('move', v - start) : undefined} hint={i ? 'It lasts until the next shot.' : 'The first shot begins with the scene and lasts until the next one.'} /></Section>
    <Section title="Framing">
      {s.custom ? <><p className="hint">You framed this shot by hand.</p><button className="wide" disabled={framing} onClick={() => frameShot(id)}><Icon n="camera" />Frame by hand again</button><button className="wide" onClick={() => up(c => { c.custom = undefined; })}>Go back to automatic framing</button></> : <>
        <Choice label="Show" value={s.framing} options={FRAMINGS} onChange={v => up(c => { c.framing = v as any; const one = v === 'full' || v === 'medium' || v === 'close'; if (one && c.target === 'all' && shown(f.scene).actors[0]) c.target = shown(f.scene).actors[0].id; })} />
        {!everyone && <Choice label="Of" value={s.target} options={{ ...Object.fromEntries(shown(f.scene).actors.map(a => [a.id, C[a.char].name])), all: 'Everyone', ...(f.scene.set === 'mango' ? { mango: 'The mango' } : {}) }} onChange={v => up(c => { c.target = v; })} />}
        <Choice label="From" value={s.angle} options={angles} onChange={v => up(c => { c.angle = v as any; })} />
        <Choice label="Height" value={s.height} options={HEIGHTS} onChange={v => up(c => { c.height = v as any; })} />
        <Choice label="Movement" value={s.move} options={MOVES} onChange={v => up(c => { c.move = v as any; })} />
        <button className="wide" disabled={framing} title="Drag the picture until it looks right" onClick={() => frameShot(id)}><Icon n="camera" />Frame by hand</button></>}
    </Section>
  </>;
}
