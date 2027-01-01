// The stage: the picture as large as there is room for, and the player below it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SETS } from '../../shared/catalog.mjs';
import { clamp, totalDuration } from '../engine/types';
import { edit, findActor, findThing, get, here, say, set, setDestination, useStore } from '../store';
import { clock, Icon, IconButton } from './bits';
import { arrange, useArrangement, useLayout } from './layout';
import { attach, nudge, seek, stage, stopFraming, toggle } from './playback';
import { setMode } from './Toolbar';

const VIEWS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const zoomView = (by: number) => arrange(s => ({ view: (by > 0 ? VIEWS.find(v => v > s.view + 0.001) : [...VIEWS].reverse().find(v => v < s.view - 0.001)) ?? s.view }));

export function Preview() {
  const ref = useRef<HTMLCanvasElement>(null), screen = useRef<HTMLDivElement>(null), pan = useRef<HTMLDivElement>(null), middle = useRef({ x: 0.5, y: 0.5 }), drag = useRef<{ x: number; y: number; slide: boolean } | null>(null), [broken, setBroken] = useState(false);
  const pick = useStore(s => s.pick), framing = useStore(s => s.framing), sel = useStore(s => s.sel), view = useLayout(s => s.view);
  useEffect(() => { try { return attach(ref.current!); } catch (e) { console.error(e); setBroken(true); } }, []);
  useEffect(() => { // while framing by hand the wheel moves the camera; otherwise Ctrl and the wheel change the size of the picture
    const c = screen.current!; let sum = 0;
    const f = (e: WheelEvent) => { if (get().framing) { e.preventDefault(); if (e.target === ref.current) nudge('zoom', 0, e.deltaY); } else if (e.ctrlKey || e.metaKey) { e.preventDefault(); sum += e.deltaY; if (Math.abs(sum) >= 40) { zoomView(-sum); sum = 0; } } };
    c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f);
  }, []);
  useLayoutEffect(() => { const p = pan.current!, m = middle.current; if (view <= 1) m.x = m.y = 0.5; p.scrollLeft = m.x * p.scrollWidth - p.clientWidth / 2; p.scrollTop = m.y * p.scrollHeight - p.clientHeight / 2; }, [view]); // what was in the middle stays there
  const point = (e: React.PointerEvent) => { const b = ref.current!.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] as const; };
  const down = (e: React.PointerEvent) => {
    const s = get(); if (s.framing) { drag.current = { x: e.clientX, y: e.clientY, slide: e.shiftKey || e.button === 2 }; ref.current!.setPointerCapture(e.pointerId); return; }
    if (!stage || e.button) return; const [x, y] = point(e);
    if (s.pick) {
      const spot = stage.pickGround(x, y); if (!spot) return say('Click on the ground', true);
      const b = (SETS as any)[here().scene.set].bounds, to = { x: Math.round(clamp(spot.x, b.x[0], b.x[1]) * 100) / 100, z: Math.round(clamp(spot.z, b.z[0], b.z[1]) * 100) / 100 };
      if (s.pick.kind === 'to') setDestination(s.pick.id, to); else if (s.pick.kind === 'spot') { const id = s.pick.id; edit(p => { const f = findThing(p, id); if (f) Object.assign(f.thing, to); }); } else { const id = s.pick.id; edit(p => { const f = findActor(p, id); if (f) f.actor.at = to; }); }
      set({ pick: null }); return;
    }
    set({ sel: stage.pick(x, y) });
  };
  return <section className="preview" aria-label="Preview">
    <div className="screen" ref={screen}>
      <div className="pan" ref={pan} onScroll={e => { const p = e.currentTarget; middle.current = { x: (p.scrollLeft + p.clientWidth / 2) / p.scrollWidth, y: (p.scrollTop + p.clientHeight / 2) / p.scrollHeight }; }} style={{ '--view': view } as any}>
        <canvas ref={ref} width={1280} height={720} aria-label="The picture. Click a character to select it." className={pick ? 'picking' : framing ? 'framing' : ''} onPointerDown={down} onContextMenu={e => e.preventDefault()}
          onPointerMove={e => { const d = drag.current; if (d) { nudge(d.slide ? 'slide' : 'turn', e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; } }} onPointerUp={() => { drag.current = null; }} />
      </div>
      {broken && <p className="overlay">This browser cannot show 3D. Turn on hardware acceleration, or use Chrome or Edge.</p>}
      {pick && <div className="banner">Click the spot on the ground <button onClick={() => set({ pick: null })}>Cancel</button></div>}
      {framing && <div className="banner">Drag to turn, Shift + drag to slide, scroll to zoom <button className="primary" onClick={() => stopFraming(sel?.kind === 'shot' ? sel.id : undefined)}>Use this view</button><button onClick={() => stopFraming()}>Cancel</button></div>}
    </div>
    <Transport />
  </section>;
}
function Transport() {
  const time = useStore(s => s.time), playing = useStore(s => s.playing), total = useStore(s => totalDuration(s.project)), fps = useStore(s => s.project.fps);
  const view = useLayout(s => s.view), mode = useLayout(s => s.mode), { tall, full, phone } = useArrangement();
  return <div className="transport">
    <output aria-label="Position and length"><b>{clock(time)}</b><span>{clock(total)}</span></output>
    <div className="play">
      <IconButton n="start" label="To the start" keys="Home" onClick={() => seek(0)} />
      <IconButton n="back" label="One frame back" keys="←" className="frame" onClick={() => seek(get().time - 1 / fps)} />
      <button className="icon big" onClick={toggle} title={`${playing ? 'Pause' : 'Play'} (Space)`} aria-label={playing ? 'Pause' : 'Play'}><Icon n={playing ? 'pause' : 'play'} s={18} /></button>
      <IconButton n="on" label="One frame on" keys="→" className="frame" onClick={() => seek(get().time + 1 / fps)} />
      <IconButton n="end" label="To the end" keys="End" onClick={() => seek(total)} />
    </div>
    <div className="more">
      <div className="viewsize"><IconButton n="minus" label="Smaller picture" disabled={view <= VIEWS[0]} onClick={() => zoomView(-1)} />
        <select aria-label="Size of the picture" title="Size of the picture" value={view} onChange={e => arrange({ view: Number(e.target.value) })}>{VIEWS.map(v => <option key={v} value={v}>{v === 1 ? 'Fit' : `${v * 100}%`}</option>)}</select>
        <IconButton n="plus" label="Larger picture" disabled={view >= VIEWS[VIEWS.length - 1]} onClick={() => zoomView(1)} /></div>
      {tall && !phone && mode === 'edit' && <IconButton n={full ? 'below' : 'beside'} label={full ? 'Put the timeline below the picture' : 'Give the picture the full height'} onClick={() => arrange({ full: !full, view: 1 })} />}
      <IconButton n="expand" label={mode === 'preview' ? 'Back to editing' : 'Preview: only the picture'} keys="P" on={mode === 'preview'} onClick={() => setMode(mode === 'preview' ? 'edit' : 'preview')} />
    </div>
    {mode === 'preview' && <input className="scrub" type="range" aria-label="Position" min={0} max={total} step={0.01} value={Math.min(time, total)} onChange={e => seek(Number(e.target.value))} />}
  </div>;
}
