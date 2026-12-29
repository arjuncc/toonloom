import { useEffect, useRef, useState } from 'react';
import { ACTIONS, CHARACTERS, FRAMINGS, SETS } from '../../shared/catalog.mjs';
import { soundNow, uploadSound } from '../engine/audio';
import { totalDuration, uid, type AudioClip, type CharKey, type Project } from '../engine/types';
import { castOf, singerOf, addActor, addCue, addScene, addShot, edit, findClip, findShot, get, r2, say, sceneStart, set, setSceneDuration, showSubtitles, useStore, type Selection } from '../store';
import { Icon, clock } from './bits';
import { redraw, seek } from './playback';

const ROW = 32, INK = 'rgba(255,255,255,.5)'; // ROW: height of a track, the same as --row in styles.css
let drags = 0, scrubbing = false;
/** Follows the pointer from press to release and reports the distance in seconds. */
function dragging(e: React.PointerEvent, zoom: number, move: (dt: number, key: string) => void) {
  if (e.button) return; e.stopPropagation(); const x0 = e.clientX, key = 'drag' + ++drags; let moved = false;
  const m = (v: PointerEvent) => { if (!moved && Math.abs(v.clientX - x0) < 4) return; moved = true; move((v.clientX - x0) / zoom, key); };
  const up = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
const lim = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
const near = <T extends { id: string; start: number }>(list: T[], id: string) => { const s = [...list].sort((a, b) => a.start - b.start), i = s.findIndex(x => x.id === id); return { prev: s[i - 1], next: s[i + 1] }; };

function moveClip(e: React.PointerEvent, zoom: number, id: string, mode: 'move' | 'l' | 'r') {
  const f = findClip(get().project, id)!, c0 = f.clip, { prev, next } = near(f.actor.clips, id), lo = prev ? prev.start + prev.duration : 0, hi = next ? next.start : f.scene.duration;
  dragging(e, zoom, (dt, key) => edit(p => { const c = findClip(p, id)!.clip;
    if (mode === 'move') c.start = r2(lim(c0.start + dt, lo, hi - c0.duration)); else if (mode === 'r') c.duration = r2(lim(c0.duration + dt, 0.3, hi - c0.start)); else { c.start = r2(lim(c0.start + dt, lo, c0.start + c0.duration - 0.3)); c.duration = r2(c0.start + c0.duration - c.start); } }, key));
}
function moveCue(e: React.PointerEvent, zoom: number, id: string, mode: 'move' | 'l' | 'r') {
  const p0 = get().project, c0 = p0.cues.find(c => c.id === id)!, { prev, next } = near(p0.cues, id), lo = prev?.end ?? 0, hi = next?.start ?? totalDuration(p0), len = c0.end - c0.start;
  dragging(e, zoom, (dt, key) => edit(p => { const c = p.cues.find(q => q.id === id)!; if (mode === 'move') { c.start = r2(lim(c0.start + dt, lo, hi - len)); c.end = c.start + len; } else if (mode === 'r') c.end = r2(lim(c0.end + dt, c0.start + 0.3, hi)); else c.start = r2(lim(c0.start + dt, lo, c0.end - 0.3)); }, key));
}
function moveAudio(e: React.PointerEvent, zoom: number, id: string, mode: 'move' | 'l' | 'r') {
  const a0 = get().project.audio.find(a => a.id === id)!;
  dragging(e, zoom, (dt, key) => edit(p => { const a = p.audio.find(q => q.id === id)!;
    if (mode === 'move') a.start = r2(Math.max(0, a0.start + dt)); else if (mode === 'r') a.duration = lim(a0.duration + dt, 0.2, a0.length - a0.offset);
    else { const d = lim(dt, Math.max(-a0.offset, -a0.start), a0.duration - 0.2); a.start = a0.start + d; a.offset = a0.offset + d; a.duration = a0.duration - d; } }, key));
}
function moveShot(e: React.PointerEvent, zoom: number, id: string) {
  const f = findShot(get().project, id)!, { prev, next } = near(f.scene.shots, id); if (!prev) return e.stopPropagation();
  dragging(e, zoom, (dt, key) => edit(p => { findShot(p, id)!.shot.start = r2(lim(f.shot.start + dt, prev.start + 0.3, (next?.start ?? f.scene.duration) - 0.3)); }, key));
}
function Block({ sel, x, w, color, children, title, grab, ends = true }: { sel: NonNullable<Selection>; x: number; w: number; color: string; children?: React.ReactNode; title: string; grab: (e: React.PointerEvent, m: 'move' | 'l' | 'r') => void; ends?: boolean }) {
  const on = useStore(s => s.sel?.id === sel.id);
  return <div className="block" role="button" tabIndex={0} aria-pressed={on} aria-label={title} title={title} style={{ left: x, width: Math.max(w - 2, 6), '--c': color } as any}
    onKeyDown={e => { if (e.key === 'Enter') set({ sel }); }} onPointerDown={e => { set({ sel, pick: null }); grab(e, 'move'); }}>
    {ends && <i className="end l" onPointerDown={e => { set({ sel }); grab(e, 'l'); }} />}<span>{children}</span>{ends && <i className="end r" onPointerDown={e => { set({ sel }); grab(e, 'r'); }} />}</div>;
}
function Wave({ a, w }: { a: AudioClip; w: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(Boolean(soundNow(a.asset)));
  useEffect(() => { if (ok) return; const i = setInterval(() => { if (soundNow(a.asset)) { setOk(true); redraw(); } }, 300); return () => clearInterval(i); }, [a.asset, ok]);
  useEffect(() => { const c = ref.current, s = soundNow(a.asset); if (!c || !s) return; const W = (c.width = Math.min(4000, Math.max(8, Math.round(w)))), g = c.getContext('2d')!; g.fillStyle = INK; for (let x = 0; x < W; x++) { const h = Math.max(1, (s.peaks[Math.floor((a.offset + (x / W) * a.duration) * 40)] || 0) * 24); g.fillRect(x, 13 - h / 2, 1, h); } }, [a.asset, a.offset, a.duration, w, ok]);
  return <canvas ref={ref} height={26} className="wave" />;
}
const lanes = (list: AudioClip[]) => { const ends: number[] = [], out = new Map<string, number>(); for (const a of [...list].sort((p, q) => p.start - q.start)) { let i = ends.findIndex(e => e <= a.start + 0.01); if (i < 0) i = ends.length; ends[i] = a.start + a.duration; out.set(a.id, i); } return { of: out, n: Math.max(1, ends.length) }; };

function Playhead({ zoom, box }: { zoom: number; box: React.RefObject<HTMLDivElement | null> }) {
  const t = useStore(s => s.time), playing = useStore(s => s.playing);
  useEffect(() => { const b = box.current; if (!b || scrubbing) return; const x = t * zoom, L = 124; if (x > b.scrollLeft + b.clientWidth - L - (playing ? 60 : 0) || x < b.scrollLeft) b.scrollLeft = Math.max(0, x - 80); }, [t, playing, zoom, box]);
  return <div className="playhead" style={{ transform: `translateX(${t * zoom}px)` }}><b /></div>;
}
export function Timeline() {
  const p = useStore(s => s.project), [zoom, setZoom] = useState(46), box = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false);
  const total = totalDuration(p), width = Math.max(total * zoom, 200), L = lanes(p.audio);
  const scrub = (e: React.PointerEvent) => { if (e.button) return; const el = e.currentTarget as HTMLElement; scrubbing = true; const at = (x: number) => seek((x - el.getBoundingClientRect().left) / zoom); at(e.clientX); const m = (v: PointerEvent) => at(v.clientX), up = () => { scrubbing = false; removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  const upload = async (f?: File) => { if (!f) return; setBusy(true); try { const { asset, sound } = await uploadSound(f), d = sound.buffer.duration, a: AudioClip = { id: uid(), name: f.name, asset, start: r2(Math.min(get().time, totalDuration(get().project) - 0.5)), offset: 0, duration: d, length: d, volume: 1, mouths: [singerOf(get().project)] }; edit(q => { q.audio.push(a); }); set({ sel: { kind: 'audio', id: a.id } }); const over = a.start + d - totalDuration(get().project); say(over > 0.5 ? `Sound added. It is ${over.toFixed(0)} seconds longer than the animation, so the end is cut off.` : `Sound added. ${CHARACTERS[a.mouths[0] as keyof typeof CHARACTERS].name}’s mouth follows it.`); } catch (e) { say((e as Error).message, true); } setBusy(false); };
  const cast = castOf(p), ticks = zoom > 60 ? 1 : zoom > 28 ? 2 : zoom > 14 ? 5 : 10;
  return <section className="timeline" aria-label="Timeline">
    <div className="tools"><span>Add</span><button onClick={addScene}><Icon n="scene" /> Scene</button><button onClick={addShot}><Icon n="camera" /> Camera shot</button><button onClick={addCue}><Icon n="subtitle" /> Subtitle</button><button disabled={busy} onClick={() => file.current!.click()}><Icon n="sound" /> {busy ? 'Adding sound…' : 'Song or voice'}</button>
      <input ref={file} type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      <label className="check" title="The words stay in the project, and mouths still follow them"><input type="checkbox" checked={!p.hideSubtitles} onChange={e => showSubtitles(e.target.checked)} />Show subtitles</label>
      <label className="zoom">Zoom <input type="range" min={8} max={140} value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label></div>
    <div className="tracks" ref={box}>
      <div className="labels"><div className="ruler" /><div>Scenes</div><div>Camera</div>{cast.map(k => <div key={k} style={{ '--c': (CHARACTERS as any)[k].color } as any} className="name"><img src={`/thumbs/who-${k}.jpg`} alt="" />{(CHARACTERS as any)[k].name}</div>)}<div>Subtitles</div><div style={{ height: L.n * ROW }}>Sound</div></div>
      <div className="lane-area" style={{ width: width + 60 }}>
        <div className="ruler" onPointerDown={scrub}>{Array.from({ length: Math.floor(total / ticks) + 1 }, (_, i) => <span key={i} style={{ left: i * ticks * zoom }}>{clock(i * ticks).replace(/\.0$/, '')}</span>)}</div>
        <div className="row">{p.scenes.map((s, i) => <Block key={s.id} sel={{ kind: 'scene', id: s.id }} x={sceneStart(p, s.id) * zoom} w={s.duration * zoom} color="#8b97a6" title={`Scene ${i + 1}`} ends={false} grab={e => { e.stopPropagation(); const t = get().time, a = sceneStart(p, s.id); if (t < a || t >= a + s.duration) seek(a + 0.01); }}>{i + 1}. {(SETS as any)[s.set].name}<i className="end r" onPointerDown={e => { set({ sel: { kind: 'scene', id: s.id } }); const d = s.duration; dragging(e, zoom, dt => setSceneDuration(s.id, d + dt)); }} /></Block>)}</div>
        <div className="row">{p.scenes.flatMap(s => { const a = sceneStart(p, s.id), list = [...s.shots].sort((x, y) => x.start - y.start); return list.map((q, i) => <Block key={q.id} sel={{ kind: 'shot', id: q.id }} x={(a + q.start) * zoom} w={((list[i + 1]?.start ?? s.duration) - q.start) * zoom} color="#a48be0" title="Camera shot" ends={false} grab={e => moveShot(e, zoom, q.id)}>{q.custom ? 'By hand' : (FRAMINGS as any)[q.framing]}</Block>); })}</div>
        {cast.map(k => <Lane key={k} k={k} p={p} zoom={zoom} />)}
        <div className="row" data-off={p.hideSubtitles}>{p.cues.map(c => <Block key={c.id} sel={{ kind: 'cue', id: c.id }} x={c.start * zoom} w={(c.end - c.start) * zoom} color="#d8c98a" title={c.text || 'Empty subtitle'} grab={(e, m) => moveCue(e, zoom, c.id, m)}>{c.text || 'Type words'}</Block>)}</div>
        <div className="row" style={{ height: L.n * ROW }}>{p.audio.map(a => <div key={a.id} style={{ position: 'absolute', top: (L.of.get(a.id) ?? 0) * ROW, height: ROW, left: 0, right: 0, pointerEvents: 'none' }}><Block sel={{ kind: 'audio', id: a.id }} x={a.start * zoom} w={a.duration * zoom} color="#58b894" title={a.name} grab={(e, m) => moveAudio(e, zoom, a.id, m)}><Wave a={a} w={a.duration * zoom} />{a.name}</Block></div>)}</div>
        <Playhead zoom={zoom} box={box} />
      </div>
    </div>
  </section>;
}
function Lane({ k, p, zoom }: { k: CharKey; p: Project; zoom: number }) {
  return <div className="row">{p.scenes.map(s => { const a = s.actors.find(q => q.char === k), x = sceneStart(p, s.id) * zoom, w = s.duration * zoom;
    return a ? a.clips.map(c => <Block key={c.id} sel={{ kind: 'clip', id: c.id }} x={x + c.start * zoom} w={c.duration * zoom} color={(CHARACTERS as any)[k].color} title={`${(CHARACTERS as any)[k].name}: ${(ACTIONS as any)[c.action].name}`} grab={(e, m) => moveClip(e, zoom, c.id, m)}>{(ACTIONS as any)[c.action].name}</Block>)
      : <button key={s.id} className="absent" aria-label={`Add ${(CHARACTERS as any)[k].name} to scene ${p.scenes.indexOf(s) + 1}`} style={{ left: x, width: w - 2 }} onClick={() => { seek(sceneStart(get().project, s.id) + 0.01); addActor(k); }}><span><Icon n="plus" s={13} />{w > 90 && `Add ${(CHARACTERS as any)[k].name}`}</span></button>; })}</div>;
}
