// Draws the paper with its prints, lying on the grass and seen from straight above, and the bowls of paint (after "Small bowl" of the user's sheet of cups and kitchen things).
// The paw print is drawn after real ones made with paint: one large pad with three lobes, four round toes that stand apart, and a slightly patchy edge.
import * as THREE from 'three';
import { bowlAt, DEEPS, fromAbove, PAINTS, paperSize, printsAt } from '../paint';
import { headAt } from '../evaluate';
import { clamp, lerp, smooth, type Hue, type Print, type Scene, type Thing } from '../types';

type Pen = CanvasRenderingContext2D; const { sin, cos, PI, max, min } = Math, INK = 'rgb(92,58,40)';
const chance = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

/** One print of about the width 1, its toes pointing up. seed: no two are quite the same. */
function shapeOf(foot: Print['foot'], seed: number): Path2D {
  const s = new Path2D(), r = (n: number) => 1 + 0.09 * (chance(seed * 7.7 + n) - 0.5);
  if (foot === 'chick') { // three long toes with round ends, and a short one behind
    const toe = (a: number, l: number, w: number, n: number) => { const L = l * r(n), dx = sin(a), dy = -cos(a), px = dy, py = -dx, q = (t: number, v: number): [number, number] => [dx * L * t + px * w * v, 0.14 + dy * L * t + py * w * v]; const m = new Path2D(); m.moveTo(...q(-0.05, 0.75)); m.bezierCurveTo(...q(0.3, 0.7), ...q(0.55, 0.55), ...q(0.78, 1.05)); m.bezierCurveTo(...q(1.08, 1.15), ...q(1.08, -1.15), ...q(0.78, -1.05)); m.bezierCurveTo(...q(0.55, -0.55), ...q(0.3, -0.7), ...q(-0.05, -0.75)); m.closePath(); s.addPath(m); };
    toe(-0.82, 0.6, 0.088, 1); toe(0, 0.68, 0.094, 2); toe(0.82, 0.6, 0.088, 3); toe(PI, 0.3, 0.078, 4); const m = new Path2D(); m.arc(0, 0.14, 0.1, 0, 7); s.addPath(m); return s;
  }
  const pad = new Path2D(), k = r(1); pad.moveTo(0, -0.07 * k); pad.bezierCurveTo(0.15, -0.1, 0.23, 0.06, 0.29, 0.16); pad.bezierCurveTo(0.37, 0.3, 0.26, 0.45, 0.13, 0.4); pad.bezierCurveTo(0.06, 0.375, -0.06, 0.375, -0.13, 0.4); pad.bezierCurveTo(-0.26, 0.45, -0.37, 0.3, -0.29, 0.16); pad.bezierCurveTo(-0.23, 0.06, -0.15, -0.1, 0, -0.07 * k); pad.closePath(); s.addPath(pad);
  for (const [x, y, a, w, h, n] of [[-0.375, -0.035, -0.45, 0.1, 0.14, 2], [-0.145, -0.27, -0.14, 0.112, 0.155, 3], [0.145, -0.27, 0.14, 0.112, 0.155, 4], [0.375, -0.035, 0.45, 0.1, 0.14, 5]]) { const m = new Path2D(); m.ellipse(x, y, w * r(n), h * r(n + 9), a, 0, 7); s.addPath(m); }
  return s;
}
const SHAPES = new Map<string, Path2D>(), shape = (f: Print['foot'], seed: number) => { const n = Math.floor(chance(seed) * 6), k = f + n; let s = SHAPES.get(k); if (!s) SHAPES.set(k, (s = shapeOf(f, n + 1))); return s; };
/** Fills a print with its colour: a darker wet edge, and a few places where the paint is thin. */
function fill(c: Pen, s: Path2D, hue: Hue, seed: number) {
  c.fillStyle = PAINTS[hue]; c.fill(s); c.save(); c.clip(s); c.strokeStyle = DEEPS[hue]; c.globalAlpha *= 0.5; c.lineWidth = 0.05; c.stroke(s); c.globalAlpha /= 0.5; c.fillStyle = 'rgba(255,255,255,.34)';
  for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(chance(seed + i) - 0.5, chance(seed + i + 40) - 0.45, 0.035, 0.012 + 0.012 * chance(i), chance(i + seed) * 3, 0, 7); c.fill(); } c.restore();
}
function print(c: Pen, p: Print, mixed: number, t: number) {
  const seed = p.x * 31.7 + p.z * 17.3 + p.at, size = p.size ?? (p.foot === 'chick' ? 0.3 : 0.42), on = (p.on ?? []).filter(q => t >= q.at), fresh = clamp((t - p.at) / 0.16, 0, 1), beat = (p.pulse ?? []).reduce((v, s) => v + (t > s && t < s + 0.55 ? sin(((t - s) / 0.55) * PI) : 0), 0);
  c.save(); c.translate(p.x, p.z); c.rotate(p.turn ?? 0); c.scale(size * (0.86 + 0.14 * fresh) * (1 + 0.2 * beat), size * (0.86 + 0.14 * fresh) * (1 + 0.2 * beat)); c.globalAlpha *= 0.4 + 0.6 * fresh;
  const own = shape(p.foot, seed), tops = on.map(q => { const m = new DOMMatrix().translate(q.dx, q.dz).rotate(((q.turn ?? 0) * 180) / PI).scale(q.size ?? 0.66), s = new Path2D(); s.addPath(shape('chick', seed + q.dx), m); return { s, hue: q.hue }; });
  if (mixed < 1) { fill(c, own, p.hue, seed); for (const o of tops) fill(c, o.s, o.hue, seed + 3); }
  if (p.mix && mixed > 0) { // the two colours turn round each other, and where they touch the new one begins
    const all = new Path2D(); all.addPath(own); for (const o of tops) all.addPath(o.s); c.save(); c.globalAlpha *= smooth(mixed / 0.22);
    const second = tops[0]?.hue ?? 'yellow', g = smooth((mixed - 0.3) / 0.65), wind = 1.2 + 3.4 * mixed; c.clip(all); c.fillStyle = PAINTS[p.hue]; c.fillRect(-1.2, -1.2, 2.4, 2.4);
    for (const [hue, turn, wide] of [[second, 0, 0.85], [p.mix.hue, 0.8, 0.35 + 1.3 * g]] as [Hue, number, number][]) { c.fillStyle = PAINTS[hue]; for (let arm = 0; arm < 2; arm++) { c.beginPath(); const N = 26, edge = (i: number, w: number) => { const r = (i / N) * 0.95, a = arm * PI + turn + r * 5.2 * (1 - 0.35 * mixed) - wind + w * lerp(0.9, 1, i / N); return [cos(a) * r, 0.05 + sin(a) * r] as const; }; for (let i = 0; i <= N; i++) c.lineTo(...edge(i, 0)); for (let i = N; i >= 0; i--) c.lineTo(...edge(i, wide)); c.closePath(); c.fill(); } }
    c.globalAlpha *= smooth((mixed - 0.45) / 0.5); c.fillStyle = PAINTS[p.mix.hue]; c.fillRect(-1.2, -1.2, 2.4, 2.4); c.restore();
    if (mixed > 0.85) { c.save(); c.globalAlpha *= smooth((mixed - 0.85) / 0.15); fill(c, all, p.mix.hue, seed); c.restore(); }
    const glint = t - (p.mix.start + p.mix.sec * 0.8); if (glint > 0 && glint < 1.3) for (let i = 0; i < 6; i++) { const u = (glint - i * 0.09) / 0.8; if (u <= 0 || u >= 1) continue; const a = i * 1.05 + 0.4, d = 0.62 + 0.14 * u, r = 0.12 * sin(u * PI); c.save(); c.translate(cos(a) * d, 0.05 + sin(a) * d); c.beginPath(); for (let n = 0; n < 8; n++) { const w = (n * PI) / 4, l = n % 2 ? r * 0.28 : r; c.lineTo(cos(w) * l, sin(w) * l); } c.closePath(); c.fillStyle = 'rgb(255,226,110)'; c.fill(); c.strokeStyle = 'rgba(214,150,30,.8)'; c.lineWidth = 0.012; c.stroke(); c.restore(); }
  }
  c.restore();
}
/** The sheet itself, one unit is one cat-length, its middle at (0, 0). */
function sheet(c: Pen, q: Thing, t: number, plain = false) {
  const { w, d } = paperSize(q), edge = (o = 0) => { c.beginPath(); const N = 40, pt = (u: number, v: number) => { const a = 0.012 * sin(u * 13 + 1) + 0.01 * sin(v * 17), x = (u - 0.5) * (w + o), y = (v - 0.5) * (d + o); c.lineTo(x + a, y + 0.012 * sin(u * 11 + v * 5)); }; for (let i = 0; i <= N; i++) pt(i / N, 0); for (let i = 0; i <= N; i++) pt(1, i / N); for (let i = N; i >= 0; i--) pt(i / N, 1); for (let i = N; i >= 0; i--) pt(0, i / N); c.closePath(); };
  if (!plain) { c.save(); c.translate(0.02, 0.045); edge(0.04); c.fillStyle = 'rgba(52,92,30,.42)'; c.fill(); c.restore(); }
  edge(); const g = c.createLinearGradient(-w / 2, -d / 2, w / 2, d / 2); g.addColorStop(0, 'rgb(255,255,253)'); g.addColorStop(1, 'rgb(247,246,238)'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(150,140,120,.75)'; c.lineWidth = 0.022; c.stroke();
  c.save(); edge(-0.01); c.clip(); for (const { p, mixed } of printsAt(q, t)) print(c, p, mixed, t); c.restore();
}
const inks = (c: Pen, w: number) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
/** The bowl, 1 wide, its foot at (0, 0), y down. The back half is drawn behind whoever stands in it, the front half before the feet. */
const RIM = 0.5, UP = 0.4, OVAL = 0.115;
function bowlBack(c: Pen, hue: Hue) {
  c.beginPath(); c.ellipse(0, -UP, RIM, OVAL, 0, 0, 7); c.fillStyle = 'rgb(253,246,228)'; c.fill(); inks(c, 0.032);
  c.beginPath(); c.ellipse(0, -UP + 0.012, RIM * 0.88, OVAL * 0.8, 0, 0, 7); c.fillStyle = PAINTS[hue]; c.fill(); c.strokeStyle = DEEPS[hue]; c.lineWidth = 0.016; c.stroke(); c.beginPath(); c.ellipse(-0.14, -UP - 0.025, 0.16, 0.022, -0.05, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
}
function bowlFront(c: Pen, hue: Hue) {
  const body = () => { c.beginPath(); c.moveTo(-RIM, -UP); c.bezierCurveTo(-RIM * 0.99, -0.2, -0.32, -0.05, -0.2, -0.045); c.lineTo(-0.2, 0); c.quadraticCurveTo(0, 0.03, 0.2, 0); c.lineTo(0.2, -0.045); c.bezierCurveTo(0.32, -0.05, RIM * 0.99, -0.2, RIM, -UP); c.ellipse(0, -UP, RIM, OVAL, 0, 0, PI); c.closePath(); };
  body(); const g = c.createLinearGradient(-RIM, 0, RIM, 0); g.addColorStop(0, 'rgb(255,250,236)'); g.addColorStop(0.6, 'rgb(250,240,218)'); g.addColorStop(1, 'rgb(226,208,178)'); c.fillStyle = g; c.fill(); c.save(); body(); c.clip();
  const band = (y: number, w: number, col: string, wave = 0) => { c.beginPath(); for (let i = 0; i <= 44; i++) { const x = -0.52 + (i / 44) * 1.04, y0 = y + OVAL * Math.sqrt(max(0, 1 - (x / 0.52) ** 2)) + wave * (i % 4 < 2 ? 1 : -1) * 0.5; if (i) c.lineTo(x, y0); else c.moveTo(x, y0); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  c.lineJoin = 'round'; band(-UP + 0.075, 0.02, DEEPS[hue]); band(-UP + 0.13, 0.026, PAINTS[hue], 0.038); band(-UP + 0.185, 0.02, DEEPS[hue]);
  c.beginPath(); c.moveTo(0.17, -UP + 0.1); c.bezierCurveTo(0.17, -UP + 0.24, 0.255, -UP + 0.24, 0.25, -UP + 0.09); c.closePath(); c.fillStyle = PAINTS[hue]; c.fill(); c.beginPath(); c.moveTo(-0.19, -0.04); c.quadraticCurveTo(0, -0.015, 0.19, -0.04); c.strokeStyle = 'rgba(150,112,76,.7)'; c.lineWidth = 0.014; c.stroke(); c.restore();
  body(); inks(c, 0.032); c.beginPath(); c.ellipse(0, -UP, RIM, OVAL, 0, 0, PI); c.strokeStyle = 'rgb(255,252,242)'; c.lineWidth = 0.034; c.stroke(); c.beginPath(); c.ellipse(0, -UP + 0.02, RIM * 0.99, OVAL, 0, 0.05, PI - 0.05); c.strokeStyle = INK; c.lineWidth = 0.02; c.stroke();
}
export const BOWL = 0.84; // cat-lengths across
const DOT = 300, map = (draw: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = 1.2 * DOT; e.height = 0.7 * DOT; const c = e.getContext('2d')!; c.translate(0.6 * DOT, 0.62 * DOT); c.scale(DOT, DOT); draw(c); const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; };
const bowls = new Map<string, THREE.CanvasTexture>(), bowl = (hue: Hue, front: boolean) => { const k = hue + front; let m = bowls.get(k); if (!m) bowls.set(k, (m = map(c => (front ? bowlFront : bowlBack)(c, hue)))); return m; };

type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
export class Paint {
  group = new THREE.Group(); private papers: { mesh: Card; e: HTMLCanvasElement; map: THREE.CanvasTexture; key: string }[] = []; private cards: Card[] = [];
  update(scene: Scene, t: number, tint: number, eye: { x: number; y: number; z: number }) {
    let n = 0, m = 0; const card = (tex: THREE.Texture, x: number, y: number, z: number, w: number, h: number, turn: number, over: number) => { let q = this.cards[m]; if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, depthWrite: false })); q.frustumCulled = false; this.cards.push(q); this.group.add(q); } m++; if (q.material.map !== tex) { q.material.map = tex; q.material.needsUpdate = true; } q.material.color.setHex(tint, THREE.LinearSRGBColorSpace); q.visible = true; q.renderOrder = over; q.position.set(x, y, z); q.scale.set(w, h, 1); q.rotation.set(0, Math.atan2(eye.x - x, eye.z - z) * 0, turn, 'YXZ'); };
    for (const q of scene.things ?? []) {
      if (q.kind === 'paper') {
        let s = this.papers[n]; const M = 1.06, { w, d } = paperSize(q), D = min(560, 2000 / w); if (!s) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, depthWrite: false, map })); mesh.frustumCulled = false; mesh.renderOrder = -2; this.papers.push((s = { mesh, e, map, key: '' })); this.group.add(mesh); } n++;
        const live = printsAt(q, t), moving = live.some(({ p, mixed }) => t - p.at < 0.2 || (p.mix && t > p.mix.start && t < p.mix.start + p.mix.sec * 0.8 + 1.4) || p.on?.some(o => t > o.at && t - o.at < 0.1) || p.pulse?.some(v => t > v && t < v + 0.6) || (mixed > 0 && mixed < 1)), key = JSON.stringify([q.size, live.map(({ p, mixed }) => [p.x, p.z, p.hue, p.on?.filter(o => t >= o.at).length, mixed]), moving ? t : 0]);
        if (key !== s.key) { s.key = key; const W = Math.round(w * M * D), H = Math.round(d * M * D); if (s.e.width !== W || s.e.height !== H) { s.e.width = W; s.e.height = H; s.map.dispose(); } const c = s.e.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(D, 0, 0, D, W / 2, H / 2); sheet(c, q, t); s.map.needsUpdate = true; }
        s.mesh.visible = true; s.mesh.renderOrder = scene.set === 'garden' ? -0.5 : -2; // the cartoon garden lays a patch of grass over the ground first
        s.mesh.material.color.setHex(tint, THREE.LinearSRGBColorSpace); s.mesh.position.set(q.x, 0.006, q.z); s.mesh.scale.set(w * M, 1, d * M);
      }
      if (q.kind === 'paintbowl') {
        const b = bowlAt(q, t), hue = q.hue ?? 'blue', k = BOWL * (q.size ?? 1), y = (0.62 - 0.35) * k, up = (eye.y - y) / Math.max(1, eye.z - b.z), side = (eye.x - b.x) / Math.max(1, eye.z - b.z), // both halves stay one bowl, also when seen a little from above
           wob = b.way ? 0.035 * sin(t * 13) : 0, inside = scene.actors.some(a => { const p = headAt(a, scene, t); return Math.abs(p.x - b.x) < 0.42 * k && Math.abs(p.z - b.z) < 0.3; }), fore = inside ? 0.6 : 0.14; // who stands in the bowl is covered by its front up to the rim
        // the feet are at z of the bowl: its back is behind them, its front before them
        card(bowl(hue, false), b.x - 0.12 * side, y - 0.12 * up, b.z - 0.12, 1.2 * k, 0.7 * k, wob, 0); card(bowl(hue, true), b.x + fore * side, y + fore * up, b.z + fore, 1.2 * k, 0.7 * k, wob, 2);
      }
    }
    for (let i = n; i < this.papers.length; i++) this.papers[i].mesh.visible = false; for (let i = m; i < this.cards.length; i++) this.cards[i].visible = false;
  }
}
/** The paper straight from above, over the whole picture: for a close look at the prints. */
export function above(c: Pen, scene: Scene, t: number): boolean {
  const f = fromAbove(scene, t); if (!f) return false; const { width: W, height: H } = c.canvas, { q, v } = f, k = smooth(f.k), r = lerp(v.r, v.r2 ?? v.r, k), s = W / (2 * r);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgb(156,205,86)'); g.addColorStop(1, 'rgb(128,186,66)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-v.x, -v.z);
  const R = r * 2.2; for (let i = 0; i < 260; i++) { const x = v.x + (chance(i) - 0.5) * 2 * R, y = v.z + (chance(i + 0.4) - 0.5) * 2 * R, l = 0.05 + 0.06 * chance(i + 2); c.beginPath(); c.moveTo(x - 0.015, y); c.quadraticCurveTo(x, y - l, x + 0.03 * (chance(i + 5) - 0.5), y - l * 1.4); c.quadraticCurveTo(x + 0.012, y - l * 0.5, x + 0.018, y); c.fillStyle = chance(i + 9) > 0.5 ? 'rgba(98,160,52,.8)' : 'rgba(186,224,110,.8)'; c.fill(); }
  sheet(c, q, t); c.restore(); return true;
}
/** Drops that fly from whoever shakes to the noses of the others, in time for the dot that stays there. at: a place as a dot of the picture. */
export function flying(c: Pen, scene: Scene, t: number, at: (x: number, y: number, z: number) => [number, number]) {
  const F = 0.42, from = scene.actors.find(a => a.clips.some(q => q.action === 'shake')); if (!from) return;
  for (const a of scene.actors) { const d = a.dab?.find(([s, h]) => s > 0 && h); if (!d) continue; const u = (t - d[0] + F) / F, h = headAt(a, scene, t), b = headAt(from, scene, t), one = Math.abs(at(h.x + 1, h.y, h.z)[0] - at(h.x, h.y, h.z)[0]), B = at(b.x, b.y - 0.35, b.z), N = at(h.x, h.y - 0.1 * h.s, h.z), up = 1.1 * one;
    if (u > 0 && u < 1) { const x = lerp(B[0], N[0], u), y = lerp(B[1], N[1], u) - up * 4 * u * (1 - u) * (a === from ? 0.9 : 0.75), vx = N[0] - B[0], vy = N[1] - B[1] - up * 3 * (1 - 2 * u), r = 0.075 * one, hue = d[1] as Hue; c.save(); c.translate(x, y); c.rotate(Math.atan2(vy, vx)); c.beginPath(); c.moveTo(-2.4 * r, 0); c.quadraticCurveTo(-0.6 * r, -r, 0, -r); c.arc(0, 0, r, -PI / 2, PI / 2); c.quadraticCurveTo(-0.6 * r, r, -2.4 * r, 0); c.closePath(); c.fillStyle = PAINTS[hue]; c.fill(); c.strokeStyle = DEEPS[hue]; c.lineWidth = 0.018 * one; c.stroke(); c.restore(); }
  }
}
