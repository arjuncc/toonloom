// Developer page: draws single frames for checking the look. Not part of the app.
import '@fontsource/baloo-chettan-2/700.css';
import { Stage } from './engine/stage';
import type { Project } from './engine/types';
const stage = new Stage(), c = document.getElementById('c') as HTMLCanvasElement, ctx = c.getContext('2d')!;
Object.assign(window, { stage, ctx, look(o: any = {}) {
  const actors = (o.actors ?? [{ char: 'kathu' }]).map((a: any, i: number) => ({ id: 'a' + i, at: { x: 0, z: 0 }, face: 'camera', clips: a.action ? [{ id: 'c', start: 0, duration: a.dur ?? 4, action: a.action, to: a.to, mood: a.mood, face: a.face }] : [], ...a }));
  const p: Project = { version: 1, id: 'x', name: 'x', fps: 24, width: 960, height: 540, audio: [], cues: o.text ? [{ id: 'q', start: 0, end: 99, text: o.text }] : [], scenes: [{ id: 's', set: o.set ?? 'meadow', duration: 60, fade: false, actors, shots: [{ id: 'h', start: 0, framing: 'full', target: 'all', angle: 'front', height: 'eye', move: 'still', ...o.shot }] }] };
  const t0 = performance.now(); stage.draw(ctx, p, o.t ?? 1.5); return Math.round(performance.now() - t0) + ' ms, triangles ' + stage.renderer.info.render.triangles;
} });
// Draws many looks as a grid: sheet([opts...], columns)
const w = window as any, tmp = document.createElement('canvas'); tmp.width = 960; tmp.height = 540;
w.sheet = (list: any[], cols = 3) => {
  const tw = Math.floor(1280 / cols), th = Math.floor(tw * 9 / 16), rows = Math.ceil(list.length / cols);
  const out = document.createElement('canvas'); out.width = tw * cols; out.height = th * rows; const o = out.getContext('2d')!;
  list.forEach((l, i) => { w.look(l); o.drawImage(c, (i % cols) * tw, Math.floor(i / cols) * th, tw, th); o.fillStyle = '#000'; o.font = '15px sans-serif'; o.fillText(l.label ?? l.actors?.[0]?.action ?? '', (i % cols) * tw + 6, Math.floor(i / cols) * th + 17); });
  document.getElementById('sheet')?.remove(); out.id = 'sheet'; out.style.cssText = 'position:fixed;inset:0;width:100%'; document.body.append(out); return 'ok';
};
import { exportVideo } from './engine/exporter';
import { sampleProject } from './engine/sample';
import { readStory } from './engine/script';
Object.assign(window, { exportVideo, sampleProject, readStory });
// Compares a character with reference pictures: compare('kathu', ['/ref-img/kathu/a.jpg'], [{ az, el, dist, y, mood, mouth }])
w.compare = async (char: string, refs: string[], views: any[], cols = 3) => {
  const tw = Math.floor(1280 / cols), th = Math.floor(tw * 9 / 16), n = refs.length + views.length, out = document.createElement('canvas');
  out.width = tw * cols; out.height = th * Math.ceil(n / cols); const o = out.getContext('2d')!; o.fillStyle = '#888'; o.fillRect(0, 0, out.width, out.height);
  for (let i = 0; i < n; i++) {
    const x = (i % cols) * tw, y = Math.floor(i / cols) * th;
    if (i < refs.length) { const im = new Image(); im.src = refs[i]; await im.decode(); const k = Math.min(tw / im.width, th / im.height); o.drawImage(im, x + (tw - im.width * k) / 2, y, im.width * k, im.height * k); continue; }
    const v = views[i - refs.length], az = (v.az ?? 0) * Math.PI / 180, el = (v.el ?? 6) * Math.PI / 180, d = v.dist ?? 3.4, look = [0, v.y ?? 0.75, v.z ?? 0.1];
    const p: any = { version: 1, id: 'x', name: 'x', fps: 24, width: 960, height: 540, audio: v.mouth != null ? [] : [], cues: [], scenes: [{ id: 's', set: v.set ?? 'meadow', duration: 60, fade: false, shots: [{ id: 'h', start: 0, framing: 'full', target: 'all', angle: 'front', height: 'eye', move: 'still' }], actors: [{ id: 'a', char, at: { x: 0, z: 0 }, face: 'camera', clips: [{ id: 'c', start: 0, duration: 8, action: v.action ?? 'idle', mood: v.mood }] }] }] };
    stage.draw(ctx, p, v.t ?? 1.5, v.mouth != null ? () => v.mouth : undefined, { pos: [look[0] + Math.sin(az) * Math.cos(el) * d, look[1] + Math.sin(el) * d, look[2] + Math.cos(az) * Math.cos(el) * d], look, fov: 30 } as any);
    o.drawImage(c, x, y, tw, th);
  }
  document.getElementById('sheet')?.remove(); out.id = 'sheet'; out.style.cssText = 'position:fixed;left:0;top:0;width:100%;z-index:9'; document.body.append(out); return 'ok';
};
// Draws a whole story as a strip of frames, tall by default: reel('Minnu runs to the middle.', 24)
import { buildScenes } from './engine/script';
import { SHAPES } from './engine/types';
import * as samples from './engine/sample';
w.samples = samples;
w.reel = (story: string, n = 24, shape: 'tall' | 'wide' = 'tall', from = 0, to = 1, cols = shape === 'tall' ? 8 : 5) => {
  const p: Project = { version: 1, kind: '2d', id: 'x', name: 'x', fps: 24, ...SHAPES[shape], audio: [], ...buildScenes(readStory(story, '2d').script) }, all = p.scenes.reduce((s, q) => s + q.duration, 0);
  const tw = Math.floor(1280 / cols), th = Math.round((tw * p.height) / p.width), k = document.createElement('canvas'), x = k.getContext('2d')!, out = document.createElement('canvas'), o = out.getContext('2d')!; k.width = p.width * 0.75; k.height = p.height * 0.75; out.width = tw * cols; out.height = th * Math.ceil(n / cols); o.font = 'bold 13px sans-serif';
  for (let i = 0; i < n; i++) { const t = all * (from + ((to - from) * (i + 0.5)) / n), X = (i % cols) * tw, Y = Math.floor(i / cols) * th; stage.draw(x, p, t); o.drawImage(k, X, Y, tw - 2, th - 2); o.fillText(t.toFixed(1), X + 4, Y + 14); }
  document.getElementById('sheet')?.remove(); out.id = 'sheet'; out.style.cssText = 'position:fixed;left:0;top:0;width:100%;z-index:9;background:#222'; document.body.append(out); return all;
};
