// Draws the tiny spiral shell and the big clay pot that lies on its side. The shell follows "Natural shankh" on the user's sheet of curiosities, the pot the clay
// cooking pot (chatti) on the sheet of cups and kitchen things. The rings of sound that drift into the shell are like those of the echo, only smaller and softer.
import * as THREE from 'three';
import { STONE } from '../float';
import { MOUTH } from '../hollow';
import { lerp, smooth, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; type Q = [number, number]; const { sin, PI, min, max, atan2 } = Math, INK = 'rgb(92,52,36)';
const line = (c: Pen, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const blob = (c: Pen, p: Q[]) => { c.beginPath(); const n = p.length, m = (a: Q, b: Q): Q => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(q[0], q[1], ...m(q, p[(i + 1) % n]))); c.closePath(); };

/** The shell, 1 from tip to tip, its foot at y = 0: the spire up on the right, the open lip to the front on the left. */
export function shell(c: Pen) {
  const body: Q[] = [[-0.52, -0.05], [-0.44, -0.2], [-0.28, -0.44], [-0.14, -0.62], [0.04, -0.7], [0.2, -0.7], [0.34, -0.74], [0.48, -0.78], [0.53, -0.76], [0.46, -0.64], [0.4, -0.46], [0.36, -0.28], [0.24, -0.1], [0.04, 0.02], [-0.24, 0.02], [-0.46, 0.01]];
  blob(c, body); const g = c.createLinearGradient(-0.3, -0.7, 0.3, 0.05); g.addColorStop(0, 'rgb(253,226,192)'); g.addColorStop(0.5, 'rgb(243,188,146)'); g.addColorStop(1, 'rgb(214,138,104)'); c.fillStyle = g; c.fill();
  c.save(); blob(c, body); c.clip(); for (const [a, b, d] of [[[-0.2, -0.66], [0.1, -0.46], [0.42, -0.34]], [[0.0, -0.78], [0.2, -0.58], [0.46, -0.5]], [[0.16, -0.8], [0.3, -0.68], [0.5, -0.62]], [[0.3, -0.84], [0.38, -0.74], [0.54, -0.7]]] as [Q, Q, Q][]) { c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d); line(c, 'rgba(170,96,68,.75)', 0.026); c.beginPath(); c.moveTo(a[0] + 0.02, a[1] + 0.035); c.quadraticCurveTo(b[0] + 0.01, b[1] + 0.04, d[0], d[1] + 0.04); line(c, 'rgba(255,240,216,.7)', 0.024); } c.restore();
  const lip: Q[] = [[-0.48, -0.04], [-0.38, -0.2], [-0.2, -0.38], [0.02, -0.42], [0.2, -0.34], [0.24, -0.18], [0.12, -0.05], [-0.14, -0.01], [-0.38, 0.0]]; blob(c, lip); c.fillStyle = 'rgb(255,222,202)'; c.fill(); line(c, INK, 0.03);
  const hole: Q[] = [[-0.28, -0.09], [-0.18, -0.24], [0.0, -0.32], [0.13, -0.26], [0.14, -0.15], [0.02, -0.08], [-0.16, -0.06]]; blob(c, hole); const h = c.createLinearGradient(-0.2, -0.3, 0.1, -0.05); h.addColorStop(0, 'rgb(150,74,60)'); h.addColorStop(1, 'rgb(206,122,98)'); c.fillStyle = h; c.fill(); line(c, 'rgba(120,58,44,.8)', 0.018);
  blob(c, body); line(c, INK, 0.042);
}
/** The pot, one unit is one cat-length, its foot at y = 0 and its mouth towards us on the left. */
export function clayPot(c: Pen) {
  const { x, y, rx, ry } = MOUTH, clay = (a: string, b: string, d: string) => { const g = c.createLinearGradient(0, -1.2, 0.2, 0.05); g.addColorStop(0, a); g.addColorStop(0.4, b); g.addColorStop(1, d); return g; };
  c.beginPath(); c.ellipse(0.1, 0.02, 0.86, 0.13, 0, 0, 7); c.fillStyle = 'rgba(110,74,34,.34)'; c.fill();
  c.beginPath(); c.moveTo(0.12, -1.16); c.bezierCurveTo(0.14, -1.42, 0.5, -1.36, 0.46, -1.04); line(c, INK, 0.13); c.beginPath(); c.moveTo(0.12, -1.16); c.bezierCurveTo(0.14, -1.42, 0.5, -1.36, 0.46, -1.04); line(c, 'rgb(192,92,58)', 0.085); // the handle on top
  const belly: Q[] = [[-0.34, -1.06], [-0.1, -1.16], [0.22, -1.24], [0.56, -1.12], [0.82, -0.84], [0.88, -0.52], [0.78, -0.2], [0.5, 0.0], [0.14, 0.05], [-0.16, 0.0], [-0.36, -0.1]];
  blob(c, belly); c.fillStyle = clay('rgb(216,120,78)', 'rgb(192,92,58)', 'rgb(138,58,38)'); c.fill(); c.save(); blob(c, belly); c.clip();
  c.beginPath(); c.ellipse(0.3, -1.0, 0.34, 0.09, 0.16, 0, 7); c.fillStyle = 'rgba(246,176,128,.55)'; c.fill(); for (const [d, w] of [[0.34, 0.5], [0.42, 0.53], [0.84, 0.44]]) { c.beginPath(); c.ellipse(x + d, -y, rx * 0.86, w * 1.08, 0, -PI / 2, PI / 2); line(c, 'rgba(118,48,32,.5)', 0.02); } c.restore(); blob(c, belly); line(c, INK, 0.034);
  // the thick rim and the dark, empty inside
  c.beginPath(); c.ellipse(x, -y, rx + 0.085, ry + 0.085, 0, 0, 7); c.fillStyle = clay('rgb(232,142,98)', 'rgb(208,108,70)', 'rgb(160,72,48)'); c.fill(); line(c, INK, 0.034);
  c.beginPath(); c.ellipse(x, -y, rx, ry, 0, 0, 7); const g = c.createRadialGradient(x + 0.14, -y + 0.02, 0.04, x + 0.05, -y, 0.56); g.addColorStop(0, 'rgb(58,26,20)'); g.addColorStop(0.55, 'rgb(84,38,28)'); g.addColorStop(1, 'rgb(142,68,46)'); c.fillStyle = g; c.fill(); line(c, INK, 0.024);
  c.beginPath(); c.ellipse(x, -y, rx + 0.05, ry + 0.05, 0, PI * 1.08, PI * 1.62); line(c, 'rgba(255,206,164,.7)', 0.026);
}
/** A tiny bird far away on a branch end: only part of the scenery. */
function bird(c: Pen, t: number, sings: boolean) {
  const up = sings ? 0.04 * Math.abs(sin(t * 11)) : 0; c.save(); c.translate(0, -up * 0.3);
  for (const x of [-0.03, 0.08]) { c.beginPath(); c.moveTo(x, -0.04); c.lineTo(x + 0.01, 0.08); c.moveTo(x - 0.03, 0.09); c.lineTo(x + 0.07, 0.085); line(c, 'rgb(190,110,40)', 0.022); }
  c.beginPath(); c.moveTo(-0.1, -0.16); c.lineTo(-0.44, -0.02); c.lineTo(-0.36, 0.07); c.lineTo(-0.02, -0.02); c.closePath(); c.fillStyle = 'rgb(44,112,160)'; c.fill(); line(c, 'rgb(40,60,86)', 0.03);
  c.beginPath(); c.ellipse(0.03, -0.18, 0.24, 0.18, -0.3, 0, 7); c.fillStyle = 'rgb(84,166,210)'; c.fill(); line(c, 'rgb(40,60,86)', 0.03); c.beginPath(); c.ellipse(0.11, -0.12, 0.13, 0.1, -0.4, 0, 7); c.fillStyle = 'rgb(252,214,150)'; c.fill();
  c.beginPath(); c.arc(0.2, -0.36, 0.13, 0, 7); c.fillStyle = 'rgb(84,166,210)'; c.fill(); line(c, 'rgb(40,60,86)', 0.03); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0.31, -0.37); c.lineTo(0.45, -0.36 + s * (0.012 + up)); c.lineTo(0.31, -0.33 + s * 0.02); c.closePath(); c.fillStyle = 'rgb(240,160,56)'; c.fill(); }
  c.beginPath(); c.arc(0.23, -0.39, 0.022, 0, 7); c.fillStyle = 'rgb(30,30,40)'; c.fill(); c.beginPath(); c.ellipse(-0.04, -0.2, 0.15, 0.085, 0.35, 0, 7); c.fillStyle = 'rgb(58,134,182)'; c.fill(); line(c, 'rgb(40,60,86)', 0.02); c.restore();
}
/** How far the shell is tipped over (0 to 1). */
const tipped = (q: Thing, t: number) => { const a = q.tip; if (!a) return 0; const u = t - a.start; return smooth(u / 0.3) * (1 - smooth((u - a.sec + 0.35) / 0.3)); };
/** Three grains of sand fall out of the shell one after the other, and then lie in front of the stone. fromY: the lip of the shell. */
function grains(c: Pen, q: Thing, t: number, k: number, fromY: number) {
  const u = q.spilt ? 99 : q.tip ? t - q.tip.start - 0.42 : -1; for (let i = 0; i < 3; i++) { const v = u - i * 0.34; if (v < 0) continue; const T = 0.42, f = min(1, v / T), hop = v > T && v < T + 0.2 ? 0.05 * sin((PI * (v - T)) / 0.2) : 0, x = -0.2 * k - (0.12 + 0.11 * i) * f * k, y = lerp(fromY + 0.03, -0.07 - 0.015 * (i % 2), f * f) + hop; c.beginPath(); c.ellipse(x, -y, 0.03, 0.025, 0.4 * i, 0, 7); c.fillStyle = 'rgb(250,206,112)'; c.fill(); line(c, 'rgb(140,88,38)', 0.01); }
}
type Mesh = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; interface Sheet { e: HTMLCanvasElement; map: THREE.CanvasTexture; mesh: Mesh }
export class Hollows {
  group = new THREE.Group(); private sheets: Sheet[] = []; private n = 0; private pots: Mesh[] = []; private m = 0; private pot?: THREE.CanvasTexture; private tint = 0xffffff; private lawn = false;
  private mesh(map: THREE.Texture) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; this.group.add(m); return m; }
  private stand(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number, over: number, flip = false) { m.visible = true; m.material.depthTest = !this.lawn; m.renderOrder = over; m.material.color.setHex(this.tint, THREE.LinearSRGBColorSpace); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.scale.set((flip ? -1 : 1) * (x1 - x0), y1 - y0, 1); }
  private live(x0: number, x1: number, y0: number, y1: number, z: number, over: number, draw: (c: Pen) => void, dot: number) {
    let s = this.sheets[this.n++]; if (!s) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; this.sheets.push((s = { e, map, mesh: this.mesh(map) })); }
    const w = Math.round((x1 - x0) * dot), h = Math.round((y1 - y0) * dot); if (s.e.width !== w || s.e.height !== h) { s.e.width = w; s.e.height = h; s.map.dispose(); } const c = s.e.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(dot, 0, 0, dot, -x0 * dot, y1 * dot); c.save(); draw(c); c.restore(); s.map.needsUpdate = true; this.stand(s.mesh, x0, x1, y0, y1, z, over);
  }
  update(scene: Scene, t: number, tint: number) {
    this.n = this.m = 0; this.tint = tint; this.lawn = scene.set === 'garden'; const all = scene.things ?? [];
    for (const q of all) { const k = q.size ?? 1;
      if (q.kind === 'claypot') {
        if (!this.pot) { const e = document.createElement('canvas'); e.width = 2.2 * 620; e.height = 1.7 * 620; const c = e.getContext('2d')!; c.scale(620, 620); c.translate(1, 1.5); clayPot(c); this.pot = new THREE.CanvasTexture(e); this.pot.colorSpace = THREE.SRGBColorSpace; this.pot.anisotropy = 4; }
        const s = q.flip ? -1 : 1, m = (this.pots[this.m++] ??= this.mesh(this.pot)), x = q.x + s * 0.1 * k; this.stand(m, x - 1.1 * k, x + 1.1 * k, -0.2 * k, 1.5 * k, q.z - 0.06, 0, s < 0);
      }
      if (q.kind === 'shell') { // on a flat stone it lies on top
        const stone = all.find(o => o.kind === 'flatstone' && Math.abs(o.x - q.x) < 0.4 * (o.size ?? 1) && Math.abs(o.z - q.z) < 0.4), y = stone ? STONE.top * (stone.size ?? 1) * 1.06 : 0, L = 0.36 * k, s = q.flip ? -1 : 1, tip = tipped(q, t);
        this.live(q.x - 0.8, q.x + 0.5, -0.25, y + 0.6, q.z + 0.1, 1, c => {
          c.translate(q.x, 0); if (!stone) { c.beginPath(); c.ellipse(0.02, 0.01, L * 0.5, 0.035, 0, 0, 7); c.fillStyle = 'rgba(110,74,34,.34)'; c.fill(); } else { c.beginPath(); c.ellipse(0, -y + 0.005, L * 0.46, 0.03, 0, 0, 7); c.fillStyle = 'rgba(60,54,50,.3)'; c.fill(); }
          c.save(); c.scale(s, 1); grains(c, q, t, 1, y); c.restore();
          c.save(); c.translate(-s * L * 0.4, -y); c.rotate(-s * 0.75 * tip); c.translate(s * L * 0.4, 0); c.scale(s * L, L); shell(c); c.restore();
        }, 900);
        if (q.rings?.length) this.sound(q, t, y + 0.06 * k, s);
      }
    }
    for (let i = this.n; i < this.sheets.length; i++) this.sheets[i].mesh.visible = false; for (let i = this.m; i < this.pots.length; i++) this.pots[i].visible = false;
  }
  /** Small rings of sound drift from the bird into the shell, and turn round inside it. */
  private sound(q: Thing, t: number, y: number, s: number) {
    const b = q.bird ?? { x: q.x - 1, y: 1.9 }, sings = q.rings!.some(([a, l]) => t >= a && t < a + l), x0 = min(b.x, q.x) - 0.5, x1 = max(b.x, q.x) + 0.5, y1 = max(b.y, y) + 0.65, hole: Q = [q.x - s * 0.02, y + 0.03];
    this.live(x0, x1, min(y, b.y) - 0.3, y1, q.z + 0.14, 2, c => {
      if (q.bird) { c.save(); c.translate(b.x, -b.y); c.scale((q.x < b.x ? -1 : 1) * 0.52, 0.52); bird(c, t, sings); c.restore(); }
      const A: Q = [b.x + (q.bird ? Math.sign(q.x - b.x) * 0.3 : 0), b.y + (q.bird ? 0.2 : 0)], d = atan2(-(hole[1] - A[1]), hole[0] - A[0]);
      for (const [a, l] of q.rings!) { for (let i = 0; i < l / 0.42; i++) { const u = (t - a - i * 0.42) / 1.5; if (u <= 0 || u >= 1) continue; const e = smooth(u) * 0.5 + u * 0.5, x = lerp(A[0], hole[0], e), h = lerp(A[1], hole[1], e) + 0.16 * sin(PI * e), r = lerp(0.1, 0.17, sin(PI * min(1, e * 1.1))) * (1 - 0.55 * smooth((e - 0.75) / 0.25)), o = smooth(u / 0.12) * smooth((1 - u) / 0.08); for (const [w, col] of [[0.05, `rgba(206,124,22,${0.8 * o})`], [0.028, `rgba(255,230,120,${o})`]] as [number, string][]) { c.beginPath(); c.ellipse(x, -h, r * 0.42, r, d, 0, 7); line(c, col, w * 0.72); } }
        const k = smooth((t - a - 1.3) / 0.4) * (1 - smooth((t - a - l - 1.4) / 0.4)); if (k > 0.01) for (let n = 0; n < 3; n++) { const w = t * 7 + n * 2.1, r = 0.045 + 0.022 * n; for (const [v, col] of [[0.03, `rgba(206,124,22,${0.8 * k})`], [0.016, `rgba(255,236,140,${k})`]] as [number, string][]) { c.beginPath(); c.ellipse(hole[0], -hole[1] - 0.01, r * 1.25, r, -0.4, w, w + 2); line(c, col, v); } } }
    }, 620);
  }
}
