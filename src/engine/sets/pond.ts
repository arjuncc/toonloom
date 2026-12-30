// Puts Grandpa Fish, the golden pebble, the rings on the water and the stirred-up water into the picture. Where they are is worked out in ../fish.ts,
// and the fish himself is drawn by fish.ts.
import * as THREE from 'three';
import { FISH, FISH_LONG, fishAt, gemTaken, snoutAt, stirAt, stoneAt, type FishNow, type Stone } from '../fish';
import { thingOf } from '../brook';
import { SHORE } from '../orchard';
import { clamp, lerp, smooth, type Cue, type Scene } from '../types';
import { mouthOf, voiced } from '../visemes';
import { drawFish, WHOLE } from './fish';
import { paper } from './life';

type Pen = CanvasRenderingContext2D; const { sin, cos, PI, abs, max, min } = Math, INK = 'rgb(112,70,24)';
const chance = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

/** The golden pebble, its middle at (0, 0); k: dots in one cat-length. */
export function drawStone(c: Pen, k: number, o: { shine: number; turn?: number }, t = 0) {
  const w = 0.135 * k, h = 0.1 * k, shape = () => { c.beginPath(); c.moveTo(-w, h * 0.15); c.bezierCurveTo(-w * 1.02, -h * 0.75, -w * 0.4, -h * 1.05, w * 0.1, -h); c.bezierCurveTo(w * 0.75, -h * 0.95, w * 1.05, -h * 0.35, w, h * 0.2); c.bezierCurveTo(w * 0.95, h * 0.85, w * 0.4, h, -w * 0.1, h); c.bezierCurveTo(-w * 0.65, h, -w, h * 0.75, -w, h * 0.15); c.closePath(); };
  c.save(); const glow = c.createRadialGradient(0, 0, h * 0.5, 0, 0, w * 2.5); glow.addColorStop(0, `rgba(255,232,130,${0.62 * o.shine})`); glow.addColorStop(1, 'rgba(255,232,130,0)'); c.fillStyle = glow; c.beginPath(); c.arc(0, 0, w * 2.5, 0, 7); c.fill();
  c.save(); c.rotate(0.12 * sin((o.turn ?? 0) * 2)); shape(); c.strokeStyle = INK; c.lineWidth = 0.03 * k; c.stroke(); const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, 'rgb(255,226,104)'); g.addColorStop(0.55, 'rgb(250,190,52)'); g.addColorStop(1, 'rgb(214,138,34)'); c.fillStyle = g; c.fill();
  c.save(); shape(); c.clip(); const r = (((o.turn ?? 0) % 2) + 2) % 2 - 1; c.fillStyle = 'rgba(190,116,28,.42)'; for (const [x, y, s] of [[-0.45, 0.4, 0.16], [0.35, 0.05, 0.13], [0.1, 0.6, 0.12], [1.1, 0.3, 0.14]]) { const u = ((((x + r + 1) % 2) + 2) % 2) - 1; c.beginPath(); c.ellipse(u * w, y * h, s * w * cos(u * 1.2), s * h * 1.3, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,250,206,.95)'; c.beginPath(); c.ellipse(-w * 0.36, -h * 0.48, w * 0.3, h * 0.2, -0.3, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.12, -h * 0.66, h * 0.11, 0, 7); c.fill(); c.restore(); c.restore();
  const star = (x: number, y: number, r0: number) => { if (r0 < 0.4) return; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, q = i % 2 ? r0 * 0.2 : r0; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = 'rgba(255,255,240,.96)'; c.fill(); }; const p = 0.5 + 0.5 * sin(t * 2.6), q = 0.5 + 0.5 * sin(t * 2.6 + 2.6); star(w * 0.72, -h * 0.95, 0.085 * k * p * o.shine); star(-w * 0.9, -h * 0.55, 0.055 * k * q * o.shine); c.restore();
}

/** Where the sand of the bank ends, as dots of the picture: only behind it is there water. */
const BANK = [[1120, 1175], [1180, 1262], [1207, 1279], [1252, 1287], [1300, 1301], [1333, 1333], [1430, 1341], [1533, 1348], [1640, 1360], [1706, 1367], [1800, 1330], [2500, 1330], [2500, 940], [1120, 940]];
export class Pond {
  group = new THREE.Group(); private low = paper(0.1, true); private gem = paper(0.2, true); private front = paper(3.05, false); private v = new THREE.Vector3();
  constructor() { this.group.add(this.low.mesh, this.gem.mesh, this.front.mesh); }
  private at(s: ReturnType<typeof paper>, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, unit: number, w: number, h: number, near = 0.25) {
    const c = s.pen; if (!s.used) { s.used = true; if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; s.map.dispose(); } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; s.map.needsUpdate = true; s.mesh.visible = true; s.mesh.material.uniforms.deep.value = this.v.set(x, y, z + near).project(cam).z; }
    const p = this.v.set(x, y, z).project(cam), px = ((p.x + 1) / 2) * w, py = ((1 - p.y) / 2) * h, k = (((this.v.set(x, y + 1, z).project(cam).y + 1) / 2) * h - (h - py)) * unit; c.setTransform(k, 0, 0, k, px, py); return c;
  }
  update(scene: Scene, t: number, tint: number, cam: THREE.PerspectiveCamera, w: number, h: number, loud: ((who: string, t: number) => number | null) | undefined, cues: Cue[], all: number) {
    const sheets = [this.low, this.gem, this.front]; for (const s of sheets) s.used = false; if (!scene.things?.some(q => q.kind === 'grandpafish' || q.kind === 'goldpebble' || q.kind === 'ripples')) { for (const s of sheets) s.mesh.visible = false; return; }
    cam.updateMatrixWorld(); for (const s of sheets) s.mesh.material.uniforms.tint.value.setHex(tint, THREE.LinearSRGBColorSpace);
    const under = scene.set === 'underwater', cue = cues.find(q => q.who === FISH && all >= q.start - 0.25 && all < q.end + 0.3), l = loud?.(FISH, all) ?? null, says = cue ? smooth((all - cue.start + 0.25) / 0.3) * smooth((cue.end + 0.3 - all) / 0.3) : 0;
    let mouth = undefined as ReturnType<typeof mouthOf> | undefined; if (cue && all >= cue.start && all < cue.end) { mouth = mouthOf(cue.text, all - cue.start, cue.end - cue.start, 1, l != null); if (l != null) mouth = voiced(mouth, l); }
    const f = fishAt(scene, t, mouth, says), s = gemTaken(scene, t) ? undefined : stoneAt(scene, t), stir = stirAt(scene, t);
    if (f) { if ((t + 0.7) % 4.1 > 3.97 && f.pose.lid >= 0) f.pose.lid = 1; under ? this.swims(cam, scene, f, t, w, h) : this.floats(cam, f, t, w, h); }
    if (s) { const c = this.at(under ? this.gem : this.low, cam, s.x, s.y + 0.09 * s.size, s.z, s.size, w, h); this.stone(c, s, t, under); }
    if (stir) under ? this.murk(cam, stir.murk, t, w, h) : this.stirred(cam, stir, t, w, h);
    for (const q of sheets) if (!q.used) q.mesh.visible = false;
  }
  private stone(c: Pen, s: Stone, t: number, under: boolean) { c.fillStyle = 'rgba(70,46,20,.28)'; c.beginPath(); c.ellipse(0, 0.09, 0.17, 0.045, 0, 0, 7); c.fill(); const k = 200; c.scale(1 / k, 1 / k); drawStone(c, k, s, t); if (!under && s.z < -1.2) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,214,224,.26)'; c.fillRect(-0.2 * k, -0.2 * k, 0.4 * k, 0.4 * k); c.globalCompositeOperation = 'source-over'; } }
  /** Under water: his shadow on the sand, the bubbles, and he himself. */
  private swims(cam: THREE.PerspectiveCamera, scene: Scene, f: FishNow, t: number, w: number, h: number) {
    const high = clamp(1 - f.y / 3.4, 0.25, 1), sh = this.at(this.low, cam, f.x, 0.02, f.z, 1, w, h), wide = lerp(0.35, 0.86, abs(sin(f.pose.yaw(0.4)))) * f.size; sh.fillStyle = `rgba(58,58,40,${0.24 * high})`; sh.beginPath(); sh.ellipse(0.1, 0, wide, wide * 0.2, 0, 0, 7); sh.fill();
    for (let n = Math.floor((t - 3) / 0.62); n <= Math.floor(t / 0.62); n++) { if (chance(n) < 0.42) continue; const born = n * 0.62, age = t - born, was = fishAt(scene, born); if (age < 0 || !was) continue; const [x, y, z] = snoutAt(was), r = lerp(0.028, 0.066, chance(n + 40)) * smooth(age / 0.35), c = this.at(this.low, cam, x + 0.05 * sin(age * 3.4 + n) + 0.1 * (chance(n + 9) - 0.5), y + 0.1 + age * 0.62, z, 1, w, h); c.globalAlpha = 1 - smooth((age - 2) / 0.9); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = 'rgba(214,246,244,.3)'; c.fill(); c.strokeStyle = 'rgba(236,255,252,.95)'; c.lineWidth = r * 0.24; c.stroke(); c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.24, 0, 7); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; } // they rise behind his head
    const unit = (f.size * FISH_LONG) / WHOLE; drawFish(this.at(this.low, cam, f.x, f.y, f.z, unit, w, h), f.pose, t);
  }
  /** At the surface: what is under the water shines through it, and small rings lie round him. */
  private floats(cam: THREE.PerspectiveCamera, f: FishNow, t: number, w: number, h: number) {
    const unit = (f.size * FISH_LONG) / WHOLE, c = this.at(this.low, cam, f.x, f.y, f.z, unit, w, h), top = f.y / unit; drawFish(c, f.pose, t);
    const line = () => { c.beginPath(); c.moveTo(-700, top + 700); for (let x = -700; x <= 700; x += 20) c.lineTo(x, top + 3.5 * sin(x * 0.045 + t * 2.1) + 2 * sin(x * 0.1 - t * 2.9)); c.lineTo(700, top + 700); c.closePath(); };
    c.globalCompositeOperation = 'source-atop'; line(); c.fillStyle = 'rgba(74,156,180,.66)'; c.fill(); c.globalCompositeOperation = 'destination-out'; line(); const g = c.createLinearGradient(0, top, 0, top + 130); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,.97)'); c.fillStyle = g; c.fill(); c.globalCompositeOperation = 'source-over';
    const y = f.pose.yaw(0.35), along = abs(sin(y)), mid = -sin(y) * -34, pulse = (t * 0.55) % 1; for (const [a, k] of [[1 - pulse, 0.55 + 0.45 * pulse], [pulse, 0.1 * pulse + 1]]) { const rx = lerp(104, 196, along) * k, ry = lerp(46, 40, along) * k, o = 0.85 * sin(PI * clamp(a, 0, 1)); c.strokeStyle = `rgba(232,250,252,${o})`; c.lineWidth = 4.5; for (const [p, q] of [[0.25, 1.25], [1.6, 2.85]]) { c.beginPath(); c.ellipse(mid, top + 4, rx, ry, 0, p, q); c.stroke(); } }
  }
  private water(cam: THREE.PerspectiveCamera, c: Pen, w: number, h: number) { // only where the picture shows water
    const E = SHORE, H = (E.floor - E.sky) * E.far; c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); BANK.forEach(([px, py], i) => { const far = H / (py - E.sky), k = (E.s * E.far) / far, p = this.v.set((px - E.x) / k, 0, E.far - far).project(cam), x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.clip(); }
  private stirred(cam: THREE.PerspectiveCamera, o: NonNullable<ReturnType<typeof stirAt>>, t: number, w: number, h: number) {
    if (o.murk < 0.01 && !o.rings.length) return; let c = this.at(this.low, cam, o.x, 0, o.z, 1, w, h, 0.9); c.save(); this.water(cam, c, w, h); c = this.at(this.low, cam, o.x, 0, o.z, 1, w, h);
    if (o.murk > 0.01) for (let i = 0; i < 16; i++) { const a = i * 2.4 + t * 0.05, d = 0.68 * Math.sqrt((i + 0.5) / 16), x = cos(a) * d * 1.35 + 0.05 * sin(t * 0.8 + i), y = sin(a) * d * 0.46, r = lerp(0.3, 0.5, chance(i)); c.save(); c.translate(x, y); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(158,150,106,${0.88 * o.murk})`); g.addColorStop(0.6, `rgba(152,156,116,${0.62 * o.murk})`); g.addColorStop(1, 'rgba(150,170,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
    for (const { x, age, strong } of o.rings) for (let i = 0; i < 3; i++) { const u = age - i * 0.42; if (u <= 0) continue; const r = 0.1 + 0.42 * u, a = strong * (1 - smooth((u - 0.9) / 2.2)) * smooth(u / 0.15); if (a < 0.02) continue; c.strokeStyle = `rgba(238,252,253,${0.9 * a})`; c.lineWidth = lerp(0.04, 0.018, min(1, u / 2.4)); c.beginPath(); c.ellipse(x, 0, r, r * 0.42, 0, 0.2 + i, 5.6 + i); c.stroke(); }
    for (const { x, age, strong } of o.rings) if (age < 0.62 && strong > 0.75) for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.33, v = lerp(0.75, 1.25, chance(i + x * 9)) * strong, px = x + cos(a) * v * age * 0.9, py = sin(a) * v * age * 1.9 + 2.6 * age * age, r = 0.034 * (1 - age * 0.7); c.beginPath(); c.arc(px, py, r, 0, 7); c.fillStyle = 'rgba(190,232,242,.95)'; c.fill(); c.strokeStyle = 'rgba(80,150,176,.9)'; c.lineWidth = 0.011; c.stroke(); }
    c.restore();
  }
  /** Mud in the water: a soft curtain over everything, which settles. */
  private murk(cam: THREE.PerspectiveCamera, m: number, t: number, w: number, h: number) {
    if (m < 0.01) return; const c = this.at(this.front, cam, 0, 0, 0, 1, w, h); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(150,150,112,${0.6 * m})`; c.fillRect(0, 0, w, h); const R = max(w, h) * 0.3;
    for (let i = 0; i < 20; i++) { const a = i * 2.4 + 0.1 * t, x = w * (0.5 + 0.55 * cos(a) * Math.sqrt(chance(i + 2))), y = h * (0.62 + 0.42 * sin(a * 1.3) + 0.2 * (1 - m)) + 14 * sin(t * 0.7 + i), r = R * lerp(0.6, 1.15, chance(i + 7)), g = c.createRadialGradient(x, y, 0, x, y, r), d = i % 3 ? '176,164,116' : '126,130,96'; g.addColorStop(0, `rgba(${d},${0.5 * m})`); g.addColorStop(1, `rgba(${d},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 46; i++) { const x = w * ((chance(i) + 0.012 * sin(t * 0.6 + i) + t * 0.004) % 1), y = h * ((chance(i + 60) + t * 0.018 * lerp(0.4, 1, chance(i + 5))) % 1), r = h * lerp(0.0014, 0.0034, chance(i + 30)); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = `rgba(98,82,48,${0.55 * m})`; c.fill(); }
  }
  /** What lies under a point of the picture. */
  pick(r: THREE.Raycaster, scene: Scene | undefined, t: number, z: number): string | null {
    if (!scene) return null; const hit = (x: number, y: number, d: number, s: number) => d > z - 0.1 && r.ray.intersectsSphere(new THREE.Sphere(new THREE.Vector3(x, y, d), s)), f = fishAt(scene, t), s = stoneAt(scene, t);
    if (s && hit(s.x, s.y + 0.09, s.z, 0.2)) return thingOf(scene, 'goldpebble')!.id; if (f && (hit(f.x, f.y, f.z, 0.42 * f.size) || hit(f.x + 0.6 * sin(f.pose.yaw(0.5)), f.y, f.z, 0.34 * f.size))) return thingOf(scene, 'grandpafish')!.id; const q = thingOf(scene, 'ripples'); return q && scene.set !== 'underwater' && hit(q.x, 0, q.z, 0.5) ? q.id : null;
  }
}
