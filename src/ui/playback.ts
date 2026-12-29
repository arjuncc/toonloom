// Drives the preview: one stage, one clock, sound alongside.
import { Player, loadSound, loudness } from '../engine/audio';
import { headAt, evaluateCamera, type CameraState } from '../engine/evaluate';
import { picOf } from '../engine/orchard';
import { Stage } from '../engine/stage';
import { shapeOf, totalDuration } from '../engine/types';
import { edit, findShot, get, here, set, useStore } from '../store';

export let stage: Stage | undefined;
export const free: { cam: CameraState | null } = { cam: null };
const player = new Player(); let ctx: CanvasRenderingContext2D | undefined, dirty = true, hold = false, t0 = 0, p0 = 0, run = 0, wide = 960;
export const redraw = () => { dirty = true; };
export const holdPreview = (v: boolean) => { hold = v; dirty = true; };

export function attach(canvas: HTMLCanvasElement) {
  stage ??= new Stage(); ctx = canvas.getContext('2d')!; dirty = true; let raf = 0, last = 0, slow = 30;
  const off = useStore.subscribe((s, o) => { if (s.project !== o.project || s.time !== o.time || s.framing !== o.framing || s.playing !== o.playing) dirty = true; });
  const tick = () => {
    raf = requestAnimationFrame(tick); if (hold) return; const s = get();
    if (s.playing) { const end = totalDuration(s.project), t = t0 + (performance.now() - p0) / 1000; if (t >= end) { pause(); set({ time: end }); } else set({ time: t }); }
    if (dirty) {
      const long = s.playing ? wide : 1280, short = (long * 9) / 16, tall = shapeOf(s.project) === 'tall', w = tall ? short : long, h = tall ? long : short; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      dirty = false; draw();
      if (s.playing) { const now = performance.now(), gap = now - last; last = now; slow = gap < 250 ? slow * 0.9 + gap * 0.1 : slow; if (slow > 37 && wide > 640) { wide -= 160; slow = 30; } } // smooth motion matters more than sharpness while playing
    }
  };
  tick(); document.fonts.load('700 40px "Baloo Chettan 2"', 'കാ A').then(redraw); window.addEventListener('picture-ready', redraw);
  return () => { cancelAnimationFrame(raf); off(); window.removeEventListener('picture-ready', redraw); };
}
/** Fades are left out while paused, so there is always something to work on. */
export function draw() { if (!ctx || !stage) return; const s = get(); stage.draw(ctx, s.project, Math.min(s.time, totalDuration(s.project) - 1e-3), loudness(s.project), s.framing ? free.cam ?? undefined : undefined, s.playing); }
export async function play() {
  if (get().framing) stopFraming(); const n = ++run, s = get(), from = s.time >= totalDuration(s.project) - 0.05 ? 0 : s.time;
  await player.play(s.project, from); if (n !== run) { return; } t0 = from; p0 = performance.now(); set({ time: from, playing: true, pick: null }); dirty = true;
}
export function pause() { run++; player.stop(); if (get().playing) set({ playing: false }); }
export const toggle = () => (get().playing ? pause() : void play());
export function seek(t: number) { const end = totalDuration(get().project); if (get().playing) pause(); set({ time: Math.min(end, Math.max(0, t)) }); }
useStore.subscribe((s, o) => {
  if (s.project.audio !== o.project.audio) for (const a of s.project.audio) loadSound(a.asset).then(redraw, () => {});
  if (s.playing && s.project !== o.project) pause(); // an edit while playing stops playback so sound and picture agree
});
/** Where each character is now, at the face. */
const bodies = () => { const { scene, local } = here(); return scene.actors.map(a => { const h = headAt(a, scene, local); return [h.x, h.y, h.z]; }); };
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let pivot: number[] | null = null; // the character that turning and zooming are about
export function startFraming() {
  pause(); const { scene, local } = here(), c = structuredClone(evaluateCamera(scene, local, get().project.width / get().project.height)); free.cam = c;
  // Turn around the character nearest the middle of the picture. Moving the pivot along the line of sight leaves the picture unchanged.
  const L = gap(c.look, c.pos), d = c.look.map((q, i) => (q - c.pos[i]) / L); let best = Infinity, far = L; pivot = null;
  for (const b of bodies()) { const k = b.reduce((n, q, i) => n + (q - c.pos[i]) * d[i], 0), off = gap(b, c.pos.map((q, i) => q + d[i] * k)) / k; if (k > 0.7 && off < best) { best = off; far = k; pivot = b; } }
  c.look = c.pos.map((q, i) => q + d[i] * far) as typeof c.look; set({ framing: true, pick: null });
}
export function stopFraming(saveTo?: string) {
  const c = free.cam; if (saveTo && c) edit(p => { const f = findShot(p, saveTo); if (f) f.shot.custom = { pos: c.pos, look: c.look, tall: shapeOf(p) === 'tall' }; });
  free.cam = null; set({ framing: false });
}
/** Turn, slide or zoom the hand-held camera. */
export function nudge(kind: 'turn' | 'slide' | 'zoom', dx: number, dy: number) {
  const c = free.cam; if (!c) return; const aim = c.look, v = [0, 1, 2].map(i => c.pos[i] - c.look[i]), r = Math.hypot(...v); if (kind === 'turn' && picOf(here().scene.set)) kind = 'slide'; let az = Math.atan2(v[0], v[2]), el = Math.asin(v[1] / r), R = r;
  if (kind === 'turn') { az -= dx * 0.006; el = Math.min(1.35, Math.max(-0.25, el + dy * 0.005)); }
  if (kind === 'zoom') { const p = pivot, near = p ? Math.min(1, 1.55 / gap(p, c.pos)) : 0; R = Math.min(18, Math.max(0.7, r * Math.max(near, Math.exp(dy * 0.0006)))); if (p) c.look = c.look.map((q, i) => p[i] + (q - p[i]) * (R / r)) as typeof c.look; } // the character keeps its place in the picture
  if (kind === 'slide') { const k = r * 0.00085, m = [-Math.cos(az) * dx * k, dy * k, Math.sin(az) * dx * k]; c.look = c.look.map((q, i) => q + m[i]) as typeof c.look; }
  const was = c.pos; c.pos = [c.look[0] + Math.sin(az) * Math.cos(el) * R, Math.max(0.15, c.look[1] + Math.sin(el) * R), c.look[2] + Math.cos(az) * Math.cos(el) * R];
  if (bodies().some(b => gap(b, c.pos) < Math.min(kind === 'zoom' ? 1.5 : 0.85, gap(b, was) - 1e-6))) { c.pos = was; c.look = aim; } // never fly inside a character
  redraw();
}
