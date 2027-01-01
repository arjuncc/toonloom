// A breeze one can see: a pinwheel that turns, dry leaves that fly while the breeze blows, and little puffs of air when
// somebody blows. The pinwheel follows the user's sheets (festival curios and outdoor props); the leaves are the dry ones of the brook.
// The pinwheel turns while a "breeze" of the scene blows, while its own times run, and while a friend near it blows or flaps.
// Everything is worked out from the second of the scene, and every turn ends where it began, so a cut never shows a jump.
import * as THREE from 'three';
import { headAt } from '../evaluate';
import { clamp, lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const { sin, cos, PI, max, min, round, floor, hypot, abs } = Math;
/** How long the stick is and how far the tips reach, in cat-lengths. */
export const WHEEL = { stick: 0.63, r: 0.38 };
const UP = 0.4, DOWN = 0.9; // seconds to come into swing and to stop

/** [from, seconds, turns a second] */
type Gust = [number, number, number];
function join(list: Gust[]): Gust[] {
  const out: Gust[] = [];
  for (const g of [...list].sort((a, b) => a[0] - b[0])) { const last = out[out.length - 1]; if (last && g[0] <= last[0] + last[1] + 0.05) { last[1] = max(last[1], g[0] + g[1] - last[0]); last[2] = max(last[2], g[2]); } else out.push([...g] as Gust); }
  return out;
}
/** Friends who blow beside this spot, with the seconds in which the air comes out. */
function blowers(scene: Scene, q: Thing) {
  return scene.actors.flatMap(a => a.clips.filter(c => (c.action === 'puffair' || (c.action === 'flap' && a.char === 'kunju')) && hypot(a.at.x - q.x, a.at.z - q.z) < 3.4).map(c => ({ a, from: c.start + 0.45, sec: max(0.3, c.duration - 0.45), flap: c.action === 'flap' })));
}
/** How far the pinwheel has turned, and how fast (turns a second). */
export function spinAt(scene: Scene, q: Thing, t: number): { turn: number; speed: number } {
  const all: Gust[] = [...(scene.things ?? []).filter(o => o.kind === 'breeze').flatMap(o => (o.gusts ?? []).map(([a, s]): Gust => [a + LATER, s, 1.2])), ...(q.gusts ?? []).map(([a, s]): Gust => [a, s, 1.2]), ...blowers(scene, q).map((b): Gust => [b.from, b.sec, 1.8])];
  let turn = 0, speed = 0;
  for (const [from, sec, rate] of join(all)) {
    const u = t - from; if (u <= 0) continue;
    const up = min(UP, sec / 3), down = min(DOWN, sec / 2), n = max(1, round((sec - (up + down) / 2) * rate)), v = n / (sec - (up + down) / 2);
    if (u >= sec) turn += n; else if (u < up) { turn += (v * u * u) / (2 * up); speed = (v * u) / up; } else if (u > sec - down) { const w = sec - u; turn += n - (v * w * w) / (2 * down); speed = (v * w) / down; } else { turn += v * (u - up / 2); speed = v; }
  }
  return { turn, speed };
}

// ------------------------------------------------------------------ the pinwheel
const INK = 'rgb(74,40,26)';
const SAILS: [string, string, string][] = [['rgb(250,196,44)', 'rgb(255,226,110)', 'rgb(232,164,28)'], ['rgb(96,176,70)', 'rgb(146,212,104)', 'rgb(70,142,52)'], ['rgb(232,82,70)', 'rgb(250,134,116)', 'rgb(196,56,52)'], ['rgb(66,152,206)', 'rgb(122,196,236)', 'rgb(46,118,172)']];
/** One sail of folded paper that points up and to the right, the tips 1 from the middle: the sail itself and the part bent back to the pin. */
function sail(c: Pen, i: number) {
  const [main, light, shade] = SAILS[i];
  const all = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(-0.27, -0.34); c.quadraticCurveTo(-0.14, -0.55, 0.22, -0.66); c.quadraticCurveTo(0.55, -0.72, 0.96, -0.56); c.lineTo(0.4, -0.22); c.closePath(); };
  all(); c.fillStyle = main; c.fill();
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.02, -0.36, 0.22, -0.66); c.quadraticCurveTo(0.36, -0.52, 0.34, -0.36); c.quadraticCurveTo(0.2, -0.2, 0, 0); c.fillStyle = shade; c.fill();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-0.27, -0.34); c.quadraticCurveTo(-0.14, -0.55, 0.22, -0.66); c.quadraticCurveTo(0.02, -0.36, 0, 0); c.fillStyle = light; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.04; c.stroke();
  all(); c.strokeStyle = INK; c.lineWidth = 0.055; c.stroke();
}
function wheel(c: Pen, angle: number) { for (let i = 0; i < 4; i++) { c.save(); c.rotate(angle + (i * PI) / 2); sail(c, i); c.restore(); } }
/** The whole toy, its foot at (0, 0), y down as on a canvas. */
function pinwheel(c: Pen, turn: number, speed: number) {
  const H = WHEEL.stick, R = WHEEL.r, angle = turn * 2 * PI;
  c.lineCap = c.lineJoin = 'round';
  for (const [col, wd] of [[INK, 0.062], ['rgb(208,156,88)', 0.042], ['rgb(240,200,132)', 0.014]] as [string, number][]) { c.beginPath(); c.moveTo(0.05, -0.01); c.quadraticCurveTo(0.02, -H * 0.5, 0, -H); c.strokeStyle = col; c.lineWidth = wd; c.stroke(); }
  c.save(); c.translate(0, -H); c.scale(R, R);
  const fast = clamp((speed - 0.25) / 1.2, 0, 1);
  if (fast > 0) for (const [back, a] of [[0.34, 0.2], [0.18, 0.34]]) { c.globalAlpha = a * fast; wheel(c, angle - back * fast); }
  c.globalAlpha = 1; wheel(c, angle);
  if (fast > 0) for (let i = 0; i < 3; i++) { const a = angle * 0.83 + (i * 2 * PI) / 3; c.beginPath(); c.arc(0, 0, 1.14, a, a + 0.7); c.strokeStyle = `rgba(255,255,255,${0.9 * fast})`; c.lineWidth = 0.06; c.stroke(); c.strokeStyle = `rgba(90,130,160,${0.45 * fast})`; c.lineWidth = 0.022; c.stroke(); }
  c.beginPath(); c.arc(0, 0, 0.14, 0, 7); c.fillStyle = 'rgb(246,236,220)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.05; c.stroke(); c.beginPath(); c.arc(-0.035, -0.04, 0.045, 0, 7); c.fillStyle = 'rgb(255,255,255)'; c.fill();
  c.restore();
}

// ------------------------------------------------------------------ the leaves
const DRY: [string, string][] = [['rgb(214,128,44)', 'rgb(240,176,72)'], ['rgb(206,158,44)', 'rgb(244,204,86)'], ['rgb(168,92,40)', 'rgb(214,136,62)']];
/** A dry leaf, 1 half as long. */
function dry(c: Pen, i: number) {
  const [deep, light] = DRY[i % 3];
  c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.95, 0); c.bezierCurveTo(-0.6, -0.62, 0.3, -0.6, 1, -0.06); c.bezierCurveTo(0.45, 0.5, -0.5, 0.66, -0.95, 0); const g = c.createLinearGradient(-0.9, -0.4, 0.9, 0.4); g.addColorStop(0, light); g.addColorStop(1, deep); c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.11; c.stroke();
  c.beginPath(); c.moveTo(-1.18, 0.07); c.quadraticCurveTo(-0.2, -0.06, 0.82, -0.05); for (const x of [-0.45, -0.05, 0.33]) { c.moveTo(x, -0.04); c.lineTo(x + 0.22, -0.3); c.moveTo(x + 0.06, -0.03); c.lineTo(x + 0.26, 0.24); } c.lineWidth = 0.07; c.stroke();
}
/** The leaves that lie beside the pinwheel: across from it, to the front, turned by, half as long. */
const LYING: [number, number, number, number][] = [[-0.55, 0.5, 0.3, 0.17], [-0.28, 0.8, -0.5, 0.15], [-0.1, 1.05, 2.6, 0.16]];
/** The ones that come across: how high, how far to the front, their half length. */
const PASS: [number, number, number][] = [[2.25, 0.25, 0.2], [2.55, -0.1, 0.17], [2.05, 0.5, 0.18]]; // above the heads, so that none flies across a face
const ACROSS = 1.9, EVERY = 0.55, LATER = 0.35; // LATER: the lying leaves lift first, then the pinwheel starts
/** A lying leaf: how high it is, how far it has gone to the side and how it is turned. */
function lifted(gusts: [number, number][], i: number, t: number) {
  let up = 0, side = 0, spin = 0;
  for (const [from, sec] of gusts) { const u = t - from - 0.12 * i; if (u <= 0 || u >= sec + 0.5) continue; const k = smooth(u / 0.5) * smooth((sec + 0.5 - u) / 0.8), w = u * (4.2 + 0.5 * i) + i * 2; up += k * (0.2 + 0.06 * i + 0.13 * sin(w)); side += k * 0.34 * sin(w * 0.55 + i); spin += k * (1.3 * sin(w * 0.9) + 0.5 * sin(w * 2.1)); }
  return { up: max(0, up), side, spin };
}

type Mesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
interface Sheet { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: Mesh }
export class Breezes {
  group = new THREE.Group(); private sheets: Sheet[] = []; private n = 0; private eye = { x: 0, y: 3, z: 10 }; private tint = 0xffffff; /** the cartoon garden has a real lawn that would cut off whatever stands on it */ private lawn = false;
  /** A card that stands at z and shows the part x0..x1, y0..y1 (y up) of the picture that is right at z. */
  private live(x0: number, x1: number, y0: number, y1: number, z: number, over: number, draw: (c: Pen) => void, dot = 560) {
    let s = this.sheets[this.n++];
    if (!s) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false })); mesh.frustumCulled = false; this.group.add(mesh); this.sheets.push((s = { e, map, mesh })); }
    const w = round((x1 - x0) * dot), h = round((y1 - y0) * dot); if (s.e.width !== w || s.e.height !== h) { s.e.width = w; s.e.height = h; s.map.dispose(); }
    const c = s.e.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(dot, 0, 0, dot, -x0 * dot, y1 * dot); draw(c); s.map.needsUpdate = true;
    const m = s.mesh; m.visible = true; m.material.depthTest = !this.lawn; m.renderOrder = over; m.material.color.setHex(this.tint, THREE.LinearSRGBColorSpace); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.scale.set(x1 - x0, y1 - y0, 1);
  }
  private leaf(x: number, y: number, z: number, r: number, turn: number, flat: number, i: number, over: number) {
    const m = r * 1.45;
    this.live(x - m, x + m, y - m, y + m, z, over, c => { c.translate(x, -y); c.scale(1, flat); c.rotate(turn); c.scale(r, r); dry(c, i); });
  }
  update(scene: Scene, t: number, tint: number, eye: { x: number; y: number; z: number }) {
    this.n = 0; this.tint = tint; this.lawn = scene.set === 'garden'; this.eye = { x: eye.x, y: eye.y, z: eye.z };
    const all = scene.things ?? [], wheels = all.filter(q => q.kind === 'pinwheel');
    for (const q of wheels) {
      const k = q.size ?? 1, foot = this.ground(scene, q), { turn, speed } = spinAt(scene, q, t), top = foot + (WHEEL.stick + WHEEL.r * 1.2) * k, half = WHEEL.r * 1.25 * k;
      this.live(q.x - half, q.x + half, foot - 0.04 * k, top, q.z, 0, c => { c.translate(q.x, -foot); c.scale(k, k); pinwheel(c, turn, speed); }, 620);
      this.puffs(scene, q, t, foot + WHEEL.stick * k);
    }
    for (const q of all) if (q.kind === 'breeze') {
      const gusts = q.gusts ?? [], way = q.flip ? -1 : 1, k = q.size ?? 1;
      LYING.forEach(([dx, dz, turn, r], i) => {
        const l = lifted(gusts, i, t), x = q.x + (dx + l.side) * way * k, z = q.z + dz, h = r * k * 0.4 + l.up * k, air = clamp(l.up / 0.25, 0, 1);
        this.leaf(x, h, z, r * k, turn + l.spin, lerp(0.55, 0.92, air), i, air > 0.3 ? 2 : 1);
      });
      for (const [from, sec] of gusts) for (let n = 0; ; n++) {
        const born = from + n * EVERY; if (born > from + sec - 1.4) break;
        const u = (t - born) / ACROSS; if (u <= 0 || u >= 1) continue;
        const [high, dz, r] = PASS[n % 3], x = q.x + (-3.5 + 7.8 * u) * way, y = high * k + 0.17 * sin(u * 13 + n * 2) - 0.12 * sin(u * PI);
        this.leaf(x, y, q.z + dz, r * k, (u * 9 + n) * way, 0.55 + 0.4 * abs(sin(u * 8 + n)), n, 3);
      }
    }
    for (let i = this.n; i < this.sheets.length; i++) this.sheets[i].mesh.visible = false;
  }
  /** On the little mound, if one is there. */
  private ground(scene: Scene, q: Thing) {
    let y = 0;
    for (const o of scene.things ?? []) if (o.kind === 'mound' && abs(o.z - q.z) < 0.5) { const s = o.size ?? 1, u = ((q.x - o.x) / (0.56 * s)) * (o.flip ? -1 : 1); if (u >= -1 && u <= 1) y = max(y, 0.6 * s * (u < -0.45 ? smooth((u + 1.02) / 0.5) : smooth((1 - u) / 1.42) ** 0.9) - 0.04); }
    return y;
  }
  /** Little curls of air from beside the mouth, or from Kunju's wings, in an arc over the heads to the pinwheel. */
  private puffs(scene: Scene, q: Thing, t: number, hub: number) {
    for (const b of blowers(scene, q)) {
      const u = t - b.from; if (u < 0 || u > b.sec) continue;
      const h = headAt(b.a, scene, t), d = q.x > h.x ? 1 : -1, sz = h.s, side = b.a.char === 'chikku', mx = h.x + d * (b.flap ? 0.36 : side ? 0.3 : 0.52) * sz, my = h.y - (b.flap ? 0.26 : 0.12) * sz, mz = h.z + 0.25;
      const tx = mx + d * max(0.36, d * (q.x - d * 0.52 - mx)), ty = hub + 0.1, len = abs(tx - mx), strong = smooth(u / 0.2) * smooth((b.sec - u) / 0.35); if (len <= 0.1 || strong <= 0) continue;
      const top = max(my, ty) + (b.flap ? 0.25 : clamp(len * 0.38, 0.15, 0.95)), cx = (mx + tx) / 2, cy = 2 * top - (my + ty) / 2;
      const n = len > 1.4 ? 4 : len > 0.6 ? 3 : 2, rate = len > 1.4 ? 0.95 : 1.5;
      const x0 = min(mx, tx) - 0.45, x1 = max(mx, tx) + 0.45, y0 = min(my, ty) - 0.45, y1 = top + 0.45;
      this.live(x0, x1, y0, y1, mz, 3, c => {
        c.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const p = (u * rate + i / n) % 1, m = floor(u * rate + i / n) + i, off = 0.05 * sin(m * 2.4), v = 1 - p;
          const x = v * v * mx + 2 * v * p * cx + p * p * tx, y = v * v * my + 2 * v * p * cy + p * p * ty + off, a = Math.atan2(-(2 * v * (cy - my) + 2 * p * (ty - cy)), 2 * v * (cx - mx) + 2 * p * (tx - cx)), r = lerp(0.08, 0.15, p);
          c.globalAlpha = strong * smooth(p / 0.1) * smooth((1 - p) / 0.25);
          for (const [col, wd] of [['rgba(70,116,156,.9)', 0.07], ['rgb(255,255,255)', 0.042]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.arc(x, -y, r, a - 1.25, a + 1.25); c.stroke(); c.beginPath(); c.moveTo(x - cos(a) * r * 1.3, -y - sin(a) * r * 1.3); c.lineTo(x - cos(a) * r * 0.1, -y - sin(a) * r * 0.1); c.stroke(); }
        }
        c.globalAlpha = 1;
      }, 300);
    }
  }
}
