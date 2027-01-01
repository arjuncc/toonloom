// The timeline: scenes, camera, one track for every friend in the story, subtitles, sound.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FRAMINGS } from '../../shared/catalog.mjs';
import { soundNow } from '../engine/audio';
import { totalDuration, type ActionKey, type AudioClip, type CharKey, type Project } from '../engine/types';
import { addActor, addCue, addScene, addShot, castOf, get, remove, sceneStart, set, setSceneDuration, showSubtitles, useStore, type Selection } from '../store';
import { clock, Icon, IconButton, SoundButton, Splitter, Tick } from './bits';
import { actionName, actionPic, clipMover, colourOf, cueMover, dropAction, facePic, isFlat, nameOf, placePic, setName, shotMover, soundMover, type Grip, type Mover } from './editing';
import { arrange, openTab, START, useLayout } from './layout';
import { redraw, seek } from './playback';

const ROW = 32, LABEL = 128, ROOM = 60; // height of a track, width of the names, and empty room after the end; styles.css gets the first two as --row and --label
const INK = 'rgba(255,255,255,.5)', COLOUR = { scene: '#7f8b99', shot: '#9181c4', cue: '#b9a56b', audio: '#4fa184' };
const LEAST = 2, MOST = 160, keep = (z: number) => Math.min(MOST, Math.max(LEAST, z));
let drags = 0, scrubbing = false;
/** Follows the pointer from press to release and reports the distance in seconds. */
function dragging(e: React.PointerEvent, zoom: number, move: (dt: number, key: string) => void) {
  if (e.button) return; e.stopPropagation(); const x0 = e.clientX, key = 'drag' + ++drags; let moved = false;
  const m = (v: PointerEvent) => { if (!moved && Math.abs(v.clientX - x0) < 4) return; moved = true; move((v.clientX - x0) / zoom, key); };
  const up = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
const pull = (make: (id: string) => Mover | null, id: string, zoom: number) => (e: React.PointerEvent, grip: Grip) => { const go = make(id); if (!go) return e.stopPropagation(); dragging(e, zoom, (dt, key) => go(grip, dt, key)); };

// ---------------------------------------------------------------- clips
interface BlockProps { sel: NonNullable<Selection>; x: number; w: number; color: string; children?: React.ReactNode; title: string; grab: (e: React.PointerEvent, m: Grip) => void; ends?: boolean; pic?: string; name?: string } // the little picture shows only when the whole name fits beside it
function Block({ sel, x, w, color, children, title, grab, ends = true, pic, name = '' }: BlockProps) {
  const on = useStore(s => s.sel?.id === sel.id);
  return <div className="block" role="button" tabIndex={0} aria-pressed={on} aria-label={title} title={title} style={{ left: x, width: Math.max(w - 2, 6), '--c': color } as any}
    onKeyDown={e => { if (e.key === 'Enter') set({ sel }); }} onPointerDown={e => { set({ sel, pick: null }); grab(e, 'move'); }}>
    {ends && <i className="grip l" onPointerDown={e => { set({ sel }); grab(e, 'l'); }} />}{pic && w > 52 + name.length * 6.4 && <img src={pic} alt="" draggable={false} />}<span>{children}</span>{ends && <i className="grip r" onPointerDown={e => { set({ sel }); grab(e, 'r'); }} />}</div>;
}
const span = (a: number, len: number) => `${clock(a)} to ${clock(a + len)}, ${Number(len.toFixed(2))} s`;
function Wave({ a, w }: { a: AudioClip; w: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(Boolean(soundNow(a.asset)));
  useEffect(() => { if (ok) return; const i = setInterval(() => { if (soundNow(a.asset)) { setOk(true); redraw(); } }, 300); return () => clearInterval(i); }, [a.asset, ok]);
  useEffect(() => { const c = ref.current, s = soundNow(a.asset); if (!c || !s) return; const W = (c.width = Math.min(4000, Math.max(8, Math.round(w)))), g = c.getContext('2d')!; g.fillStyle = INK; for (let x = 0; x < W; x++) { const h = Math.max(1, (s.peaks[Math.floor((a.offset + (x / W) * a.duration) * 40)] || 0) * 24); g.fillRect(x, 13 - h / 2, 1, h); } }, [a.asset, a.offset, a.duration, w, ok]);
  return <canvas ref={ref} height={26} className="wave" />;
}
/** Sounds that overlap lie on tracks of their own. */
const lanes = (list: AudioClip[]) => { const ends: number[] = [], out = new Map<string, number>(); for (const a of [...list].sort((p, q) => p.start - q.start)) { let i = ends.findIndex(e => e <= a.start + 0.01); if (i < 0) i = ends.length; ends[i] = a.start + a.duration; out.set(a.id, i); } return { of: out, n: Math.max(1, ends.length) }; };

/** One friend's track. Where they are not in the scene, a button puts them there. */
function Lane({ k, p, zoom }: { k: CharKey; p: Project; zoom: number }) {
  const dragged = useLayout(s => s.dragged) as ActionKey | null, [over, setOver] = useState(false), name = nameOf(k);
  return <div className="row" data-drop={dragged ? (over ? 'over' : 'yes') : undefined} onDragOver={e => { if (!dragged) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); }} onDragLeave={() => setOver(false)}
    onDrop={e => { setOver(false); if (!dragged) return; e.preventDefault(); const t = (e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom; if (t < totalDuration(p)) dropAction(dragged, k, t); arrange({ dragged: null }); }}>{p.scenes.map((s, i) => { const a = s.actors.find(q => q.char === k), t = sceneStart(p, s.id), x = t * zoom, w = s.duration * zoom;
    return a ? a.clips.map(c => <Block key={c.id} sel={{ kind: 'clip', id: c.id }} x={x + c.start * zoom} w={c.duration * zoom} color={colourOf(k)} pic={actionPic(c.action, k, isFlat(k))} name={actionName(c.action)} title={`${name}: ${actionName(c.action)}, ${span(t + c.start, c.duration)}`} grab={pull(clipMover, c.id, zoom)}>{actionName(c.action)}</Block>)
      : <button key={s.id} className="absent" title={`Add ${name} to scene ${i + 1}`} aria-label={`Add ${name} to scene ${i + 1}`} style={{ left: x, width: w - 2 }} onClick={() => { seek(sceneStart(get().project, s.id) + 0.01); addActor(k); }}><span><Icon n="plus" s={13} />{w > 110 && `Add ${name}`}</span></button>; })}</div>;
}

// ---------------------------------------------------------------- the ruler and the playhead
const STEPS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
function Ruler({ total, zoom }: { total: number; zoom: number }) {
  const step = STEPS.find(s => s * zoom >= 64) ?? 600, small = step * zoom >= 120 ? 10 : 5;
  const scrub = (e: React.PointerEvent) => { if (e.button) return; const el = e.currentTarget as HTMLElement; scrubbing = true; const at = (x: number) => seek((x - el.getBoundingClientRect().left) / zoom); at(e.clientX); const m = (v: PointerEvent) => at(v.clientX), up = () => { scrubbing = false; removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  return <div className="ruler" title="Click or drag to move the playhead" onPointerDown={scrub} style={{ '--tick': `${(step * zoom) / small}px` } as any}>{Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => <span key={i} style={{ left: i * step * zoom }}>{clock(i * step).replace(/\.0$/, '')}</span>)}</div>;
}
function Playhead({ zoom, box }: { zoom: number; box: React.RefObject<HTMLDivElement | null> }) {
  const t = useStore(s => s.time), playing = useStore(s => s.playing), z = useRef(zoom); z.current = zoom;
  useEffect(() => { const b = box.current; if (!b || scrubbing) return; const x = t * z.current, L = LABEL + 12; if (x > b.scrollLeft + b.clientWidth - L - (playing ? 60 : 0) || x < b.scrollLeft) b.scrollLeft = Math.max(0, x - 80); }, [t, playing, box]);
  return <div className="playhead" style={{ transform: `translateX(${t * zoom}px)` }}><b /></div>;
}

// ---------------------------------------------------------------- zooming
const box: { el: HTMLDivElement | null; hold: { t: number; x: number } | null } = { el: null, hold: null };
/** Zooms and keeps one moment where it is on the screen: the one under the pointer, or else the playhead. */
export function zoomTo(want: number, at?: number) {
  const b = box.el, was = useLayout.getState().zoom, zoom = keep(want); if (!b || zoom === was) return arrange({ zoom });
  const head = get().time * was - b.scrollLeft, x = at ?? (head >= 0 && head <= b.clientWidth - LABEL ? head : (b.clientWidth - LABEL) / 2);
  box.hold = { t: (b.scrollLeft + x) / was, x }; arrange({ zoom });
}
export const zoomBy = (f: number) => zoomTo(useLayout.getState().zoom * f);
const fitAll = () => { const b = box.el; if (!b) return; b.scrollLeft = 0; const zoom = keep((b.clientWidth - LABEL - 24) / totalDuration(get().project)); if (zoom !== useLayout.getState().zoom) { box.hold = { t: 0, x: 0 }; arrange({ zoom }); } };

export function Timeline() {
  const p = useStore(s => s.project), sel = useStore(s => s.sel), zoom = useLayout(s => s.zoom), ref = useRef<HTMLDivElement>(null);
  const total = totalDuration(p), width = Math.max(total * zoom, 200), L = lanes(p.audio), used = new Set(p.scenes.flatMap(s => s.actors.map(a => a.char))), cast = castOf(p).filter(k => used.has(k)), rest = castOf(p).filter(k => !used.has(k));
  const take = useCallback((el: HTMLDivElement | null) => { ref.current = box.el = el; }, []);
  useLayoutEffect(() => { const h = box.hold; box.hold = null; if (h && ref.current) ref.current.scrollLeft = Math.max(0, h.t * zoom - h.x); }, [zoom]);
  useEffect(() => { const el = ref.current!, f = (e: WheelEvent) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomTo(useLayout.getState().zoom * Math.exp(-e.deltaY * 0.0016), Math.max(0, e.clientX - el.getBoundingClientRect().left - LABEL)); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  const empty = !p.scenes.some(s => s.actors.length);
  return <section className="timeline" aria-label="Timeline" style={{ '--row': ROW + 'px', '--label': LABEL + 'px' } as any}>
    <Splitter side="top" label="Height of the timeline" min={136} max={() => innerHeight - 300} set={lineH => arrange({ lineH })} reset={() => arrange({ lineH: START.lineH })} />
    <div className="tools">
      <span className="lead">Add</span>
      <button title="Add a scene after this one" onClick={addScene}><Icon n="scene" />Scene</button><button title="Choose a character to add" onClick={() => openTab('characters')}><Icon n="friend" />Character</button><button title="Start a new camera shot at the playhead" onClick={addShot}><Icon n="camera" />Camera shot</button><button title="Add words at the playhead" onClick={addCue}><Icon n="subtitle" />Subtitle</button><SoundButton>Song or voice</SoundButton>
      <i className="rule" /><IconButton n="trash" label="Delete what is selected" keys="Delete" disabled={!sel} onClick={() => remove()} />
      <span className="space" />
      <span title="The words stay in the project, and mouths still follow them"><Tick on={!p.hideSubtitles} set={showSubtitles}>Show subtitles</Tick></span>
      <i className="rule" />
      <div className="zoom"><IconButton n="minus" label="Zoom out" keys="−" disabled={zoom <= LEAST} onClick={() => zoomBy(1 / 1.4)} /><input type="range" aria-label="Zoom of the timeline" min={0} max={1} step={0.001} value={Math.log(zoom / LEAST) / Math.log(MOST / LEAST)} onChange={e => zoomTo(LEAST * (MOST / LEAST) ** Number(e.target.value))} /><IconButton n="plus" label="Zoom in" keys="+" disabled={zoom >= MOST} onClick={() => zoomBy(1.4)} /><IconButton n="fit" label="Show the whole animation" onClick={fitAll} /></div>
    </div>
    <div className="tracks" ref={take}>
      <div className="labels"><div className="corner" /><div><Icon n="scene" />Scenes</div><div><Icon n="camera" />Camera</div>{cast.map(k => <div key={k} style={{ '--c': colourOf(k) } as any} className="name"><img src={facePic(k)} alt="" />{nameOf(k)}</div>)}<div><Icon n="subtitle" />Subtitles</div>{Array.from({ length: L.n }, (_, i) => <div key={i}><Icon n="sound" />{L.n > 1 ? `Audio ${i + 1}` : 'Audio'}</div>)}{rest.length > 0 && <div className="last"><Icon n="plus" />More friends</div>}</div>
      <div className="lanes" style={{ width: width + ROOM }}>
        <Ruler total={total} zoom={zoom} />
        <div className="row">{p.scenes.map((s, i) => <Block key={s.id} sel={{ kind: 'scene', id: s.id }} x={sceneStart(p, s.id) * zoom} w={s.duration * zoom} color={COLOUR.scene} pic={placePic(s.set)} name={'1. ' + setName(s.set)} title={`Scene ${i + 1}: ${setName(s.set)}, ${span(sceneStart(p, s.id), s.duration)}`} ends={false} grab={e => { e.stopPropagation(); const t = get().time, a = sceneStart(p, s.id); if (t < a || t >= a + s.duration) seek(a + 0.01); }}>{i + 1}. {setName(s.set)}<i className="grip r" title="Drag to change the length of the scene" onPointerDown={e => { set({ sel: { kind: 'scene', id: s.id } }); const d = s.duration; dragging(e, zoom, dt => setSceneDuration(s.id, d + dt)); }} /></Block>)}</div>
        <div className="row">{p.scenes.flatMap(s => { const a = sceneStart(p, s.id), list = [...s.shots].sort((x, y) => x.start - y.start); return list.map((q, i) => { const len = (list[i + 1]?.start ?? s.duration) - q.start, what = q.custom ? 'By hand' : (FRAMINGS as any)[q.framing]; return <Block key={q.id} sel={{ kind: 'shot', id: q.id }} x={(a + q.start) * zoom} w={len * zoom} color={COLOUR.shot} title={`Camera shot: ${what}, ${span(a + q.start, len)}`} ends={false} grab={pull(shotMover, q.id, zoom)}>{what}</Block>; }); })}</div>
        {cast.map(k => <Lane key={k} k={k} p={p} zoom={zoom} />)}
        <div className="row" data-off={p.hideSubtitles}>{p.cues.map(c => <Block key={c.id} sel={{ kind: 'cue', id: c.id }} x={c.start * zoom} w={(c.end - c.start) * zoom} color={COLOUR.cue} title={`${c.text || 'Empty subtitle'}, ${span(c.start, c.end - c.start)}`} grab={pull(cueMover, c.id, zoom)}>{c.text || 'Type words'}</Block>)}</div>
        {Array.from({ length: L.n }, (_, i) => <div key={i} className="row">{p.audio.filter(a => L.of.get(a.id) === i).map(a => <Block key={a.id} sel={{ kind: 'audio', id: a.id }} x={a.start * zoom} w={a.duration * zoom} color={COLOUR.audio} title={`${a.name}, ${span(a.start, a.duration)}`} grab={pull(soundMover, a.id, zoom)}><Wave a={a} w={a.duration * zoom} />{a.name}</Block>)}</div>)}
        {rest.length > 0 && <div className="row last"><span className="more">{empty && <em>Add the first friend:</em>}{rest.map(k => <button key={k} title={`Add ${nameOf(k)} to the scene at the playhead`} onClick={() => addActor(k)}><img src={facePic(k)} alt="" />{nameOf(k)}</button>)}</span></div>}
        <div className="cuts" aria-hidden="true">{p.scenes.slice(1).map(s => <i key={s.id} style={{ left: sceneStart(p, s.id) * zoom - 1 }} />)}<i className="over" style={{ left: total * zoom }} /></div>
        <Playhead zoom={zoom} box={ref} />
      </div>
    </div>
  </section>;
}
