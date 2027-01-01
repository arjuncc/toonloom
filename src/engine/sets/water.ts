// Draws the wide flat stone one can draw on with water, the water pictures on it, the coconut shell full of water, the shade of
// a tree and the drops from a wet paw. The stone follows "Smooth river stone" and the bowl "Coconut shell bowl (chiratta)" of the
// user's picture sheets. Where a water picture is drawn and how far it has dried is worked out in ../water.ts.
import * as THREE from 'three';
import { headAt } from '../evaluate';
import { bodyAt } from '../places';
import { DESIGNS } from '../cast';
import { dipsInto, HALF, HIGH, tipOf, wetAt } from '../water';
import { picOf } from '../orchard';
import { clamp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const { sin, cos, PI, max, min, sqrt, floor } = Math, INK = 'rgb(92,58,40)';
const chance = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
const stroke = (c: Pen, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const blob = (c: Pen, p: Q[]) => { c.beginPath(); const n = p.length, m = (a: Q, b: Q): Q => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(q[0], q[1], ...m(q, p[(i + 1) % n]))); c.closePath(); };

// ------------------------------------------------------------------ the stone
/** Half as wide and half as deep at size 1, and how thick it looks. */
export const SLAB = { w: 1.72, d: 1.06, thick: 0.13 };
/** The outline seen from above, x to the right, z towards us. */
const OUTLINE: Q[] = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 2 * PI, r = 1 + 0.07 * (chance(i * 3.1) - 0.5), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72; return [e(cos(a)) * SLAB.w * r, e(sin(a)) * SLAB.d * r]; });
const PAD = 0.16, DOT = 260;
function slabTop(c: Pen) {
  const { w, d } = SLAB; blob(c, OUTLINE); const g = c.createLinearGradient(0, -d, 0, d); g.addColorStop(0, 'rgb(200,197,188)'); g.addColorStop(0.55, 'rgb(184,180,170)'); g.addColorStop(1, 'rgb(170,165,155)'); c.fillStyle = g; c.fill(); c.save(); blob(c, OUTLINE); c.clip();
  const warm = c.createRadialGradient(-w * 0.55, -d * 0.1, 0.1, -w * 0.55, -d * 0.1, w * 1.15); warm.addColorStop(0, 'rgba(255,238,188,.55)'); warm.addColorStop(1, 'rgba(255,238,188,0)'); c.fillStyle = warm; c.fillRect(-w - 0.2, -d - 0.2, 2 * w + 0.4, 2 * d + 0.4); // the sun lies on the left
  for (let i = 0; i < 11; i++) { c.beginPath(); c.ellipse((chance(i + 5) - 0.5) * 1.8 * w, (chance(i + 60) - 0.5) * 1.8 * d, 0.16 + 0.22 * chance(i + 2), 0.07 + 0.1 * chance(i + 9), chance(i) * 3, 0, 7); c.fillStyle = i % 2 ? 'rgba(232,229,220,.36)' : 'rgba(132,126,116,.14)'; c.fill(); }
  for (let i = 0; i < 260; i++) { c.beginPath(); c.ellipse((chance(i) - 0.5) * 2 * w, (chance(i + 300) - 0.5) * 2 * d, 0.012 + 0.012 * chance(i + 7), 0.02, 0, 0, 7); c.fillStyle = i % 3 ? 'rgba(96,90,82,.3)' : 'rgba(246,244,236,.6)'; c.fill(); }
  blob(c, OUTLINE); stroke(c, 'rgba(236,233,224,.9)', 0.11); c.restore();
  for (const p of [[[-1.52, -0.42], [-1.3, -0.3], [-1.28, -0.12]], [[1.06, 0.64], [1.22, 0.5], [1.46, 0.5]], [[0.2, -0.86], [0.32, -0.68]]] as Q[][]) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); stroke(c, 'rgba(92,80,66,.7)', 0.022); }
  blob(c, OUTLINE); stroke(c, INK, 0.044);
}
/** The front side of the slab: a band that hangs from the nearer half of the outline down to the grass. */
function slabSide() {
  const all: Q[] = []; for (let i = 0; i < OUTLINE.length; i++) { const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length]; for (let k = 0; k < 5; k++) all.push([a[0] + ((b[0] - a[0]) * k) / 5, a[1] + ((b[1] - a[1]) * k) / 5]); }
  const left = all.reduce((m, q) => (q[0] < m[0] ? q : m)), right = all.reduce((m, q) => (q[0] > m[0] ? q : m)), front = all.filter(q => q[1] >= min(left[1], right[1]) - 0.02 && q[1] >= -0.05 * SLAB.d).sort((a, b) => a[0] - b[0]);
  const n = front.length, pos: number[] = [], col: number[] = [], idx: number[] = [], line: number[] = [], top = new THREE.Color('rgb(150,144,134)'), foot = new THREE.Color('rgb(104,98,90)');
  front.forEach(([x, z], i) => { const u = i / (n - 1), t = SLAB.thick * sqrt(max(0, sin(PI * clamp(u * 0.9 + 0.05, 0, 1)))); pos.push(x, 0, z, x, -t, z); col.push(top.r, top.g, top.b, foot.r, foot.g, foot.b); line.push(x, -t, z); if (i < n - 1) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => new THREE.Vector3(line[3 * i], line[3 * i + 1], line[3 * i + 2]))), 120, 0.013, 5, false);
  return { g, edge };
}
const ground = (c: Pen) => { c.beginPath(); c.ellipse(0.05, 0.1, SLAB.w * 1.07, SLAB.d * 1.1, 0, 0, 7); c.fillStyle = 'rgba(52,92,30,.34)'; c.fill(); for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI + chance(i) * 0.2, x = cos(a) * SLAB.w * 1.05, z = sin(a) * SLAB.d * 1.07; if (z < 0.35 * SLAB.d) continue; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + k * 0.05 - 0.02, z + 0.14); c.quadraticCurveTo(x + k * 0.05 + (k - 1) * 0.03, z, x + k * 0.05 + (k - 1) * 0.08, z - 0.13); stroke(c, 'rgb(92,146,54)', 0.022); } } };

// ------------------------------------------------------------------ the shade of the tree
/** Half as wide and half as deep at size 1. */
export const SHADE = { w: 1.05, d: 1.25 };
function shade(c: Pen) {
  const { w, d } = SHADE, edge: Q[] = []; const N = 30;
  for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, r = (i % 2 ? 1.07 : 0.9) + 0.05 * (chance(i + 11) - 0.5), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8; edge.push([e(cos(a)) * w * r, e(sin(a)) * d * r]); }
  blob(c, edge); c.fillStyle = 'rgba(30,54,72,.34)'; c.fill(); c.save(); blob(c, edge); c.clip();
  for (let i = 0; i < 17; i++) { const x = (chance(i + 21) - 0.35) * 1.6 * w, y = (chance(i + 77) - 0.5) * 1.8 * d; c.save(); c.translate(x, y); c.rotate(chance(i) * 3); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(-0.13, 0); c.quadraticCurveTo(0, -0.11, 0.13, 0); c.quadraticCurveTo(0, 0.11, -0.13, 0); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill(); c.restore(); } // sun between the leaves
  c.restore(); blob(c, edge); stroke(c, 'rgba(24,44,60,.45)', 0.035);
}

// ------------------------------------------------------------------ the coconut shell
/** Half as wide as the rim, how high the rim is and how deep the oval looks. */
const RIM = 0.34, UP = 0.3, OVAL = 0.085;
export const BOWLTOP = UP;
function shellBack(c: Pen, t: number, dips: number[]) {
  c.beginPath(); c.ellipse(0, -UP, RIM, OVAL, 0, 0, 7); c.fillStyle = 'rgb(196,148,102)'; c.fill(); stroke(c, INK, 0.024);
  c.beginPath(); c.ellipse(0, -UP + 0.006, RIM * 0.86, OVAL * 0.76, 0, 0, 7); c.fillStyle = 'rgb(112,74,48)'; c.fill();
  c.beginPath(); c.ellipse(0, -UP + 0.022, RIM * 0.76, OVAL * 0.6, 0, 0, 7); c.fillStyle = 'rgb(140,206,232)'; c.fill(); stroke(c, 'rgb(74,140,176)', 0.01);
  c.beginPath(); c.ellipse(-0.08, -UP + 0.004, 0.1, 0.014, -0.05, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
  for (const at of dips) { const u = t - at; if (u < 0 || u > 1.2) continue; for (const d of [0, 0.22]) { const f = (u - d) / 0.9; if (f <= 0 || f >= 1) continue; c.beginPath(); c.ellipse(0.02, -UP + 0.022, RIM * 0.74 * (0.2 + 0.8 * f), OVAL * 0.58 * (0.2 + 0.8 * f), 0, 0, 7); stroke(c, `rgba(255,255,255,${0.95 * (1 - f)})`, 0.016); } }
}
function shellFront(c: Pen) {
  const body = () => { c.beginPath(); c.moveTo(-RIM, -UP); c.bezierCurveTo(-RIM * 0.98, -0.1, -0.22, 0.012, 0, 0.012); c.bezierCurveTo(0.22, 0.012, RIM * 0.98, -0.1, RIM, -UP); c.ellipse(0, -UP, RIM, OVAL, 0, 0, PI); c.closePath(); };
  body(); const g = c.createRadialGradient(-0.12, -0.2, 0.02, 0, -0.14, 0.42); g.addColorStop(0, 'rgb(170,112,68)'); g.addColorStop(0.55, 'rgb(134,84,50)'); g.addColorStop(1, 'rgb(92,56,34)'); c.fillStyle = g; c.fill(); c.save(); body(); c.clip();
  for (let i = 0; i < 44; i++) { const x = (chance(i) - 0.5) * 0.66, y = -UP + 0.08 + chance(i + 30) * 0.22, l = 0.03 + 0.05 * chance(i + 9); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5, y + 0.006, x + l, y + 0.002 + 0.02 * (x > 0 ? -1 : 1)); stroke(c, i % 3 ? 'rgba(74,42,24,.65)' : 'rgba(214,162,108,.55)', 0.007 + 0.005 * chance(i + 4)); }
  c.beginPath(); c.ellipse(-0.17, -0.18, 0.05, 0.03, -0.7, 0, 7); c.fillStyle = 'rgba(232,190,140,.5)'; c.fill(); c.restore();
  body(); stroke(c, INK, 0.024); c.beginPath(); c.ellipse(0, -UP, RIM, OVAL, 0, 0, PI); stroke(c, 'rgb(214,170,122)', 0.03); c.beginPath(); c.ellipse(0, -UP + 0.016, RIM * 0.99, OVAL, 0, 0.05, PI - 0.05); stroke(c, INK, 0.014);
}

// ------------------------------------------------------------------ the water pictures
/** Dots of the picture per cat-length, and room around the drawing. */
const WD = 520, ROOM = 1.18, DAMP = 'rgb(54,62,80)';
const SW = 2 * HALF * ROOM, SH = 2 * HIGH * ROOM * 1.5;
/** One water picture on its sheet, as it is seen: one unit is one cat-length, the middle at (0, 0), y down. */
function picture(c: Pen, q: Thing, t: number) {
  const k = HALF, wet = wetAt(q, t), flip = q.flip ? -1 : 1, tall = (q.shape ?? 'fish') === 'fish' ? 0.8 : 1, X = (p: Q): Q => [p[0] * k * flip, -p[1] * k * tall];
  const trace = (pts: Q[], n: number) => { c.beginPath(); pts.slice(0, n).forEach((p, i) => (i ? c.lineTo(...X(p)) : c.moveTo(...X(p)))); };
  for (const pass of [0, 1, 2]) for (const { line, drawn, dried } of wet) {
    if (drawn <= 0 || dried >= 1) continue; const alpha = 1 - smooth((dried - 0.25) / 0.75), thin = 1 - 0.68 * smooth(dried), w = 0.062 * (line.w ?? 1) * thin, n = max(2, Math.round(line.p.length * drawn)), whole = drawn >= 1;
    if (pass === 0) { // the damp patch and the soft wet edge
      if (line.fill && whole) { trace(line.p, line.p.length); c.closePath(); c.fillStyle = `rgba(60,70,90,${0.22 * alpha})`; c.fill(); }
      trace(line.p, n); stroke(c, `rgba(66,74,92,${0.3 * alpha})`, w * 1.85);
    } else if (pass === 1) { // the water itself, which breaks up into patches as it dries
      c.save(); if (dried > 0.22) { c.setLineDash([max(0.012, 0.2 * (1 - dried)), 0.02 + 0.11 * (dried - 0.22)]); c.lineDashOffset = chance(line.p.length) * 0.1; }
      if (line.dot) { const m = X(line.p.reduce((a, p) => [a[0] + p[0] / line.p.length, a[1] + p[1] / line.p.length], [0, 0] as Q)); c.beginPath(); c.arc(...m, line.dot * k * thin * 0.9, 0, 7); c.globalAlpha = alpha; c.fillStyle = DAMP; c.fill(); }
      else { trace(line.p, n); c.globalAlpha = alpha * 0.96; stroke(c, DAMP, w); } c.restore();
    } else { // the shine on the wet line
      c.save(); c.translate(-w * 0.18, -w * 0.18); if (line.dot) { const m = X(line.p.reduce((a, p) => [a[0] + p[0] / line.p.length, a[1] + p[1] / line.p.length], [0, 0] as Q)); c.beginPath(); c.arc(m[0] - line.dot * k * 0.25, m[1] - line.dot * k * 0.25, line.dot * k * 0.28 * thin, 0, 7); c.fillStyle = `rgba(255,255,255,${0.85 * alpha})`; c.fill(); }
      else { trace(line.p, n); c.setLineDash([0.07, 0.15]); c.lineDashOffset = chance(line.p.length + 3) * 0.2; stroke(c, `rgba(220,238,250,${0.6 * alpha * (1 - dried)})`, w * 0.24); } c.restore();
      if (!whole && !line.dot) { const m = X(tipOf(line, drawn)); c.beginPath(); c.arc(...m, w * 0.95, 0, 7); c.fillStyle = DAMP; c.fill(); c.beginPath(); c.arc(m[0] - w * 0.3, m[1] - w * 0.3, w * 0.28, 0, 7); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); }
    }
  }
}

type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const canvas = (w: number, h: number) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
const texture = (e: HTMLCanvasElement) => { const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 16; return m; };
const painted = (w: number, h: number, dot: number, draw: (c: Pen) => void) => { const e = canvas(Math.round(w * dot), Math.round(h * dot)), c = e.getContext('2d')!; c.translate(e.width / 2, e.height / 2); c.scale(dot, dot); draw(c); return texture(e); };
const plain = (map: THREE.Texture | null, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...more });

export class Water {
  group = new THREE.Group(); private n = 0; private m = 0; private s = 0;
  private flats: Card[] = []; private cards: Card[] = []; private sheets: { mesh: Card; e: HTMLCanvasElement; map: THREE.CanvasTexture; key: string }[] = [];
  private sides: { side: THREE.Mesh; edge: THREE.Mesh }[] = [];
  private maps?: Record<'top' | 'ground' | 'shade' | 'front' | 'drop', THREE.Texture>; private backs = new Map<number, { e: HTMLCanvasElement; map: THREE.CanvasTexture }>(); private slab?: ReturnType<typeof slabSide>;
  private art() {
    return (this.maps ??= {
      top: painted(2 * (SLAB.w + PAD), 2 * (SLAB.d + PAD), DOT, slabTop), ground: painted(2 * (SLAB.w + PAD), 2 * (SLAB.d + PAD), 120, ground), shade: painted(2 * (SHADE.w * 1.2), 2 * (SHADE.d * 1.2), 200, shade),
      front: (() => { const e = canvas(420, 280), c = e.getContext('2d')!; c.translate(210, 240); c.scale(520, 520); shellFront(c); return texture(e); })(),
      drop: (() => { const e = canvas(64, 88), c = e.getContext('2d')!; c.translate(32, 56); c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(7, -26, 24, -10, 24, 7); c.arc(0, 7, 24, 0, PI); c.bezierCurveTo(-24, -10, -7, -26, 0, -48); c.closePath(); c.fillStyle = 'rgb(130,206,246)'; c.fill(); c.strokeStyle = 'rgb(44,112,170)'; c.lineWidth = 5; c.stroke(); c.beginPath(); c.ellipse(-9, 5, 5, 10, 0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); return texture(e); })(),
    });
  }
  /** One that lies flat on the ground, its middle at (x, z), w across and d to the back. */
  private lay(map: THREE.Texture, x: number, z: number, w: number, d: number, order: number, tint: number, flip = false) {
    let q = this.flats[this.n]; if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), plain(map, { side: THREE.DoubleSide })); q.frustumCulled = false; this.flats.push(q); this.group.add(q); } this.n++;
    if (q.material.map !== map) { q.material.map = map; q.material.needsUpdate = true; } q.material.color.setHex(tint, THREE.LinearSRGBColorSpace); q.visible = true; q.renderOrder = order; q.position.set(x, 0.006, z); q.scale.set(flip ? -w : w, 1, d);
  }
  /** Where we look from, in this picture. */
  private eye = { x: 0, y: 0, z: 10 };
  /** One that stands and looks at us. It is seen where it would be seen at the depth "seen": so that the layers of one thing, which lie a
   *  little before and behind each other, fit together. */
  private stand(map: THREE.Texture, x: number, y: number, z: number, w: number, h: number, order: number, tint: number, seen = z) {
    const e = this.eye, f = (e.z - z) / Math.max(0.01, e.z - seen); x = e.x + (x - e.x) * f; y = e.y + (y - e.y) * f; w *= f; h *= f;
    let q = this.cards[this.m]; if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), plain(map)); q.frustumCulled = false; this.cards.push(q); this.group.add(q); } this.m++;
    if (q.material.map !== map) { q.material.map = map; q.material.needsUpdate = true; } q.material.color.setHex(tint, THREE.LinearSRGBColorSpace); q.visible = true; q.renderOrder = order; q.position.set(x, y, z); q.scale.set(w, h, 1);
  }
  update(scene: Scene, t: number, tint: number, eye: { x: number; y: number; z: number }) {
    this.n = this.m = this.s = 0; this.eye = eye; let slabs = 0; const things = scene.things ?? [], pic = picOf(scene.set);
    const drips = scene.actors.some(a => a.clips.some(c => c.wet && t >= c.start && t < c.start + c.duration + 0.6));
    if (things.some(q => q.kind === 'drawstone' || q.kind === 'waterpic' || q.kind === 'waterbowl' || q.kind === 'treeshade') || drips) {
      const A = this.art();
      for (const q of things) {
        const k = q.size ?? 1;
        if (q.kind === 'drawstone') {
          this.lay(A.ground, q.x, q.z + SLAB.thick * 1.2, 2 * (SLAB.w + PAD) * k, 2 * (SLAB.d + PAD) * k, -2.4, tint);
          let s = this.sides[slabs]; if (!s) { this.slab ??= slabSide(); s = { side: new THREE.Mesh(this.slab.g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })), edge: new THREE.Mesh(this.slab.edge, new THREE.MeshBasicMaterial({ color: 0x5c3a28, transparent: true, depthWrite: false, toneMapped: false, fog: false })) }; s.side.frustumCulled = s.edge.frustumCulled = false; this.sides.push(s); this.group.add(s.side, s.edge); } slabs++;
          for (const [m, o] of [[s.side, -2.3], [s.edge, -2.2]] as [THREE.Mesh, number][]) { m.visible = true; m.renderOrder = o; m.position.set(q.x, 0.004, q.z); m.scale.setScalar(k); }
          (s.side.material as THREE.MeshBasicMaterial).color.setHex(tint, THREE.LinearSRGBColorSpace);
          this.lay(A.top, q.x, q.z, 2 * (SLAB.w + PAD) * k, 2 * (SLAB.d + PAD) * k, -2.1, tint);
        }
        if (q.kind === 'treeshade') this.lay(A.shade, q.x, q.z, 2.4 * SHADE.w * k, 2.4 * SHADE.d * k, -1.7, tint, q.flip);
        if (q.kind === 'waterpic') {
          let s = this.sheets[this.s]; if (!s) { const e = canvas(Math.round(SW * WD), Math.round(SH * WD)), map = texture(e), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), plain(map)); mesh.frustumCulled = false; this.sheets.push((s = { mesh, e, map, key: '' })); this.group.add(mesh); } this.s++;
          const state = wetAt(q, t), key = (q.shape ?? 'fish') + (q.flip ? 1 : 0) + state.map(v => v.drawn.toFixed(3) + ',' + v.dried.toFixed(3)).join(';');
          if (key !== s.key) { s.key = key; const c = s.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.e.width, s.e.height); c.setTransform(WD, 0, 0, WD, s.e.width / 2, s.e.height / 2); picture(c, q, t); s.map.needsUpdate = true; }
          // on the ground a drawing looks flatter the further back it lies: it is made that much deeper, so that it is seen as it was drawn
          const squeeze = pic ? ((pic.floor - pic.sky) / pic.s) / (pic.far - q.z) : 0.45;
          s.mesh.visible = true; s.mesh.renderOrder = -1.9; s.mesh.position.set(q.x, 0.007, q.z); s.mesh.scale.set(SW * k, 1, (SH * k) / squeeze); s.mesh.material.color.setHex(tint, THREE.LinearSRGBColorSpace);
        }
        if (q.kind === 'waterbowl') {
          const dips = q.dips ?? [], id = this.m; let b = this.backs.get(id); if (!b) { const e = canvas(420, 280); this.backs.set(id, (b = { e, map: texture(e) })); }
          const c = b.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 420, 280); c.setTransform(520, 0, 0, 520, 210, 240); shellBack(c, t, dips); b.map.needsUpdate = true;
          const inside = scene.actors.some(a => { const p = headAt(a, scene, t); return Math.abs(p.x - q.x) < 0.45 * k && Math.abs(p.z - q.z) < 0.4; }), w = (420 / 520) * k, h = (280 / 520) * k, y = (240 / 520 - 280 / 1040) * k;
          // while a paw is in it, the back of the shell is behind that friend and the front before the paw
          const paw = scene.actors.map(a => { const c = a.clips.find(c => c.action === 'press' && c.low && t >= c.start && t < c.start + c.duration); if (!c) return; const p = bodyAt(a, scene, t); return dipsInto(scene, { x: p.x, z: p.z, dir: sin(p.heading) < 0 ? -1 : 1 })?.bowl === q ? p.z : undefined; }).find(v => v != null), rear = paw != null ? min(q.z - 0.1, paw - 0.05) : q.z - 0.1, near = max(q.z + (inside ? 0.5 : 0.1), paw != null ? paw + 0.1 : -99);
          this.stand(b.map, q.x, y, rear, w, h, 0, tint, q.z); this.stand(A.front, q.x, y, near, w, h, 2, tint, q.z);
          for (const at of dips) { const u = t - at; if (u < 0 || u > 0.5) continue; for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * PI, v = 0.5 + 0.35 * chance(i + at), y1 = UP * k + (1.0 + 0.6 * chance(i + 9)) * sin(a) * u - 3.4 * u * u; if (y1 > 0.05) this.stand(A.drop, q.x + cos(a) * v * (0.1 + u) * k, y1, near + 0.02, 0.07 * k, 0.096 * k, 3, tint, q.z); } }
        }
      }
      // drops that fall from a wet paw
      for (const a of scene.actors) for (const c of a.clips) if (c.wet && t >= c.start + 0.3 && t < c.start + c.duration + 0.6) {
        const b = bodyAt(a, scene, t), s = DESIGNS[a.char].scale, dir = sin(b.heading) < 0 ? -1 : 1, hx = b.x + dir * PAW.ahead * s, hy = PAW.up * s;
        for (let i = 0; i < 3; i++) { const P = 0.72, v = (t - c.start - 0.3) / P + i / 3, u = (v - floor(v)) * P, born = t - u; if (born > c.start + c.duration - 0.75 || born < c.start + 0.3) continue; const y = hy - 2.6 * u * u - 0.05; if (y > 0.02) this.stand(A.drop, hx + dir * (i - 1) * 0.07 * s, y, b.z + 0.14, 0.11, 0.151, 3, tint, b.z);
          else { const f = (u - sqrt((hy - 0.05) / 2.6)) / 0.22; if (f >= 0 && f < 1) for (const d of [-1, 1]) this.stand(A.drop, hx + dir * (i - 1) * 0.07 * s + d * 0.09 * f, 0.05 + 0.08 * sin(PI * f), b.z + 0.14, 0.04, 0.055, 3, tint, b.z); } }
      }
    }
    for (let i = this.n; i < this.flats.length; i++) this.flats[i].visible = false; for (let i = this.m; i < this.cards.length; i++) this.cards[i].visible = false; for (let i = this.s; i < this.sheets.length; i++) this.sheets[i].mesh.visible = false; for (let i = slabs; i < this.sides.length; i++) this.sides[i].side.visible = this.sides[i].edge.visible = false;
  }
}
/** Where the paw is that is held out ("showpaw"), in the friend's own size: how far ahead and how high. */
export const PAW = { ahead: 0.95, up: 0.62 };
