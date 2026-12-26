// Shared outdoor pieces: sky, hills, grass, reeds, flowers, bark and leaves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE, painted, shadowMaterial } from '../material';
import { land } from './ground';

export const uTime = { value: 0 }; // set from the project clock, never from the wall clock
export function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

const backdrop = (vertex: string, fragment: string, side: THREE.Side = THREE.BackSide) => new THREE.ShaderMaterial({
  side, depthWrite: true, fog: false, uniforms: { uTime },
  vertexShader: `varying vec3 vP;varying vec2 vUv2;uniform float uTime;void main(){vP=position;vUv2=uv;${vertex}gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vP;varying vec2 vUv2;uniform float uTime;\n${NOISE}\nvoid main(){vec3 col;${fragment}gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
});

export function sky() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), backdrop('', `
    vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);
    col=mix(rgb(226.,238.,247.),rgb(126.,182.,232.),smoothstep(.0,.62,h));
    vec2 c=vec2(atan(d.x,-d.z)*2.6+uTime*.006,h*7.);
    float f=fbm(vec3(c,1.))*.65+fbm(vec3(c*2.3,4.))*.35;
    col=mix(col,vec3(1.),smoothstep(.44,.70,f)*.85*smoothstep(.0,.12,h));`));
  g.add(dome);
  const ridge = (r: number, base: number, amp: number, seed: number, near: string, haze: string) => {
    const n = 220, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, p = (k: number, s: number) => Math.abs(Math.sin(a * k + s));
      const y = base + amp * (0.5 * p(3, seed) + 0.3 * p(7, seed * 2.1) + 0.14 * p(17, seed * 3.7) + 0.06 * p(41, seed));
      pos.push(Math.sin(a) * r, -4, -Math.cos(a) * r, Math.sin(a) * r, y, -Math.cos(a) * r); uv.push(i / n, 0, i / n, 1);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    return new THREE.Mesh(geo, backdrop('', `float n=fbm(vP*.12);col=mix(${haze},${near},smoothstep(.15,1.,vUv2.y)*(.7+.45*n));`, THREE.DoubleSide));
  };
  g.add(ridge(108, 5, 15, 1.3, 'rgb(158.,182.,214.)', 'rgb(214.,228.,240.)'), ridge(92, 3, 9, 4.2, 'rgb(120.,156.,178.)', 'rgb(196.,216.,222.)'), ridge(76, 1.5, 5.5, 2.4, 'rgb(96.,150.,104.)', 'rgb(168.,200.,164.)'));
  g.children.forEach((m, i) => { m.renderOrder = 20 - i; }); // drawn last, nearest first, so hidden sky costs nothing
  return g;
}

/** Repeating noise, worked out once: far cheaper on the ground than computing it for every pixel. */
function noiseTexture() {
  const n = 512, cells = 16, d = new Uint8Array(n * n * 4), h = (x: number, y: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, a = 0.5;
    for (let o = 0, c = cells; o < 4; o++, c *= 2, a /= 2) { const fx = (x / n) * c, fy = (y / n) * c, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, w = fy - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const I = (i + 1) % c, J = (j + 1) % c; v += a * ((h(i, j, o) * (1 - u) + h(I, j, o) * u) * (1 - w) + (h(i, J, o) * (1 - u) + h(I, J, o) * u) * w); }
    d.fill(Math.round((v / 0.9375) * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const uNoise = { value: noiseTexture() };
const GRASS = `uniform sampler2D uNoise;float tx(vec2 p){return texture2D(uNoise,p/16.).r;}
vec3 grass(vec2 p){float a=tx(p*.55),b=tx(p*3.1+.37),c=tx(p*vec2(9.,22.)+.71);
 vec3 g=mix(rgb(38.,116.,18.),rgb(92.,172.,40.),smoothstep(.25,.75,a*.6+b*.4));g*=.78+.42*c;
 float r=length(p*vec2(.75,1.));float dirt=smoothstep(.60,.74,tx(p*vec2(.22,.75)+4.3))*smoothstep(4.,8.,r);
 g=mix(g,rgb(204.,150.,72.)*(.8+.4*c),dirt*.75);return mix(g,rgb(122.,186.,78.),smoothstep(12.,60.,r)*.7);}`;

export function meadowGround() {
  const n = 180, g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), p = g.getAttribute('position');
  const warp = (v: number) => Math.sign(v) * (Math.abs(v) * 9 + Math.abs(v) ** 3 * 66); // fine near the stage, coarse far away
  for (let i = 0; i < p.count; i++) { const x = warp(p.getX(i)), z = warp(p.getZ(i)); p.setXYZ(i, x, land(x, z), z); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, painted({ head: GRASS, uniforms: { uNoise }, paint: 'col=grass(WP.xz);', roughness: 1 }));
  m.receiveShadow = true; return m;
}

/** A blade that starts at the origin, one unit tall, curling over by `bend`. */
function blade(segs: number, width: number, bend: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = bend * t * t, y = (bend < 0.05 ? t : Math.sin(a) / Math.max(a, 0.01) * t) , z = (1 - Math.cos(a)) * 0.62 * t, w = width * Math.pow(1 - t, 0.62) * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)));
    pos.push(-w, y, z, 0, y - w * 0.35, z, w, y, z); nor.push(-0.35, 0.75, 0.5, 0, 0.8, 0.5, 0.35, 0.75, 0.5);
    if (i < segs) { const o = i * 3; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const WIND = `
#ifdef USE_INSTANCING
vec3 o=vec3(instanceMatrix[3]);
#else
vec3 o=vec3(0.);
#endif
float s=P.y*P.y;transformed.z+=s*uBend*(.6+.4*sin(uTime*1.5+o.x*.9+o.z*.7))*sin(uTime*1.1+o.x*1.7+o.z);transformed.x+=s*uBend*.6*sin(uTime*1.9+o.x*2.3);`;

export interface Plant { x: number; y: number; z: number; s: number; turn: number; lean?: number; wide?: number }
export function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, list: Plant[], shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.lean ?? 0, p.turn, 0, 'YXZ'); o.scale.set(p.s * (p.wide ?? 1), p.s, p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; const d = shadowMaterial(mat); if (d) m.customDepthMaterial = d;
  return m;
}
export function lawn(count: number, seed: number, clear: (x: number, z: number) => boolean) {
  const r = rng(seed), list: Plant[] = [];
  while (list.length < count) {
    const x = (r() - 0.5) * 22, z = (r() - 0.62) * 13; if (clear(x, z)) continue;
    list.push({ x, y: land(x, z) - 0.008, z, s: 0.05 + r() * r() * 0.12, turn: r() * 6.3, lean: (r() - 0.5) * 0.7 });
  }
  const mat = painted({ head: `uniform float uTime,uBend;${GRASS}`, uniforms: { uTime, uNoise, uBend: { value: 0.12 } }, move: WIND, paint: 'col=grass(WP.xz)*(.72+.75*P.y);', side: THREE.DoubleSide, roughness: 1 });
  return scatter(blade(3, 0.075, 0.9), mat, list, false);
}
const reedMat = () => painted({ head: 'uniform float uTime,uBend;', uniforms: { uTime, uBend: { value: 0.085 } }, move: WIND, side: THREE.DoubleSide, roughness: 0.6, paint: `float v=noise(vec3(WP.xz*3.,1.));col=mix(rgb(22.,74.,16.),rgb(86.,158.,46.),clamp(P.y*.85+v*.35-.1,0.,1.));col*=.8+.35*smoothstep(.0,.012,abs(P.x));` });
export function reeds(spots: { x: number; z: number; n: number; r: number; h: number }[], seed: number) {
  const r = rng(seed), list: Plant[] = [];
  for (const s of spots) for (let i = 0; i < s.n; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
    list.push({ x, y: land(x, z) - 0.04, z, s: s.h * (0.6 + r() * 0.6), turn: r() * 6.3, lean: r() * 0.28, wide: 0.75 + r() * 0.5 });
  }
  return scatter(blade(9, 0.026, 2.1), reedMat(), list);
}
/** The tall curling plant the friends sit under. */
export function tallPlant(x: number, z: number, h: number) {
  const g = new THREE.Group(), y = land(x, z);
  const path = new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 0.35, 0.02], [-0.02, 0.7, 0], [0.06, 1, 0.02]].map(p => new THREE.Vector3(p[0], p[1], p[2]).multiplyScalar(h)));
  const stem = new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.035, 10), painted({ paint: 'col=mix(rgb(52.,120.,30.),rgb(120.,186.,66.),noise(P*6.));', roughness: 0.55 })); stem.castShadow = true;
  g.add(stem, scatter(blade(14, 0.07, 2.2), reedMat(), [{ x: 0.06 * h, y: 0.97 * h, z: 0, s: h * 0.72, turn: -1.5, lean: 0.35 }, { x: 0.05 * h, y: 0.93 * h, z: 0, s: h * 0.55, turn: 1.4, lean: 0.5 }, { x: 0, y: 0.45 * h, z: 0, s: h * 0.7, turn: -1.75, lean: 0.55 }, { x: 0.02 * h, y: 0.3 * h, z: 0, s: h * 0.5, turn: 1.8, lean: 0.4 }]));
  g.position.set(x, y, z); return g;
}

export function flowers(list: { x: number; z: number; s: number }[], seed: number) {
  const r = rng(seed), g = new THREE.Group(), heads: Plant[] = [], leaves: Plant[] = [];
  for (const f of list) {
    const y = land(f.x, f.z);
    for (let i = 0; i < 7; i++) leaves.push({ x: f.x, y, z: f.z, s: f.s * (0.8 + r() * 0.5), turn: (i / 7) * 6.3 + r(), lean: 0.75 + r() * 0.4, wide: 2.6 });
    for (let i = 0; i < 3; i++) { const a = r() * 6.3, d = f.s * 0.45 * r(); heads.push({ x: f.x + Math.cos(a) * d, y: y + f.s * (0.75 + r() * 0.35), z: f.z + Math.sin(a) * d, s: f.s * 0.42, turn: r() * 6.3, lean: 0.35 + r() * 0.4 }); }
  }
  const petal = (i: number) => new THREE.SphereGeometry(1, 10, 8).scale(0.24, 0.05, 0.4).translate(0, 0.05, 0.42).rotateX(-0.25).rotateY((i / 6) * Math.PI * 2);
  const stem = new THREE.CylinderGeometry(0.03, 0.04, 2.1, 6).translate(0, -1.05, 0);
  const flower = mergeGeometries([...[0, 1, 2, 3, 4, 5].map(petal), new THREE.SphereGeometry(0.19, 12, 8).scale(1, 0.7, 1).translate(0, 0.08, 0), stem].map(q => { q.deleteAttribute('uv'); return q; }));
  g.add(scatter(blade(6, 0.085, 1.2), reedMat(), leaves), scatter(flower, painted({ roughness: 0.6, paint: 'float d=length(P.xz);col=mix(rgb(176.,84.,16.),mix(rgb(250.,176.,14.),rgb(255.,226.,60.),smoothstep(.25,.75,d)),smoothstep(.17,.22,d));col=mix(col,rgb(66.,128.,36.),step(P.y,-.03));' }), heads));
  return g;
}

export const barkPaint = (dark: string, light: string, moss: string) => `
 float a=fbm(vec3(P.x*5.,P.y*1.3,P.z*5.)),b=fbm(vec3(P.x*16.,P.y*4.,P.z*16.)),c=fbm(vec3(P.x*40.,P.y*14.,P.z*40.));
 col=mix(${dark},${light},smoothstep(.25,.78,a*.45+b*.4+c*.15));col*=.72+.5*c;
 col=mix(col,${moss},smoothstep(.56,.76,fbm(P*1.7+3.))*.55);`;

export function foliage(blobs: { x: number; y: number; z: number; r: number }[], count: number, seed: number, leaf: number, colors = ['rgb(34.,86.,24.)', 'rgb(120.,176.,62.)']) {
  const r = rng(seed), pos: Plant[] = [], total = blobs.reduce((s, b) => s + b.r * b.r, 0);
  for (const b of blobs) for (let i = 0; i < (count * b.r * b.r) / total; i++) {
    const u = r() * 2 - 1, a = r() * 6.3, q = Math.sqrt(1 - u * u), d = b.r * (0.72 + r() * 0.32);
    pos.push({ x: b.x + q * Math.cos(a) * d, y: b.y + u * d * 0.8, z: b.z + q * Math.sin(a) * d, s: leaf * (0.7 + r() * 0.7), turn: r() * 6.3, lean: r() * 1.8 });
  }
  const mat = painted({ head: 'uniform float uTime,uBend;', uniforms: { uTime, uBend: { value: 0.2 } }, move: WIND, side: THREE.DoubleSide, roughness: 0.65, paint: `col=mix(${colors[0]},${colors[1]},clamp(noise(WP*2.6)*.7+P.y*.4,0.,1.));` });
  return scatter(blade(3, 0.27, 0.8), mat, pos);
}
export function butterfly(color: string) {
  const g = new THREE.Group(), mat = painted({ side: THREE.DoubleSide, roughness: 0.6, paint: `float d=length(P.xz);col=mix(${color},rgb(20.,18.,30.),smoothstep(.085,.105,d));` });
  const wing = new THREE.CircleGeometry(0.075, 16).rotateX(-Math.PI / 2).translate(0.065, 0, 0.02), low = new THREE.CircleGeometry(0.05, 14).rotateX(-Math.PI / 2).translate(0.05, 0, -0.06);
  const shape = mergeGeometries([wing, low])!, L = new THREE.Mesh(shape, mat), R = new THREE.Mesh(shape, mat); R.scale.x = -1;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.09, 4, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1826 }));
  g.add(L, R, body);
  return { group: g, update: (t: number) => { const f = Math.sin(t * 19) * 0.9 + 0.2; L.rotation.z = f; R.rotation.z = -f; } };
}
