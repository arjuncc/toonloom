// Nothing is selected: the animation as a whole, and where to begin.
import { shapeOf, totalDuration } from '../../engine/types';
import { showSubtitles, useStore } from '../../store';
import { clock, Icon, Section, SHAPE_NAMES, Tick } from '../bits';
import { facePic, nameOf, setName, showScene, useNow } from '../editing';
import { openTab } from '../layout';
import { BoardButton, draft } from '../Prompt';

export function ProjectDetails({ write }: { write: () => void }) {
  const { scene, index } = useNow(), p = useStore(s => s.project), used = [...new Set(p.scenes.flatMap(s => s.actors.map(a => a.char)))].filter(nameOf), shape = SHAPE_NAMES[shapeOf(p)];
  return <>
    <Section title="This animation">
      <dl className="facts"><div><dt>Made for</dt><dd>{shape.name}, {shape.ratio}</dd></div><div><dt>Length</dt><dd>{clock(totalDuration(p))}</dd></div><div><dt>Scenes</dt><dd>{p.scenes.length}</dd></div><div><dt>Sounds</dt><dd>{p.audio.length || 'None'}</dd></div><div><dt>Friends</dt><dd className="heads">{used.length ? used.map(k => <img key={k} src={facePic(k)} alt={nameOf(k)} title={nameOf(k)} />) : 'Nobody yet'}</dd></div></dl>
      <Tick on={!p.hideSubtitles} set={showSubtitles}>Show subtitles on the picture</Tick>
    </Section>
    <Section title="At the playhead">
      <button className="wide" onClick={() => showScene(scene.id)}><Icon n="scene" />Scene {index + 1}: {setName(scene.set)}</button>
      <button className="wide" onClick={() => openTab(scene.actors.length ? 'actions' : 'characters')}><Icon n="plus" />{scene.actors.length ? 'Add an action' : 'Add a character'}</button>
    </Section>
    <Section title="Storyboard">
      {p.storyboard && <button className="wide" title={`Read ${p.storyboard.name}`} style={{ display: 'flex' }} onClick={() => { draft('2d', p.storyboard!.text, p.storyboard!.name); write(); }}><Icon n="file" /><span className="cut">{p.storyboard.name}</span></button>}
      <BoardButton className="wide" done={write}>{p.storyboard ? 'Upload another' : 'Upload a storyboard'}</BoardButton>
    </Section>
    <p className="hint">Select a character in the picture, or a clip on the timeline, to change it here.</p>
  </>;
}
