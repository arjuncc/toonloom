// Sound: loading, playing along with the preview, and working out how loud the
// voice is at every moment so that mouths can follow it.
import type { Loudness } from './evaluate';
import type { AudioClip, Project } from './types';

export interface Sound { buffer: AudioBuffer; envelope: Float32Array; peaks: Float32Array }
const RATE = 60; // envelope values per second
const sounds = new Map<string, Promise<Sound>>(), ready = new Map<string, Sound>();
let ctx: AudioContext | undefined;
const context = () => (ctx ??= new AudioContext());

/** Loudness in the range of a voice, 0..1, so drums and bass move the mouth less. */
async function voiceEnvelope(b: AudioBuffer) {
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(b.duration * 16000)), 16000), src = off.createBufferSource(); src.buffer = b;
  const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280;
  const lp = off.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  src.connect(hp).connect(lp).connect(off.destination); src.start();
  const d = (await off.startRendering()).getChannelData(0), n = Math.ceil(b.duration * RATE) + 1, step = 16000 / RATE, raw = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, Math.floor((i - 0.8) * step)); j < Math.min(d.length, (i + 0.8) * step); j++) { s += d[j] * d[j]; c++; } raw[i] = c ? Math.sqrt(s / c) : 0; }
  const sorted = Float32Array.from(raw).sort(), top = Math.max(sorted[Math.floor(n * 0.96)], 1e-4), floor = Math.min(sorted[Math.floor(n * 0.12)], top * 0.35), out = new Float32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) { const x = Math.min(1, Math.max(0, (raw[i] - floor * 1.15) / (top - floor * 1.15))) ** 0.8; v += (x - v) * (x > v ? 0.6 : 0.34); out[i] = v < 0.04 ? 0 : v; }
  return out;
}
export function loadSound(asset: string): Promise<Sound> {
  let p = sounds.get(asset);
  if (!p) {
    p = (async () => {
      const r = await fetch('/api/assets/' + asset); if (!r.ok) throw new Error('A sound file is missing from this project');
      const buffer = await context().decodeAudioData(await r.arrayBuffer()), d = buffer.getChannelData(0), n = Math.ceil(buffer.duration * 40), peaks = new Float32Array(n), w = d.length / n;
      for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * w); j < (i + 1) * w; j += 7) m = Math.max(m, Math.abs(d[j] || 0)); peaks[i] = m; }
      const s = { buffer, envelope: await voiceEnvelope(buffer), peaks }; ready.set(asset, s); return s;
    })();
    p.catch(() => sounds.delete(asset)); sounds.set(asset, p);
  }
  return p;
}
export const soundNow = (asset: string) => ready.get(asset);
export const loadAll = (p: Project) => Promise.all(p.audio.map(a => loadSound(a.asset)));

export function loudness(p: Project): Loudness {
  return (char, t) => {
    let best: number | null = null;
    for (const a of p.audio) {
      if (t < a.start || t >= a.start + a.duration || !(a.mouths as string[]).includes(char)) continue;
      const e = ready.get(a.asset)?.envelope; if (!e) continue;
      const x = (t - a.start + a.offset) * RATE, i = Math.floor(x), f = x - i;
      best = Math.max(best ?? 0, (e[i] ?? 0) * (1 - f) + (e[i + 1] ?? 0) * f);
    }
    return best;
  };
}

export class Player {
  private live: AudioBufferSourceNode[] = [];
  async play(p: Project, from: number) {
    this.stop(); const c = context(); if (c.state !== 'running') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 300))]);
    await loadAll(p).catch(() => {});
    for (const a of p.audio) {
      const s = ready.get(a.asset), end = a.start + a.duration; if (!s || end <= from) continue;
      const src = c.createBufferSource(), g = c.createGain(), skip = Math.max(0, from - a.start); src.buffer = s.buffer; g.gain.value = a.volume;
      src.connect(g).connect(c.destination); src.start(c.currentTime + Math.max(0, a.start - from), a.offset + skip, a.duration - skip); this.live.push(src);
    }
  }
  stop() { this.live.forEach(s => { try { s.stop(); } catch { /* already finished */ } }); this.live = []; }
}
export async function uploadSound(file: File): Promise<{ asset: string; sound: Sound }> {
  const r = await fetch('/api/assets?name=' + encodeURIComponent(file.name.replace(/[^\w.-]+/g, '_')), { method: 'POST', body: file }), d = await r.json();
  if (!r.ok) throw new Error(d.error);
  try { return { asset: d.asset, sound: await loadSound(d.asset) }; } catch { throw new Error('This file could not be read as sound. Try an MP3 or WAV file.'); }
}
export type { AudioClip };
