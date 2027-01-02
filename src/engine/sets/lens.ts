// The round glass bowl of water. Whoever stands close behind it is seen about twice as large through the water, as through a magnifying glass;
// what looks out above the water or beside the glass keeps its real size. For that the picture is drawn once more without the bowl, much nearer,
// and laid into the water in rings: the middle is the largest, and towards the edge it bends. The glass has the colours of the jar on the user's sheet of kitchen things.
import * as THREE from 'three';
import { STONE } from '../float';
import { clamp, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const { sin, cos, PI, min, max, sqrt, ceil, asin, round } = Math, INK = 'rgb(74,112,136)';
/** Half as wide as the bowl at size 1, how high its middle is, and how high the water and the rim are above that middle. */
export const ROUND = { r: 0.6, mid: 0.53, water: 0.33, rim: 0.46 };
/** It stands on a flat stone when there is one under it. */
const lift = (scene: Scene, q: Thing) => max(0, ...(scene.things ?? []).filter(s => s.kind === 'flatstone' && Math.hypot(s.x - q.x, s.z - q.z) < 0.45 * (s.size ?? 1)).map(s => (STONE.top - 0.03) * (s.size ?? 1)));
/** A point of the glass at u (0 middle, 1 edge) shows what lies this far from the middle behind it. */
const MAG = { a: 0.52, b: 0.14 }, MOST = MAG.a + MAG.b, RINGS = 40;
const line = (c: Pen, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const half = (y: number) => sqrt(max(0, ROUND.r ** 2 - y * y)); // how wide the bowl is, this high above its middle

/** The glass, its middle at (0, 0), y down. slope: how much from above it is seen; seen: what shows in the water. */
function bowl(c: Pen, t: number, slope: number, seen?: { e: HTMLCanvasElement; r: number }) {
  const R = ROUND.r, W = ROUND.water, T = ROUND.rim, base = ROUND.mid, ww = half(W), tw = half(T), bw = half(base);
  const g0 = c.createRadialGradient(0, 0, 0, 0, 0, 1); g0.addColorStop(0, 'rgba(40,76,34,.5)'); g0.addColorStop(0.6, 'rgba(40,76,34,.34)'); g0.addColorStop(1, 'rgba(40,76,34,0)');
  c.save(); c.translate(0.05, base); c.scale(R * 1.12, 0.15); c.fillStyle = g0; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  const water = () => { c.beginPath(); c.arc(0, 0, R, PI + asin(W / R), -asin(W / R), true); c.ellipse(0, -W, ww, ww * slope, 0, 0, PI, true); c.closePath(); }; // under the far edge of the surface
  const flat = () => { c.beginPath(); c.rect(-2, -3, 4, 3 + base + 0.005); c.clip(); }; // it stands on a flat foot
  c.save(); flat(); water(); c.clip(); c.fillStyle = 'rgb(168,220,236)'; c.fillRect(-R, -R, 2 * R, 2 * R);
  if (seen) { c.imageSmoothingQuality = 'high'; for (let i = RINGS; i > 0; i--) { const u = i / RINGS, src = MAG.a * u + MAG.b * u ** 3, s = (u * R) / (src * seen.r); c.save(); c.beginPath(); c.arc(0, 0, u * R, 0, 7); c.clip(); const d = seen.e.width * s; c.drawImage(seen.e, -d / 2, -d / 2, d, d); c.restore(); } }
  const tone = c.createRadialGradient(-0.1, -0.12, R * 0.3, 0, 0, R); tone.addColorStop(0, 'rgba(160,222,244,.10)'); tone.addColorStop(0.72, 'rgba(110,196,232,.18)'); tone.addColorStop(0.93, 'rgba(60,146,196,.46)'); tone.addColorStop(1, 'rgba(36,104,152,.7)'); c.fillStyle = tone; c.fillRect(-R, -R, 2 * R, 2 * R);
  c.beginPath(); c.ellipse(0, -W, ww, ww * slope, 0, 0, 7); c.fillStyle = 'rgba(198,238,250,.5)'; c.fill(); // the surface
  for (let i = 0; i < 3; i++) { const a = t * 0.5 + i * 2.1, r = 0.4 + 0.16 * i; c.beginPath(); c.ellipse(0, -W, ww * r, ww * r * slope, 0, a, a + 0.9); line(c, 'rgba(255,255,255,.7)', 0.01); } c.restore();
  c.beginPath(); c.ellipse(0, -W, ww, ww * slope, 0, 0, PI); line(c, 'rgba(255,255,255,.95)', 0.02); c.beginPath(); c.ellipse(0, -W, ww, ww * slope, 0, PI, 2 * PI); line(c, 'rgba(60,140,186,.7)', 0.012);
  // the empty glass above the water
  c.beginPath(); c.arc(0, 0, R, PI + asin(W / R), PI + asin(T / R)); c.ellipse(0, -T, tw, tw * slope, 0, PI, 0); c.arc(0, 0, R, -asin(T / R), -asin(W / R)); c.ellipse(0, -W, ww, ww * slope, 0, 0, PI, true); c.closePath(); c.fillStyle = 'rgba(226,244,250,.24)'; c.fill();
  const L = asin(T / R), B = asin(base / R); // the outline, the foot and the rim
  for (const [col, w] of [[INK, 0.034], ['rgba(222,243,250,.95)', 0.013]] as [string, number][]) { c.beginPath(); c.arc(0, 0, R, -L, B); line(c, col, w); c.beginPath(); c.arc(0, 0, R, PI - B, PI + L); line(c, col, w); }
  c.beginPath(); c.ellipse(0, base, bw, 0.045, 0, 0, PI); line(c, INK, 0.042); c.beginPath(); c.ellipse(0, base - 0.006, bw * 0.94, 0.04, 0, 0.1, PI - 0.1); line(c, 'rgba(226,245,251,.95)', 0.016);
  c.beginPath(); c.ellipse(0, -T, tw, tw * slope, 0, PI, 2 * PI); line(c, 'rgba(82,120,142,.9)', 0.03); c.beginPath(); c.ellipse(0, -T, tw, tw * slope, 0, PI, 2 * PI); line(c, 'rgb(236,249,253)', 0.015);
  c.beginPath(); c.ellipse(0, -T, tw, tw * slope, 0, 0, PI); line(c, INK, 0.05); c.beginPath(); c.ellipse(0, -T, tw, tw * slope, 0, 0, PI); line(c, 'rgb(236,249,253)', 0.028);
  // light on the glass: at the edges only, so that no face is covered
  c.beginPath(); c.arc(0, 0, R * 0.9, PI * 0.9, PI * 1.12); line(c, 'rgba(255,255,255,.85)', 0.035); c.beginPath(); c.arc(0, 0, R * 0.9, PI * 0.8, PI * 0.85); line(c, 'rgba(255,255,255,.7)', 0.028); c.beginPath(); c.arc(0, 0, R * 0.91, PI * 0.1, PI * 0.24); line(c, 'rgba(255,255,255,.5)', 0.02);
}

interface Pane { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }
const WIDE = 0.8, UP = 0.72, DOWN = 0.78; // the card around the middle of the bowl
export class Lenses {
  group = new THREE.Group(); private panes: Pane[] = []; private near = document.createElement('canvas');
  private pane(i: number) { let p = this.panes[i]; if (!p) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false })); mesh.frustumCulled = false; this.group.add(mesh); this.panes[i] = p = { e, map, mesh }; } return p; }
  /** closer: draws the picture as the camera now sees it, only with the friends further back than this z; zoom says how much nearer that is than the real picture. */
  update(scene: Scene, t: number, tint: number, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, closer: (z: number, zoom: number) => void) {
    const all = (scene.things ?? []).filter(q => q.kind === 'roundbowl'); for (const p of this.panes) p.mesh.visible = false; if (!all.length) return;
    cam.updateMatrixWorld(); all.forEach((q, i) => this.one(q, lift(scene, q), this.pane(i), t, tint, cam, canvas, closer)); all.forEach((_, i) => { this.panes[i].mesh.visible = true; });
  }
  private one(q: Thing, foot: number, p: Pane, t: number, tint: number, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, closer: (z: number, zoom: number) => void) {
    const k = q.size ?? 1, w = canvas.width, h = canvas.height, at = new THREE.Vector3(q.x, foot + ROUND.mid * k, q.z), c0 = at.clone().project(cam), up = new THREE.Vector3(q.x, foot + (ROUND.mid + ROUND.r) * k, q.z).project(cam), R = ((up.y - c0.y) * h) / 2; // half the bowl, in dots of the picture
    const slope = clamp((cam.position.y - foot - ROUND.mid * k) / max(1, cam.position.z - q.z), 0.06, 0.5), side = min(w, h), zoom = side / 2 / (R * MOST), seenHere = R > 1 && Math.abs(c0.x) < 1 + (2 * R) / w && Math.abs(c0.y) < 1 + (2 * R) / h; let seen: { e: HTMLCanvasElement; r: number } | undefined;
    if (seenHere) { // once more, from much nearer
      const P = cam.projectionMatrix.clone(), I = cam.projectionMatrixInverse.clone(), m = cam.projectionMatrix.elements;
      for (let n = 0; n < 4; n++) { m[n * 4] = zoom * (m[n * 4] - c0.x * m[n * 4 + 3]); m[n * 4 + 1] = zoom * (m[n * 4 + 1] - c0.y * m[n * 4 + 3]); } cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      closer(q.z, zoom); cam.projectionMatrix.copy(P); cam.projectionMatrixInverse.copy(I);
      if (this.near.width !== side || this.near.height !== side) { this.near.width = this.near.height = side; } const c = this.near.getContext('2d')!; c.drawImage(canvas, (w - side) / 2, (h - side) / 2, side, side, 0, 0, side, side); seen = { e: this.near, r: side / 2 / MOST };
    }
    const dot = clamp(ceil((R / ROUND.r) / 80) * 80, 160, 1120), W = round(2 * WIDE * dot), H = round((UP + DOWN) * dot); if (p.e.width !== W || p.e.height !== H) { p.e.width = W; p.e.height = H; p.map.dispose(); }
    const c = p.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.setTransform(dot, 0, 0, dot, W / 2, UP * dot); bowl(c, t, slope, seen); p.map.needsUpdate = true;
    p.mesh.material.color.setHex(tint, THREE.LinearSRGBColorSpace); p.mesh.position.set(q.x, foot + (ROUND.mid + (UP - DOWN) / 2) * k, q.z); p.mesh.scale.set(2 * WIDE * k, (UP + DOWN) * k, 1); p.mesh.rotation.y = 0;
  }
}
