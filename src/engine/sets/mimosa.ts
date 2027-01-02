// The touch-me-not (തൊട്ടാവാടി), after "Touch-me-not" with open leaves, with folded leaves and its flower on the user's sheet of seeds and garden things.
// Every leaf is a stalk with small pairs. Touched, the pairs fold forward one after the other and the whole leaf sinks; left alone it opens again, slowly.
// What its leaves do is written in `leaves`: [second, how long, 'fold' or 'open', which ones (all without)]. Seconds before the scene count too, so a cut shows the same plant.
// Here as well: a patch of sunlight that wanders over the grass, to show that time goes by.
import * as THREE from 'three';
import { clamp, lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const { sin, cos, PI, max, min, exp, round } = Math, INK = 'rgb(44,70,30)';
/** The six leaves: where on the stem they grow, where their stalk ends, the way they point open and folded (radians, up is a quarter turn), how long they are. y is up. */
const LEAVES: { from: Q; to: Q; open: number; shut: number; long: number }[] = [
  { from: [0, 0.24], to: [-0.17, 0.42], open: 2.72, shut: 4.2, long: 0.43 }, { from: [0.01, 0.24], to: [0.18, 0.42], open: 0.42, shut: -1.06, long: 0.43 },
  { from: [0, 0.16], to: [-0.14, 0.25], open: 3.32, shut: 4.35, long: 0.38 }, { from: [0.01, 0.16], to: [0.15, 0.25], open: -0.18, shut: -1.2, long: 0.38 },
  { from: [0, 0.4], to: [-0.07, 0.55], open: 2.06, shut: 4.0, long: 0.39 }, { from: [0.01, 0.4], to: [0.08, 0.55], open: 1.08, shut: -0.86, long: 0.39 },
];
/** The height of the plant and how far its leaves reach, for friends who touch it; the flower's middle. */
export const MIMOSA = { wide: 1.24, tall: 0.95, bloom: [0.03, 0.86] as Q };
const PAIRS = 9;
/** How far leaf i is folded (0 open, 1 folded) at second t, and whether it is opening. */
export function foldAt(q: Thing, i: number, t: number): number {
  let k = 0;
  for (const [from, sec, what, which] of [...(q.leaves ?? [])].sort((a, b) => a[0] - b[0])) { if (which && !which.includes(i)) continue; const u = clamp((t - from) / max(0.05, sec), 0, 1); if (t < from) break; k = what === 'fold' ? max(k, u) : min(k, 1 - u); }
  return k;
}
/** A touch makes the plant shiver a little. */
const shiver = (q: Thing, t: number) => (q.leaves ?? []).reduce((s, [from, , what]) => (what === 'fold' && t > from && t < from + 1.2 ? s + 0.05 * exp(-(t - from) * 4) * sin((t - from) * 19) : s), 0);

function leaflet(c: Pen, x: number, y: number, a: number, l: number, w: number, fill: string, light: string) {
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.2, -w * 1.15, l * 0.8, -w, l, 0); c.bezierCurveTo(l * 0.8, w, l * 0.2, w * 1.15, 0, 0); c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.0085; c.stroke();
  c.beginPath(); c.moveTo(l * 0.14, 0); c.lineTo(l * 0.84, 0); c.strokeStyle = light; c.lineWidth = w * 0.3; c.stroke(); c.restore();
}
const tone = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => round(lerp(v, b[i], k))).join(',')})`;
function stalk(c: Pen, from: Q, bend: Q, to: Q, wide: number, fill = 'rgb(124,160,66)') { for (const [col, w] of [[INK, wide + 0.016], [fill, wide]] as [string, number][]) { c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(...bend, ...to); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } }
/** One leaf; y is down in here. */
function leaf(c: Pen, i: number, k: number) {
  const L = LEAVES[i], side = i % 2 ? 1 : -1, sink = smooth((k - 0.35) / 0.65), a = -lerp(L.open, L.shut, sink), to: Q = [L.to[0] + side * 0.035 * sink, -(L.to[1] - 0.02 * sink)], from: Q = [L.from[0], -L.from[1]];
  stalk(c, from, [lerp(from[0], to[0], 0.55), to[1] - 0.05 * sink], to, 0.017);
  const long = L.long * lerp(1, i === 2 || i === 3 ? 0.56 : 0.74, sink), bow = side * 0.3 * (0.35 + 0.65 * sink), at = (u: number): [number, number, number] => { const n = 8; let x = to[0], y = to[1]; for (let j = 0; j < n; j++) { const b = a + bow * ((j + 0.5) / n) * u; x += (cos(b) * long * u) / n; y += (sin(b) * long * u) / n; } return [x, y, a + bow * u]; };
  c.beginPath(); for (let j = 0; j <= 10; j++) { const [x, y] = at(j / 10); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = INK; c.lineWidth = 0.02; c.stroke(); c.strokeStyle = 'rgb(134,170,72)'; c.lineWidth = 0.009; c.stroke();
  // the pairs close from the tip, where the leaf was touched, towards the stem
  const shade = i === 2 || i === 3 ? 0.14 : 0;
  for (const s of [-1, 1]) for (let j = 0; j < PAIRS; j++) { // base first, so that folded pairs lie over each other like tiles
    const v = (j + 0.6) / PAIRS, [x, y, b] = at(v), shut = smooth((k * 1.5 - (1 - v) * 0.75) / 0.5), size = (0.72 + 0.5 * sin(PI * (0.14 + 0.72 * v))) * 0.112;
    leaflet(c, x, y, b + s * lerp(1.12 - 0.3 * v, 0.3, shut), size * lerp(1, 1.06, shut), size * lerp(0.235, 0.2, shut), tone([92 - 90 * shade, 168 - 120 * shade, 66], [134, 166, 96], shut), shut > 0.5 ? 'rgba(206,222,160,.55)' : 'rgba(196,232,120,.7)');
  }
  const [x, y, b] = at(1); leaflet(c, x, y, b, 0.075, 0.016, tone([106, 182, 72], [134, 166, 96], smooth(k * 3)), 'rgba(196,232,120,.6)');
}
/** The round fluffy flower: many fine pink threads with a small ball at the end of each. */
function bloom(c: Pen, x: number, y: number, r: number) {
  const N = 62; c.save(); c.translate(x, y); c.lineCap = 'round';
  const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, 'rgb(226,118,166)'); g.addColorStop(0.7, 'rgb(244,150,190)'); g.addColorStop(1, 'rgba(250,176,206,.75)'); c.beginPath(); c.arc(0, 0, r * 0.84, 0, 7); c.fillStyle = g; c.fill();
  for (const pass of [0, 1]) for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI + 0.04 * sin(i * 5.1), l = r * (0.86 + 0.16 * (0.5 + 0.5 * sin(i * 2.7))), p: Q = [cos(a) * l, sin(a) * l]; c.beginPath(); c.moveTo(cos(a) * r * 0.2, sin(a) * r * 0.2); c.lineTo(...p); c.strokeStyle = pass ? (i % 2 ? 'rgb(250,178,208)' : 'rgb(240,138,182)') : 'rgb(176,70,118)'; c.lineWidth = pass ? 0.0085 : 0.015; c.stroke(); if (i % 2) { c.beginPath(); c.arc(...p, pass ? 0.0085 : 0.013, 0, 7); c.fillStyle = pass ? 'rgb(255,206,226)' : 'rgb(168,62,110)'; c.fill(); } }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI + 0.2, l = r * (0.24 + 0.16 * (i % 3)); c.beginPath(); c.arc(cos(a) * l, sin(a) * l, 0.0095, 0, 7); c.fillStyle = 'rgb(255,222,236)'; c.fill(); }
  c.beginPath(); c.arc(0, 0, r * 0.13, 0, 7); c.fillStyle = 'rgb(226,184,122)'; c.fill(); c.restore();
}
/** The whole plant, its foot at (0, 0), y down. folds: how far each leaf is folded. */
export function mimosa(c: Pen, folds: number[], flower: boolean, lean = 0) {
  c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.ellipse(0, 0.005, 0.2, 0.045, 0, 0, 7); c.fillStyle = 'rgb(150,104,62)'; c.fill(); c.strokeStyle = 'rgb(92,58,32)'; c.lineWidth = 0.012; c.stroke(); c.beginPath(); c.ellipse(-0.05, -0.008, 0.1, 0.015, 0, 0, 7); c.fillStyle = 'rgba(206,158,104,.7)'; c.fill();
  c.save(); c.transform(1, 0, -lean, 1, 0, 0);
  if (flower) stalk(c, [0.005, -0.38], [0.0, -0.6], [MIMOSA.bloom[0], -MIMOSA.bloom[1] + 0.08], 0.018);
  for (const i of [4, 5, 0, 1]) leaf(c, i, folds[i]);
  stalk(c, [0, 0], [-0.015, -0.2], [0.005, -0.41], 0.03); for (const i of [2, 3]) leaf(c, i, folds[i]);
  if (flower) bloom(c, MIMOSA.bloom[0], -MIMOSA.bloom[1], 0.155);
  c.restore();
}

type Mesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const DOT = 640, W = 1.44, UP = 1.1, LOW = 0.34; // room for the folded leaves and the earth
export class Mimosas {
  group = new THREE.Group(); private pool: { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: Mesh; blot: THREE.Mesh; key: string }[] = []; private sun?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private make() {
    const e = document.createElement('canvas'); e.width = round(W * DOT); e.height = round((UP + LOW) * DOT); const map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, UP + LOW).translate(0, (UP - LOW) / 2, 0), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false })), blot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x3f6a26, transparent: true, opacity: 0.3, toneMapped: false, depthWrite: false }));
    mesh.frustumCulled = blot.frustumCulled = false; blot.renderOrder = -0.6; this.group.add(blot, mesh); const s = { e, map, mesh, blot, key: '' }; this.pool.push(s); return s;
  }
  update(scene: Scene, t: number, tint: number) {
    let n = 0; const lawn = scene.set === 'garden';
    for (const q of scene.things ?? []) if (q.kind === 'touchmenot') {
      const s = this.pool[n] ?? this.make(), folds = LEAVES.map((_, i) => foldAt(q, i, t)), lean = shiver(q, t), k = q.size ?? 1, key = [...folds, lean].map(v => v.toFixed(3)).join() + Boolean(q.flower); n++;
      if (key !== s.key) { s.key = key; const c = s.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.e.width, s.e.height); c.setTransform(DOT, 0, 0, DOT, (W / 2) * DOT, UP * DOT); mimosa(c, folds, Boolean(q.flower), lean); s.map.needsUpdate = true; }
      s.mesh.visible = s.blot.visible = true; s.mesh.material.depthTest = !lawn; s.mesh.material.color.setHex(tint, THREE.LinearSRGBColorSpace); s.mesh.position.set(q.x, 0, q.z); s.mesh.scale.set((q.flip ? -1 : 1) * k, k, 1); s.blot.position.set(q.x + 0.03, 0.007, q.z + 0.02); s.blot.scale.set(0.46 * k, 1, 0.11 * k);
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].mesh.visible = this.pool[i].blot.visible = false;
    this.light(scene, t, lawn);
  }
  /** Soft bands of sunlight that wander over the grass from the left to the right. */
  private light(scene: Scene, t: number, lawn: boolean) {
    const q = scene.things?.find(o => o.kind === 'sunpatch'), from = q?.show?.start ?? 0, sec = q?.show?.sec ?? scene.duration, u = (t - from) / max(0.1, sec), k = q ? smooth(u / 0.2) * smooth((1 - u) / 0.2) : 0;
    if (!this.sun) { if (!q) return; const e = document.createElement('canvas'); e.width = 1024; e.height = 512; const c = e.getContext('2d')!; for (const [x, w, a] of [[330, 150, 0.95], [560, 90, 0.75], [745, 120, 0.85]]) { c.save(); c.translate(x, 256); c.transform(1, 0, -0.5, 1, 0, 0); c.scale(w, 236); const g = c.createRadialGradient(0, 0, 0.25, 0, 0, 1); g.addColorStop(0, `rgba(255,240,150,${a})`); g.addColorStop(1, 'rgba(255,236,140,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; this.sun = new THREE.Mesh(new THREE.PlaneGeometry(8, 5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false, fog: false, depthWrite: false })); this.sun.frustumCulled = false; this.group.add(this.sun); }
    this.sun.visible = k > 0.003; if (!this.sun.visible || !q) return; this.sun.renderOrder = lawn ? -0.8 : -2.2; this.sun.material.opacity = 0.95 * k; const s = q.size ?? 1; this.sun.scale.set(s, 1, s); this.sun.position.set(q.x + (q.flip ? -1 : 1) * lerp(-3.4, 3.4, clamp(u, 0, 1)) * s, 0.009, q.z);
  }
}
