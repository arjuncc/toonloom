// The bar at the top: which cartoon, is it saved, and what to do with the whole of it.
import { KINDS, SCREENS } from '../../shared/catalog.mjs';
import { SHAPES, shapeOf, type Kind, type Shape } from '../engine/types';
import { edit, flushSave, get, kindOf, newProject, redo, setShape, switchKind, undo, useStore } from '../store';
import { Logo } from './Brand';
import { Icon, IconButton, SHAPE_NAMES, ShapeIcon } from './bits';
import { arrange, useLayout } from './layout';
import { pause, stopFraming } from './playback';
import { go, here, useRoute } from './route';

const calm = () => { pause(); if (get().framing) stopFraming(); };
/** Switches between working on the cartoon and only watching it. */
export const setMode = (mode: 'edit' | 'preview') => { if (here().length > 1) go('editor'); if (get().framing) stopFraming(); arrange({ mode, view: 1 }); };

export function Toolbar({ agent }: { agent: string | null }) {
  const name = useStore(s => s.project.name), canUndo = useStore(s => s.past.length > 0), canRedo = useStore(s => s.future.length > 0), kind = useStore(s => kindOf(s.project)), shape = useStore(s => shapeOf(s.project)), mode = useLayout(s => s.mode), on = useRoute()[1], show = (w: string) => go('editor', w), current = (w: string) => on === w ? 'page' as const : undefined;
  return <header className="toolbar">
    <Logo dark /><i className="rule" />
    <button className="tostudio" title={agent === 'working' ? 'The AI studio. The agent is working in the background' : 'The AI studio: say an idea and get an episode'} aria-label="AI studio" onClick={() => go()}><Icon n="spark" /><span>AI studio</span>{(agent === 'working' || agent === 'story' || agent === 'question') && <i className="lamp" data-state={agent} title={agent === 'working' ? 'Working' : 'It waits for your answer'} />}</button>
    {SCREENS.length > 1 && <div className="switch" role="group" aria-label="Switch between the 2D and 3D screens">{(SCREENS as Kind[]).map(k => <button key={k} aria-pressed={kind === k} title={`${KINDS[k].name} screen: ${KINDS[k].about}`} onClick={() => { calm(); switchKind(k); }}>{KINDS[k].name}</button>)}</div>}
    <input className="title" title="Click to rename" aria-label="Name of this animation" placeholder="Untitled" value={name} onChange={e => edit(p => { p.name = e.target.value; }, 'name')} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur(); }} />
    <Saved />
    <span className="space" />
    <IconButton n="undo" label="Undo" keys="Ctrl+Z" disabled={!canUndo} onClick={undo} /><IconButton n="redo" label="Redo" keys="Ctrl+Y" disabled={!canRedo} onClick={redo} />
    <i className="rule" />
    <div className="switch shapes" role="group" aria-label="Shape of the picture">{(Object.keys(SHAPES) as Shape[]).map(k => <button key={k} aria-pressed={shape === k} aria-label={SHAPE_NAMES[k].name} title={SHAPE_NAMES[k].about} onClick={() => { if (shape === k) return; calm(); setShape(k); arrange({ view: 1 }); }}><ShapeIcon shape={k} /><span>{SHAPE_NAMES[k].name}</span></button>)}</div>
    <div className="switch modes" role="group" aria-label="Edit or watch"><button aria-pressed={mode === 'edit'} title="Work on the animation" onClick={() => setMode('edit')}>Edit</button><button aria-pressed={mode === 'preview'} title="Only the picture, as large as possible (P)" onClick={() => setMode('preview')}>Preview</button></div>
    <i className="rule" />
    <IconButton n="keyboard" label="Keyboard shortcuts" keys="?" className="keys" onClick={() => show('keys')} />
    <button className="quiet" title="Start a new animation" aria-label="New" onClick={() => { pause(); void newProject(); go('editor'); }}><Icon n="file" /><span>New</span></button><button className="quiet" title="Open another animation" aria-label="Open" aria-current={current('open')} onClick={() => { pause(); show('open'); }}><Icon n="folder" /><span>Open</span></button><button className="quiet" title="Watch the finished episodes" aria-label="Episodes" onClick={() => go('episodes')}><Icon n="video" /><span>Episodes</span></button><button className="quiet" title="Plan, assess, post, and see how the show is doing on Instagram" aria-label="Instagram" onClick={() => go('instagram')}><Icon n="chart" /><span>Instagram</span></button>
    <button className="primary" title="Save the animation as an MP4 video" aria-label="Export video" aria-current={current('export')} onClick={() => { calm(); show('export'); }}><Icon n="save" /><b>Export video</b></button>
  </header>;
}
function Saved() {
  const saved = useStore(s => s.saved);
  if (saved === 'failed') return <button className="saved" data-state="failed" role="status" title="Is the app still running? Click to try again." onClick={() => void flushSave()}>Not saved. Try again</button>;
  return <span className="saved" data-state={saved} role="status" title={saved === 'saved' ? 'Every change is saved by itself' : undefined}>{saved === 'saved' ? 'Saved' : 'Saving…'}</span>;
}
