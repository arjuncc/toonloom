// Saves the project as an MP4: every frame is drawn exactly, one at a time, so
// a slow computer only makes the export slower, never jerky.
import { loadAll, loudness } from './audio';
import { mangoReady } from './sets/mango';
import { riverReady } from './sets/river';
import { oldTreeReady, pathReady, rocksReady, shoreReady, underwaterReady } from './sets/views';
import type { Stage } from './stage';
import { shapeOf, totalDuration, type Project } from './types';

/** Not canvas.toBlob: browsers hold that back to one picture a second when the tab is not in front. */
function jpeg(canvas: HTMLCanvasElement) {
  const url = canvas.toDataURL('image/jpeg', 0.95);
  if (!url.startsWith('data:image/jpeg')) throw new Error('Could not read the picture');
  const text = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new Blob([bytes], { type: 'image/jpeg' });
}
export interface Exported { url: string; path: string; size: number }
/** size: the short side of the picture, so 1080 is 1920 x 1080 wide and 1080 x 1920 tall. */
export const pixels = (p: { width: number; height: number }, size: number) => { const k = size / Math.min(p.width, p.height); return { width: Math.round((p.width * k) / 2) * 2, height: Math.round((p.height * k) / 2) * 2 }; };
/** Done when the pictures of all places in the story have arrived. */
export const picturesReady = (p: Project) => { const has = (k: string) => p.scenes.some(s => s.set === k); return Promise.all([has('mango') && mangoReady(), has('river') && riverReady(), has('path') && pathReady(), has('oldtree') && oldTreeReady(), has('shore') && shoreReady(), has('underwater') && underwaterReady(), has('rocks') && rocksReady()]); };
export async function exportVideo(stage: Stage, p: Project, size: number, progress: (done: number, total: number) => void, signal: AbortSignal): Promise<Exported> {
  await Promise.all([picturesReady(p), loadAll(p), document.fonts.load('700 40px "Baloo Chettan 2"', 'കാത്തു A')]);
  const canvas = document.createElement('canvas'); Object.assign(canvas, pixels(p, size));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!, seconds = totalDuration(p), frames = Math.max(1, Math.round(seconds * p.fps)), loud = loudness(p);
  const post = async (path: string, body?: BodyInit) => { const r = await fetch('/api/export/' + path, { method: 'POST', body }), d = await r.json(); if (!r.ok) throw new Error(d.error); return d; };
  const audio = p.audio.filter(a => a.start < seconds).map(a => ({ asset: a.asset, start: a.start, offset: a.offset, duration: Math.min(a.duration, seconds - a.start), volume: a.volume }));
  const { id } = await post('start', JSON.stringify({ name: shapeOf(p) === 'tall' ? 'reel ' + p.name : p.name, fps: p.fps, frames, audio }));
  try {
    let sending: Promise<unknown> = Promise.resolve();
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      stage.draw(ctx, p, i / p.fps, loud);
      if (stage.renderer.getContext().isContextLost()) throw new Error('The computer ran out of memory for the pictures, so the video would be black. Close other windows, reload this page and save it again'); // the browser gives no error of its own
      const picture = jpeg(canvas);
      await sending; sending = post(`${id}/frame?i=${i}`, picture); sending.catch(() => {});
      progress(i + 1, frames);
    }
    await sending;
    return await post(id + '/finish');
  } catch (e) { post(id + '/cancel').catch(() => {}); throw e; }
}
