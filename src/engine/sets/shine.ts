// Draws the shiny piece of metal with the faces of those who look into it, and the bright spot that the sunlight throws from it onto the ground.
import * as THREE from 'three';
import { DESIGNS } from '../cast';
import { facePicture } from '../flat';
import type { Pose } from '../pose';
import { beamAt, spotOf, tiltAt } from '../shine';
import { clamp, smooth, type CharKey, type Scene, type Thing } from '../types';
import { paper, type Sheet } from './life';

type Pen = CanvasRenderingContext2D; const { sin, cos, abs, PI } = Math;
export interface Looker { id: string; char: CharKey; s: { x: number; z: number; pose: Pose } }
const RX = 0.31, RY = 0.235; // its half width and height, in cat-lengths, as it leans in the sand
/** A smooth roundish shape, like a pebble: nothing on it is sharp. */
const pebble = (c: Pen, k: number, dy = 0) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * PI, r = 1 + 0.03 * cos(2 * a + 0.6) + 0.022 * cos(3 * a - 0.4); c[i ? 'lineTo' : 'moveTo'](cos(a) * RX * k * r, sin(a) * RY * k * r + dy); } c.closePath(); };
const star = (c: Pen, x: number, y: number, r: number, a: number) => { if (r < 0.004 || a < 0.02) return; c.save(); c.translate(x, y); c.globalAlpha *= a; c.beginPath(); for (let i = 0; i < 8; i++) { const v = (i * PI) / 4 - PI / 2, k = i % 2 ? r * 0.2 : r; c[i ? 'lineTo' : 'moveTo'](cos(v) * k, sin(v) * k); } c.closePath(); c.fillStyle = '#fff'; c.shadowColor = 'rgba(255,240,170,.9)'; c.shadowBlur = 12; c.fill(); c.restore(); };

export class Shine {
  group = new THREE.Group(); private ground = paper(-2, true); private near = paper(0.5, true); private v = new THREE.Vector3();
  constructor() { this.group.add(this.ground.mesh, this.near.mesh); }
  private open(s: Sheet, w: number, h: number, cam: THREE.Camera, x: number, z: number) { const c = s.pen; if (!s.used) { if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; s.map.dispose(); } s.used = true; s.map.needsUpdate = true; s.mesh.visible = true; s.mesh.material.uniforms.deep.value = this.v.set(x, 0, z).project(cam).z; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; } return c; }
  update(scene: Scene, t: number, tint: number, cam: THREE.PerspectiveCamera, who: Looker[], w: number, h: number) {
    this.ground.used = this.near.used = false; const list = (scene.things ?? []).filter(q => q.kind === 'shiny'); if (list.length) { cam.updateMatrixWorld(); for (const s of [this.ground, this.near]) s.mesh.material.uniforms.tint.value.setHex(tint, THREE.LinearSRGBColorSpace); }
    for (const q of list) this.one(scene, q, t, cam, who, w, h);
    for (const s of [this.ground, this.near]) if (!s.used) s.mesh.visible = false;
  }
  private one(scene: Scene, q: Thing, t: number, cam: THREE.PerspectiveCamera, who: Looker[], w: number, h: number) {
    const at = (x: number, y: number, z: number): [number, number] => { const p = this.v.set(x, y, z).project(cam); return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h]; }, size = q.size ?? 1, tilt = tiltAt(q, scene, t), way = q.flip ? -1 : 1;
    // the bright spot, flat on the ground and behind everybody's feet
    const p = spotOf(q, tilt), c = this.open(this.ground, w, h, cam, q.x, Math.min(q.z, ...who.map(o => o.s.z)) - 0.35), O = at(p.x, 0, p.z), X = at(p.x + 0.42 * size, 0, p.z), Z = at(p.x, 0, p.z + 0.42 * size), bright = 0.93 + 0.07 * sin(t * 5.3) * sin(t * 2.1);
    const foot = at(q.x, 0.05, q.z), M = at(q.x, RY * size, q.z), one = abs(at(q.x + 1, 0, q.z)[0] - foot[0]), beam = beamAt(q, t);
    if (beam > 0.01) { // the way of the light: down from the sun to the metal, and from there to the ground
      const strip = (a: [number, number], b: [number, number], wa: number, wb: number, from: string, to: string) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, g = c.createLinearGradient(...a, ...b); g.addColorStop(0, from); g.addColorStop(0.55, to); g.addColorStop(1, to.replace(/[\d.]+\)$/, '0)')); c.beginPath(); c.moveTo(a[0] + nx * wa, a[1] + ny * wa); c.lineTo(b[0] + nx * wb, b[1] + ny * wb); c.lineTo(b[0] - nx * wb, b[1] - ny * wb); c.lineTo(a[0] - nx * wa, a[1] - ny * wa); c.closePath(); c.fillStyle = g; c.fill(); };
      const S: [number, number] = [M[0] - way * 1.5 * one, M[1] - 4.6 * one]; c.save(); c.globalAlpha = beam; strip(S, M, 0.34 * one, 0.2 * one, 'rgba(255,244,170,.15)', 'rgba(255,242,150,.72)'); strip(M, O, 0.16 * one, 0.3 * one, 'rgba(255,248,180,.85)', 'rgba(255,244,160,.45)');
      const dots = (a: [number, number], b: [number, number], n: number) => { for (let i = 0; i < n; i++) { const u = (t * 0.55 + i / n) % 1, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, dir = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(x, y); c.rotate(dir); c.globalAlpha = beam * Math.min(1, u * 5, (1 - u) * 5); c.strokeStyle = 'rgba(240,164,40,.95)'; c.lineWidth = 0.035 * one; c.beginPath(); c.moveTo(-0.07 * one, -0.07 * one); c.lineTo(0, 0); c.lineTo(-0.07 * one, 0.07 * one); c.stroke(); c.restore(); } }; dots(S, M, 6); dots(M, O, 3); c.restore();
    }
    c.save(); c.transform(X[0] - O[0], X[1] - O[1], Z[0] - O[0], Z[1] - O[1], O[0], O[1]); c.rotate(0.3 * tilt); c.scale(1 + 0.16 * abs(tilt), 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.3); g.addColorStop(0, `rgba(255,255,248,${bright})`); g.addColorStop(0.42, `rgba(255,253,214,${0.96 * bright})`); g.addColorStop(0.62, `rgba(255,240,140,${0.82 * bright})`); g.addColorStop(0.8, `rgba(255,226,100,${0.38 * bright})`); g.addColorStop(1, 'rgba(255,224,100,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.3, 0, 7); c.fill(); c.restore();
    // the soft shadow under the metal, then the metal itself
    c.save(); c.translate(...foot); c.scale(one * size, one * size); c.fillStyle = 'rgba(92,62,34,.35)'; c.beginPath(); c.ellipse(way * 0.05, 0.03, RX * 1.12, 0.07, 0, 0, 7); c.fill(); c.restore();
    const d = this.open(this.near, w, h, cam, q.x, q.z + 0.25), foot2 = at(q.x, 0, q.z); d.save(); d.translate(foot2[0], foot2[1] - 0.02 * one); d.scale(one * size, one * size); d.rotate(tilt * 0.3 * way); d.translate(0, -RY); d.scale(1, 1 + 0.05 * tilt);
    pebble(d, 1, 0.028); d.fillStyle = 'rgb(120,130,146)'; d.fill(); d.strokeStyle = 'rgb(66,74,92)'; d.lineWidth = 0.017; d.stroke(); // its thick, round edge
    pebble(d, 1); const m = d.createLinearGradient(-RX, -RY, RX, RY); for (const [s, col] of [[0, 'rgb(250,252,255)'], [0.3, 'rgb(202,214,228)'], [0.5, 'rgb(236,243,250)'], [0.72, 'rgb(178,192,210)'], [1, 'rgb(222,230,240)']] as [number, string][]) m.addColorStop(clamp(s + 0.1 * tilt * (s > 0 && s < 1 ? 1 : 0), 0, 1), col); d.fillStyle = m; d.fill(); d.stroke();
    d.save(); pebble(d, 0.88); d.clip(); const sky = d.createLinearGradient(0, -RY, 0, RY); sky.addColorStop(0, 'rgba(176,222,246,.95)'); sky.addColorStop(0.55, 'rgba(222,240,248,.9)'); sky.addColorStop(0.62, 'rgba(188,214,150,.8)'); sky.addColorStop(1, 'rgba(222,196,146,.85)'); d.fillStyle = sky; d.fillRect(-1, -1, 2, 2);
    const see = who.map(o => { const a = scene.actors.find(v => v.id === o.id), k = a?.clips.find(v => v.face === 'shiny' && t >= v.start - 0.03 && t < v.start + v.duration + 0.03), before = k && a?.clips.some(v => v.face === 'shiny' && abs(v.start + v.duration - k.start) < 0.1); return { o, a: k ? (before || k.start < 0.05 ? 1 : smooth((t - k.start) / 0.3)) : 0 }; }).filter(o => o.a > 0.02 && Math.hypot(o.o.s.x - q.x, o.o.s.z - q.z) < 1.75 * Math.max(1, size)).sort((a, b) => a.o.s.x - b.o.s.x);
    see.forEach(({ o, a }, i) => { const n = see.length, k = (n > 1 ? 0.2 : 0.265) * (DESIGNS[o.char].scale < 0.8 ? 0.94 : 1.06), x = (n > 1 ? (i - (n - 1) / 2) * 0.27 : 0) - 0.05 * tilt; d.save(); d.globalAlpha = a; d.translate(x, 0.02 + 0.01 * sin(t * 2 + i)); d.scale(k * 1.1, k); facePicture(d, o.char, o.s.pose, t, i % 2 === 1); d.restore(); });
    d.fillStyle = 'rgba(214,230,246,.16)'; d.fillRect(-1, -1, 2, 2); d.save(); d.rotate(-0.5); d.fillStyle = 'rgba(255,255,255,.34)'; d.fillRect(-0.24 + 0.16 * tilt, -1, 0.055, 2); d.fillStyle = 'rgba(255,255,255,.2)'; d.fillRect(-0.155 + 0.16 * tilt, -1, 0.022, 2); d.restore(); d.restore();
    pebble(d, 0.88); d.strokeStyle = 'rgba(255,255,255,.85)'; d.lineWidth = 0.011; d.stroke();
    const tw = (n: number, every: number) => { const u = ((t + n) % every) / 0.7; return u < 1 ? sin(u * PI) : 0; }; star(d, -0.2, -0.17, 0.12 * tw(0, 1.9), 1); star(d, 0.21, -0.1, 0.08 * tw(1.1, 2.3), 0.95); d.restore();
  }
}
