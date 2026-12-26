// A flat cartoon garden: everything is a drawing with brown ink lines, made to go with Minnu.
import * as THREE from 'three';
import type { SetView } from './index';
import { rng } from './nature';

type Pen = CanvasRenderingContext2D;
const INK = 'rgb(98,56,28)', GREEN = 'rgb(152,205,104)';
function drawing(w: number, h: number, draw: (c: Pen) => void) {
  const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; draw(c);
  const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
const flat = (map: THREE.Texture, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false, ...more });
/** An upright drawing, standing on the ground, that always turns to the camera. */
function board(x: number, z: number, w: number, h: number, map: THREE.Texture, turn = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), flat(map, { transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
  m.position.set(x, -0.01, z); m.frustumCulled = false;
  if (turn) m.onBeforeRender = (_r, _s, cam) => { m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); m.updateMatrixWorld(true); };
  return m;
}
const blot = (x: number, z: number, rx: number, rz: number) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5f8f3c, transparent: true, opacity: 0.45, toneMapped: false, depthWrite: false })); m.scale.set(rx, 1, rz); m.position.set(x, 0.006, z); return m; };
/** Many round shapes drawn as one, with a line around the outside only. */
function puff(c: Pen, list: number[][], fill: string, line = 9, shade = 'rgba(70,130,50,.28)', light = 'rgba(255,255,200,.35)') {
  const all = (grow: number) => { c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r + grow, y); c.arc(x, y, r + grow, 0, 7); } };
  if (line) { all(line); c.fillStyle = INK; c.fill(); } all(0); c.fillStyle = fill; c.fill();
  c.save(); all(0); c.clip(); c.fillStyle = shade; const lo = Math.max(...list.map(q => q[1] + q[2])), up = Math.min(...list.map(q => q[1] - q[2])), H = lo - up;
  c.beginPath(); c.rect(-5000, -5000, 10000, 10000); for (const [x, y, r] of list) { c.moveTo(x + r, y - H * 0.09); c.arc(x - r * 0.08, y - H * 0.09, r, 0, 7, true); } c.fill('nonzero');
  c.fillStyle = light; for (const [x, y, r] of list) if (y < up + H * 0.5) { c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.42, r * 0.42, r * 0.24, -0.5, 0, 7); c.fill(); } c.restore();
}
const tree = (seed: number, leaf: string) => drawing(900, 1100, c => {
  const r = rng(seed); c.beginPath(); c.moveTo(385, 1096); c.quadraticCurveTo(420, 960, 405, 700); c.lineTo(505, 700); c.quadraticCurveTo(492, 960, 540, 1096); c.quadraticCurveTo(460, 1070, 385, 1096); c.closePath();
  c.fillStyle = 'rgb(176,118,70)'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(110,62,30,.35)'; c.fillRect(468, 600, 100, 520); c.strokeStyle = 'rgba(110,62,30,.55)'; c.lineWidth = 6; for (const [x, y] of [[430, 800], [450, 900], [425, 990]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + 26, x + 2, y + 54); c.stroke(); } c.restore(); c.strokeStyle = INK; c.lineWidth = 10; c.stroke();
  puff(c, [[450, 420, 250], [250, 480, 170], [650, 480, 175], [330, 280, 175], [580, 270, 180], [450, 190, 150], [340, 610, 135], [560, 615, 140]].map(([x, y, q]) => [x + r() * 24 - 12, y + r() * 20 - 10, q]), leaf);
  c.strokeStyle = 'rgba(80,130,50,.6)'; c.lineWidth = 7; for (let i = 0; i < 12; i++) { const x = 220 + r() * 460, y = 200 + r() * 420; c.beginPath(); c.arc(x, y, 20, 0.3, 2.5); c.stroke(); }
});
const bush = (seed: number, berry: string | null) => drawing(800, 460, c => {
  const r = rng(seed); puff(c, [[400, 270, 190], [210, 330, 150], [590, 330, 155], [110, 400, 95], [690, 400, 95], [400, 420, 260]], 'rgb(122,184,84)');
  c.clearRect(0, 452, 800, 20); if (berry) for (let i = 0; i < 11; i++) { const x = 130 + r() * 540, y = 170 + r() * 230; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fillStyle = berry; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); }
});
const flower = (petal: string, heart: string, n = 6) => drawing(260, 420, c => {
  c.strokeStyle = INK; c.lineWidth = 20; const stem = () => { c.beginPath(); c.moveTo(130, 415); c.quadraticCurveTo(118, 280, 130, 130); c.stroke(); }; stem(); c.strokeStyle = 'rgb(108,168,72)'; c.lineWidth = 10; stem();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(126, 340); c.quadraticCurveTo(126 + s * 40, 250, 126 + s * 92, 268); c.quadraticCurveTo(126 + s * 70, 340, 126, 340); c.fillStyle = 'rgb(128,190,86)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); }
  for (const pass of [0, 1]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - 1.57; c.beginPath(); c.ellipse(130 + Math.cos(a) * 54, 122 + Math.sin(a) * 54, 46, 33, a, 0, 7); c.fillStyle = c.strokeStyle = pass ? petal : INK; c.lineWidth = 13; if (!pass) c.stroke(); c.fill(); }
  c.beginPath(); c.arc(130, 122, 33, 0, 7); c.fillStyle = heart; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
});
const fence = () => drawing(1024, 300, c => {
  const post = (x: number) => { c.beginPath(); c.moveTo(x, 298); c.lineTo(x, 62); c.lineTo(x + 38, 18); c.lineTo(x + 76, 62); c.lineTo(x + 76, 298); c.closePath(); };
  for (const y of [105, 205]) { c.fillStyle = 'rgb(240,226,200)'; c.fillRect(0, y, 1024, 36); c.fillStyle = INK; c.fillRect(0, y - 4, 1024, 7); c.fillRect(0, y + 33, 1024, 7); }
  for (let i = 0; i < 8; i++) { const x = 26 + i * 128; post(x); c.fillStyle = 'rgb(255,247,230)'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(200,170,130,.38)'; c.fillRect(x + 52, 0, 40, 300); c.restore(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
});

export function garden(): SetView {
  const g = new THREE.Group(), r = rng(12), wave = (x: number, W: number, list: number[][]) => list.reduce((s, [n, a, p]) => s + a * Math.sin((x / W) * Math.PI * 2 * n + p), 0);
  // sky and hills on a big round wall
  const W = 4096, H = 1024, hills = drawing(W, H, c => {
    const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, 'rgb(150,212,238)'); s.addColorStop(0.55, 'rgb(205,236,240)'); s.addColorStop(0.85, 'rgb(253,244,222)'); c.fillStyle = s; c.fillRect(0, 0, W, H);
    for (const [base, fill, line, list] of [[690, 'rgb(176,219,176)', 'rgba(98,120,80,.55)', [[7, 34, 1], [12, 18, 2.2], [3, 22, 0.4]]], [790, 'rgb(160,212,132)', 'rgba(98,96,50,.75)', [[9, 30, 2.7], [5, 26, 0.3], [17, 9, 1]]], [890, GREEN, INK, [[6, 22, 0.9], [11, 14, 2]]]] as [number, string, string, number[][]][]) {
      c.beginPath(); for (let x = -20; x <= W + 20; x += 8) c.lineTo(x, base + wave(x, W, list)); c.lineTo(W + 20, H + 20); c.lineTo(-20, H + 20); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = 5; c.stroke();
      if (base < 880) for (let i = 0; i < 26; i++) { const x = 60 + r() * (W - 120), y = base + wave(x, W, list) + 6, k = base < 700 ? 20 : 34; puff(c, [[x, y - k * 0.7, k], [x - k * 0.9, y - k * 0.2, k * 0.75], [x + k * 0.9, y - k * 0.2, k * 0.75]], base < 700 ? 'rgb(150,202,150)' : 'rgb(130,190,104)', 4); }
    }
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 24, 96, 1, true), flat(hills, { side: THREE.BackSide })); wall.position.y = 9.4; wall.renderOrder = -3;
  const cap = new THREE.Mesh(new THREE.CircleGeometry(35, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('rgb(150,212,238)'), toneMapped: false })); cap.position.y = 21.3;
  const cloudMap = drawing(W, 512, c => { for (let i = 0; i < 9; i++) { const x = 230 + i * 455 + r() * 90 - 45, y = 130 + r() * 230, k = 38 + r() * 26; puff(c, [[x, y, k * 1.25], [x - k * 1.5, y + k * 0.35, k * 0.9], [x + k * 1.5, y + k * 0.3, k], [x + k * 0.6, y + k * 0.5, k], [x - k * 0.6, y + k * 0.5, k]], 'rgb(255,253,246)', 5, 'rgba(150,190,215,.35)', 'rgba(255,255,255,.8)'); } });
  const clouds = new THREE.Mesh(new THREE.CylinderGeometry(32, 32, 12, 96, 1, true), flat(cloudMap, { side: THREE.BackSide, transparent: true, depthWrite: false })); clouds.position.y = 11.5; clouds.renderOrder = -2;
  // lawn, with a light sandy patch where the friends play
  const lawn = drawing(2048, 2048, c => {
    c.fillStyle = GREEN; c.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 60; i++) { const x = r() * 2048, y = r() * 2048; c.beginPath(); c.ellipse(x, y, 40 + r() * 90, 14 + r() * 26, 0, 0, 7); c.fillStyle = i % 2 ? 'rgba(178,224,122,.55)' : 'rgba(126,186,86,.35)'; c.fill(); }
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(34.2, 72).rotateX(-Math.PI / 2), flat(lawn));
  const near = drawing(2048, 1400, c => { // the part close to the camera, drawn finer
    c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, k = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9); c.lineTo(1024 + Math.cos(a) * 690 * k, 730 + Math.sin(a) * 400 * k); } c.closePath(); c.fillStyle = 'rgb(176,222,124)'; c.fill();
    for (let i = 0; i < 230; i++) { const x = 40 + r() * 1968, y = 40 + r() * 1320, k = 9 + r() * 9; c.strokeStyle = r() < 0.6 ? 'rgba(92,150,58,.75)' : 'rgba(214,240,160,.8)'; c.lineWidth = 4; for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + s * 4, y); c.quadraticCurveTo(x + s * 6, y - k, x + s * k, y - k * (s ? 1.2 : 1.8)); c.stroke(); } }
  });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(18, 12.3).rotateX(-Math.PI / 2), flat(near, { transparent: true, depthWrite: false })); patch.position.set(0, 0.004, 0.4); patch.renderOrder = -1;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(24, 18).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x35561f, opacity: 0.3 })); shade.position.y = 0.01; shade.receiveShadow = true;
  g.add(wall, cap, clouds, ground, patch, shade);
  const pickets = fence(); pickets.wrapS = THREE.RepeatWrapping; pickets.repeat.x = 7; const row = board(0, -4.6, 24, 1.0, pickets, false); g.add(row);
  const trees = [tree(3, 'rgb(136,196,92)'), tree(8, 'rgb(158,208,100)'), tree(5, 'rgb(118,182,96)')];
  for (const [x, z, s, i] of [[-3.75, -2.6, 4.3, 0], [6.6, -5.8, 5, 1], [-8.4, -6.4, 5.4, 2], [1.6, -8.6, 4.8, 2], [-3.2, -10, 5, 1], [11.5, -8, 5.6, 0], [-15, -7, 5.4, 1], [17, -9, 5.2, 2], [-20, -4, 5.6, 0], [22, -4, 5.6, 1]]) g.add(blot(x, z, s * 0.28, s * 0.1), board(x, z, s * 0.82, s, trees[i]));
  const shrubs = [bush(2, 'rgb(232,92,84)'), bush(4, null)];
  for (const [x, z, s, i] of [[3.7, -2.7, 2.1, 0], [-6.2, -3.6, 1.9, 1], [5.9, -3.7, 1.6, 1], [-1.2, -5.6, 2, 1], [8.8, -3.8, 1.9, 0], [-8.6, -3.8, 2, 0]]) g.add(blot(x, z, s * 0.5, s * 0.13), board(x, z, s, s * 0.575, shrubs[i]));
  const kinds = [flower('rgb(255,170,176)', 'rgb(255,214,92)'), flower('rgb(255,250,238)', 'rgb(255,196,72)', 8), flower('rgb(250,196,72)', 'rgb(214,120,48)', 7), flower('rgb(176,156,232)', 'rgb(255,224,120)', 5)];
  ([[2.7, 1.9, 0.62], [3.15, 1.35, 0.55], [2.1, 2.5, 0.5], [3.6, 1.95, 0.6], [-3.4, 1.9, 0.55], [-4, 1.3, 0.62], [-4.5, 2.1, 0.5], [4.9, -0.2, 0.6], [5.4, 0.6, 0.55], [-5.6, 0, 0.6], [-2.2, -3.4, 0.55], [1.9, -3.5, 0.55], [0.4, -3.8, 0.5], [-1, -3.9, 0.55], [6.2, 2, 0.6], [-6.4, 1.8, 0.55]] as number[][]).forEach(([x, z, s], i) => g.add(blot(x, z, 0.13, 0.05), board(x, z, s * 0.62, s, kinds[i % 4])));
  return { group: g, sun: { dir: [-2.2, 7.5, 5.5], color: 0xfff4e0, power: 2.3 }, fill: { sky: 0xffffff, ground: 0xb8d890, power: 1.5 }, env: 0.4, update: t => { clouds.rotation.y = t * 0.006; } };
}
