// The mango garden: the picture of the place, and the mango drawn as a thing of its own so that it can hang, fall and be shared.
import * as THREE from 'three';
import type { SetView } from './index';
import { headAt } from '../evaluate';
import { area, inside, trace, type P, type Pen } from '../flatpen';
import { bodyAt, spotAt } from '../places';
import { dot, EYE, LANDS, MANGO_DOT, mangoAt, PIC, type Pic } from '../orchard';
import { skyAt } from '../toys';
import { clamp, lerp, smooth, type Scene } from '../types';

const INK = 'rgb(112,52,16)', map = (w: number, h: number, draw: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; draw(c); const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };
const line = (c: Pen, p: P[], w: number, colour = INK, closed = false) => { c.beginPath(); trace(c, p, closed); c.strokeStyle = colour; c.lineWidth = w; c.stroke(); };
const BODY: P[] = [[400, 362], [330, 376], [270, 425], [232, 500], [218, 585], [228, 680], [262, 765], [320, 830], [390, 870], [460, 880], [525, 865], [560, 820], [566, 755], [590, 680], [607, 590], [605, 520], [585, 455], [540, 402], [475, 368]];
const LEAF: P[] = [[412, 288], [470, 281], [545, 285], [620, 330], [675, 400], [712, 502, 1], [620, 448], [545, 412], [490, 372], [446, 312]];
export const WHOLE = { x: 170, y: 170, w: 590, h: 760, s: 1.9 }; // the part of the drawing on its canvas, and how finely it is drawn
/** The ripe mango, after the picture: orange above, golden below, a green shade on one side, a stalk and one leaf. */
const whole = () => map(WHOLE.w * WHOLE.s, WHOLE.h * WHOLE.s, c => {
  c.scale(WHOLE.s, WHOLE.s); c.translate(-WHOLE.x, -WHOLE.y);
  line(c, [[352, 200], [384, 262], [398, 320], [402, 380]], 30, 'rgb(62,66,18)'); line(c, [[352, 200], [384, 262], [398, 320], [402, 380]], 17, 'rgb(122,136,46)');
  const g = c.createLinearGradient(330, 370, 470, 860); g.addColorStop(0, 'rgb(243,120,48)'); g.addColorStop(0.3, 'rgb(250,150,42)'); g.addColorStop(0.62, 'rgb(254,198,42)'); g.addColorStop(1, 'rgb(253,212,58)');
  c.beginPath(); trace(c, BODY, true); c.fillStyle = g; c.fill();
  inside(c, () => trace(c, BODY, true), () => {
    c.globalAlpha = 0.5; area(c, [[196, 560], [262, 540], [276, 640], [322, 740], [398, 812], [500, 838], [580, 830], [560, 900], [380, 900], [220, 800]], 'rgb(196,150,30)');
    c.globalAlpha = 0.3; area(c, [[200, 520], [250, 430], [300, 400], [270, 480], [262, 580], [285, 690], [220, 690]], 'rgb(214,92,40)');
    c.globalAlpha = 0.42; c.fillStyle = 'rgb(206,108,30)'; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 6 + (i % 7) * 13; c.beginPath(); c.arc(320 + Math.cos(a) * r * 0.9 + (i % 5) * 9, 560 + Math.sin(a) * r * 1.9, 1.6 + (i % 3) * 0.8, 0, 7); c.fill(); }
    c.globalAlpha = 0.62; area(c, [[486, 436], [512, 436], [538, 470], [546, 508], [530, 520], [506, 496]], 'rgb(255,226,150)'); area(c, [[540, 548], [556, 545], [564, 575], [558, 604], [542, 602], [535, 574]], 'rgb(255,226,150)'); c.globalAlpha = 0.5; area(c, [[334, 430], [320, 432], [296, 470], [283, 505], [296, 514], [318, 480]], 'rgb(255,206,160)');
  }); c.globalAlpha = 1; line(c, BODY, 10, INK, true);
  line(c, [[380, 384], [402, 372], [424, 384]], 8, 'rgb(62,66,18)');
  c.beginPath(); trace(c, LEAF, true); const l = c.createLinearGradient(430, 280, 690, 470); l.addColorStop(0, 'rgb(150,196,64)'); l.addColorStop(1, 'rgb(58,142,46)'); c.fillStyle = l; c.fill();
  inside(c, () => trace(c, LEAF, true), () => { c.globalAlpha = 0.35; area(c, [[430, 312], [540, 350], [640, 420], [712, 502], [600, 470], [480, 390]], 'rgb(24,98,38)'); c.globalAlpha = 1; }); line(c, [[420, 290], [520, 330], [620, 400], [708, 498]], 5, 'rgb(28,84,30)'); for (const [a, b, d, e] of [[500, 318, 540, 292], [560, 355, 612, 335], [612, 394, 656, 384], [520, 330, 524, 372], [580, 372, 590, 420]]) line(c, [[a, b], [d, e]], 3.4, 'rgb(28,84,30)'); line(c, LEAF, 8, 'rgb(24,66,24)', true); line(c, [[392, 276], [412, 286]], 9, 'rgb(62,66,18)');
});
/** One slice with a bit of skin below. */
const wedge = (c: Pen, x: number, y: number, k: number, r: number) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(k, k); const s: P[] = [[-92, -30, 1], [-46, 14], [0, 30], [46, 14], [92, -30, 1], [0, -12]], skin: P[] = [[-92, -30, 1], [-46, 14], [0, 30], [46, 14], [92, -30, 1], [48, 30], [0, 48], [-48, 30]]; area(c, skin, 'rgb(243,132,46)'); line(c, skin, 8, INK, true); area(c, s, 'rgb(255,196,46)'); c.globalAlpha = 0.6; area(c, [[-70, -20], [0, -6], [40, -10], [0, 6], [-44, 2]], 'rgb(255,230,130)'); c.globalAlpha = 1; line(c, s, 5, 'rgb(196,104,24)', true); c.restore(); };
/** Half a mango, cut into squares and turned inside out, as children get it. */
const hedgehog = (c: Pen, x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.scale(k, k); const skin: P[] = [[-130, 6], [-96, 44], [0, 62], [96, 44], [130, 6], [0, 24]]; for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - (row === 0 ? 1 : 0); i++) { const n = 5 - (row === 0 ? 1 : 0), w = 46, px = (i - (n - 1) / 2) * 47, py = -58 + row * 30 + Math.abs(i - (n - 1) / 2) ** 2 * 5, q: P[] = [[px - w / 2, py, 1], [px + w / 2, py, 1], [px + w / 2 - 3, py + 44, 1], [px - w / 2 + 3, py + 44, 1]]; area(c, q, 'rgb(255,190,40)'); area(c, [[px - w / 2 + 3, py + 2, 1], [px + w / 2 - 3, py + 2, 1], [px + w / 2 - 6, py + 15, 1], [px - w / 2 + 6, py + 15, 1]], 'rgb(255,222,104)'); line(c, q, 5, 'rgb(200,108,24)', true); } area(c, skin, 'rgb(246,140,44)'); line(c, skin, 8, INK, true); c.restore(); };
/** The mango cut up on a big green leaf. */
const plate = () => map(1300, 560, c => {
  const leaf: P[] = [[30, 380, 1], [180, 270], [430, 222], [760, 216], [1060, 262], [1270, 372, 1], [1080, 474], [760, 526], [420, 520], [170, 460]]; area(c, leaf, 'rgb(122,190,76)');
  inside(c, () => trace(c, leaf, true), () => { c.globalAlpha = 0.4; area(c, [[30, 380], [640, 384], [1270, 372], [1080, 480], [640, 540], [170, 470]], 'rgb(66,142,56)'); c.globalAlpha = 1; for (let i = 0; i < 11; i++) { const x = 130 + i * 104; line(c, [[x, 380], [x + 46, 210]], 4, 'rgb(84,154,60)'); line(c, [[x, 380], [x + 46, 545]], 4, 'rgb(58,128,50)'); } }); line(c, [[30, 380], [640, 384], [1270, 372]], 9, 'rgb(196,220,120)'); line(c, leaf, 10, 'rgb(38,86,34)', true);
  hedgehog(c, 440, 262, 1.25); hedgehog(c, 850, 262, 1.25); wedge(c, 250, 372, 1.15, -0.1); wedge(c, 520, 410, 1.2, 0.06); wedge(c, 790, 408, 1.2, -0.05); wedge(c, 1050, 368, 1.15, 0.12);
});
const slice = () => map(300, 160, c => wedge(c, 150, 74, 1.4, 0));
const star = () => map(128, 128, c => { c.translate(64, 64); c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 11 : 60; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = 'rgb(255,250,214)'; c.strokeStyle = 'rgba(255,206,72,.95)'; c.lineWidth = 6; c.stroke(); c.fill(); });

/** Rain clouds and the rainbow, laid over the sky of the picture only: open is white where the picture shows sky. white: there are white clouds in the picture's own sky. */
export function heavens(img: CanvasImageSource & { width: number; height: number }, PIC: Pic, white = true, BOW = { x: PIC.x + 5.8 * PIC.s, y: PIC.sky + 40, r: 2.6 * PIC.s, w: 0.75 * PIC.s }) {
  const W = PIC.w / 2, H = PIC.h / 2, LOW = Math.round(PIC.sky / 2) + 5, e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d', { willReadFrequently: true })!; c.drawImage(img, 0, 0, W, H); const d = c.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const y = i / 4 / W, r = p[i], g = p[i + 1], b = p[i + 2], v = y < LOW && white ? clamp(((r + g + b) / 3 - 176) / 14, 0, 1) * clamp((b - Math.max(r, g) + 14) / 8, 0, 1) * clamp((LOW - y) / 12, 0, 1) : y < LOW ? clamp((b - g + 3) / 7, 0, 1) * clamp((b - 175) / 30, 0, 1) * clamp((b - r + 4) / 6, 0, 1) * clamp((LOW - y) / 12, 0, 1) : 0; p[i] = p[i + 1] = p[i + 2] = v * 255; p[i + 3] = 255; } c.putImageData(d, 0, 0); if (white) { const o = document.createElement('canvas'); o.width = W; o.height = H; const s = o.getContext('2d')!; s.filter = 'blur(1.4px)'; s.drawImage(e, 0, 0); c.drawImage(o, 0, 0); } const open = new THREE.CanvasTexture(e);
  const q = document.createElement('canvas'); q.width = 1536; q.height = 640; const k = q.getContext('2d')!, g = k.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgb(136,156,178)'); g.addColorStop(1, 'rgb(202,216,226)'); k.fillStyle = g; k.fillRect(0, 0, 1536, 640);
  const row = (y: number, tops: [number, number][], body: string, edge: string) => { for (const [up, w] of [[0, edge], [0.09, body]] as const) { k.fillStyle = w; k.beginPath(); for (const [x, s] of tops) for (const o of [-1536, 0, 1536]) for (const [a, h, z] of [[-1.5, 0.12, 0.52], [-0.85, -0.22, 0.74], [0, -0.42, 0.92], [0.85, -0.2, 0.76], [1.55, 0.12, 0.54]]) { k.moveTo(x + o + (a + z) * s, y + (h + up) * s); k.arc(x + o + a * s, y + (h + up) * s, z * s, 0, 7); } k.rect(0, y + (up ? 14 : 4), 1536, 640); k.fill(); } }; // a bank of cloud, and everything below it
  row(110, [[180, 120], [640, 140], [1120, 130], [1440, 90]], 'rgb(151,168,188)', 'rgb(176,191,206)'); row(270, [[60, 95], [400, 115], [880, 125], [1300, 110]], 'rgb(169,185,202)', 'rgb(196,208,220)'); row(420, [[200, 85], [690, 95], [1130, 90], [1480, 70]], 'rgb(188,202,215)', 'rgb(214,223,231)');
  const grey = new THREE.CanvasTexture(q); grey.wrapS = THREE.RepeatWrapping;
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { open: { value: open }, grey: { value: grey }, cloud: { value: 0 }, bow: { value: 0 }, drift: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform sampler2D open, grey; uniform float cloud, bow, drift;
      vec3 band(float k) { vec3 c[7]; c[0] = vec3(.62,.42,.86); c[1] = vec3(.38,.5,.92); c[2] = vec3(.36,.76,.95); c[3] = vec3(.48,.84,.46); c[4] = vec3(1.,.9,.36); c[5] = vec3(1.,.66,.3); c[6] = vec3(.96,.38,.38); float f = clamp(k * 7. - .5, 0., 6.); int i = int(floor(f)); vec3 a = c[0], b = c[1]; for (int n = 0; n < 7; n++) { if (n == i) a = c[n]; if (n == min(i + 1, 6)) b = c[n]; } return mix(a, b, smoothstep(.3, .7, fract(f))); }
      void main() { float m = texture2D(open, at).r; vec2 p = vec2(at.x * ${PIC.w}., (1. - at.y) * ${PIC.h}.); float over = clamp(cloud * 1.7 - (1. - at.x) * .7, 0., 1.); vec3 g = texture2D(grey, vec2(p.x / 1536. * .8 + drift, 1. - p.y / 800.)).rgb;
        float d = (distance(p, vec2(${BOW.x.toFixed(1)}, ${BOW.y.toFixed(1)})) - ${BOW.r.toFixed(1)}) / ${BOW.w.toFixed(1)}; float b = bow * .8 * smoothstep(0., .1, d) * (1. - smoothstep(.9, 1., d)); vec3 col = mix(g, band(d), b); gl_FragColor = vec4(col, m * max(over, b)); if (b > over) gl_FragColor.rgb = mix(g, band(d), clamp(b / max(max(over, b), .001), 0., 1.)); }` });
}
/** The rainbow: its middle in the dots of the picture, how far it reaches and how wide it is. */
export const BOW = { x: 1790, y: 800, r: 420, w: 120 };
/** The bush at the right of the picture once more, to stand in front of the water channel: measured on a cut-out of the stored picture, which is twice as large as PIC says. */
const BUSH = { x: 4000, y: 2450, w: 1376, h: 770, z: 2.78, parts: [[[560, 640], [600, 450], [615, 385], [650, 345], [670, 330], [690, 290], [745, 268], [800, 295], [790, 340], [830, 345], [850, 310], [905, 318], [880, 260], [905, 243], [965, 270], [985, 215], [1000, 203], [1015, 225], [1025, 270], [1060, 260], [1060, 225], [1090, 220], [1080, 170], [1110, 160], [1190, 180], [1200, 110], [1230, 70], [1250, 150], [1300, 110], [1376, 85], [1376, 760], [560, 700]], [[455, 235], [490, 185], [540, 165], [595, 190], [590, 260], [640, 260], [640, 300], [600, 370], [610, 450], [595, 450], [580, 380], [490, 330], [500, 320], [560, 330], [535, 285], [465, 270]]] as P[][] };
const bush = (img: CanvasImageSource) => map(BUSH.w, BUSH.h, c => { c.beginPath(); for (const p of BUSH.parts) { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } c.clip(); c.drawImage(img, -BUSH.x, -BUSH.y); });
let ready: Promise<unknown> | undefined;
/** Done when the picture has arrived. A video must not start before. */
export const mangoReady = () => { mangoGarden(); return ready!; };
let made: SetView | undefined;
export function mangoGarden(): SetView {
  if (made) return made;
  const g = new THREE.Group(), flat = (m: THREE.Texture | null, more: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map: m, toneMapped: false, fog: false, ...more }), FAR = 60, k = (10 + FAR) / 10 / PIC.s;
  let air: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  let veil: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
  const paint = flat(null, { depthWrite: false }), wall = new THREE.Mesh(new THREE.PlaneGeometry(PIC.w * k, PIC.h * k), paint); wall.position.set((PIC.w / 2 - PIC.x) * k, EYE + (PIC.sky - PIC.h / 2) * k, -FAR); wall.renderOrder = -5; wall.frustumCulled = false; g.add(wall);
  ready = new THREE.TextureLoader().loadAsync('/art/mango-garden.jpg').then(m => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; paint.map = m; paint.needsUpdate = true; const h = new THREE.Mesh(wall.geometry, heavens(m.image, PIC, false, BOW)); h.position.copy(wall.position); h.renderOrder = -4; h.frustumCulled = false; h.visible = false; g.add(h); air = h; const s = (PIC.s * 10) / (10 - BUSH.z), b = new THREE.Mesh(new THREE.PlaneGeometry(BUSH.w / 2 / s, BUSH.h / 2 / s), flat(bush(m.image), { transparent: true, alphaTest: 0.3 })); b.position.set(((BUSH.x + BUSH.w / 2) / 2 - PIC.x) / s, EYE - ((BUSH.y + BUSH.h / 2) / 2 - PIC.sky) / s, BUSH.z); b.frustumCulled = false; g.add(b); veil = b; window.dispatchEvent(new Event('picture-ready')); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(40, 13).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2c4a18, opacity: 0.32, depthWrite: false })); /* it must not hide the soles, which are drawn a little below the ground line */ shade.renderOrder = -1; shade.position.set(4, 0.004, -2.5); shade.receiveShadow = true; g.add(shade);
  const card = (m: THREE.Texture, w: number, h: number, cx = 0, cy = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(cx, cy, 0), flat(m, { transparent: true, alphaTest: 0.03 })); q.frustumCulled = false; g.add(q); return q; }, D = MANGO_DOT;
  const fruit = card(whole(), WHOLE.w * D, WHOLE.h * D, (WHOLE.x + WHOLE.w / 2 - 412) * D, -(WHOLE.y + WHOLE.h / 2 - 620) * D), dish = card(plate(), 1.95, 0.84, 0, 0.3);
  const blot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3f6a26, transparent: true, opacity: 0.4, toneMapped: false, depthWrite: false })); g.add(blot);
  const bit = slice(), bits = Array.from({ length: 6 }, () => card(bit, 0.44, 0.235, 0, 0.1)), glint = star(), stars = Array.from({ length: 5 }, () => { const s = card(glint, 1, 1); (s.material as THREE.MeshBasicMaterial).depthTest = false; s.renderOrder = 5; return s; });
  return (made = { group: g, sun: { dir: [-2.2, 7.5, 5.5], color: 0xfff4e0, power: 2.3 }, fill: { sky: 0xffffff, ground: 0xb8d890, power: 1.5 }, env: 0.4, update: () => {}, play: (scene: Scene, t: number) => {
    const s = skyAt(scene, t); paint.color.setRGB(lerp(1, 0.66, s.cloud), lerp(1, 0.72, s.cloud), lerp(1, 0.8, s.cloud)); shade.material.opacity = 0.32 * (1 - 0.6 * s.cloud); if (air) { air.visible = s.cloud > 0.005 || s.bow > 0.005; const u = air.material.uniforms; u.cloud.value = s.cloud; u.bow.value = s.bow; u.drift.value = t * 0.006; }
    if (veil) { veil.visible = Boolean(scene.things?.some(q => q.kind === 'channel')); veil.material.color.copy(paint.color); }
    const m = mangoAt(scene, t), cut = m.is === 'cut', pop = cut ? smooth(m.since / 0.16) * (1 + 0.16 * Math.sin(Math.min(1, m.since / 0.4) * Math.PI)) : 1;
    fruit.visible = m.is !== 'gone' && !cut; fruit.position.set(m.x, m.y, m.z); fruit.rotation.z = m.turn; fruit.scale.set(1 + m.squash, 1 - m.squash, 1); dish.visible = cut; dish.position.set(LANDS.x, 0, LANDS.z); dish.scale.setScalar(Math.max(0.01, pop));
    const near = clamp(1 - (m.y - 0.36) / 3.4, 0, 1); blot.visible = m.is !== 'gone' && near > 0.05; blot.position.set(cut ? LANDS.x : m.x, 0.012, (cut ? LANDS.z : m.z) + 0.02); blot.scale.set(cut ? 0.98 * pop : 0.25 + 0.27 * near, 1, cut ? 0.2 : 0.05 + 0.06 * near); (blot.material as THREE.MeshBasicMaterial).opacity = 0.42 * near;
    // whoever eats has a slice of their own on the grass
    let n = 0; for (const a of scene.actors) { const c = a.clips.find(q => (q.action === 'eat' || q.action === 'peck') && t >= q.start - 0.05 && t < q.start + q.duration); if (!cut || !c || a.char === 'chikku' || n >= bits.length) continue; const p = spotAt(a, scene, t), h = headAt(a, scene, c.start + c.duration / 2), b = bits[n++], u = (t - c.start) / c.duration, side = Math.sign(h.x - p.x) || 1, far = a.char === 'kunju' ? 0.36 : 0.72; b.visible = true; b.position.set(p.x + (Math.sin(bodyAt(a, scene, t).heading) < 0 ? -1 : 1) * far * (Number.isFinite(side) ? 1 : 1), 0, p.z + 0.12); b.scale.setScalar(smooth(u / 0.08) * (1 - 0.6 * smooth((u - 0.25) / 0.65)) * (a.char === 'kunju' ? 0.8 : 1)); }
    for (; n < bits.length; n++) bits[n].visible = false;
    // it glitters when somebody sees it for the first time, or when it is cut open
    const seen = Math.min(...scene.actors.flatMap(a => a.clips.filter(c => c.face === 'mango').map(c => c.start))), w = cut ? m.since : m.is === 'hangs' && Number.isFinite(seen) ? t - seen : -1;
    stars.forEach((s, i) => { const v = w - 0.12 * i, on = v > 0 && v < 1.5 ? Math.sin((Math.min(v, 1.5) / 1.5) * Math.PI) * (0.6 + 0.4 * Math.sin(v * 9 + i)) : 0, a = i * 1.257 + 0.5; s.visible = on > 0.03; s.position.set((cut ? LANDS.x : m.x) + Math.cos(a) * (cut ? 1.0 : 0.62), (cut ? 0.55 : m.y) + Math.sin(a) * (cut ? 0.36 : 0.66), m.z + 0.1); s.scale.setScalar(0.26 * on * (i % 2 ? 0.75 : 1)); s.rotation.z = 0.15 * Math.sin(v * 3); });
  } });
}
/** Looks at one part of the picture: the middle of what the camera wants to see, never beyond the picture's edges. */
export function frame(cam: THREE.PerspectiveCamera, look: [number, number, number], half: number, aspect: number, PIC: Pic) {
  const EYE = (PIC.floor - PIC.sky) / PIC.s, [x, y, s] = dot(...look, PIC), h = Math.min(half * s, PIC.h / 2, PIC.w / 2 / aspect), w = h * aspect, cx = clamp(x, w, PIC.w - w), cy = clamp(y, h, PIC.h - h), n = 0.1, k = n / PIC.s / PIC.far;
  cam.position.set(0, EYE, PIC.far); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(true);
  cam.projectionMatrix.makePerspective((cx - w - PIC.x) * k, (cx + w - PIC.x) * k, (PIC.sky - cy + h) * k, (PIC.sky - cy - h) * k, n, 200, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  return h / PIC.s; // half the height of the picture, in cat-lengths at z = 0
}
