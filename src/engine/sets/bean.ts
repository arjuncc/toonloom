// The bean that becomes a plant, after "Big shiny brown bean" and "Sprout with bean skin hat" on the user's sheet of seeds and garden things.
// One thing, `beanbed`, goes through all of it: a hole is dug, the bean falls in, earth goes over it, the earth lifts, a green tip looks out, the sprout stands there
// with the brown skin of the bean on top, its two leaves open, and the skin slips off and lands on Kunju's head.
// What happens when is written in `grow`. Seconds before the scene count too, so a cut shows the same plant. Here as well: the bean Chikku holds, and the skin as Kunju's hat.
import * as THREE from 'three';
import { clamp, lerp, smooth, type Grow, type Scene, type Thing } from '../types';
import { bodyAt } from '../places';

type Pen = CanvasRenderingContext2D; type Q = [number, number];
const { sin, cos, PI, max, min, abs, round, floor, exp } = Math, INK = 'rgb(44,70,30)', DARK = 'rgb(78,34,20)', EARTH = 'rgb(84,50,30)';
const chance = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
const blob = (c: Pen, p: Q[]) => { c.beginPath(); const n = p.length, m = (a: Q, b: Q): Q => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(q[0], q[1], ...m(q, p[(i + 1) % n]))); c.closePath(); };
/** Half as long as the bean is, half as wide as its skin is, and where the top of the plant is. */
export const BEAN = 0.14, SKIN = 0.135, TOP = 0.56;

/** The big shiny bean, its middle at (0, 0), about 1 half as long, lying as on the sheet. */
export function bean(c: Pen) {
  const P: Q[] = [[0.42, -1.0], [0.86, -0.82], [1.0, -0.38], [0.88, 0.18], [0.46, 0.66], [-0.06, 0.96], [-0.5, 0.98], [-0.88, 0.78], [-1.02, 0.38], [-0.88, 0.02], [-0.54, -0.16], [-0.24, -0.34], [-0.1, -0.62], [0.1, -0.9]]; c.lineJoin = c.lineCap = 'round';
  blob(c, P); const g = c.createRadialGradient(0.1, -0.35, 0.1, 0, 0, 1.35); g.addColorStop(0, 'rgb(176,98,62)'); g.addColorStop(0.5, 'rgb(146,70,42)'); g.addColorStop(1, 'rgb(98,40,26)'); c.fillStyle = g; c.fill();
  c.save(); blob(c, P); c.clip(); c.beginPath(); c.ellipse(0.42, 0.5, 0.9, 0.3, -0.75, 0, 7); c.fillStyle = 'rgba(84,32,22,.35)'; c.fill(); c.beginPath(); c.ellipse(0.9, -0.1, 0.09, 0.5, 0.25, 0, 7); c.fillStyle = 'rgba(214,140,104,.45)'; c.fill();
  for (const [x, y, a, b, r] of [[0.26, -0.68, 0.2, 0.11, -0.95], [-0.6, 0.13, 0.15, 0.08, -0.5]]) { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = 'rgba(255,228,210,.88)'; c.fill(); } c.restore();
  c.beginPath(); c.ellipse(-0.3, -0.24, 0.27, 0.085, -0.85, 0, 7); c.fillStyle = 'rgb(246,222,172)'; c.fill(); c.strokeStyle = DARK; c.lineWidth = 0.05; c.stroke(); blob(c, P); c.lineWidth = 0.085; c.stroke();
}
/** The empty skin of the bean: a brown shiny cap with a torn, light edge below. Its middle at (0, 0), about 1 half as wide. */
export function skin(c: Pen) {
  const tear: Q[] = [[-0.98, 0.42], [-0.66, 0.34], [-0.5, 0.58], [-0.2, 0.3], [0.08, 0.6], [0.34, 0.34], [0.62, 0.62], [0.98, 0.4]], edge = () => { c.moveTo(...tear[0]); c.bezierCurveTo(-1.2, -0.5, -0.7, -1.28, 0.04, -1.28); c.bezierCurveTo(0.74, -1.28, 1.22, -0.5, ...tear[7]); }; c.lineJoin = c.lineCap = 'round';
  const all = () => { c.beginPath(); edge(); for (const q of [...tear].reverse().slice(1)) c.lineTo(...q); c.closePath(); };
  all(); const g = c.createRadialGradient(-0.2, -0.5, 0.08, 0, 0, 1.3); g.addColorStop(0, 'rgb(180,102,64)'); g.addColorStop(0.5, 'rgb(148,72,44)'); g.addColorStop(1, 'rgb(100,42,28)'); c.fillStyle = g; c.fill();
  c.save(); all(); c.clip(); c.beginPath(); c.ellipse(0.66, 0.1, 0.34, 0.9, 0.25, 0, 7); c.fillStyle = 'rgba(84,32,22,.32)'; c.fill(); c.beginPath(); c.ellipse(-0.36, -0.72, 0.32, 0.15, -0.6, 0, 7); c.fillStyle = 'rgba(255,228,210,.85)'; c.fill(); c.restore();
  c.beginPath(); tear.forEach(q => c.lineTo(...q)); c.strokeStyle = DARK; c.lineWidth = 0.17; c.stroke(); c.strokeStyle = 'rgb(244,214,150)'; c.lineWidth = 0.08; c.stroke(); c.beginPath(); edge(); c.strokeStyle = DARK; c.lineWidth = 0.09; c.stroke();
}
/** One smooth, thick leaf from its stalk at (x, y), pointing along a. */
function leaf(c: Pen, x: number, y: number, a: number, l: number, w: number, shade: number) {
  c.save(); c.translate(x, y); c.rotate(a); const p = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.22, -w * 1.25, l * 0.86, -w * 1.2, l, 0); c.bezierCurveTo(l * 0.86, w * 1.1, l * 0.26, w * 1.1, 0, 0); c.closePath(); };
  p(); const g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, `rgb(${168 - 20 * shade},${214 - 18 * shade},${90 - 8 * shade})`); g.addColorStop(1, `rgb(${112 - 16 * shade},${172 - 18 * shade},${56 - 6 * shade})`); c.fillStyle = g; c.fill(); c.beginPath(); c.ellipse(l * 0.56, -w * 0.42, l * 0.24, w * 0.16, 0.05, 0, 7); c.fillStyle = 'rgba(222,244,160,.6)'; c.fill();
  c.beginPath(); c.moveTo(l * 0.04, 0); c.quadraticCurveTo(l * 0.45, -w * 0.12, l * 0.84, 0); c.strokeStyle = 'rgba(64,110,36,.75)'; c.lineWidth = 0.008; c.stroke(); p(); c.strokeStyle = INK; c.lineWidth = 0.0125; c.stroke(); c.restore();
}

/** How far each thing has come at second t. */
export function stateOf(q: Thing, t: number) {
  const g: Grow = q.grow ?? { dig: [-99, 1], drop: -98, fill: [-97, 1], rise: [-96, 1] }, go = (w?: [number, number]) => (w ? smooth((t - w[0]) / max(0.01, w[1])) : 0);
  const fall = g.fall && t >= g.fall[0] ? clamp((t - g.fall[0]) / g.fall[1], 0, 1) : g.fall ? -1 : -1;
  return { dig: go(g.dig), fill: go(g.fill), peep: go(g.peep), rise: go(g.rise), open: go(g.open), fall, drop: g.drop == null ? -1 : t - g.drop, lies: g.lies != null && t < g.lies, pats: (g.pats ?? []).reduce((s, p) => s + (t > p ? exp(-(t - p) * 9) : 0), 0), patted: (g.pats ?? []).filter(p => t > p).length, water: g.water && t >= g.water[0] && t < g.water[0] + g.water[1] + 0.5 ? t - g.water[0] : -1 };
}
const DROP = 0.34; // seconds the bean falls
/** How high the earth is in the middle: what was filled in, and what the sprout has lifted. */
const heapOf = (s: ReturnType<typeof stateOf>) => { const lift = 0.075 * smooth(s.peep * 1.6) * (1 - s.rise * 0.5); return 0.08 * s.fill * (1 - 0.13 * min(4, s.patted)) * (1 - 0.18 * min(1, s.pats)) + lift; };
/** The patch of earth, and how high it is in the middle. */
function soil(c: Pen, s: ReturnType<typeof stateOf>, t: number) {
  const hole = s.dig * (1 - s.fill), heap = heapOf(s), k = 0.3 + 0.7 * max(s.dig, s.fill); if (s.dig + s.fill < 0.01) return { heap: 0, b: 0, top: 0 };
  const a = 0.36 * k, b = 0.085 * k, edge: Q[] = []; for (let i = 0; i < 26; i++) { const r = (i / 26) * 2 * PI, j = 1 + 0.07 * sin(i * 2.9) + 0.04 * sin(i * 5.3), y = sin(r) * b * j; edge.push([cos(r) * a * j, y < 0 ? y - heap * (1 - abs(cos(r)) ** 1.7) : y]); }
  c.lineJoin = c.lineCap = 'round'; blob(c, edge); const g = c.createLinearGradient(0, -heap - b, 0, b); g.addColorStop(0, 'rgb(158,108,68)'); g.addColorStop(1, 'rgb(118,76,46)'); c.fillStyle = g; c.fill(); c.strokeStyle = EARTH; c.lineWidth = 0.014; c.stroke();
  c.save(); blob(c, edge); c.clip(); for (let i = 0; i < 24; i++) { const x = (chance(i) - 0.5) * 1.8 * a, y = -heap * 0.8 * (1 - abs(x / a)) + (chance(i + 40) - 0.5) * 1.6 * b; c.beginPath(); c.ellipse(x, y, 0.014 + 0.016 * chance(i + 3), 0.008 + 0.008 * chance(i + 5), chance(i) * 2, 0, 7); c.fillStyle = i % 2 ? 'rgba(204,154,104,.6)' : 'rgba(84,50,30,.45)'; c.fill(); } c.restore();
  for (const side of [-1, 1]) if (hole > 0.02) { const x = side * 0.3, r = 0.13 * hole, y = -0.035; const p: Q[] = [[x - r, y + 0.03], [x - r * 0.7, y - r * 0.36], [x - r * 0.1, y - r * 0.66], [x + r * 0.6, y - r * 0.42], [x + r, y + 0.03], [x + r * 0.2, y + 0.055], [x - r * 0.4, y + 0.055]]; blob(c, p); c.fillStyle = 'rgb(164,112,70)'; c.fill(); c.strokeStyle = EARTH; c.lineWidth = 0.013; c.stroke(); } // what was dug out
  if (hole > 0.02) { c.beginPath(); c.ellipse(0, 0, 0.19 * hole, 0.056 * hole, 0, 0, 7); const d = c.createLinearGradient(0, -0.05, 0, 0.05); d.addColorStop(0, 'rgb(54,30,18)'); d.addColorStop(1, 'rgb(92,56,34)'); c.fillStyle = d; c.fill(); c.strokeStyle = 'rgb(66,38,22)'; c.lineWidth = 0.014; c.stroke(); }
  if (s.peep > 0.02 && s.rise < 0.5) for (let i = 0; i < 5; i++) { const q = smooth(s.peep * 2 - i * 0.16), x = (i - 2) * 0.045, y0 = -heap - b * 0.62; c.beginPath(); c.moveTo(x * 0.5, y0); c.lineTo(x * 1.1 + 0.008, y0 + 0.022 * q); c.lineTo(x * 1.5 * q, y0 + (0.045 + 0.012 * (i % 2)) * q); c.strokeStyle = 'rgba(66,38,22,.7)'; c.lineWidth = 0.007 * q; c.stroke(); } // the earth cracks
  void t; return { heap, b, top: -heap - b * 0.72 };
}
/** The sprout, its foot at (0, 0). open: how far the two leaves under the skin are open; hat: whether the skin is drawn. */
function sprout(c: Pen, open: number, hat: boolean, t: number) {
  const sway = 0.012 * sin(t * 1.3), stalk = (w: number, col: string) => { c.beginPath(); c.moveTo(-0.01, 0.0); c.bezierCurveTo(-0.014, -0.14, 0.022, -0.2, 0.004 + sway, -TOP + 0.17); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }; c.lineJoin = c.lineCap = 'round';
  const nod = 0.04 * sin(t * 1.3 + 0.6), x = 0.004 + sway, y = -TOP + 0.17;
  leaf(c, 0.002, -0.17, -PI + 0.66 + nod + 0.08 * (1 - open), 0.255, 0.062, 0.1); leaf(c, 0.012, -0.17, -0.5 - nod - 0.08 * (1 - open), 0.25, 0.06, 0.25);
  stalk(0.05, INK); stalk(0.029, 'rgb(150,200,82)');
  const k = smooth(open); leaf(c, x, y + 0.01, -PI / 2 + lerp(0.2, 0.98, k) + nod, lerp(0.175, 0.25, k), lerp(0.062, 0.07, k), 0.3); leaf(c, x, y + 0.01, -PI / 2 - lerp(0.06, 0.94, k) + nod, lerp(0.185, 0.25, k), lerp(0.066, 0.07, k), 0);
  if (hat) { const h = hatOn(open, t); c.save(); c.translate(h.x, h.y); c.rotate(h.r); c.scale(SKIN, SKIN); skin(c); c.restore(); }
}
/** Where the skin sits while it is still on the plant: the opening leaves push it up, and it leans over. */
const hatOn = (open: number, t: number) => ({ x: 0.05 + 0.012 * sin(t * 1.3) + 0.03 * open, y: -TOP - 0.05 - 0.05 * smooth(open * 1.4), r: 0.56 + 0.3 * open + 0.03 * sin(t * 1.3 + 0.6) });

type Mesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
const DOT = 820, W = 1.16, UP = 1.0, LOW = 0.2;
const still = (draw: (c: Pen) => void): Mesh => { const e = document.createElement('canvas'); e.width = e.height = 416; const c = e.getContext('2d')!; c.translate(208, 208); c.scale(139, 139); draw(c); const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(2.993, 2.993), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false, fog: false, depthWrite: false })); o.frustumCulled = false; return o; };
/** Who gets the skin as a hat, and where the top of his head is then. */
function wearer(scene: Scene, t: number) { const a = scene.actors.find(o => o.char === 'kunju' && o.hat != null); if (!a) return; const p = bodyAt(a, scene, t); return { x: p.x + 0.02 * Math.sin(p.heading), y: p.y + CROWN, z: p.z + 0.06 }; }
/** How high above the grass the hat sits on a standing Kunju. */
export const CROWN = 0.96;
export class Beans {
  group = new THREE.Group(); private pool: { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: Mesh; key: string }[] = []; private hat?: Mesh;
  private make() {
    const e = document.createElement('canvas'); e.width = round(W * DOT); e.height = round((UP + LOW) * DOT); const map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, UP + LOW).translate(0, (UP - LOW) / 2, 0), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false })); mesh.frustumCulled = false; this.group.add(mesh); const s = { e, map, mesh, key: '' }; this.pool.push(s); return s;
  }
  update(scene: Scene, t: number, tint: number) {
    let n = 0, flying = false; const lawn = scene.set === 'garden';
    for (const q of scene.things ?? []) if (q.kind === 'beanbed') {
      const p = this.pool[n] ?? this.make(), s = stateOf(q, t), k = q.size ?? 1, side = q.flip ? -1 : 1, moves = s.rise > 0 || s.water >= 0, key = JSON.stringify(s) + (moves ? t.toFixed(3) : ''); n++;
      if (key !== p.key) { p.key = key; const c = p.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.e.width, p.e.height); c.setTransform(DOT, 0, 0, DOT, (W / 2) * DOT, UP * DOT); this.paint(c, s, t, q); p.map.needsUpdate = true; }
      p.mesh.visible = true; p.mesh.material.depthTest = !lawn; p.mesh.material.color.setHex(tint, THREE.LinearSRGBColorSpace); p.mesh.position.set(q.x, 0, q.z); p.mesh.scale.set(side * k, k, 1);
      if (s.fall >= 0 && q.grow?.fall) { // the skin is on its way: a small hop, then down to Kunju's head, or to the grass
        const from = hatOn(1, t), to = wearer(scene, t) ?? { x: q.x + side * 0.5 * k, y: 0.07, z: q.z + 0.2 }, u = s.fall; if (u < 1 || !scene.actors.some(a => a.hat != null)) {
          flying = true; this.hat ??= (() => { const m = still(skin); this.group.add(m); return m; })(); const x0 = q.x + side * from.x * k, y0 = (heapOf(s) + 0.085 * 0.72 - 0.035 - from.y) * k, up = 0.22 * k; this.hat.visible = true; this.hat.material.color.setHex(tint, THREE.LinearSRGBColorSpace); this.hat.renderOrder = 12; this.hat.material.depthTest = false;
          this.hat.position.set(lerp(x0, to.x, u), lerp(y0, to.y, u * u) + up * 4 * u * (1 - u), lerp(q.z + 0.02, to.z, min(1, u * 2))); this.hat.rotation.z = -side * lerp(from.r, 0, smooth(u)) - side * 0.5 * sin(u * PI); this.hat.scale.setScalar(SKIN * k); } }
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].mesh.visible = false; if (this.hat && !flying) this.hat.visible = false;
  }
  private paint(c: Pen, s: ReturnType<typeof stateOf>, t: number, q: Thing) {
    c.beginPath(); c.ellipse(0.02, 0.03, 0.43, 0.1, 0, 0, 7); c.fillStyle = `rgba(52,92,30,${0.3 * max(s.dig, s.fill)})`; c.fill();
    const g = soil(c, s, t), B = (x: number, y: number, r: number) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(BEAN, BEAN); bean(c); c.restore(); };
    if (s.lies) { c.beginPath(); c.ellipse(-0.43, 0.085, 0.13, 0.024, 0, 0, 7); c.fillStyle = 'rgba(44,78,26,.38)'; c.fill(); B(-0.43, -0.02, 0.5); }
    if (s.drop >= 0 && s.fill < 0.96) { // it falls in, hops once in the hole, and the front edge of the hole hides its lower half
      const u = clamp(s.drop / DROP, 0, 1), v = clamp((s.drop - DROP) / 0.3, 0, 1), y = lerp(-(q.grow?.from ?? 0.4), 0.025, u * u) - 0.05 * 4 * v * (1 - v) + 0.1 * smooth(s.fill * 1.5); c.save(); c.beginPath(); c.rect(-1, -2, 2, 2); c.ellipse(0, 0, 0.19, 0.05, 0, 0, PI); c.clip(); B(lerp(q.grow?.aside ?? 0, 0.005, u), y - 0.025, 0.55 - 0.75 * (1 - u)); c.restore();
      if (s.fill > 0) for (let i = 0; i < 22; i++) { const w = smooth(s.fill * 1.9 - chance(i) * 0.8); if (w > 0.02) { c.beginPath(); c.ellipse((chance(i + 9) - 0.5) * 0.34, 0.03 - 0.09 * chance(i + 21), 0.055 * w, 0.03 * w, chance(i), 0, 7); c.fillStyle = i % 2 ? 'rgb(146,98,60)' : 'rgb(124,80,48)'; c.fill(); } }
    }
    if (s.peep > 0.3 && s.rise < 0.06) { // a green loop, like the back of somebody bending down
      const h = smooth((s.peep - 0.3) / 0.7), y = g.top + 0.02; c.save(); c.beginPath(); c.rect(-1, -2, 2, 2 + y + 0.006); c.clip(); c.translate(0.004, y + 0.1 * (1 - h)); c.lineCap = 'round'; for (const [w, col] of [[0.062, INK], [0.038, 'rgb(156,206,86)']] as [number, string][]) { c.beginPath(); c.moveTo(-0.036, 0.05); c.bezierCurveTo(-0.04, -0.085, 0.034, -0.095, 0.036, 0.03); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } c.restore();
      for (let i = 0; i < 5; i++) { const side = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(side * (0.05 + 0.022 * i) * h, y + 0.012 + 0.006 * i, 0.016, 0.011, 0, 0, 7); c.fillStyle = 'rgb(164,112,70)'; c.fill(); c.strokeStyle = EARTH; c.lineWidth = 0.007; c.stroke(); }
    }
    if (s.rise >= 0.06) { c.save(); c.translate(0, g.top + 0.035); c.scale(s.rise, s.rise); sprout(c, s.open, s.fall < 0, t); c.restore(); for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse((i - 2) * 0.026, g.top + 0.05 + 0.006 * (i % 2), 0.022, 0.014, 0, 0, 7); c.fillStyle = i % 2 ? 'rgb(150,102,64)' : 'rgb(134,88,54)'; c.fill(); } }
    if (s.water >= 0 && q.grow?.water) { const [, sec, x0, y0] = q.grow.water; for (let i = 0; i < 9; i++) { const from = (i / 9) * sec, u = (s.water - from) / 0.42; if (u < 0 || u > 1) continue; const x = lerp(x0, lerp(x0, 0, 0.45), u), y = -lerp(y0, 0.03, u * u); c.beginPath(); c.moveTo(x, y - 0.065); c.bezierCurveTo(x + 0.02, y - 0.028, x + 0.034, y + 0.004, x, y + 0.026); c.bezierCurveTo(x - 0.034, y + 0.004, x - 0.02, y - 0.028, x, y - 0.065); c.fillStyle = 'rgb(150,210,240)'; c.fill(); c.strokeStyle = 'rgb(62,122,168)'; c.lineWidth = 0.008; c.stroke(); } }
    void cos;
  }
}
