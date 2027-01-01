// Tab "Actions": everything the chosen friend can do in this place, in groups.
import { useState } from 'react';
import { ACTIONS, canDo } from '../../../shared/catalog.mjs';
import type { ActionKey } from '../../engine/types';
import { addAction, set } from '../../store';
import { Card, Chips, Icon, Search, Section } from '../bits';
import { actionPic, facePic, nameOf, useNow } from '../editing';
import { arrange } from '../layout';

const A = Object.entries(ACTIONS) as [ActionKey, any][], GROUPS = ['Move', 'Pose', 'Perform', 'Feel'];
let group = 'All'; // stays as it was when you come back to this tab
export function Actions() {
  const { scene, doer, flat } = useNow(), [look, setLook] = useState(''), [only, setOnly_] = useState(group), q = look.trim().toLowerCase(), name = doer ? nameOf(doer) : '';
  const setOnly = (g: string) => { group = g; setOnly_(g); };
  const acts = GROUPS.map(g => ({ g, list: A.filter(([k, a]) => a.group === g && (doer ? canDo(k, doer, scene.set) : (!a.kind || flat) && !a.only && !a.set) && (!q || a.name.toLowerCase().includes(q) || a.words.some((w: string) => w.includes(q)))) })).filter(x => x.list.length && (q || only === 'All' || only === x.g));
  return <>
    <div className="doers" role="group" aria-label="Who gets the action">
      {scene.actors.map(a => <button key={a.id} aria-pressed={a.char === doer} aria-label={nameOf(a.char)} title={nameOf(a.char)} onClick={() => set({ sel: { kind: 'actor', id: a.id } })}><img src={facePic(a.char)} alt="" /></button>)}
      <button className="new" title="Add another friend" aria-label="Add another friend" onClick={() => arrange({ tab: 'characters' })}><Icon n="plus" /></button>
    </div>
    <div className="pbar"><Search value={look} set={setLook} label={doer ? `Search ${name}’s actions` : 'Search actions'} />{!q && <Chips label="Kind of action" value={only} set={setOnly} options={['All', ...GROUPS].map(g => [g, g] as [string, string])} />}</div>
    <div className="scroll">
      {!doer && <p className="none">Nobody is in this scene yet. <button className="link" onClick={() => arrange({ tab: 'characters' })}>Add a character</button></p>}
      {acts.map(({ g, list }) => <Section key={g} title={g} count={list.length}><div className="cards">{list.map(([k, a]) => <Card key={k} pic={actionPic(k, doer, flat)} name={a.name} disabled={!doer} title={doer ? `${name}: ${a.name}. Click to add it at the playhead, or drag it onto a track.` : 'Add a character first'}
        draggable={Boolean(doer)} onDragStart={e => { e.dataTransfer.setData('text/plain', a.name); e.dataTransfer.effectAllowed = 'copy'; arrange({ dragged: k }); }} onDragEnd={() => arrange({ dragged: null })} onClick={() => addAction(k, doer)} />)}</div></Section>)}
      {!acts.length && <p className="none">No action matches “{look.trim()}”.</p>}
    </div>
  </>;
}
