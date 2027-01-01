// A piece of banana leaf that lies flat on the ground, to sit on (after the leaf under the flower pattern on the user's festival sheet, and the banana plant on the sheet of plants).
// Four in a row are Minnu's leaf train. When Chikku stands on it and does "Move a leaf aside", he lifts its corner and looks underneath.
import * as THREE from 'three';
import { bodyAt } from '../places';
import { lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; const { sin, cos, PI, max, min, abs } = Math;
/** Across and to the back, in cat-lengths. */
export const SEAT = { w: 1.22, d: 0.86 };
const DOT = 420, W = 1.4, D = 1.04, NX = 44, NZ = 32;

/** The outline: two wavy long edges that belong to the leaf, and two ends that were cut. */
function edge(c: Pen) {
  const w = SEAT.w / 2, d = SEAT.d / 2, N = 34, back = (u: number) => -d + 0.07 * (2 * u - 1) ** 4 + 0.012 * sin(u * 21 + 1), front = (u: number) => d - 0.06 * (2 * u - 1) ** 4 + 0.012 * sin(u * 17 + 2);
  c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N; c.lineTo(lerp(-w, w, u), back(u)); if (i === 23) { c.lineTo(lerp(-w, w, u) + 0.012, back(u) + 0.13); c.lineTo(lerp(-w, w, u) + 0.035, back(u) + 0.004); } }
  c.quadraticCurveTo(w + 0.035, 0, w, front(1)); for (let i = N; i >= 0; i--) { const u = i / N; c.lineTo(lerp(-w, w, u), front(u)); if (i === 11) { c.lineTo(lerp(-w, w, u) - 0.012, front(u) - 0.11); c.lineTo(lerp(-w, w, u) - 0.034, front(u) - 0.004); } } c.quadraticCurveTo(-w + 0.03, 0, -w, back(0)); c.closePath();
}
function draw(c: Pen, under: boolean) {
  const w = SEAT.w / 2, d = SEAT.d / 2; c.lineJoin = c.lineCap = 'round';
  edge(c); const g = c.createLinearGradient(0, -d, 0, d); for (const [k, col] of (under ? [[0, 'rgb(176,208,128)'], [0.5, 'rgb(196,222,150)'], [1, 'rgb(166,200,118)']] : [[0, 'rgb(74,150,54)'], [0.44, 'rgb(112,186,66)'], [0.52, 'rgb(96,170,58)'], [1, 'rgb(66,142,50)']]) as [number, string][]) g.addColorStop(k, col); c.fillStyle = g; c.fill();
  c.save(); edge(c); c.clip();
  for (let i = -9; i < 26; i++) for (const s of [-1, 1]) { const x = -w + (i / 17) * SEAT.w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 0.09, s * 0.13, x + 0.15, s * 0.28, x + 0.17, s * (d + 0.02)); c.strokeStyle = under ? 'rgba(124,164,84,.55)' : i % 3 ? 'rgba(46,112,38,.4)' : 'rgba(176,222,104,.5)'; c.lineWidth = i % 3 ? 0.009 : 0.013; c.stroke(); }
  c.beginPath(); c.moveTo(-w - 0.05, -0.004); c.quadraticCurveTo(0, 0.022, w + 0.05, -0.002); c.strokeStyle = under ? 'rgb(222,236,170)' : 'rgb(58,122,42)'; c.lineWidth = 0.068; c.stroke(); c.strokeStyle = under ? 'rgb(206,226,152)' : 'rgb(196,226,120)'; c.lineWidth = 0.044; c.stroke();
  if (!under) { c.beginPath(); c.ellipse(-0.24, -0.23, 0.26, 0.05, 0.05, 0, 7); c.fillStyle = 'rgba(232,250,176,.2)'; c.fill(); c.beginPath(); c.ellipse(0.3, 0.2, 0.2, 0.04, 0.05, 0, 7); c.fill(); } c.restore();
  edge(c); c.strokeStyle = 'rgb(44,84,34)'; c.lineWidth = 0.022; c.stroke();
}
const sheet = (f: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = W * DOT; e.height = D * DOT; const c = e.getContext('2d')!; c.translate(e.width / 2, e.height / 2); c.scale(DOT, DOT); f(c); const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 16; return m; };
/** 0 to 1: how far its front corner is lifted, and whether that is the left or the right one: whoever does "Move a leaf aside" while standing on it lifts the corner in front of the hands. */
export function liftOf(q: Thing, scene: Scene, t: number): { k: number; s: number } {
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'aside' && t >= c.start && t < c.start + c.duration) { const p = bodyAt(a, scene, t); if (abs(p.x - q.x) < 0.5 && abs(p.z - q.z) < 0.5) { const u = t - c.start; return { k: smooth((u - 0.45) / 0.55) * (1 - smooth((u - c.duration + 0.75) / 0.45)), s: sin(p.heading) < 0 ? -1 : 1 }; } }
  return { k: 0, s: 1 };
}
export const seatNear = (scene: Scene, x: number, z: number) => scene.things?.some(q => q.kind === 'leafseat' && abs(q.x - x) < 0.5 && abs(q.z - z) < 0.5) ?? false;

type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
export class Seats {
  group = new THREE.Group(); private pool: { shade: Card; top: Card; low: Card; key: string }[] = []; private maps?: THREE.CanvasTexture[];
  private make() {
    this.maps ??= [sheet(c => { c.filter = `blur(${0.012 * DOT}px)`; edge(c); c.fillStyle = 'rgba(92,58,22,.5)'; c.fill(); }), sheet(c => draw(c, false)), sheet(c => draw(c, true))];
    const card = (map: THREE.Texture, side: THREE.Side, geo: THREE.PlaneGeometry) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side, transparent: true, toneMapped: false, fog: false, depthWrite: false })); m.frustumCulled = false; this.group.add(m); return m; }, geo = new THREE.PlaneGeometry(W, D, NX, NZ).rotateX(-PI / 2);
    const s = { shade: card(this.maps[0], THREE.FrontSide, new THREE.PlaneGeometry(W, D).rotateX(-PI / 2)), top: card(this.maps[1], THREE.FrontSide, geo), low: card(this.maps[2], THREE.BackSide, geo), key: '' }; this.pool.push(s); return s;
  }
  update(scene: Scene, t: number, tint: number) {
    let n = 0;
    for (const q of scene.things ?? []) {
      if (q.kind !== 'leafseat') continue; const s = this.pool[n] ?? this.make(), { k, s: side } = liftOf(q, scene, t), size = q.size ?? 1, over = scene.set === 'garden' ? -0.5 : -2; n++;
      const key = k.toFixed(3) + side; if (key !== s.key) { // the corner rolls up round a line across it
        s.key = key; const g = s.top.geometry, p = g.attributes.position, bend = 0.05 + 0.5 * k, r = lerp(0.6, 0.17, k), dx = -side * 0.8, dz = -0.6; // towards the middle of the leaf
        const cx = (side * SEAT.w) / 2, cz = SEAT.d / 2; for (let i = 0; i < p.count; i++) { const x0 = -W / 2 + ((i % (NX + 1)) / NX) * W, z0 = -D / 2 + (Math.floor(i / (NX + 1)) / NZ) * D, far = bend - ((x0 - cx) * dx + (z0 - cz) * dz); if (k < 0.002 || far <= 0) p.setXYZ(i, x0, 0, z0); else { const a = min(far / r, 2.1), rest = max(0, far - 2.1 * r), out = r * sin(a) + rest * cos(a), up = r * (1 - cos(a)) + rest * sin(a); p.setXYZ(i, x0 + dx * (far - out), up, z0 + dz * (far - out)); } } p.needsUpdate = true;
      }
      for (const [m, o] of [[s.shade, over], [s.top, over + 0.1], [s.low, over + 0.2]] as [Card, number][]) { m.visible = true; m.renderOrder = o; m.material.color.setHex(tint, THREE.LinearSRGBColorSpace); m.position.set(q.x, 0.008, q.z); m.rotation.y = q.turned ?? 0; m.scale.set((q.flip ? -1 : 1) * size, size, size); }
      s.shade.position.x += 0.02; s.shade.position.z += 0.05; s.shade.scale.multiplyScalar(1.03);
    }
    for (let i = n; i < this.pool.length; i++) for (const m of [this.pool[i].shade, this.pool[i].top, this.pool[i].low]) m.visible = false;
  }
}
