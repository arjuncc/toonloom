import { useEffect, useRef, useState } from 'react';
import { exportVideo, type Exported } from '../engine/exporter';
import { KINDS, SCREENS } from '../../shared/catalog.mjs';
import { totalDuration, type Kind } from '../engine/types';
import { edit, flushSave, get, kindOf, loadProject, newProject, redo, remove, say, set, start, switchKind, undo, useStore } from '../store';
import { Dialog, Icon } from './bits';
import { Inspector } from './Inspector';
import { Library } from './Library';
import { holdPreview, pause, seek, stage, stopFraming, toggle } from './playback';
import { Preview } from './Preview';
import { Prompt } from './Prompt';
import { Timeline } from './Timeline';

const SAVED = { saved: 'Saved', saving: 'Saving…', unsaved: 'Saving…', failed: 'Not saved. Is the app still running?' };
export function App() {
  const [dialog, setDialog] = useState<'open' | 'export' | 'prompt' | null>(null), name = useStore(s => s.project.name), saved = useStore(s => s.saved), note = useStore(s => s.note), canUndo = useStore(s => s.past.length > 0), canRedo = useStore(s => s.future.length > 0), kind = useStore(s => kindOf(s.project));
  useEffect(() => { start(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if (document.querySelector('dialog[open]') || el.closest('input:not([type=range]):not([type=checkbox]),textarea,select')) return;
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (mod && k === 'y') { e.preventDefault(); redo(); } else if (mod) return;
      else if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(get().time - 1 / get().project.fps); } else if (e.key === 'ArrowRight') { e.preventDefault(); seek(get().time + 1 / get().project.fps); }
      else if (e.key === 'Escape') { if (get().framing) stopFraming(); set({ pick: null }); }
    };
    const leave = (e: BeforeUnloadEvent) => { if (get().saved !== 'saved') e.preventDefault(); };
    addEventListener('keydown', key); addEventListener('beforeunload', leave); return () => { removeEventListener('keydown', key); removeEventListener('beforeunload', leave); };
  }, []);
  return <div className="app" data-kind={kind}>
    <header>
      <svg className="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 4l7 6h8l7-6v15a11 10 0 0 1-22 0z" fill="#f08a24" /><path d="M16 11l2 9 5 3a11 10 0 0 1-14 0l5-3z" fill="#fff" /><circle cx="11" cy="17" r="2.6" fill="#1f6f78" /><circle cx="21" cy="17" r="2.6" fill="#1f6f78" /></svg>
      <span className="brand">Toonloom</span><i className="rule" />
      {SCREENS.length > 1 && <div className="switch" role="group" aria-label="Switch between the 2D and 3D screens">{(SCREENS as Kind[]).map(k => <button key={k} aria-pressed={kind === k} title={`${KINDS[k].name} screen: ${KINDS[k].about}`} onClick={() => { pause(); if (get().framing) stopFraming(); switchKind(k); }}>{KINDS[k].name}</button>)}</div>}
      <input className="title" title="Click to rename" aria-label="Name of this animation" value={name} onChange={e => edit(p => { p.name = e.target.value; }, 'name')} />
      <span className="saved" data-state={saved} role="status">{SAVED[saved]}</span>
      <span className="space" />
      <button className="icon" disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)" aria-label="Undo"><Icon n="undo" s={18} /></button><button className="icon" disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Y)" aria-label="Redo"><Icon n="redo" s={18} /></button>
      <i className="rule" />
      <button className="quiet" onClick={() => { pause(); newProject(); }}><Icon n="file" /> New</button><button className="quiet" onClick={() => { pause(); setDialog('open'); }}><Icon n="folder" /> Open</button><button className="primary" onClick={() => { pause(); setDialog('export'); }}><Icon n="save" /> Save video</button>
    </header>
    <Library write={() => { pause(); if (get().framing) stopFraming(); setDialog('prompt'); }} /><Preview /><Inspector /><Timeline />
    {note && <div className="note" data-bad={note.bad} role="status">{note.text}</div>}
    {dialog === 'prompt' && <Prompt key={kind} kind={kind} close={() => setDialog(null)} />}{dialog === 'open' && <Open close={() => setDialog(null)} />}{dialog === 'export' && <Export close={() => setDialog(null)} />}
  </div>;
}
function Open({ close }: { close: () => void }) {
  const [list, setList] = useState<{ id: string; name: string; modified: number; kind?: Kind }[] | null>(null);
  useEffect(() => { flushSave().then(() => fetch('/api/projects')).then(r => r.json()).then((l: NonNullable<typeof list>) => setList(l.filter(p => !p.kind || SCREENS.includes(p.kind)))).catch(() => { say('The project list could not be read', true); close(); }); }, []);
  return <Dialog title="Your animations" close={close}><ul className="projects">{list?.map(p => <li key={p.id}><button onClick={async () => { try { await loadProject(p.id); close(); } catch (e) { say((e as Error).message, true); } }}><b>{p.kind && SCREENS.length > 1 && <i className="tag">{KINDS[p.kind].name}</i>}{p.name || 'Untitled'}</b><small>{new Date(p.modified).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small></button></li>)}{list?.length === 0 && <li>Nothing saved yet.</li>}{!list && <li>Loading…</li>}</ul></Dialog>;
}
function Export({ close }: { close: () => void }) {
  const [size, setSize] = useState(720), [prog, setProg] = useState<{ n: number; of: number; at: number } | null>(null), [done, setDone] = useState<Exported | null>(null), [error, setError] = useState(''), stop = useRef<AbortController | null>(null), seconds = totalDuration(get().project);
  const go = async () => {
    setError(''); setDone(null); const c = (stop.current = new AbortController()), at = performance.now(); holdPreview(true); setProg({ n: 0, of: 1, at });
    try { setDone(await exportVideo(stage!, get().project, size, (n, of) => { if (n % 4 === 0 || n === of) setProg({ n, of, at }); }, c.signal)); } catch (e) { if ((e as Error).name !== 'AbortError') setError((e as Error).message); }
    holdPreview(false); setProg(null);
  };
  const left = prog && prog.n > 12 ? Math.ceil(((performance.now() - prog.at) / prog.n) * (prog.of - prog.n) / 1000) : null;
  return <Dialog title="Save as a video" close={close} locked={Boolean(prog)}>
    {done ? <><video src={done.url} controls autoPlay /><p>Your video is ready ({(done.size / 1e6).toFixed(1)} MB). It is saved in <code>{done.path}</code></p><div className="dfoot"><button onClick={() => setDone(null)}>Save another size</button><a className="button primary" href={done.url + '?download'} download><Icon n="save" /> Download</a></div></>
      : prog ? <><progress value={prog.n} max={prog.of} /><p>{prog.n >= prog.of ? 'Finishing the file…' : `Drawing frame ${prog.n} of ${prog.of}${left != null ? `, about ${left < 60 ? left + ' seconds' : Math.ceil(left / 60) + ' minutes'} left` : ''}`}</p><p>Keep this window open.</p><div className="dfoot"><button onClick={() => stop.current?.abort()}>Cancel</button></div></>
        : <><p>{seconds.toFixed(1)} seconds, MP4 with sound and subtitles.</p><div className="sizes">{[[480, 'Small', 'fastest'], [720, 'HD', 'good for sharing'], [1080, 'Full HD', 'best picture']].map(([h, n, d]) => <button key={h} aria-pressed={size === h} onClick={() => setSize(h as number)}><b>{n}</b><small>{h}p, {d}</small></button>)}</div>{error && <p className="error">{error}</p>}<div className="dfoot"><button className="primary" onClick={go}><Icon n="save" /> Save video</button></div></>}
  </Dialog>;
}
