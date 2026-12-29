import { useEffect, useRef, useState } from 'react';
import { SETS } from '../../shared/catalog.mjs';
import { clamp, totalDuration } from '../engine/types';
import { edit, findActor, findThing, get, here, say, sceneStart, set, setDestination, useStore } from '../store';
import { Icon, clock } from './bits';
import { attach, nudge, seek, stage, startFraming, stopFraming, toggle } from './playback';

export function Preview() {
  const ref = useRef<HTMLCanvasElement>(null), drag = useRef<{ x: number; y: number; slide: boolean } | null>(null), [broken, setBroken] = useState(false);
  const pick = useStore(s => s.pick), framing = useStore(s => s.framing), sel = useStore(s => s.sel);
  useEffect(() => { try { return attach(ref.current!); } catch (e) { console.error(e); setBroken(true); } }, []);
  useEffect(() => { const c = ref.current!, f = (e: WheelEvent) => { if (get().framing) { e.preventDefault(); nudge('zoom', 0, e.deltaY); } }; c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f); }, []);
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
    <div className="screen">
      <canvas ref={ref} width={1280} height={720} className={pick ? 'picking' : framing ? 'framing' : ''} onPointerDown={down} onContextMenu={e => e.preventDefault()}
        onPointerMove={e => { const d = drag.current; if (d) { nudge(d.slide ? 'slide' : 'turn', e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; } }} onPointerUp={() => { drag.current = null; }} />
      {broken && <p className="overlay">This browser cannot show 3D. Turn on hardware acceleration, or use Chrome or Edge.</p>}
      {pick && <div className="banner">Click the spot on the ground <button onClick={() => set({ pick: null })}>Cancel</button></div>}
      {framing && <div className="banner">Drag to turn, Shift + drag to slide, scroll to zoom <button className="go" onClick={() => stopFraming(sel?.kind === 'shot' ? sel.id : undefined)}>Use this view</button><button onClick={() => stopFraming()}>Cancel</button></div>}
    </div>
    <Transport />
  </section>;
}
function Transport() {
  const time = useStore(s => s.time), playing = useStore(s => s.playing), total = useStore(s => totalDuration(s.project)), sel = useStore(s => s.sel), framing = useStore(s => s.framing);
  return <div className="transport">
    <output><b>{clock(time)}</b> / {clock(total)}</output>
    <div className="play"><button className="icon" onClick={() => seek(0)} title="Back to the start" aria-label="Back to the start"><Icon n="start" s={18} /></button>
      <button className="icon big" onClick={toggle} title="Play or pause (Space)" aria-label={playing ? 'Pause' : 'Play'}><Icon n={playing ? 'pause' : 'play'} s={20} /></button></div>
    <div className="more">{sel?.kind === 'shot' && !framing && <button onClick={() => { const { project } = get(); for (const s of project.scenes) if (s.shots.some(q => q.id === sel.id)) { const q = s.shots.find(x => x.id === sel.id)!, at = sceneStart(project, s.id) + q.start; const next = s.shots.filter(x => x.start > q.start).sort((a, b) => a.start - b.start)[0], end = sceneStart(project, s.id) + (next?.start ?? s.duration), t = get().time; if (t < at || t >= end) seek(at + Math.min(0.05, (end - at) / 2)); // frame what this shot really shows
      } startFraming(); }}><Icon n="camera" /> Frame by hand</button>}</div>
  </div>;
}
