import * as THREE from 'three';
import { painted, toGeometry } from '../material';
import { cone, ellipsoid, polygonize, smax, smin, type Field, type V3 } from '../sdf';
import type { Scene, SetKey } from '../types';
import { BRANCH, DOOR, STEPS, land, vnoise } from './ground';
import { garden } from './garden';
import { mangoGarden } from './mango';
import { river } from './river';
import { barkPaint, butterfly, flowers, foliage, lawn, meadowGround, reeds, rng, sky, tallPlant, uTime } from './nature';

export interface SetView { group: THREE.Group; sun: { dir: V3; color: number; power: number }; fill: { sky: number; ground: number; power: number }; env: number; update: (t: number) => void; play?: (scene: Scene, t: number) => void } // play: things that move because of what the friends do

const wobble = (f: Field, amount: number, freq: number): Field => (x, y, z) => f(x, y, z) + (vnoise(Math.atan2(z, x) * freq + y * 0.35, y * 0.6) - 0.5) * amount;
const sculpt = (f: Field, min: V3, max: V3, h: number, paint: string) => {
  const m = new THREE.Mesh(toGeometry(polygonize(f, min, max, h, 0.5)), painted({ paint, ao: true, roughness: 0.95 }));
  m.castShadow = m.receiveShadow = true; return m;
};
const blend = (parts: [Field, number][]): Field => (x, y, z) => { let d = 1e3; for (const [f, k] of parts) d = smin(d, f(x, y, z), k); return d; };

function meadowTree() {
  const g = new THREE.Group(), T: V3 = [-3.75, 0, -2.75];
  const roots: [Field, number][] = [0.3, 1.5, 2.6, 3.9, 5.2].map((a, i) => [cone([T[0] + Math.cos(a) * 0.3, 0.42, T[2] + Math.sin(a) * 0.3], [T[0] + Math.cos(a) * (1.15 + (i % 2) * 0.35), -0.06, T[2] + Math.sin(a) * (1.0 + (i % 3) * 0.2)], 0.26, 0.08), 0.35]);
  const f = blend([
    [cone([T[0], -0.2, T[2]], [T[0] - 0.05, 1.6, T[2]], 0.74, 0.56), 0.1], [cone([T[0] - 0.05, 1.6, T[2]], [T[0] + 0.15, 4.3, T[2] - 0.1], 0.56, 0.42), 0.3],
    [cone([T[0] + 0.2, 0.72, T[2] + 0.1], [BRANCH.x - 0.05, BRANCH.y - 0.33, BRANCH.z], 0.36, 0.29), 0.3], [ellipsoid([BRANCH.x, BRANCH.y - 0.2, BRANCH.z], [0.34, 0.215, 0.32]), 0.12],
    [cone([T[0] + 0.1, 3.0, T[2]], [T[0] + 2.2, 4.3, T[2] + 0.1], 0.26, 0.12), 0.25], [cone([T[0], 3.4, T[2]], [T[0] - 1.9, 4.6, T[2] + 0.3], 0.26, 0.12), 0.25], ...roots,
  ]);
  const local: Field = (x, y, z) => f(x, y, z) + (vnoise(Math.atan2(z - T[2], x - T[0]) * 2.4 + 9, y * 1.1) - 0.5) * 0.07 * (y < 2.6 ? 1 : 0.5);
  g.add(sculpt(local, [-6, -0.2, -4.4], [-1.3, 4.9, -1.1], 0.055, barkPaint('rgb(58.,58.,52.)', 'rgb(158.,158.,142.)', 'rgb(92.,116.,72.)')));
  g.add(foliage([{ x: -1.7, y: 4.5, z: -2.7, r: 1.0 }, { x: -3.4, y: 5.1, z: -2.9, r: 1.5 }, { x: -5.5, y: 4.8, z: -2.5, r: 1.15 }, { x: -2.5, y: 5.4, z: -3.3, r: 1.1 }], 2400, 11, 0.3));
  return g;
}
const canopy = (x: number, z: number, s: number, seed: number) => {
  const g = new THREE.Group(), r = rng(seed);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.26, 2.6, 10).translate(0, 1.2, 0), painted({ paint: barkPaint('rgb(70.,52.,38.)', 'rgb(150.,120.,88.)', 'rgb(92.,116.,72.)') })); trunk.rotation.z = (r() - 0.5) * 0.3; trunk.castShadow = true;
  g.add(trunk, foliage([{ x: 0, y: 2.9, z: 0, r: 1.15 }, { x: -0.9, y: 2.5, z: 0.2, r: 0.8 }, { x: 0.95, y: 2.55, z: -0.1, r: 0.85 }, { x: 0.2, y: 3.5, z: 0, r: 0.8 }], 1100, seed, 0.3, ['rgb(48.,96.,56.)', 'rgb(136.,182.,112.)']));
  g.position.set(x, land(x, z) - 0.1, z); g.scale.setScalar(s); return g;
};
const bushes = (list: [number, number, number][], seed: number) => foliage(list.map(([x, z, r]) => ({ x, y: land(x, z) + r * 0.35, z, r })), 1500, seed, 0.24, ['rgb(28.,78.,24.)', 'rgb(92.,152.,54.)']);
const OUT = { sun: { dir: [-3.5, 7.5, 6] as V3, color: 0xfff1d6, power: 2.7 }, fill: { sky: 0xcfe6ff, ground: 0x6f9a45, power: 1.25 }, env: 0.35 };

function meadow(): SetView {
  const g = new THREE.Group(), r = rng(5);
  const back = Array.from({ length: 15 }, (_, i) => ({ x: -10 + i * 1.5 + r() * 0.8, z: -5.2 - r() * 1.6, n: 46, r: 0.95, h: 1.15 + r() * 0.75 })).filter(s => Math.abs(s.x - 0.4) > 1.9);
  const fly = [butterfly('rgb(84.,120.,232.)'), butterfly('rgb(250.,206.,40.)')]; fly.forEach(f => g.add(f.group));
  g.add(sky(), meadowGround(), meadowTree(), lawn(9000, 3, () => false), reeds([...back, { x: 6.4, z: -2.6, n: 60, r: 0.9, h: 1.5 }, { x: 8, z: 0.4, n: 60, r: 1, h: 1.3 }, { x: -8, z: -0.4, n: 60, r: 1, h: 1.3 }], 8),
    tallPlant(3.7, -1.5, 2.5), canopy(7.5, -9, 1.25, 21), canopy(-9.5, -13, 1.4, 22), canopy(15, -18, 1.7, 23), bushes([[1, -11, 1.1], [2.6, -11.5, 0.9], [-3, -14, 1.3], [11, -7, 0.9]], 31),
    flowers([[2.3, 1.95, 0.3], [2.95, 1.5, 0.26], [3.2, 2.1, 0.3], [1.75, 2.3, 0.22], [-3.3, 1.7, 0.28], [-4, 1.2, 0.26], [4.6, 0.4, 0.28], [-1.3, -2.9, 0.26], [1.5, -3.1, 0.28], [-5.2, 0.4, 0.3], [5.4, 1.9, 0.28]].map(([x, z, s]) => ({ x, z, s })), 4));
  return { group: g, ...OUT, update: t => fly.forEach((f, i) => { f.update(t + i); const a = t * 0.45 + i * 2.6; f.group.position.set(1.2 + Math.sin(a) * 2.4 - i, 1.25 + 0.35 * Math.sin(t * 1.3 + i * 2), -0.6 + Math.cos(a * 0.8) * 1.3); f.group.rotation.y = a + Math.PI / 2; }) };
}

function treehouse(): SetView {
  const g = new THREE.Group(), C: V3 = [-0.7, 0, -3.75];
  const shell = blend([[cone([C[0], -0.5, C[2]], [C[0], 2.2, C[2]], 2.75, 2.35), 0.1], [cone([C[0], 2.2, C[2]], [C[0] + 0.2, 7, C[2]], 2.35, 2.1), 0.5],
    ...([[2.5, 0.75], [1.05, 0.7], [0.3, 1.1], [3.1, 1.2], [4.4, 0.9]] as [number, number][]).map(([a, l]) => [cone([C[0] + Math.cos(a) * 2.2, 0.75, C[2] + Math.sin(a) * 2.2], [C[0] + Math.cos(a) * (3.1 + l), -0.12, C[2] + Math.sin(a) * (3 + l)], 0.5, 0.14), 0.6] as [Field, number])]);
  const ridged = wobble((x, y, z) => shell(x + C[0], y, z + C[2]), 0.26, 5.5), D = DOOR;
  const body: Field = (x, y, z) => {
    const d = ridged(x - C[0], y, z - C[2]) + (vnoise(x * 3.2 + z * 2, y * 0.9) - 0.5) * 0.09;
    const qx = Math.abs(x - D.x) - 0.56, qy = Math.abs(y - (D.y + 0.92)) - 0.92, qz = Math.abs(z + 1.9) - 1.25; // doorway
    return smax(d, -Math.max(qx, qy, qz), 0.06);
  };
  g.add(sculpt(body, [-5.2, -0.3, -4.4], [3.8, 6.2, 0.6], 0.075, barkPaint('rgb(62.,40.,26.)', 'rgb(172.,130.,92.)', 'rgb(112.,96.,58.)')));
  const wood = 'float a=fbm(vec3(P.x*3.,P.y*3.,P.z*3.)),b=fbm(vec3(P.x*7.,P.y*26.,P.z*7.));col=mix(rgb(104.,62.,28.),rgb(196.,136.,72.),a*.5+b*.5)*(.8+.35*b);';
  const steps = blend(STEPS.map(s => [ellipsoid([s.x, s.y - 0.1, s.z - 0.12], [s.rx * 1.12, 0.115, s.rz * 1.25]), 0.02] as [Field, number]).concat(STEPS.map(s => [ellipsoid([s.x, s.y - 0.3, s.z - 0.55], [s.rx * 0.75, 0.26, 0.6]), 0.22] as [Field, number])));
  g.add(sculpt(steps, [-2.1, -0.05, -2.3], [1.3, 1.0, 0.95], 0.035, wood));
  const plank = (w: number, h: number, d: number, x: number, y: number, z: number, rot = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), painted({ paint: 'float b=fbm(vec3(P.x*20.,P.y*3.,P.z*20.));col=mix(rgb(120.,74.,34.),rgb(206.,150.,82.),b);', roughness: 0.8 })); m.position.set(x, y, z); m.rotation.z = rot; m.castShadow = m.receiveShadow = true; g.add(m); };
  plank(0.17, 2.0, 0.24, D.x - 0.66, D.y + 0.96, -1.18, 0.02); plank(0.17, 2.0, 0.24, D.x + 0.66, D.y + 0.96, -1.18, -0.03); plank(1.62, 0.19, 0.27, D.x, D.y + 1.97, -1.18, 0.025); plank(1.15, 0.12, 2.0, D.x, D.y - 0.06, -2.05);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x1c110a, roughness: 1 })); inside.position.set(D.x, D.y + 0.95, -2.9); g.add(inside);
  const r = rng(9);
  g.add(sky(), meadowGround(), lawn(8000, 6, (x, z) => Math.hypot(x - C[0], z - C[2]) < 2.6), reeds(Array.from({ length: 12 }, (_, i) => ({ x: (i < 6 ? -4.7 : 3.4) + (i % 6) * 1.1 * (i < 6 ? -1 : 1) + r() * 0.5, z: -4.4 - r() * 1.2, n: 48, r: 0.9, h: 1.2 + r() * 0.7 })), 12),
    canopy(8, -8, 1.3, 24), canopy(-9, -9, 1.3, 25), bushes([[5, -10, 1.1], [7, -12, 1.2], [-6, -11, 1.1]], 32), flowers([[3.6, 1.9, 0.28], [4.2, 1.2, 0.26], [-3.6, 2.1, 0.28], [-4.3, 1.4, 0.3], [2.6, 0, 0.24]].map(([x, z, s]) => ({ x, z, s })), 7),
    foliage([{ x: -3.2, y: 6.1, z: -2, r: 1.3 }, { x: 1.9, y: 6.2, z: -2, r: 1.3 }], 1200, 13, 0.32));
  return { group: g, ...OUT, update: () => {} };
}

function room(): SetView {
  const g = new THREE.Group(), W = 3.35, H = 3.6, Z = -2.45;
  const planks = (axis: string, across: string, w: string, a: string, b: string) => `float id=floor(${axis}/${w}),e=fract(${axis}/${w});float n=fbm(vec3(${axis}*9.,${across}*1.5,id*7.)),k=fbm(vec3(${axis}*30.,${across}*3.,id));
    col=mix(${a},${b},n*.55+k*.3+.35*h31(vec3(id,3.,1.))-.1);col*=mix(.35,1.,smoothstep(0.,.035,e)*smoothstep(1.,.965,e));`;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 11).rotateX(-Math.PI / 2).translate(0, 0, 3.05), painted({ paint: planks('P.z', 'P.x', '.42', 'rgb(92.,64.,42.)', 'rgb(172.,130.,88.)'), roughness: 0.62 })); floor.receiveShadow = true; g.add(floor);
  // back wall with a house-shaped window
  const s = new THREE.Shape([[-W, 0], [W, 0], [W, H], [-W, H]].map(p => new THREE.Vector2(p[0], p[1])));
  const win: [number, number][] = [[0.75, 0.95], [0.75, 1.95], [1.4, 2.6], [2.05, 1.95], [2.05, 0.95]]; s.holes.push(new THREE.Path(win.map(p => new THREE.Vector2(p[0], p[1]))));
  const wallPaint = painted({ paint: planks('P.x', 'P.y', '.62', 'rgb(78.,54.,36.)', 'rgb(146.,108.,74.)'), roughness: 0.85 }), sidePaint = painted({ paint: planks('P.z', 'P.y', '.62', 'rgb(72.,50.,34.)', 'rgb(134.,98.,66.)'), roughness: 0.85, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).translate(0, 0, Z - 0.16), wallPaint); wall.receiveShadow = wall.castShadow = true; g.add(wall);
  for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, H).rotateY((-k * Math.PI) / 2).translate(k * W, H / 2, 0.75), sidePaint); m.receiveShadow = true; g.add(m); }
  const beam = (a: V3, b: V3, t: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.BoxGeometry(t, A.distanceTo(B), t), painted({ paint: 'float b=fbm(vec3(P.x*22.,P.y*2.5,P.z*22.));col=mix(rgb(96.,56.,24.),rgb(188.,130.,68.),b);' })); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = m.receiveShadow = true; g.add(m); };
  win.forEach((p, i) => { const q = win[(i + 1) % win.length]; beam([p[0], p[1], Z + 0.03], [q[0], q[1], Z + 0.03], 0.13); });
  for (let i = 0; i < 6; i++) beam([-W, 2.95 + 0.02 * i, -2.1 + i * 0.75], [W, 3.15, -2.1 + i * 0.75], 0.15);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 6.4).rotateX(Math.PI / 2).translate(0, H - 0.25, 0.75), painted({ paint: planks('P.z', 'P.x', '.3', 'rgb(66.,46.,30.)', 'rgb(124.,90.,60.)') })); g.add(roof);
  // milk bowl
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.015], [0.24, 0.015], [0.3, 0.03], [0.4, 0.1], [0.47, 0.18], [0.49, 0.2], [0.475, 0.205], [0.44, 0.17], [0.36, 0.1], [0, 0.08]].map(p => new THREE.Vector2(p[0], p[1])), 56), new THREE.MeshStandardMaterial({ color: 0x12868a, roughness: 0.25, side: THREE.DoubleSide }));
  const milk = new THREE.Mesh(new THREE.CircleGeometry(0.435, 48).rotateX(-Math.PI / 2), painted({ roughness: 0.18, head: 'uniform float uTime;', uniforms: { uTime }, paint: 'float r=length(P.xz);col=rgb(252.,250.,244.)*(.97+.03*sin(r*46.-uTime*7.));' })); milk.position.y = 0.166;
  bowl.castShadow = bowl.receiveShadow = milk.receiveShadow = true; bowl.position.z = milk.position.z = 0.05; g.add(bowl, milk);
  // toy can lying on its side
  const can = new THREE.Group(), tin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.72, 40, 1, true), painted({ side: THREE.DoubleSide, roughness: 0.35, paint: 'float a=atan(P.z,P.x);float w=P.y+.07*sin(a*5.);col=mix(rgb(250.,196.,30.),rgb(214.,52.,36.),smoothstep(-.01,.01,sin(w*16.)));col=mix(col,rgb(36.,96.,190.),step(.29,abs(P.y)));' }));
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40).rotateX(Math.PI / 2).translate(0, -0.355, 0), new THREE.MeshStandardMaterial({ color: 0xb9bfc6, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide }));
  tin.castShadow = tin.receiveShadow = true; can.add(tin, base); can.rotation.set(0, 0.55, Math.PI / 2); can.position.set(-2.55, 0.3, -1.6); g.add(can);
  const lamp = new THREE.PointLight(0xffcf96, 9, 11, 1.7); lamp.position.set(-1.2, 2.6, 1.9); g.add(lamp);
  const out = new THREE.Group(); out.add(sky(), meadowGround(), canopy(3.5, -11, 1.2, 27)); out.position.y = -1.2; g.add(out);
  return { group: g, sun: { dir: [2.6, 6.2, 5.2], color: 0xffe3b8, power: 2.0 }, fill: { sky: 0xffeccc, ground: 0x8a5a30, power: 1.15 }, env: 0.3, update: () => {} };
}
import { oldTree, pathway, rockyHill, shore, underwater } from './views';
const BUILD: Record<SetKey, () => SetView> = { meadow, treehouse, room, garden, mango: mangoGarden, river, path: () => pathway().view, oldtree: () => oldTree().view, shore: () => shore().view, underwater: () => underwater().view, rocks: () => rockyHill().view };
const built = new Map<SetKey, SetView>();
export function getSet(k: SetKey) { let s = built.get(k); if (!s) { s = BUILD[k](); built.set(k, s); } return s; }
