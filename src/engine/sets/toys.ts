// Draws the ball, the bubble bottle, the bubbles, the leaf umbrella, puddles and the rain. Where they are and when is worked out in ../toys.ts.
import * as THREE from 'three';
import { ballAt, BALL, bubblesAt, skyAt, splashesAt, wandTaken, wet } from '../toys';
import { clamp, lerp, smooth, type CharKey, type Scene } from '../types';
import { PIC, type Pic } from '../orchard';
import { bloomAt, boatAt, leafTaken, WATER } from '../river';
import { BLOOM, bloom, BOAT, boatBack, boatFront, boatMirror, LEAF, longLeaf, ripples } from './river';
import type { Pose } from '../pose';

type Pen = CanvasRenderingContext2D; const { sin, cos, exp, abs, hypot, floor, PI, max, min } = Math, TAU = PI * 2, INK = 'rgb(70,44,40)';
const chance = (n: number) => { const x = sin(n * 127.1 + 3.7) * 43758.5; return x - floor(x); };
const paint = (w: number, h: number, draw: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; draw(c); return e; };
const tex = (e: HTMLCanvasElement) => { const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };

/** The bubble wand: its handle at (0, 0), the ring at its end, l long, pointing up. The same in the bottle and in Minnu's paw. film: how much soap shines in the ring. */
export const WAND = 0.46, HOOP = 0.095;
export function drawWand(c: Pen, l: number, film: number) {
  const r = l * (HOOP / WAND), w = l * 0.075; c.save(); c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, l * 0.12); c.lineTo(0, -l + 2 * r); c.strokeStyle = INK; c.lineWidth = w * 1.75; c.stroke(); c.strokeStyle = 'rgb(255,204,62)'; c.lineWidth = w; c.stroke();
  c.beginPath(); c.arc(0, -l + r, r, 0, 7); if (film > 0.02) { c.globalAlpha = 0.45 * film; c.fillStyle = 'rgb(196,240,255)'; c.fill(); c.globalAlpha = 1; } c.strokeStyle = INK; c.lineWidth = w * 1.75; c.stroke(); c.strokeStyle = 'rgb(255,110,150)'; c.lineWidth = w; c.stroke(); c.restore();
}
/** The bottle: 1 cat-length is k dots, its foot at (0, 0). */
const bottle = (c: Pen, k: number, wand: boolean) => {
  const w = 0.155 * k, h = 0.33 * k, n = 0.075 * k; if (wand) { c.save(); c.translate(0, -0.17 * k); c.rotate(0.1); drawWand(c, WAND * k, 0); c.restore(); }
  const body = () => { c.beginPath(); c.moveTo(-n, -h - 0.07 * k); c.lineTo(-n, -h + 0.02 * k); c.quadraticCurveTo(-w, -h + 0.05 * k, -w, -h + 0.12 * k); c.lineTo(-w, -0.04 * k); c.quadraticCurveTo(-w, 0, -w + 0.04 * k, 0); c.lineTo(w - 0.04 * k, 0); c.quadraticCurveTo(w, 0, w, -0.04 * k); c.lineTo(w, -h + 0.12 * k); c.quadraticCurveTo(w, -h + 0.05 * k, n, -h + 0.02 * k); c.lineTo(n, -h - 0.07 * k); c.closePath(); };
  body(); c.fillStyle = 'rgba(150,220,246,.92)'; c.fill(); c.save(); body(); c.clip(); c.fillStyle = 'rgb(96,186,232)'; c.fillRect(-w, -h * 0.82, 2 * w, h); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-w * 0.78, -h * 0.98, w * 0.24, h * 0.9); c.fillStyle = 'rgba(30,90,150,.2)'; c.fillRect(w * 0.6, -h * 1.1, w, h * 1.2);
  c.fillStyle = 'rgb(255,246,214)'; c.fillRect(-w, -h * 0.62, 2 * w, h * 0.42); for (const [x, y, r, q] of [[-0.4, -0.42, 0.24, 'rgb(255,140,170)'], [0.12, -0.36, 0.17, 'rgb(120,200,240)'], [0.5, -0.46, 0.21, 'rgb(255,196,80)']] as const) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fillStyle = q; c.fill(); } c.restore();
  body(); c.strokeStyle = INK; c.lineWidth = 0.017 * k; c.stroke(); c.beginPath(); c.roundRect(-n * 1.25, -h - 0.1 * k, n * 2.5, 0.05 * k, 0.02 * k); c.fillStyle = 'rgb(255,110,150)'; c.fill(); c.stroke();
};
const ballSkin = () => paint(320, 320, c => { // what turns: red, with a white band and two small stars
  c.translate(160, 160); c.beginPath(); c.arc(0, 0, 150, 0, 7); c.clip(); c.fillStyle = 'rgb(232,46,44)'; c.fillRect(-160, -160, 320, 320);
  c.beginPath(); c.moveTo(-170, -34); c.quadraticCurveTo(0, 18, 170, -34); c.lineTo(170, 26); c.quadraticCurveTo(0, 78, -170, 26); c.closePath(); c.fillStyle = 'rgb(255,248,238)'; c.fill(); c.strokeStyle = 'rgb(176,26,32)'; c.lineWidth = 5; c.stroke();
  const star = (x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.46 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = 'rgb(255,214,72)'; c.fill(); c.strokeStyle = 'rgb(190,96,20)'; c.lineWidth = 3.5; c.stroke(); }; star(-4, -92, 36); star(6, 108, 30);
});
const ballLight = () => paint(320, 320, c => { // what stays: light from above, shade below, the line around it
  c.translate(160, 160); c.save(); c.beginPath(); c.arc(0, 0, 150, 0, 7); c.clip(); const g = c.createRadialGradient(-46, -56, 40, 0, 0, 160); g.addColorStop(0, 'rgba(90,0,10,0)'); g.addColorStop(0.62, 'rgba(90,0,10,.04)'); g.addColorStop(1, 'rgba(90,0,20,.42)'); c.fillStyle = g; c.fillRect(-160, -160, 320, 320); c.beginPath(); c.ellipse(-58, -78, 40, 23, -0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.72)'; c.fill(); c.beginPath(); c.ellipse(-100, -34, 9, 14, 0.4, 0, 7); c.fill(); c.restore();
  c.beginPath(); c.arc(0, 0, 150, 0, 7); c.strokeStyle = 'rgb(112,16,26)'; c.lineWidth = 9; c.stroke();
});
const bubble = () => paint(384, 384, c => {
  c.translate(192, 192); const R = 176; let g = c.createRadialGradient(0, 0, R * 0.3, 0, 0, R); g.addColorStop(0, 'rgba(214,244,255,.12)'); g.addColorStop(0.7, 'rgba(190,232,255,.24)'); g.addColorStop(1, 'rgba(150,210,255,.62)'); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = g; c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.lineWidth = 30; const arc = (r: number, a: number, b: number, q: string) => { c.beginPath(); c.arc(0, 0, r, a, b); c.strokeStyle = q; c.stroke(); }; c.filter = 'blur(5px)';
  arc(R - 16, 0.1, 1.5, 'rgba(255,150,206,.75)'); arc(R - 18, 1.4, 2.7, 'rgba(255,226,120,.7)'); arc(R - 16, 2.6, 3.9, 'rgba(130,236,190,.7)'); arc(R - 16, 3.8, 5.2, 'rgba(120,190,255,.8)'); arc(R - 16, 5.1, 6.4, 'rgba(200,160,255,.75)'); c.lineWidth = 14; arc(R - 44, 0.5, 1.9, 'rgba(255,255,255,.4)'); c.filter = 'none'; c.restore();
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.strokeStyle = 'rgba(70,130,190,.85)'; c.lineWidth = 6; c.stroke(); c.beginPath(); c.arc(0, 0, R - 5, 0, 7); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.95)'; c.save(); c.translate(-76, -84); c.rotate(-0.75); c.beginPath(); c.ellipse(0, 0, 46, 21, 0, 0, 7); c.fill(); c.restore(); c.beginPath(); c.arc(-122, -26, 10, 0, 7); c.fill(); c.globalAlpha = 0.7; c.beginPath(); c.ellipse(84, 88, 24, 11, -0.8, 0, 7); c.fill();
});
const burst = () => paint(384, 384, c => { c.translate(192, 192); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.12, r = i % 2 ? 160 : 128, q = ['rgb(255,150,206)', 'rgb(120,200,255)', 'rgb(255,226,120)', 'rgb(150,236,196)'][i % 4]; c.save(); c.rotate(a); c.translate(r, 0); c.beginPath(); c.ellipse(0, 0, i % 2 ? 19 : 13, i % 2 ? 11 : 9, 0, 0, 7); c.fillStyle = q; c.fill(); c.strokeStyle = 'rgba(70,130,190,.85)'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(-4, -3, 4, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore(); } });
const glitter = () => paint(128, 128, c => { c.translate(64, 64); c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, r = i % 2 ? 10 : 60; c.lineTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(120,190,255,.95)'; c.lineWidth = 5; c.stroke(); c.fill(); });
/** The big leaf, held by its stalk, seen from the side: it arches over the friends and its tip hangs down. 1 cat-length is 300 dots; the hand holds the stalk at (HOLD, 540). */
const HOLD = 350, HAND = { x: 0.42, y: 0.6 };
/** How far the leaf reaches on both sides of the friend who holds it, in the direction of the face. */
export const SHELTER = { back: -0.62, front: 1.84, up: 1.45 };
const leaf = () => paint(790, 580, c => {
  const stalk = () => { c.beginPath(); c.moveTo(HOLD - 8, 566); c.bezierCurveTo(HOLD + 16, 440, HOLD - 34, 330, 262, 176); }; stalk(); c.strokeStyle = 'rgb(34,78,34)'; c.lineWidth = 23; c.stroke(); stalk(); c.strokeStyle = 'rgb(134,190,84)'; c.lineWidth = 12; c.stroke();
  const under = () => { c.beginPath(); c.moveTo(30, 262); c.bezierCurveTo(58, 210, 160, 186, 262, 190); c.bezierCurveTo(420, 196, 600, 210, 762, 318); c.bezierCurveTo(660, 288, 560, 280, 470, 268); c.bezierCurveTo(380, 256, 310, 262, 226, 256); c.bezierCurveTo(150, 250, 80, 250, 30, 262); c.closePath(); };
  const top = () => { c.beginPath(); c.moveTo(30, 262); c.bezierCurveTo(24, 170, 84, 84, 190, 48); c.bezierCurveTo(330, 4, 520, 46, 640, 146); c.bezierCurveTo(704, 200, 740, 262, 762, 318); c.bezierCurveTo(700, 286, 664, 262, 612, 254); c.bezierCurveTo(560, 246, 520, 262, 470, 244); c.bezierCurveTo(400, 222, 330, 250, 262, 226); c.bezierCurveTo(190, 236, 100, 214, 30, 262); c.closePath(); };
  under(); c.fillStyle = 'rgb(46,112,52)'; c.fill(); c.strokeStyle = 'rgb(30,84,36)'; c.lineWidth = 8; c.stroke();
  top(); const g = c.createLinearGradient(0, 20, 0, 290); g.addColorStop(0, 'rgb(154,218,92)'); g.addColorStop(0.55, 'rgb(104,188,72)'); g.addColorStop(1, 'rgb(70,154,60)'); c.fillStyle = g; c.fill(); c.save(); top(); c.clip();
  const rib = () => { c.beginPath(); c.moveTo(262, 176); c.bezierCurveTo(400, 96, 600, 150, 762, 318); }; c.strokeStyle = 'rgba(40,112,44,.3)'; for (const [x, y, ex, ey, bx, by] of [[330, 146, 300, 20, 300, 80], [420, 130, 430, 10, 418, 70], [510, 146, 560, 50, 530, 90], [600, 186, 670, 120, 634, 146], [330, 146, 380, 260, 366, 200], [430, 131, 500, 262, 478, 196], [530, 152, 612, 260, 584, 204], [620, 196, 690, 280, 664, 236], [262, 176, 130, 60, 190, 100], [262, 176, 40, 180, 140, 150], [262, 176, 120, 250, 190, 216]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(bx, by, ex, ey); c.strokeStyle = 'rgba(214,244,150,.85)'; c.lineWidth = 5; c.stroke(); }
  rib(); c.strokeStyle = 'rgb(222,246,160)'; c.lineWidth = 11; c.stroke(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(200, 92, 74, 17, -0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(560, 116, 66, 13, 0.5, 0, 7); c.fill(); c.restore(); top(); c.strokeStyle = 'rgb(30,84,36)'; c.lineWidth = 9; c.stroke();
});
const pool = () => paint(1024, 1024, c => { // seen from above: it lies on the grass
  c.translate(512, 512); const edge = (k: number) => { c.beginPath(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * TAU, r = k * (430 + 34 * sin(a * 3 + 0.6) + 22 * sin(a * 5 + 2) + 12 * sin(a * 8)); c.lineTo(cos(a) * r, sin(a) * r); } c.closePath(); };
  edge(1.05); c.fillStyle = 'rgba(96,136,62,.75)'; c.fill(); edge(1.0); c.fillStyle = 'rgb(96,140,150)'; c.fill(); edge(0.97); const g = c.createLinearGradient(0, -460, 0, 460); g.addColorStop(0, 'rgb(150,200,226)'); g.addColorStop(0.5, 'rgb(186,224,240)'); g.addColorStop(1, 'rgb(126,184,216)'); c.fillStyle = g; c.fill(); c.save(); edge(0.97); c.clip(); c.fillStyle = 'rgba(255,255,255,.55)'; for (const [x, y, w, h] of [[-170, -220, 170, 40], [120, -90, 210, 34], [-90, 170, 230, 40], [220, 250, 110, 26]]) { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); } c.restore();
});
const ring = () => paint(256, 256, c => { c.translate(128, 128); c.beginPath(); c.arc(0, 0, 108, 0, 7); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 13; c.stroke(); c.beginPath(); c.arc(0, 0, 118, 0, 7); c.strokeStyle = 'rgba(70,130,170,.55)'; c.lineWidth = 5; c.stroke(); });
const drop = () => paint(96, 128, c => { c.translate(48, 78); c.beginPath(); c.moveTo(0, -66); c.bezierCurveTo(10, -36, 34, -14, 34, 10); c.arc(0, 10, 34, 0, PI); c.bezierCurveTo(-34, -14, -10, -36, 0, -66); c.closePath(); c.fillStyle = 'rgb(130,206,246)'; c.fill(); c.strokeStyle = 'rgb(44,112,170)'; c.lineWidth = 7; c.stroke(); c.beginPath(); c.ellipse(-12, 8, 7, 13, 0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); });

const KIT_DOTS = 420; let art: Record<'skin' | 'light' | 'bubble' | 'burst' | 'star' | 'leaf' | 'pool' | 'ring' | 'drop' | 'kit' | 'kitOnly' | 'soft', THREE.CanvasTexture> | undefined;
const arts = () => (art ??= { skin: tex(ballSkin()), light: tex(ballLight()), bubble: tex(bubble()), burst: tex(burst()), star: tex(glitter()), leaf: tex(leaf()), pool: tex(pool()), ring: tex(ring()), drop: tex(drop()), soft: tex(paint(128, 128, c => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(0.6, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })), kit: tex(paint(220, 300, c => { c.translate(110, 290); bottle(c, KIT_DOTS, true); })), kitOnly: tex(paint(220, 300, c => { c.translate(110, 290); bottle(c, KIT_DOTS, false); })) });
interface Seen { char: CharKey; x: number; y: number; z: number; heading: number; pose: Pose; scale: number }
type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
let boats: Record<'back' | 'front' | 'mirror' | 'ripples' | 'bloom' | 'leaf', THREE.CanvasTexture> | undefined;
const boatArts = () => { if (!boats) { const back = boatBack(), front = boatFront(); boats = { back, front, mirror: boatMirror(back, front), ripples: ripples(), bloom: bloom(), leaf: longLeaf() }; } return boats; };
/** Where Chikku's hands hold the long leaf, and Minnu's paw the flower: how far ahead and how high. */
const GRIP = { x: 0.42, y: 0.6 }, PAW = { x: 0.95, y: 0.62 };

export class Toys {
  group = new THREE.Group(); private cards: Card[] = []; private laid: Card[] = []; private n = 0; private m = 0; private eye: THREE.Vector3 | null = null; private pic: Pic = PIC; private tint = new THREE.Color();
  /** A drawing that stands up and looks at us. */
  private put(map: THREE.Texture, x: number, y: number, z: number, w: number, h: number, turn = 0, alpha = 1, over = 0, plain = false) {
    let q = this.cards[this.n]; if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, depthWrite: false })); q.frustumCulled = false; this.cards.push(q); this.group.add(q); } this.n++;
    if (q.material.map !== map) { q.material.map = map; q.material.needsUpdate = true; } q.material.opacity = alpha; q.material.color.copy(this.tint); if (plain) q.material.color.set(0xffffff); q.visible = true; q.renderOrder = over; q.position.set(x, y, z); q.scale.set(w, h, 1); q.rotation.set(0, this.eye ? Math.atan2(this.eye.x - x, this.eye.z - z) : 0, turn, 'YXZ');
  }
  /** The same, but in front of whoever stands there: nearer to us along the line of sight, so it stays at the same spot of the picture and just as large. */
  private ahead(by: number, map: THREE.Texture, x: number, y: number, z: number, w: number, h: number, turn = 0, alpha = 1, over = 0, plain = false) {
    const e = this.from(), n = 1 - by / Math.hypot(e.x - x, e.z - z); this.put(map, lerp(e.x, x, n), lerp(e.y, y, n), lerp(e.z, z, n), w * n, h * n, turn, alpha, over, plain);
  }
  private from() { return this.eye ?? { x: 0, y: (this.pic.floor - this.pic.sky) / this.pic.s, z: this.pic.far }; }
  /** One that lies on the grass, under everybody. */
  private lay(map: THREE.Texture | null, x: number, z: number, w: number, d: number, alpha: number, colour = 0xffffff, over = -2) {
    let q = this.laid[this.m]; if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, depthWrite: false })); q.frustumCulled = false; this.laid.push(q); this.group.add(q); } this.m++;
    if (q.material.map !== map) { q.material.map = map; q.material.needsUpdate = true; } q.material.color.set(colour); if (map) q.material.color.multiply(this.tint); q.material.opacity = alpha; q.visible = true; q.renderOrder = over; q.position.set(x, 0.008 + 0.002 * (over + 2), z); q.scale.set(w, 1, d);
  }
  update(scene: Scene, t: number, eye: THREE.Vector3 | null, friends: Seen[], tint: number, pic: Pic = PIC) {
    this.n = this.m = 0; this.eye = eye; this.pic = pic; this.tint.set(tint); const need = scene.things?.length || scene.bubbles || (scene.weather && scene.weather !== 'sun') || friends.some(f => f.pose.leaf > 0.02 || f.pose.pole > 0.02) || scene.actors.some(a => a.clips.some(c => c.action === 'blow'));
    if (need) this.fill(scene, t, friends);
    for (let i = this.n; i < this.cards.length; i++) this.cards[i].visible = false; for (let i = this.m; i < this.laid.length; i++) this.laid[i].visible = false;
  }
  private fill(scene: Scene, t: number, friends: Seen[]) {
    const A = arts(), sky = skyAt(scene, t), DOT = 300;
    for (const q of scene.things ?? []) {
      if (q.kind === 'ball') { const b = ballAt(scene, t)!; this.lay(A.soft, b.x + 0.03, b.z, 0.72, 0.42, 0.5, 0x3f6a26, -1); this.put(A.skin, b.x, b.y, b.z, BALL * 2.13, BALL * 2.13, b.turn, 1, 1); this.put(A.light, b.x, b.y, b.z + 0.002, BALL * 2.13, BALL * 2.13, 0, 1, 1); }
      if (q.kind === 'bubblekit') { this.lay(A.soft, q.x + 0.02, q.z, 0.46, 0.26, 0.5, 0x3f6a26, -1); const taken = wandTaken(scene, t); this.ahead(taken ? 0.6 : 0, taken ? A.kitOnly : A.kit, q.x, 140 / KIT_DOTS, q.z, 220 / KIT_DOTS, 300 / KIT_DOTS, 0, 1, 1); } // while the wand is out, the ring dips in behind the neck of the bottle
      if (q.kind === 'puddle') { const k = q.size ?? 1; this.lay(A.pool, q.x, q.z, 2.1 * k, 1.8 * k, 0.94); if (sky.rain > 0.02) for (let i = 0; i < 6; i++) { const P = 1.1, a = (t + i * 0.37) / P, v = floor(a) * 7.3 + i, f = a - floor(a); if (chance(v + 2) > sky.rain + 0.2) continue; const s = 0.1 + 0.42 * f; this.lay(A.ring, q.x + (chance(v) - 0.5) * 1.3 * k, q.z + (chance(v + 1) - 0.5) * k, s * k, s * k, 0.9 * (1 - f)); } }
    }
    this.river(scene, t, friends);
    for (const b of bubblesAt(scene, t)) {
      if (b.pop) { const k = 1 + 0.55 * smooth(b.pop), a = 1 - smooth((b.pop - 0.35) / 0.65); this.put(A.burst, b.x, b.y - 0.05 * b.pop * b.pop, b.z, b.r * 2.1 * k, b.r * 2.1 * k, 0, a, 3, true); continue; }
      const w = 0.035 * sin(t * 3.1 + b.seed * 2), s = b.r * 2.18; this.put(A.bubble, b.x, b.y, b.z, s * (1 + w), s * (1 - w), 0.12 * sin(t * 0.8 + b.seed), 1, 3, true);
      const g = max(0, sin(t * 2.3 + b.seed * 1.9)) ** 6; if (g > 0.05) this.put(A.star, b.x + b.r * 0.62, b.y + b.r * 0.66, b.z + 0.01, b.r * 0.95 * g, b.r * 0.95 * g, 0.2 * sin(t), 1, 4, true);
    }
    for (const f of friends) if (f.pose.leaf > 0.02) { // the leaf umbrella: the hand holds the stalk
      const s = Math.sin(f.heading) < 0 ? -1 : 1, k = smooth(f.pose.leaf), sway = 0.03 * sin(t * 2.2), x = f.x + s * HAND.x, y = f.y + f.pose.lift + (HAND.y + 0.5 * f.pose.hy) * f.scale - 0.35 * (1 - k), W = 790 / DOT, H = 580 / DOT; this.put(A.leaf, x + s * (395 - HOLD) / DOT, y + (540 - 290) / DOT, f.z - 0.02, W * s, H, sway * s, k); // behind the paw and the face, so the fingers close round the stalk
      if (sky.rain > 0.2) for (let i = 0; i < 5; i++) { const a = t * 1.15 + i * 0.29, n = floor(a), u = a - n, side = i % 2 ? 1 : -1, ex = x + s * ((side > 0 ? 756 : 34 + 22 * i) - HOLD) / DOT; if (u < 0.75) this.ahead(0.31, A.drop, ex, y + (side > 0 ? 0.68 : 0.9) - 1.75 * u * u, f.z, 0.055, 0.075, 0, 1, 2, true); }
    }
    for (const q of splashesAt(scene, t)) { // a landing in the puddle: rings, and drops that fly up and fall back
      const u = q.since; if (u < 1.3) for (const d of [0, 0.18]) { const f = (u - d) / 1.1; if (f > 0 && f < 1) this.lay(A.ring, q.x, q.z + 0.1, (0.5 + 1.3 * f) * q.size, (0.5 + 1.3 * f) * q.size, 0.95 * (1 - f)); }
      if (u < 0.62) for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI, v = 0.8 + 0.5 * chance(q.seed + i), y = 0.05 + (1.5 + 0.8 * chance(q.seed + i + 9)) * sin(a) * q.size * u - 3.6 * u * u; if (y > 0) this.ahead(0.4, A.drop, q.x + cos(a) * v * (0.3 + u * 1.3) * q.size, y, q.z, 0.09 * q.size, 0.12 * q.size, -cos(a) * 0.6, 1 - smooth((u - 0.45) / 0.17), 2, true); }
    }
    if (wet(scene)) for (const f of friends) if (f.char === 'kunju') { // drops on the feathers, and flying off when they are shaken
      const a = scene.actors.find(q => q.char === 'kunju')!, c = a.clips.find(q => q.action === 'shake' && t >= q.start && t < q.start + q.duration + 0.5), done = a.clips.some(q => q.action === 'shake' && t > q.start + 0.5);
      const way = Math.abs(sin(f.heading)) < 0.3 ? 0 : Math.sign(sin(f.heading)); if (sky.rain > 0.3 && !done) for (const [x, y] of [[-0.13 * (way || -1), 0.67], [-0.03 * (way || -1), 0.8], [-0.12, 0.34], [0.09, 0.3], [-0.01, 0.23]]) this.ahead(0.32, A.drop, f.x + x, f.y + f.pose.lift + y, f.z, 0.052, 0.07, 0, 0.95, 2, true);
      if (c) for (let i = 0; i < 22; i++) { const at = 0.25 + ((i * 0.381966) % 1) * (c.duration - 0.8), u = t - c.start - at; if (u < 0 || u > 0.75) continue; const d = chance(i) * PI, v = 0.9 + 0.7 * chance(i + 40), y = f.y + 0.42 + 0.2 * sin(d) + (0.55 + 0.9 * sin(d)) * u - 2.3 * u * u; if (y > 0.02) this.ahead(0.32, A.drop, f.x + cos(d) * (0.24 + v * u), y, f.z, 0.06, 0.08, -cos(d) * (0.4 + u), 1 - smooth((u - 0.5) / 0.25), 2, true); }
    }
    if (sky.rain > 0.02 && scene.set === 'mango') for (let i = 0; i < 70; i++) { // small splashes where the rain meets the grass
      const P = 0.42 + 0.2 * chance(i), a = t / P + chance(i + 0.5), v = floor(a) * 3.7 + i * 11.3, f = a - floor(a); if (chance(v + 5) > sky.rain) continue; const x = -4.5 + 16 * chance(v), z = -1.1 + 6.5 * chance(v + 1) ** 1.3, s = 0.05 + 0.14 * f; this.lay(A.ring, x, z, s, s, 0.75 * (1 - f)); if (f < 0.6) for (const d of [-1, 1]) this.put(A.drop, x + d * 0.11 * f, 0.02 + 0.28 * f - 0.42 * f * f, z, 0.026, 0.034, 0, 0.8, 0, true);
    }
  }
  /** The little boat with the flower in it, and the long leaf that brings it back. */
  private river(scene: Scene, t: number, friends: Seen[]) {
    const b = boatAt(scene, t), lying = scene.things?.find(q => q.kind === 'longleaf'), held = friends.filter(f => f.pose.pole > 0.02), D = 1 / BOAT.dot; if (!b && !lying && !held.length) return; const A = boatArts(), e = this.from();
    if (lying && !leafTaken(scene, t)) { const w = LEAF.long * (lying.flip ? -1 : 1); this.lay(null, lying.x, lying.z + 0.02, 1.7, 0.2, 0.16, 0x2c4a18, -1); this.put(A.leaf, lying.x, 0.1, lying.z, w, LEAF.long * 0.17, -0.03, 1); }
    const flower = bloomAt(scene, t); let into = { x: 0, y: 0, z: 0 };
    if (b) {
      const s = 1 - 0.1 * abs(b.turn), at = (px: number, py: number) => { const dx = (px - BOAT.x) * D * s, dy = (BOAT.foot - py) * D; return [b.x + dx * cos(b.tilt) - dy * sin(b.tilt), b.y + dy * cos(b.tilt) + dx * sin(b.tilt)] as const; }, [mx, my] = at(BOAT.x0 + BOAT.w / 2, BOAT.y0 + BOAT.h / 2), W = BOAT.w * D * s, H = BOAT.h * D, beat = 1 + 0.05 * sin(t * 1.9), fast = min(1, b.speed * 2.2);
      this.put(A.mirror, b.x + 0.012 * sin(t * 2.3), WATER - 0.2, b.z, W, 0.42, 0, 0.85, 0.5); this.put(A.ripples, b.x, WATER - 0.045, b.z, 1.28 * beat * (1 + 0.12 * fast), 0.28 * beat, 0, 0.75 + 0.15 * sin(t * 1.9 + 1), 0.6);
      if (fast > 0.03) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; this.put(A.ripples, b.x - Math.sign(b.turn) * (0.2 + 0.5 * u), WATER - 0.05, b.z, 1.2 + 0.7 * u, 0.24 + 0.14 * u, 0, 0.5 * fast * (1 - u) * smooth(u / 0.2), 0.55); } // small waves behind it
      this.put(A.back, mx, my, b.z, W, H, b.tilt, 1, 1); const [fx, fy] = at(...BOAT.bloom); into = { x: fx, y: fy, z: b.z }; if (flower?.is === 'boat') { const hop = flower.k < 0.5 ? 1 + 0.25 * exp(-flower.k * 7) * sin(flower.k * 26) : 1; this.put(A.bloom, fx, fy, b.z, BLOOM * hop, BLOOM / hop, -0.16 + b.tilt, 1, 1.1); } this.put(A.front, mx, my, b.z, W, H, b.tilt, 1, 1.2);
    }
    if (flower && flower.is !== 'boat') { const f = friends.find(q => q.char === flower.by!.char); if (f) { const s = sin(f.heading) < 0 ? -1 : 1, hx = f.x + s * PAW.x * f.scale, hy = f.y + PAW.y * f.scale; if (flower.is === 'paw') this.ahead(0.35, A.bloom, hx, hy + 0.08, f.z, BLOOM * 0.9 * flower.k, BLOOM * 0.9 * flower.k, 0.1 * sin(t * 3), 1, 3); else { const k = flower.k; this.put(A.bloom, lerp(hx, into.x, k), lerp(hy + 0.08, into.y, k * k) + 0.12 * sin(PI * k), lerp(f.z + 0.35, into.z, k), BLOOM, BLOOM, -0.16 * k + 0.5 * sin(PI * k), 1, k > 0.8 ? 1.1 : 3); } } }
    if (!lying || leafTaken(scene, t)) for (const f of held) { // behind the hands and the face, so the fingers close round the stalk
      const s = sin(f.heading) < 0 ? -1 : 1, low = clamp(f.pose.poleA / f.pose.pole, -1, 1), hx = f.x + s * (GRIP.x + 0.35 * f.pose.hp - 0.1 * max(0, low)) * f.scale, hy = f.y + f.pose.lift + (GRIP.y + 0.5 * f.pose.hy - 0.3 * f.pose.hp - 0.3 * max(0, low) - 0.44 * max(0, -low)) * f.scale; let a = lerp(1.32 + 0.05 * sin(t * 2.4), -0.12, max(0, -low)), l = LEAF.long * (1 - 0.5 * sin(PI * max(0, -low)));
      if (low > 0) { let to = -0.75, far = LEAF.long; if (b) { const n = (e.z - f.z) / (e.z - b.z), tx = e.x + (b.x - s * BOAT.side - e.x) * n, ty = e.y + (b.y + 0.2 - e.y) * n; to = Math.atan2(ty - hy, max(0.12, s * (tx - hx))); far = hypot(tx - hx, ty - hy) + (LEAF.grip / LEAF.w) * LEAF.long; } a = lerp(a, clamp(to, -1.45, 0.2), low); l = lerp(l, clamp(far, LEAF.long * 0.72, LEAF.long * 1.3), low) * (1 - 0.56 * sin(PI * low)); }
      const mid = l * (0.5 - LEAF.grip / LEAF.w); this.put(A.leaf, hx + s * cos(a) * mid, hy + sin(a) * mid, f.z - 0.02, l * s, (LEAF.long * LEAF.h) / LEAF.w, a * s, smooth(f.pose.pole * 1.5));
    }
  }
  /** What lies under a point of the picture. */
  pick(r: THREE.Raycaster, scene: Scene | undefined, t: number, z: number) {
    for (const q of scene?.things ?? []) {
      const b = q.kind === 'ball' ? ballAt(scene!, t) : undefined, at = b ? new THREE.Sphere(new THREE.Vector3(b.x, b.y, b.z), BALL) : q.kind === 'bubblekit' ? new THREE.Sphere(new THREE.Vector3(q.x, 0.25, q.z), 0.3) : q.kind === 'bubbles' ? new THREE.Sphere(new THREE.Vector3(q.x, 1.2, q.z), 0.8) : q.kind === 'boat' ? new THREE.Sphere(new THREE.Vector3(boatAt(scene!, t)!.x, WATER + 0.22, boatAt(scene!, t)!.z), 0.42) : q.kind === 'longleaf' ? new THREE.Sphere(new THREE.Vector3(q.x, 0.1, q.z), 0.4) : undefined;
      if (at ? r.ray.intersectsSphere(at) && (at.center.z > z - 0.1) : q.kind === 'puddle' && z === -Infinity && (() => { const p = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); return p && Math.hypot((p.x - q.x) / 1.05, (p.z - q.z) / 0.9) < 1; })()) return q.id;
    } return null;
  }
}

/** The falling rain, over the finished picture. dry: the part of the picture, from 0 to 1, that is under a leaf. */
export function rain(c: Pen, t: number, hard: number, seen: number, shift: number, dry?: { l: number; r: number; top: number; foot: number }) {
  if (hard < 0.02) return; const { width: W, height: H } = c.canvas, unit = H / (2 * seen); c.save(); c.lineCap = 'round';
  for (const [n, size, fast, thick, alpha, par] of [[70, 0.2, 1.05, 0.011, 0.5, 0.5], [46, 0.3, 1.35, 0.016, 0.62, 0.8], [18, 0.44, 1.8, 0.022, 0.6, 1.15]]) {
    const l = min(size * unit, H * 0.07), many = Math.round(n * clamp((W / H) * 1.7, 0.8, 2.6)); c.lineWidth = clamp(thick * unit, H * 0.0011, H * 0.0032);
    for (let i = 0; i < many; i++) { const a = t * fast * 0.85 + chance(i + n), k = floor(a), v = k * 13.7 + i * 3.1 + n; if (chance(v + 0.7) > hard) continue; const y = (a - k) * (H + 2 * l) - l, x0 = (((chance(v) + shift * par * 0.1) % 1) + 1) % 1, x = x0 * (W + 60) - 30 - (y / H) * 0.05 * H; if (dry && x > dry.l * W && x < dry.r * W && y > dry.top * H && y < dry.foot * H) continue; c.globalAlpha = alpha; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * 0.06, y - l); c.strokeStyle = 'rgba(228,244,255,1)'; c.stroke(); }
  } c.restore();
}
