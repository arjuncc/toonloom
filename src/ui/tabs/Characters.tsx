// Tab "Characters": who is in the scene under the playhead, and who could be.
import { useState } from 'react';
import { CHARACTERS } from '../../../shared/catalog.mjs';
import type { CharKey } from '../../engine/types';
import { addActor, castOf, set } from '../../store';
import { Icon, Search } from '../bits';
import { colourOf, facePic, nameOf, useNow } from '../editing';
import { arrange } from '../layout';
import { NewcomerShelf } from '../Newcomers';

export function Characters() {
  const { project, scene, index, sel, doer } = useNow(), [look, setLook] = useState(''), q = look.trim().toLowerCase();
  const cast = castOf(project).filter(k => { const c = (CHARACTERS as any)[k]; return !q || c.name.toLowerCase().includes(q) || c.ml.includes(q) || c.about.toLowerCase().includes(q); });
  const here = cast.filter(k => scene.actors.some(a => a.char === k)), away = cast.filter(k => !here.includes(k)), chosen = sel?.kind === 'actor' || sel?.kind === 'clip' ? doer : undefined;
  /** A friend who is here is chosen, and what they can do comes up. The others join the scene first. */
  const click = (k: CharKey) => { const a = scene.actors.find(q => q.char === k); if (!a) return addActor(k); set({ sel: { kind: 'actor', id: a.id } }); arrange({ tab: 'actions' }); };
  const card = (k: CharKey, there: boolean) => <button key={k} className="who" style={{ '--c': colourOf(k) } as any} aria-pressed={there && chosen === k} data-out={!there} title={there ? `Choose ${nameOf(k)} and see the actions` : `Add ${nameOf(k)} to scene ${index + 1}`} onClick={() => click(k)}>
    <span className="face"><img src={facePic(k)} alt="" />{!there && <i><Icon n="plus" s={14} /></i>}</span><b>{nameOf(k)}</b><small lang="ml">{(CHARACTERS as any)[k].ml}</small>{!there && <span className="sr">, add to scene</span>}</button>;
  return <>
    <div className="pbar"><Search value={look} set={setLook} label="Search characters" /></div>
    <div className="scroll">
      {here.length > 0 && <><h3 className="shelf">In scene {index + 1}</h3><div className="cast">{here.map(k => card(k, true))}</div></>}
      {!scene.actors.length && !q && <p className="none">Nobody is in this scene yet. Click a friend below to add them.</p>}
      {away.length > 0 && <><h3 className="shelf">Add to scene {index + 1}</h3><div className="cast">{away.map(k => card(k, false))}</div></>}
      {!cast.length && <p className="none">No friend is called “{look.trim()}”.</p>}
      {!q && <NewcomerShelf />}
    </div>
    {chosen && <div className="pfoot"><button className="wide" onClick={() => arrange({ tab: 'actions' })}><Icon n="action" />Give {nameOf(chosen)} an action</button></div>}
  </>;
}
