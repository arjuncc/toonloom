// The echo as something to see: rings of sound fly from whoever calls to the rocks, bounce off, and come back smaller and softer. A thing of kind 'echo' marks
// the spot on the rocks. calls says who calls when and when it comes back; without it every "Talk" or "Sing" of a friend in the scene is answered.
import { headAt } from '../evaluate';
import { clamp, lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; const { sin, cos, atan2, hypot, PI } = Math, FLIES = 0.75, RINGS = 3, APART = 0.15;
export const HIGH = 1.9; // how high on the rocks the sound arrives, unless the thing says it
/** Who calls out, when it begins, and when the echo is heard (seconds of the scene). */
export function callsOf(q: Thing, scene: Scene): { at: number; who: string; back: number[] }[] {
  if (q.calls) return q.calls.map(([at, who, back]) => ({ at, who, back: back ?? [at + 1, at + 2] }));
  return scene.actors.flatMap(a => a.clips.filter(c => c.action === 'talk' || c.action === 'sing').map(c => ({ at: c.start + 0.1, who: a.char as string, back: [c.start + 1.1, c.start + 2.1] })));
}
/** Draws them over the picture. k: dots per cat-length at a place; at: a place as a dot of the picture. */
export function echoes(c: Pen, scene: Scene, t: number, at: (x: number, y: number, z: number) => [number, number]) {
  const all = scene.things?.filter(q => q.kind === 'echo'); if (!all?.length) return; c.save(); c.lineCap = 'round';
  for (const q of all) {
    const R: [number, number] = at(q.x, q.high ?? HIGH, q.z), one = Math.abs(at(q.x + 1, 0, q.z)[0] - at(q.x, 0, q.z)[0]);
    const ring = (from: [number, number], to: [number, number], u: number, size: number, strong: number, back: boolean) => {
      const k = clamp(u, 0, 1), far = hypot(to[0] - from[0], to[1] - from[1]), up = 0.1 * one + 0.17 * far, bow = (v: number) => sin(PI * clamp(v, 0, 1)) ** 0.62 * up, d = atan2(to[1] - from[1] - (bow(k + 0.04) - bow(k - 0.04)) / 0.08, to[0] - from[0]), x = lerp(from[0], to[0], k), y = lerp(from[1], to[1], k) - bow(k), r = one * size * (back ? lerp(0.5, 0.3, k) : lerp(0.2, 0.52, k)), a = strong * smooth(k / 0.14) * smooth((1 - k) / 0.16); if (a < 0.01) return;
      for (const [w, col] of back ? [[0.115, `rgba(58,128,176,${0.75 * a})`], [0.065, `rgba(214,242,255,${a})`]] as const : [[0.13, `rgba(206,124,22,${0.85 * a})`], [0.078, `rgba(255,226,104,${a})`]] as const) { c.beginPath(); c.arc(x - cos(d) * r * 0.6, y - sin(d) * r * 0.6, r, d - 0.72, d + 0.72); c.strokeStyle = col; c.lineWidth = w * one * size; c.stroke(); }
    };
    const calls = callsOf(q, scene), over = calls.length > 2 ? 0.5 * one : 0; // when everybody calls, the rings pass above the heads of the others
    for (const o of calls) {
      const a = scene.actors.find(p => p.char === o.who || p.id === o.who); if (!a || t < o.at || t > Math.max(o.at + 1.3, ...o.back) + 2) continue;
      const h = headAt(a, scene, t), head = at(h.x, h.y - 0.06, h.z), l = hypot(R[0] - head[0], R[1] - head[1]) || 1, start: [number, number] = [head[0] + ((R[0] - head[0]) / l) * 0.62 * one, head[1] + ((R[1] - head[1]) / l) * 0.62 * one - over];
      for (let i = 0; i < RINGS; i++) ring(start, R, (t - o.at - i * APART) / FLIES, 1, 1, false);
      const hit = (t - o.at - FLIES) / 0.55; if (hit > 0 && hit < 1) for (let i = 0; i < 7; i++) { const w = (i / 7) * 2 * PI + 0.3, r0 = one * lerp(0.12, 0.34, smooth(hit)), r1 = r0 + one * 0.16 * (1 - hit); c.beginPath(); c.moveTo(R[0] + cos(w) * r0, R[1] + sin(w) * r0); c.lineTo(R[0] + cos(w) * r1, R[1] + sin(w) * r1); c.strokeStyle = `rgba(255,240,170,${1 - hit})`; c.lineWidth = 0.055 * one; c.stroke(); }
      o.back.forEach((b, n) => { for (let i = 0; i < RINGS; i++) ring(R, start, (t - b + 0.12 - i * APART) / (FLIES + 0.15), n ? 0.68 : 0.85, n ? 0.72 : 0.95, true); });
    }
  }
  c.restore();
}
