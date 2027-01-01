import { SKIES, WEATHER } from '../../../shared/catalog.mjs';
import { SUN } from '../../engine/light';
import { yard, type SetKey } from '../../engine/types';
import { edit, findScene, moveScene, sceneStart, setsOf, setSceneDuration, useStore } from '../../store';
import { Choice, Field, Icon, Section, Tick, Timing } from '../bits';
import { setName, setPlace } from '../editing';

export function SceneDetails({ id }: { id: string }) {
  const p = useStore(s => s.project), s = findScene(p, id)!, i = p.scenes.indexOf(s), start = sceneStart(p, id);
  return <>
    <Section title="Timing"><Timing start={start} end={start + s.duration} least={1} setLength={v => setSceneDuration(s.id, v)} hint="Never shorter than its actions." />
      {p.scenes.length > 1 && <div className="pair"><button disabled={!i} title="Move this scene one place earlier" onClick={() => moveScene(s.id, -1)}><Icon n="left" />Earlier</button><button disabled={i === p.scenes.length - 1} title="Move this scene one place later" onClick={() => moveScene(s.id, 1)}>Later<Icon n="right" /></button></div>}
      {i > 0 && <Tick on={s.fade} set={on => edit(q => { findScene(q, s.id)!.fade = on; })}>Fade in from the scene before</Tick>}
    </Section>
    <Section title="Place">
      <Choice<SetKey> label="Background" value={s.set} options={Object.fromEntries(setsOf(p).map(k => [k, setName(k)]))} onChange={k => setPlace(s.id, k)} />
      {s.set === 'mango' && <Choice label="Mango at start" value={s.mango ?? 'tree'} options={{ tree: 'On the tree', grass: 'On the grass', cut: 'Cut into pieces', none: 'Not there' }} onChange={v => edit(q => { findScene(q, s.id)!.mango = v as any; })} />}
      {yard(s.set) && <Choice label="Weather" value={s.weather ?? 'sun'} options={s.set === 'mango' ? WEATHER : Object.fromEntries(SKIES.map(k => [k, (WEATHER as any)[k]]))} onChange={v => edit(q => { findScene(q, s.id)!.weather = v === 'sun' ? undefined : v as any; })} />}
      {SUN[s.set] && <Tick on={s.light === 'behind'} set={on => edit(q => { findScene(q, s.id)!.light = on ? 'behind' : undefined; })}>The sun is behind them: long shadows</Tick>}
    </Section>
    <Section title="Look">
      <Field label="Large letters on the picture" stack><input value={s.title?.text ?? ''} placeholder="Minnu & Mittu" onChange={e => edit(q => { const z = findScene(q, s.id)!; z.title = e.target.value ? { text: e.target.value, start: z.title?.start ?? 0.5 } : undefined; }, 'title' + s.id)} /></Field>
      <Tick on={Boolean(s.dream)} set={on => edit(q => { findScene(q, s.id)!.dream = on || undefined; })}>A memory, with a soft white edge</Tick>
      <Tick on={Boolean(s.placed)} set={on => edit(q => { findScene(q, s.id)!.placed = on || undefined; })}>Friends stay exactly where I put them</Tick>
    </Section>
  </>;
}
