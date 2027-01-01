// Two screens: the AI studio, which comes first, and the editor behind it. This file puts the
// editor together, and listens to its keyboard. What stands where is decided
// by the attributes on .app, see "frame" in styles.css; the picture itself is never taken
// out of the page, because playback.ts draws on it.
import { useEffect } from 'react';
import { flushSave, get, kindOf, loadProject, redo, remove, say, set, start, undo, useStore } from '../store';
import { shapeOf, totalDuration } from '../engine/types';
import { Inspector } from './Inspector';
import { Keys, Open, Export } from './Dialogs';
import { openTab, useArrangement, useLayout } from './layout';
import { Library } from './Library';
import { pause, seek, stopFraming, toggle } from './playback';
import { Preview } from './Preview';
import { NewCharacter } from './Newcomers';
import { Prompt } from './Prompt';
import { go, here, useRoute } from './route';
import { Studio, useAgent } from './Studio';
import { Timeline, zoomBy } from './Timeline';
import { setMode, Toolbar } from './Toolbar';

export function App() {
  const [screen, what, which] = useRoute(), studio = screen !== 'editor', open = !studio && ['open', 'export', 'write', 'keys', 'character'].includes(what) ? what : null, note = useStore(s => s.note), kind = useStore(s => kindOf(s.project)), shape = useStore(s => shapeOf(s.project));
  const { lib, ins, full } = useArrangement(), { libW, insW, lineH, mode } = useLayout(), close = () => go('editor'), write = () => go('editor', 'write');
  const agent = useAgent(studio), edit = async (id?: string) => { if (id) try { await flushSave(); await loadProject(id); } catch (e) { say((e as Error).message, true); return; } go('editor'); };
  useEffect(() => { if (studio || open) { pause(); if (get().framing) stopFraming(); } }, [studio, open]); // nothing plays behind another screen
  useEffect(() => { start(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), [at, sub] = here(), away = at !== 'editor' || Boolean(sub);
      if (mod && k === 's') { e.preventDefault(); void flushSave().then(() => { if (get().saved === 'saved') say('Saved'); }); return; } // also while typing: the browser would save the page
      const el = e.target as HTMLElement; if (away || el.closest('input:not([type=range]):not([type=checkbox]),textarea,select')) return;
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (mod && k === 'y') { e.preventDefault(); redo(); } else if (mod || e.altKey) return;
      else if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (useLayout.getState().mode === 'edit') remove(); }
      else if (e.key.startsWith('Arrow') && el.closest('input[type=range]')) return; // the arrows move the slider
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(get().time - 1 / get().project.fps); } else if (e.key === 'ArrowRight') { e.preventDefault(); seek(get().time + 1 / get().project.fps); }
      else if (e.key === 'Home') { e.preventDefault(); seek(0); } else if (e.key === 'End') { e.preventDefault(); seek(totalDuration(get().project)); }
      else if (e.key === '+' || e.key === '=') zoomBy(1.25); else if (e.key === '-') zoomBy(1 / 1.25);
      else if (k === 'p') setMode(useLayout.getState().mode === 'preview' ? 'edit' : 'preview');
      else if (e.key === '?') go('editor', 'keys');
      else if (e.key === '/') { e.preventDefault(); openTab(useLayout.getState().tab); setTimeout(() => document.querySelector<HTMLInputElement>('.library input[type=search]')?.focus()); }
      else if (e.key === 'Escape') { if (get().framing || get().pick) { if (get().framing) stopFraming(); set({ pick: null }); } else if (useLayout.getState().mode === 'preview') setMode('edit'); else set({ sel: null }); }
    };
    const leave = (e: BeforeUnloadEvent) => { if (get().saved !== 'saved') e.preventDefault(); };
    addEventListener('keydown', key); addEventListener('beforeunload', leave); return () => { removeEventListener('keydown', key); removeEventListener('beforeunload', leave); };
  }, []);
  return <><div className="app" inert={studio || undefined} data-behind={studio || undefined} data-screen={open || undefined} data-kind={kind} data-shape={shape} data-mode={mode} data-lib={lib ? 'open' : 'shut'} data-ins={ins ? 'open' : 'shut'} data-full={full || undefined} style={{ '--lib-w': libW + 'px', '--ins-w': insW + 'px', ...(lineH ? { '--line-h': lineH + 'px' } : {}) } as any}>
    <Toolbar agent={agent} />
    <Library write={write} /><Preview /><Inspector write={write} /><Timeline />
    {open === 'write' && <Prompt key={kind} kind={kind} close={close} />}{open === 'open' && <Open close={close} />}{open === 'export' && <Export close={close} post={file => go('instagram', 'post', file)} />}{open === 'keys' && <Keys close={close} />}{open === 'character' && <NewCharacter key={which} id={which} close={close} />}
  </div>
    {studio && <Studio editor={id => void edit(id)} />}
    {note && <div className="note" data-bad={note.bad} role="status">{note.text}</div>}
  </>;
}
