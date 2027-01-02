// The screens of the toolbar: open another animation, export a video, the shortcuts.
import { useEffect, useRef, useState } from 'react';
import { exportVideo, pixels, type Exported } from '../engine/exporter';
import { KINDS, SCREENS } from '../../shared/catalog.mjs';
import { SHAPES, shapeOf, totalDuration, type Kind, type Shape } from '../engine/types';
import { flushSave, get, loadProject, say, showSubtitles, useStore } from '../store';
import { Paged } from './Pager';
import { Icon, Screen, Search, SHAPE_NAMES, ShapeIcon } from './bits';
import { holdPreview, stage } from './playback';

export function Open({ close }: { close: () => void }) {
  const [list, setList] = useState<{ id: string; name: string; modified: number; kind?: Kind }[] | null>(null), [look, setLook] = useState(''), now = useStore(s => s.project.id), q = look.trim().toLowerCase();
  useEffect(() => { flushSave().then(() => fetch('/api/projects')).then(r => r.json()).then((l: NonNullable<typeof list>) => setList(l.filter(p => !p.kind || SCREENS.includes(p.kind)))).catch(() => { say('The project list could not be read', true); close(); }); }, []);
  const found = list?.filter(p => !q || (p.name || 'Untitled').toLowerCase().includes(q));
  return <Screen title="Open an animation" close={close}>
    {list && list.length > 6 && <Search value={look} set={setLook} label="Search your animations" />}
    <Paged id={'projects-' + q} name="Your animations" list={found ?? []} size={12}>{part => <ul className="projects">{part.map(p => <li key={p.id}><button aria-current={p.id === now || undefined} onClick={async () => { try { await loadProject(p.id); close(); } catch (e) { say((e as Error).message, true); } }}><b>{p.kind && SCREENS.length > 1 && <i className="tag">{KINDS[p.kind].name}</i>}{p.name || 'Untitled'}{p.id === now && <i className="tag">Open now</i>}</b><small>{new Date(p.modified).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small></button></li>)}{list?.length === 0 && <li>Nothing saved yet.</li>}{list && list.length > 0 && !found!.length && <li>No animation is called “{look.trim()}”.</li>}{!list && <li>Loading…</li>}</ul>}</Paged>
  </Screen>;
}

export function Export({ close, post }: { close: () => void; post: (file: string) => void }) {
  const subs = useStore(s => !s.project.hideSubtitles), [size, setSize] = useState(720), [shape, setShape] = useState<Shape>(shapeOf(get().project)), [prog, setProg] = useState<{ n: number; of: number; at: number } | null>(null), [done, setDone] = useState<Exported | null>(null), [error, setError] = useState(''), stop = useRef<AbortController | null>(null), seconds = totalDuration(get().project), dims = (h: number) => { const q = pixels(SHAPES[shape], h); return `${q.width} × ${q.height}`; };
  const go = async () => {
    setError(''); setDone(null); const c = (stop.current = new AbortController()), at = performance.now(); holdPreview(true); setProg({ n: 0, of: 1, at });
    try { setDone(await exportVideo(stage!, { ...get().project, ...SHAPES[shape] }, size, (n, of) => { if (n % 4 === 0 || n === of) setProg({ n, of, at }); }, c.signal)); } catch (e) { if ((e as Error).name !== 'AbortError') setError((e as Error).message); }
    holdPreview(false); setProg(null);
  };
  const left = prog && prog.n > 12 ? Math.ceil(((performance.now() - prog.at) / prog.n) * (prog.of - prog.n) / 1000) : null;
  return <Screen title="Export video" close={close} locked={prog ? 'The video is being saved. Wait until it is done, or press Cancel first.' : false} className="export">
    {done ? <><video src={done.url} controls autoPlay data-shape={shape} /><p>Your video is ready ({(done.size / 1e6).toFixed(1)} MB). It is saved in <code>{done.path}</code></p><div className="dfoot"><button onClick={() => setDone(null)}>Export another size</button><button onClick={() => post(done.url.split('/').pop()!)}>Post on Instagram…</button><a className="button primary" href={done.url + '?download'} download><Icon n="save" /> Download</a></div></>
      : prog ? <><progress value={prog.n} max={prog.of} /><p>{prog.n >= prog.of ? 'Finishing the file…' : `Drawing frame ${prog.n} of ${prog.of}${left != null ? `, about ${left < 60 ? left + ' seconds' : Math.ceil(left / 60) + ' minutes'} left` : ''}`}</p><p className="none">Keep this screen open.</p><div className="dfoot"><button onClick={() => stop.current?.abort()}>Cancel</button></div></>
        : <><p>{seconds.toFixed(1)} seconds, MP4 with sound{subs ? ' and subtitles' : ', without subtitles'}.</p>
          <h3>Made for</h3><div className="sizes two">{(Object.keys(SHAPES) as Shape[]).map(k => <button key={k} aria-pressed={shape === k} onClick={() => setShape(k)}><ShapeIcon shape={k} /><b>{SHAPE_NAMES[k].name}</b><small>{k === 'wide' ? 'Wide, 16:9' : 'Tall, 9:16'}</small></button>)}</div>
          {shape === 'tall' && seconds > 180 && <p className="missed">YouTube Shorts can be 3 minutes at most. This one is {Math.floor(seconds / 60)} min {Math.round(seconds % 60)} s.</p>}
          <h3>Quality</h3><div className="sizes">{[[480, 'Small', 'Fastest'], [720, 'HD', 'Good for sharing'], [1080, 'Full HD', 'Best picture']].map(([h, n, d]) => <button key={h} aria-pressed={size === h} onClick={() => setSize(h as number)}><b>{n}</b><small>{d}</small><small>{dims(h as number)}</small></button>)}</div><label className="check"><input type="checkbox" checked={subs} onChange={e => showSubtitles(e.target.checked)} />Show subtitles</label>{error && <p className="error" role="alert">{error}</p>}<div className="dfoot"><button onClick={close}>Cancel</button><button className="primary" onClick={go}><Icon n="save" /> Export video</button></div></>}
  </Screen>;
}

const KEYS: [string, [string, string][]][] = [
  ['Player', [['Space', 'Play or pause'], ['← →', 'One frame back or on'], ['Home End', 'To the start or the end'], ['P', 'Preview: only the picture']]],
  ['Editing', [['Ctrl Z', 'Undo'], ['Ctrl Y', 'Redo'], ['Delete', 'Delete what is selected'], ['Esc', 'Cancel, or select nothing'], ['Ctrl S', 'Save now']]],
  ['View', [['+ −', 'Zoom the timeline'], ['Ctrl wheel', 'Zoom the timeline or the picture'], ['/', 'Search the library'], ['?', 'This list']]],
];
export const Keys = ({ close }: { close: () => void }) => <Screen title="Keyboard shortcuts" close={close} className="keylist">{KEYS.map(([t, l]) => <section key={t}><h3>{t}</h3><dl>{l.map(([k, v]) => <div key={k}><dt>{v}</dt><dd>{(k.includes(' ') ? k.split(' ') : [k]).map(x => <kbd key={x}>{x}</kbd>)}</dd></div>)}</dl></section>)}</Screen>;
