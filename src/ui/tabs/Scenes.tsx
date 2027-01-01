// Tab "Scenes": the scenes of this animation, and what the one under the playhead looks like.
import { useEffect, useRef, useState } from 'react';
import { SETS, THINGS } from '../../../shared/catalog.mjs';
import type { SetKey, ThingKey } from '../../engine/types';
import { addScene, addThing, setsOf } from '../../store';
import { Card, Chips, Icon, Search } from '../bits';
import { placePic, setName, setPlace, showScene, thingPic, thingsFor, useNow } from '../editing';

type Shelf = 'places' | 'play' | 'hide';
export function Scenes() {
  const { project, scene, index, flat } = useNow(), [shelf, setShelf] = useState<Shelf>('places'), [look, setLook] = useState(''), q = look.trim().toLowerCase(), strip = useRef<HTMLDivElement>(null);
  useEffect(() => { strip.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [scene.id]);
  const places = setsOf(project).filter(k => !q || setName(k).toLowerCase().includes(q) || (SETS as any)[k].about.toLowerCase().includes(q));
  const things = (toy: boolean) => (flat ? thingsFor(scene, toy).filter(k => !q || THINGS[k].name.toLowerCase().includes(q)) : []), play = things(true), hide = things(false);
  const placeCards = (list: SetKey[]) => <div className="cards">{list.map(k => <Card key={k} pic={placePic(k)} name={setName(k)} title={scene.set === k ? `Scene ${index + 1} is here` : `Move scene ${index + 1} to: ${setName(k)}`} on={scene.set === k} onClick={() => { if (k !== scene.set) setPlace(scene.id, k); }} />)}</div>;
  const thingCards = (list: ThingKey[]) => <div className="cards">{list.map(k => <Card key={k} pic={thingPic(k)} name={THINGS[k].name} title={`Add to scene ${index + 1}: ${THINGS[k].name}`} onClick={() => addThing(k)} />)}</div>;
  return <>
    <div className="strip" ref={strip} role="group" aria-label="Scenes of this animation">
      {project.scenes.map((s, i) => <button key={s.id} aria-pressed={s.id === scene.id} aria-label={`Scene ${i + 1}: ${setName(s.set)}`} title={`Scene ${i + 1}: ${setName(s.set)}, ${Number(s.duration.toFixed(1))} s`} onClick={() => showScene(s.id)}><img src={placePic(s.set)} alt="" /><b>{i + 1}</b></button>)}
      <button className="new" title={`Add a scene after scene ${index + 1}`} aria-label="Add a scene" onClick={addScene}><Icon n="plus" /></button>
    </div>
    <div className="pbar"><Search value={look} set={setLook} label="Search places and things" />
      {!q && <Chips<Shelf> label="What to show" value={shelf} set={setShelf} options={[['places', 'Places'], ...(flat ? [['play', 'To play with'], ['hide', 'To hide behind']] as [Shelf, string][] : [])]} />}</div>
    <div className="scroll">
      {q ? <>{places.length > 0 && <><h3 className="shelf">Places</h3>{placeCards(places)}</>}{play.length + hide.length > 0 && <><h3 className="shelf">Things</h3>{thingCards([...play, ...hide])}</>}{!places.length && !play.length && !hide.length && <p className="none">Nothing here is called “{look.trim()}”.</p>}</>
        : shelf === 'places' || !flat ? <><h3 className="shelf">Where scene {index + 1} takes place</h3>{placeCards(places)}</>
          : <><h3 className="shelf">{shelf === 'play' ? 'Things to play with' : 'Things to hide behind'}, for scene {index + 1}</h3>{thingCards(shelf === 'play' ? play : hide)}</>}
    </div>
  </>;
}
