// The river: the picture of the place with water that flows, and the parts of the picture that stand in front of the friends: the near handrail of the bridge and the reeds.
// Also the drawings of the little boat, the flower and the long leaf; toys.ts puts them where river.ts says.
import * as THREE from 'three';
import type { SetView } from './index';
import { spotAt } from '../places';
import { deckHeight, DECK_END, RIVER } from '../river';
import type { Pic } from '../orchard';
import { heavens } from './mango';
import { skyAt } from '../toys';
import { lerp, type Scene } from '../types';

type Pen = CanvasRenderingContext2D; type P = [number, number]; const PIC = RIVER, EYE = (PIC.floor - PIC.sky) / PIC.s, FINE = 2, INK = 'rgb(30,26,24)'; // FINE: the stored picture is this much larger than PIC says
const sheet = (w: number, h: number, draw: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d', { willReadFrequently: true })!; c.lineJoin = c.lineCap = 'round'; draw(c); return e; };
const tex = (e: HTMLCanvasElement) => { const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };
const path = (c: Pen, p: P[]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

// ------------------------------------------------------------------ in front of the friends
const G = (p: P[]): P[] => p.map(([x, y]) => [900 + x / 1.5, 770 + y / 1.5]); // measured on a cut-out of the picture
const RAIL = [
  [[125, 338], [150, 325], [181, 336], [184, 366], [193, 400], [188, 440], [196, 650], [148, 650], [134, 440], [122, 386]], [[66, 432], [130, 380], [200, 350], [330, 274], [450, 212], [520, 182], [520, 217], [450, 250], [340, 307], [200, 390], [96, 462], [80, 462]],
  [[511, 142], [537, 131], [561, 142], [562, 170], [574, 200], [566, 228], [563, 448], [584, 470], [576, 498], [562, 500], [562, 614], [513, 614], [513, 498], [503, 474], [512, 444], [510, 222], [502, 184]], [[556, 180], [700, 132], [870, 97], [1034, 84], [1034, 118], [880, 134], [710, 162], [564, 214]],
  [[1029, 46], [1050, 40], [1073, 48], [1072, 76], [1080, 104], [1066, 128], [1058, 306], [1077, 326], [1070, 354], [1056, 354], [1052, 457], [1007, 457], [1012, 346], [1007, 322], [1016, 304], [1026, 124], [1024, 90]], [[1066, 82], [1170, 86], [1300, 102], [1350, 110], [1363, 126], [1352, 140], [1290, 132], [1170, 120], [1066, 116]],
  [[1299, 76], [1318, 69], [1339, 78], [1336, 104], [1342, 126], [1332, 146], [1326, 292], [1338, 314], [1328, 336], [1318, 336], [1313, 380], [1277, 378], [1282, 322], [1279, 304], [1286, 290], [1296, 146], [1290, 118]],
].map(q => G(q as P[]));
const RAIL_BOX = [935, 790, 1815, 1210] as const, REED_BOX = [2385, 865, 2530, 990] as const;
const rail = (img: CanvasImageSource) => { const [x0, y0, x1, y1] = RAIL_BOX; return sheet((x1 - x0) * FINE, (y1 - y0) * FINE, c => { c.scale(FINE, FINE); c.translate(-x0, -y0); for (const q of RAIL) { c.save(); path(c, q); c.clip(); c.drawImage(img, 0, 0, PIC.w, PIC.h); c.restore(); } }); };
/** The reeds are told from the grass behind them by their colour: darker green, or brown. */
const reeds = (img: CanvasImageSource) => { const [x0, y0, x1, y1] = REED_BOX, w = (x1 - x0) * FINE, h = (y1 - y0) * FINE; return sheet(w, h, c => {
  c.drawImage(img, x0 * FINE, y0 * FINE, w, h, 0, 0, w, h); const d = c.getImageData(0, 0, w, h), p = d.data, up = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  for (let i = 0; i < p.length; i += 4) { const X = ((i / 4) % w) / FINE + x0, Y = Math.floor(i / 4 / w) / FINE + y0, gx = (X - 2330) * 4, gy = (Y - 850) * 4, r = p[i], g = p[i + 1], b = p[i + 2]; let a = Math.max(up(124 - r, 0, 14) * up(176 - g, 0, 14), up(r - g * 1.04, 0, 8), up(92 - (r + g + b) / 3, 0, 16)); if (gx < 385 && gy < 495) a = 0; if (gy < 212 && gx > 880 && gx < 1070) a = 0; p[i + 3] = 255 * a; } c.putImageData(d, 0, 0); }); };
/** White where the picture shows water, but not on the leaves and flowers that float on it. */
export const waters = (img: CanvasImageSource, PIC: Pic = RIVER, top = 305, slack = 8, trim = 0) => sheet(PIC.w / 2, PIC.h / 2, c => { c.drawImage(img, 0, 0, PIC.w / 2, PIC.h / 2); const d = c.getImageData(0, 0, PIC.w / 2, PIC.h / 2), p = d.data; for (let i = 0; i < p.length; i += 4) { const y = i / 4 / (PIC.w / 2), r = p[i], g = p[i + 1], b = p[i + 2], v = y > top && b > r + 14 && b >= g - slack && g > r ? 255 : 0; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
  if (trim) for (const step of [4, (PIC.w / 2) * 4]) { const old = p.slice(); for (let i = 0; i < p.length; i += 4) for (let k = -trim; k <= trim; k++) if (old[i + k * step] === 0) { p[i] = p[i + 1] = p[i + 2] = 0; break; } } // keeps the moving water a little away from outlines, which would tear
  c.putImageData(d, 0, 0); if (trim) { c.filter = 'blur(4px)'; c.drawImage(c.canvas, 0, 0); c.filter = 'none'; } });
export const flow = (PIC: Pic = RIVER) => new THREE.ShaderMaterial({ depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, wet: { value: null }, t: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 at; uniform sampler2D map, wet; uniform float t; uniform vec3 tint; const vec2 SIZE = vec2(${PIC.w}., ${PIC.h}.);
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main() { vec2 p = vec2(at.x, 1. - at.y) * SIZE; float near = smoothstep(600., 1500., p.y), k = .45 + near, m = texture2D(wet, at).r;
      vec2 off = vec2(sin(p.y * .16 / k + t * 1.5) + .6 * sin(p.y * .29 / k - t * 2.1 + p.x * .008), .4 * sin(p.x * .025 / k + t * 1.2)) * (1. + 1.4 * near), to = at + vec2(off.x, -off.y) / SIZE; float ok = m * step(.6, texture2D(wet, to).r); vec4 c = texture2D(map, mix(at, to, ok));
      float a = n(vec2((p.x + t * 20. * k) / (95. * k), p.y / (6.5 * k) + .12 * sin(t * .7 + p.x * .01))), b = n(vec2((p.x + t * 13. * k) / (210. * k) + 7., p.y / (11. * k) + 3.)); float s = smoothstep(.76, .9, a * .62 + b * .42) * smoothstep(.5, 1., m) * .5; c.rgb = mix(c.rgb, vec3(.64, .86, .95), s); gl_FragColor = vec4(c.rgb * tint, 1.);
      #include <colorspace_fragment>
    }` });

let ready: Promise<unknown> | undefined, made: SetView | undefined;
/** Done when the picture has arrived. A video must not start before. */
export const riverReady = () => { river(); return ready!; };
export function river(): SetView {
  if (made) return made; const g = new THREE.Group(), FAR = 60, back = (px: number, py: number, z: number): [number, number, number] => { const k = (PIC.s * PIC.far) / (PIC.far - z); return [(px - PIC.x) / k, EYE - (py - PIC.sky) / k, k]; };
  const paint = flow(), [cx, cy, k] = back(PIC.w / 2, PIC.h / 2, -FAR), wall = new THREE.Mesh(new THREE.PlaneGeometry(PIC.w / k, PIC.h / k), paint); wall.position.set(cx, cy, -FAR); wall.renderOrder = -5; wall.frustumCulled = false; wall.visible = false; g.add(wall);
  let air: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined; const fronts: THREE.MeshBasicMaterial[] = [];
  const front = (e: HTMLCanvasElement, [x0, y0, x1, y1]: readonly [number, number, number, number], z: number) => { const [x, y, s] = back((x0 + x1) / 2, (y0 + y1) / 2, z), q = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) / s, (y1 - y0) / s), new THREE.MeshBasicMaterial({ map: tex(e), transparent: true, alphaTest: 0.3, toneMapped: false, fog: false })); q.position.set(x, y, z); q.frustumCulled = false; g.add(q); fronts.push(q.material); };
  ready = new THREE.TextureLoader().loadAsync('/art/river.jpg').then(m => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; paint.uniforms.map.value = m; paint.uniforms.wet.value = new THREE.CanvasTexture(waters(m.image)); wall.visible = true; air = new THREE.Mesh(wall.geometry, heavens(m.image, PIC)); air.position.copy(wall.position); air.renderOrder = -4; air.frustumCulled = false; air.visible = false; g.add(air); front(rail(m.image), RAIL_BOX, 4.7); front(reeds(m.image), REED_BOX, 1.95); window.dispatchEvent(new Event('picture-ready')); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(14, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2c4a18, opacity: 0.32, depthWrite: false })); shade.position.set(1, 0.004, -1.35); shade.receiveShadow = true; g.add(shade);
  const soft = tex(sheet(128, 128, c => { const q = c.createRadialGradient(64, 64, 8, 64, 64, 62); q.addColorStop(0, '#fff'); q.addColorStop(0.6, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); })), blots = [0, 1, 2, 3].map(() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.42).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x4a2c14, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })); q.renderOrder = -2; g.add(q); return q; });
  return (made = { group: g, sun: { dir: [-2.2, 7.5, 5.5], color: 0xfff4e0, power: 2.3 }, fill: { sky: 0xffffff, ground: 0xb8d890, power: 1.5 }, env: 0.4, update: t => { paint.uniforms.t.value = t; }, play: (scene: Scene, t: number) => { const s = skyAt(scene, t), col = paint.uniforms.tint.value as THREE.Color; col.setRGB(lerp(1, 0.66, s.cloud), lerp(1, 0.72, s.cloud), lerp(1, 0.8, s.cloud)); for (const f of fronts) f.color.copy(col); if (air) { air.visible = s.cloud > 0.005 || s.bow > 0.005; const u = air.material.uniforms; u.cloud.value = s.cloud; u.bow.value = s.bow; u.drift.value = t * 0.006; } let n = 0; for (const a of scene.actors) { const p = spotAt(a, scene, t); if (p.x < DECK_END.x && n < blots.length) { const q = blots[n++]; q.visible = true; q.position.set(p.x, deckHeight(p.x) + 0.01, p.z); } } for (; n < blots.length; n++) blots[n].visible = false; } });
}

// ------------------------------------------------------------------ the boat, after the picture
/** Dots per cat-length in the drawing, the part that is on its sheet, and where the water reaches: (x, foot). */
export const BOAT = { dot: 567, x0: 466, y0: 236, w: 604, h: 384, x: 766, foot: 598, side: 0.31, bloom: [936, 418] as P }; const FINER = 1.6;
const boatSheet = (draw: (c: Pen) => void) => sheet(BOAT.w * FINER, BOAT.h * FINER, c => { c.scale(FINER, FINER); c.translate(-BOAT.x0, -BOAT.y0); draw(c); });
const rim = (c: Pen, up = 0) => { c.moveTo(490, 432 - up); c.bezierCurveTo(560, 470 - up, 650, 514 - up, 768, 517 - up); c.bezierCurveTo(880, 518 - up, 960, 496 - up, 1042, 463 - up); };
/** Behind the flower: the inside of the boat, the mast, the sail and the flag. */
export const boatBack = () => tex(boatSheet(c => {
  c.beginPath(); c.moveTo(490, 432); c.bezierCurveTo(600, 430, 720, 436, 880, 452); c.quadraticCurveTo(960, 460, 1042, 463); c.bezierCurveTo(960, 496, 880, 518, 768, 517); c.bezierCurveTo(650, 514, 560, 470, 490, 432); c.closePath(); c.fillStyle = 'rgb(200,66,58)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
  const sail = () => { c.beginPath(); c.moveTo(764, 312); c.quadraticCurveTo(700, 392, 638, 492); c.quadraticCurveTo(700, 516, 768, 518); c.quadraticCurveTo(830, 518, 880, 508); c.quadraticCurveTo(836, 410, 780, 324); c.closePath(); }; sail(); const g = c.createLinearGradient(660, 340, 850, 520); g.addColorStop(0, 'rgb(253,226,132)'); g.addColorStop(0.6, 'rgb(249,208,104)'); g.addColorStop(1, 'rgb(232,170,72)'); c.fillStyle = g; c.fill();
  c.save(); sail(); c.clip(); c.fillStyle = 'rgba(206,146,66,.55)'; c.beginPath(); c.moveTo(620, 474); c.quadraticCurveTo(760, 494, 900, 468); c.lineTo(900, 530); c.lineTo(620, 530); c.fill(); c.fillStyle = 'rgba(255,244,190,.6)'; c.beginPath(); c.moveTo(752, 350); c.quadraticCurveTo(712, 404, 676, 462); c.quadraticCurveTo(724, 430, 748, 420); c.fill(); c.restore(); sail(); c.stroke();
  c.beginPath(); c.moveTo(766, 318); c.lineTo(778, 318); c.lineTo(770, 517); c.lineTo(751, 516); c.closePath(); c.fillStyle = 'rgb(108,184,216)'; c.fill(); c.lineWidth = 4.5; c.stroke(); c.beginPath(); c.moveTo(771, 322); c.lineTo(771, 250); c.lineWidth = 6; c.stroke();
  c.beginPath(); c.moveTo(772, 251); c.lineTo(866, 299); c.lineTo(779, 323); c.closePath(); c.fillStyle = 'rgb(222,72,72)'; c.fill(); c.lineWidth = 5.5; c.stroke();
}));
/** In front of it: the side of the boat, red, yellow and blue. */
export const boatFront = () => tex(boatSheet(c => {
  const hull = () => { c.beginPath(); rim(c); c.quadraticCurveTo(1004, 540, 956, 600); c.quadraticCurveTo(900, 608, 780, 606); c.quadraticCurveTo(650, 602, 592, 580); c.quadraticCurveTo(534, 520, 490, 432); c.closePath(); }; hull(); c.fillStyle = 'rgb(222,82,68)'; c.fill(); c.save(); hull(); c.clip();
  const band = (up: number, col: string) => { c.beginPath(); rim(c, -up); c.lineTo(1080, 640); c.lineTo(470, 640); c.closePath(); c.fillStyle = col; c.fill(); }; band(33, 'rgb(250,222,98)'); band(62, 'rgb(64,142,184)'); c.fillStyle = 'rgba(20,50,90,.2)'; c.beginPath(); c.moveTo(560, 580); c.quadraticCurveTo(760, 606, 1010, 566); c.lineTo(1010, 640); c.lineTo(560, 640); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(500, 446); c.quadraticCurveTo(620, 512, 760, 524); c.lineTo(760, 534); c.quadraticCurveTo(610, 520, 510, 462); c.fill(); c.restore(); hull(); c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke();
}));
/** The boat upside down in the water, broken by small waves. */
export const boatMirror = (backs: THREE.CanvasTexture, fronts: THREE.CanvasTexture) => { const w = BOAT.w, h = 250; return tex(sheet(w, h, c => { const top = (BOAT.foot - BOAT.y0) * FINER; for (let y = 0; y < h; y++) { const sy = top - (y / h) * 348 * FINER, sway = Math.sin(y * 0.19) * (2 + y * 0.03) + Math.sin(y * 0.07) * 4; c.globalAlpha = 0.5 * (1 - y / h) ** 0.7; for (const m of [backs, fronts]) c.drawImage(m.image as HTMLCanvasElement, 0, sy, BOAT.w * FINER, 1, sway, y, w, 1); } })); };
/** White lines round the boat where it meets the water. */
export const ripples = () => tex(sheet(700, 150, c => { c.strokeStyle = 'rgba(226,244,250,.95)'; for (const [rx, ry, a, b, w] of [[300, 44, 0.12, 1.25, 5], [300, 44, 1.75, 2.95, 5], [336, 62, 0.35, 1.0, 4], [336, 62, 1.95, 2.75, 4], [262, 30, 0.5, 2.5, 5]]) { c.beginPath(); c.ellipse(350, 62, rx, ry, 0, a, b); c.lineWidth = w; c.stroke(); } }));
/** A small violet flower, unlike the painted ones in the grass, on a short stalk; its middle is the middle of the sheet. */
export const BLOOM = 0.34; export const bloom = () => tex(sheet(240, 240, c => { c.translate(120, 120); c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(8, 70, -4, 116); c.strokeStyle = 'rgb(30,70,30)'; c.lineWidth = 15; c.stroke(); c.strokeStyle = 'rgb(106,176,70)'; c.lineWidth = 8; c.stroke(); c.beginPath(); c.ellipse(22, 84, 22, 9, -0.6, 0, 7); c.fillStyle = 'rgb(106,176,70)'; c.fill(); c.strokeStyle = 'rgb(30,70,30)'; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3 + 0.2); c.beginPath(); c.ellipse(0, -44, 25, 34, 0, 0, 7); c.fillStyle = 'rgb(178,128,232)'; c.fill(); c.strokeStyle = 'rgb(82,44,138)'; c.lineWidth = 5.5; c.stroke(); c.beginPath(); c.ellipse(-3, -52, 9, 16, 0, 0, 7); c.fillStyle = 'rgba(228,208,252,.85)'; c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fillStyle = 'rgb(255,204,70)'; c.fill(); c.strokeStyle = 'rgb(170,104,20)'; c.lineWidth = 5; c.stroke(); }));
/** The long fallen leaf: it points to the right, the stalk is held at the left end. 1000 dots are its whole length. */
export const LEAF = { w: 1040, h: 230, long: 1.95, grip: 90 }; export const longLeaf = () => tex(sheet(LEAF.w, LEAF.h, c => {
  c.translate(20, 115); const E = 'rgb(38,74,30)', blade = () => { c.beginPath(); c.moveTo(190, 2); c.bezierCurveTo(300, -92, 560, -108, 780, -62); c.quadraticCurveTo(910, -32, 1000, 14); c.quadraticCurveTo(880, 62, 720, 82); c.bezierCurveTo(520, 104, 300, 76, 190, 2); c.closePath(); };
  c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(100, 14, 210, 2); c.strokeStyle = E; c.lineWidth = 27; c.stroke(); c.strokeStyle = 'rgb(168,186,84)'; c.lineWidth = 15; c.stroke();
  blade(); const g = c.createLinearGradient(190, 0, 1000, 0); g.addColorStop(0, 'rgb(118,178,66)'); g.addColorStop(0.62, 'rgb(148,196,74)'); g.addColorStop(0.88, 'rgb(206,204,92)'); g.addColorStop(1, 'rgb(208,158,76)'); c.fillStyle = g; c.fill(); c.save(); blade(); c.clip(); c.fillStyle = 'rgba(44,112,44,.32)'; c.beginPath(); c.moveTo(190, 2); c.quadraticCurveTo(560, -14, 1000, 14); c.lineTo(1000, 120); c.lineTo(190, 120); c.fill(); c.strokeStyle = 'rgba(52,110,40,.75)'; c.lineWidth = 4; for (let x = 240; x < 940; x += 58) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 40, -50, x + 74, -104); c.moveTo(x, 0); c.quadraticCurveTo(x + 40, 48, x + 74, 104); c.stroke(); } c.restore();
  c.beginPath(); c.moveTo(190, 2); c.quadraticCurveTo(560, -14, 985, 12); c.strokeStyle = 'rgb(222,226,140)'; c.lineWidth = 10; c.stroke(); blade(); c.strokeStyle = E; c.lineWidth = 8; c.stroke();
}));
