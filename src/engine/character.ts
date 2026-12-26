import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { painted, shadowMaterial, toGeometry } from './material';
import { JAW_HEAD, JAW_MOVE, JAW_TURN, MuzzleMesh, type Muzzle } from './muzzle';
import { polygonize, smax, smin, type Field, type V3 } from './sdf';
import { REST, type Pose, type Foot, FEET } from './pose';
import type { Plan } from './actions';
import type { CharKey } from './types';

export interface Part { bone: string; k: number; d: Field; cut?: boolean }
/** A ready-made surface: weight 1 follows `bone`, 0 follows `root`; tint fills aux.w. */
export interface Sheet { bone: string; root: string; position: number[]; tint: number[]; weight: number[]; ao: number[]; index: number[] }
export interface Limb { foot: Foot; bones: [string, string, string]; pole: V3 }
/** What the rest of the program needs to know about any character. */
export interface Look { key: CharKey; plan: Plan; scale: number; headTop: number; headMid: number }
export interface Design extends Look {
  plan: 'quad' | 'biped';
  joints: Record<string, { parent: string | null; pos: V3 }>;
  parts: Part[]; limbs: Limb[]; bounds: [V3, V3];
  eye: { pos: V3; r: V3 } & ({ painted: true } | { painted?: false; yaw: number; iris: V3; iris2: V3; lid: V3; under: V3 }); // painted: drawn by `paint` itself
  hairs?: V3[][];  // whiskers, as lines of points
  sheets?: Sheet[]; // thin smooth pieces added as they are
  muzzle?: Muzzle;  // sculpted lips, nose and mouth
  cell?: number;   // size of the smallest detail
  paint: string; fuzz: number;
}

const GROUP = (b: string) => b === 'head' || b === 'jaw' || b.startsWith('ear') ? 0 : /^(f|b)[lr]/.test(b) ? 1 : b.startsWith('t') && b.length === 2 ? 2 : -1;

function buildBody(d: Design) {
  const names = Object.keys(d.joints), solid = d.parts.filter(p => !p.cut), cuts = d.parts.filter(p => p.cut);
  const f: Field = (x, y, z) => {
    let v = 1e3;
    for (const p of solid) v = smin(v, p.d(x, y, z), p.k);
    for (const p of cuts) v = smax(v, -p.d(x, y, z), p.k);
    return v;
  };
  const g = toGeometry(polygonize(f, d.bounds[0], d.bounds[1], d.cell ?? 0.0175, 0.13));
  const pos = g.getAttribute('position'), n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), aux = new Float32Array(n * 4);
  const acc = new Float64Array(names.length), idx = solid.map(p => names.indexOf(p.bone)), dist = new Float64Array(solid.length);
  for (let v = 0; v < n; v++) {
    const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
    let m = 1e3;
    for (let i = 0; i < solid.length; i++) { dist[i] = solid[i].d(x, y, z); if (dist[i] < m) m = dist[i]; }
    acc.fill(0);
    for (let i = 0; i < solid.length; i++) acc[idx[i]] = Math.max(acc[idx[i]], Math.exp(-(dist[i] - m) / 0.032));
    let total = 0;
    for (let b = 0; b < acc.length; b++) { total += acc[b]; const q = GROUP(names[b]); if (q >= 0) aux[v * 4 + q] += acc[b]; }
    for (let q = 0; q < 3; q++) aux[v * 4 + q] /= total;
    for (const c of cuts) aux[v * 4 + 3] = Math.max(aux[v * 4 + 3], 1 - Math.min(1, Math.max(0, c.d(x, y, z)) / 0.014));
    let sum = 0;
    for (let s = 0; s < 4; s++) {
      let best = 0; for (let b = 1; b < acc.length; b++) if (acc[b] > acc[best]) best = b;
      si[v * 4 + s] = best; sw[v * 4 + s] = acc[best]; sum += acc[best]; acc[best] = 0;
    }
    for (let s = 0; s < 4; s++) sw[v * 4 + s] /= sum;
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('aAux', new THREE.BufferAttribute(aux, 4));
  return d.sheets ? mergeGeometries([g, ...d.sheets.map(s => sheetGeometry(s, names))]) : g;
}
function sheetGeometry(s: Sheet, names: string[]) {
  const g = new THREE.BufferGeometry(), n = s.weight.length, a = names.indexOf(s.bone), b = names.indexOf(s.root);
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.position, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.index), 1)); g.computeVertexNormals();
  g.setAttribute('aAo', new THREE.Float32BufferAttribute(s.ao, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(Array.from({ length: n }, () => [a, b, 0, 0]).flat()), 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(s.weight.flatMap(w => [w, 1 - w, 0, 0]), 4));
  g.setAttribute('aAux', new THREE.Float32BufferAttribute(s.tint.flatMap(t => [1, 0, 0, t]), 4));
  return g;
}
const bodies = new Map<CharKey, THREE.BufferGeometry>();

const X = new THREE.Vector3(1, 0, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const M = new THREE.Matrix4(), E = new THREE.Euler();
const euler = (p: number, y: number, r: number, q = new THREE.Quaternion()) => q.setFromEuler(E.set(p, y, r, 'YXZ'));
/** Rotation whose +y points along dir, with +z leaning towards pole. */
function aim(dir: THREE.Vector3, pole: THREE.Vector3, out: THREE.Quaternion) {
  const y = v1.copy(dir).normalize(), x = v2.crossVectors(y, pole);
  if (x.lengthSq() < 1e-6) x.crossVectors(y, Math.abs(y.x) < 0.9 ? X : v3.set(0, 0, 1));
  x.normalize();
  return out.setFromRotationMatrix(M.makeBasis(x, y, v3.crossVectors(x, y)));
}

const GLOBAL_EYE = new THREE.SphereGeometry(1, 40, 28);
const UPPER = new THREE.SphereGeometry(1.08, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
const LOWER = new THREE.SphereGeometry(1.07, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
/** Thin tapering threads through lists of points. */
function hairGeometry(lines: V3[][]) {
  const P: number[] = [], N: number[] = [], I: number[] = [], S = 14, K = 5;
  for (const line of lines) {
    const c = new THREE.CatmullRomCurve3(line.map(p => new THREE.Vector3(...p))), f = c.computeFrenetFrames(S), base = P.length / 3;
    for (let i = 0; i <= S; i++) { const p = c.getPoint(i / S), r = 0.0010 * (1 - 0.75 * (i / S) ** 2); for (let j = 0; j < K; j++) { const a = (j / K) * Math.PI * 2, n = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); P.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); N.push(n.x, n.y, n.z); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < K; j++) { const a = base + i * K + j, b = base + i * K + ((j + 1) % K); I.push(a, b, a + K, b, b + K, a + K); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const col = (c: V3) => `rgb(${c.map(v => v.toFixed(1)).join(',')})`;

export class Character {
  root = new THREE.Group();
  private tilt = new THREE.Group();
  private bones = new Map<string, THREE.Bone>();
  private q = new Map<string, THREE.Quaternion>();   // orientation in model space
  private p = new Map<string, THREE.Vector3>();      // position in model space
  private rest = new Map<string, THREE.Vector3>();
  private look = { value: new THREE.Vector2() };
  private u = { uMouth: { value: 0 }, uSmile: { value: 0.5 }, uBlush: { value: 0 }, uLid: { value: 0 }, uSquint: { value: 0 }, uBrow: { value: 0 }, uLook: this.look };
  private lids: { up: THREE.Mesh; low: THREE.Mesh }[] = [];
  private tears: THREE.Mesh[] = [];
  private muzzle?: MuzzleMesh;
  private limbRest = new Map<string, { a: THREE.Quaternion; b: THREE.Quaternion; l1: number; l2: number; pole: THREE.Vector3 }>();

  constructor(public design: Design) {
    const d = design;
    for (const [name, j] of Object.entries(d.joints)) {
      const b = new THREE.Bone(); b.name = name;
      const rest = new THREE.Vector3(...j.pos); this.rest.set(name, rest);
      b.position.copy(rest); if (j.parent) { b.position.sub(this.rest.get(j.parent)!); this.bones.get(j.parent)!.add(b); }
      this.bones.set(name, b); this.q.set(name, new THREE.Quaternion()); this.p.set(name, rest.clone());
    }
    if (!bodies.has(d.key)) bodies.set(d.key, buildBody(d));
    const head = 'uniform float uMouth,uSmile,uBlush,uLid,uSquint,uBrow;uniform vec2 uLook;' + (d.muzzle ? JAW_HEAD : ''), skin = painted({ paint: d.paint, head, uniforms: this.u, fuzz: d.fuzz, aux: true, ao: true, roughness: 0.78, ...(d.muzzle && { move: JAW_MOVE, turn: JAW_TURN }) });
    const mesh = new THREE.SkinnedMesh(bodies.get(d.key)!, skin), shadow = shadowMaterial(skin); if (shadow) mesh.customDepthMaterial = shadow;
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.add(this.bones.get('hips')!);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton([...this.bones.values()]));
    this.tilt.add(mesh); this.root.add(this.tilt); this.root.scale.setScalar(d.scale);
    if (d.muzzle) {
      const h = d.joints.head.pos; this.muzzle = new MuzzleMesh(d.muzzle, bodies.get(d.key)!, head, this.u, d.fuzz);
      this.muzzle.group.position.set(-h[0], -h[1], -h[2]); this.bones.get('head')!.add(this.muzzle.group);
    }
    this.buildFace();
    for (const l of d.limbs) {
      const [a, b, c] = l.bones.map(n => this.rest.get(n)!), pole = new THREE.Vector3(...l.pole);
      this.limbRest.set(l.foot, { a: aim(b.clone().sub(a), pole, new THREE.Quaternion()).invert(), b: aim(c.clone().sub(b), pole, new THREE.Quaternion()).invert(), l1: a.distanceTo(b), l2: b.distanceTo(c), pole });
    }
  }

  private buildFace() {
    const { eye, joints, hairs } = this.design, head = this.bones.get('head')!, h = joints.head.pos;
    for (let i = 0; i < 2; i++) {
      const tear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10).scale(1, 1.35, 1), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.05, transparent: true, opacity: 0.85 }));
      tear.visible = false; head.add(tear); this.tears.push(tear);
    }
    if (hairs) {
      const m = new THREE.Mesh(hairGeometry(hairs), new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.6, emissive: 0x4a443a, transparent: true, opacity: 0.6 }));
      m.position.set(-h[0], -h[1], -h[2]); m.frustumCulled = false; head.add(m);
    }
    if (eye.painted) return;
    const ball = painted({
      roughness: 0.12, uniforms: { uLook: this.look }, head: 'uniform vec2 uLook;',
      paint: `vec3 L=normalize(vec3(uLook.x,uLook.y,1.));vec3 t=normalize(cross(vec3(0,1,0),L)),b=cross(L,t);
        vec2 e=vec2(dot(N,t),dot(N,b));float r=dot(N,L)>0.?length(e):2.;float a=atan(e.y,e.x);
        float fib=.75+.45*noise(vec3(cos(a)*9.,sin(a)*9.,r*3.));
        vec3 iris=mix(${col(eye.iris2)},${col(eye.iris)},smoothstep(-.35,.35,-e.y))*fib;
        iris*=mix(1.,.28,smoothstep(.44,.60,r));
        col=rgb(247.,248.,250.);col*=mix(1.,.72,smoothstep(.2,1.,N.y));
        col=mix(col,iris,smoothstep(.625,.595,r));
        col=mix(col,vec3(.004),smoothstep(.02,-.02,length(e/vec2(.24,.31))-1.));
        glow=vec3(.95)*smoothstep(.15,.10,length(N.xy-vec2(-.24,.36)-uLook*.35))*step(0.,N.z)+vec3(.35)*smoothstep(.09,.05,length(N.xy-vec2(.22,-.26)-uLook*.35))*step(0.,N.z);`,
    });
    const lid = (c: V3, sign: number) => painted({ paint: `col=${col(c)}*(.88+.24*fbm(P*8.));col=mix(rgb(40.,22.,18.),col,smoothstep(.03,.085,P.y*${sign.toFixed(1)}));`, fuzz: this.design.fuzz, side: THREE.DoubleSide, roughness: 0.8 });
    const upMat = lid(eye.lid, 1), lowMat = lid(eye.under, -1);
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(eye.pos[0] * s - h[0], eye.pos[1] - h[1], eye.pos[2] - h[2]);
      g.rotation.y = eye.yaw * s;
      const inner = new THREE.Group(); inner.scale.set(...eye.r); g.add(inner);
      const up = new THREE.Mesh(UPPER, upMat), low = new THREE.Mesh(LOWER, lowMat), b = new THREE.Mesh(GLOBAL_EYE, ball);
      for (const m of [up, low, b]) { m.receiveShadow = true; m.frustumCulled = false; }
      inner.add(b, up, low); head.add(g); this.lids.push({ up, low });
    }
  }

  /** Middle of the head with its ears, wherever the pose has put it. */
  headCentre() { const h = this.bones.get('head')!, j = this.design.joints.head.pos; h.updateWorldMatrix(true, false); return new THREE.Vector3(0, this.design.headMid + 0.08 - j[1], 0.04).applyMatrix4(h.matrixWorld); }
  private setLocal(name: string, q: THREE.Quaternion) { // q is relative to the parent
    const j = this.design.joints[name], b = this.bones.get(name)!;
    b.quaternion.copy(q);
    const mq = this.q.get(name)!, mp = this.p.get(name)!;
    if (!j.parent) { mq.copy(q); mp.copy(b.position); return; }
    mq.copy(this.q.get(j.parent)!).multiply(q);
    mp.copy(b.position).applyQuaternion(this.q.get(j.parent)!).add(this.p.get(j.parent)!);
  }
  private setModel(name: string, q: THREE.Quaternion) { // q is in model space
    const parent = this.design.joints[name].parent!;
    this.setLocal(name, this.q.get(parent)!.clone().invert().multiply(q));
  }

  /** Puts the whole character into a pose. Depends only on its arguments. */
  apply(o: Pose, t: number) {
    const d = this.design, r = this.rest, hips = this.bones.get('hips')!;
    const s = Math.max(0.5, 1 + o.squash), w = 1 / Math.sqrt(s);
    this.tilt.scale.set(w, s, w); this.tilt.rotation.set(0, 0, o.tilt); this.tilt.position.y = o.lift;
    hips.position.copy(r.get('hips')!).add(v1.set(o.hx, o.hy, o.hz));
    this.setLocal('hips', euler(o.hp, o.hw, o.hr));
    this.setLocal('spine', euler(o.sp, o.sw, o.sr));
    this.setLocal('chest', euler(o.cp, o.cw, o.cr));
    const headQ = euler(o.headP, o.headY, o.headR);
    this.setModel('neck', this.q.get('chest')!.clone().slerp(headQ, 0.42).multiply(euler(o.np, 0, 0)));
    this.setModel('head', headQ);
    const jaw = this.bones.get('jaw')!;
    const drop = this.muzzle ? 0 : o.mouth; this.muzzle?.set(o.mouth, o.smile);
    jaw.position.copy(r.get('jaw')!).sub(r.get('head')!); jaw.position.y -= drop * 0.055; jaw.position.z -= drop * 0.012;
    this.setLocal('jaw', euler(drop * 0.16, 0, 0));
    for (const side of ['L', 'R']) { const k = side === 'L' ? 1 : -1; this.setLocal('ear' + side, euler(-o.earP * 0.7, 0, -k * o.earP * 0.55 + k * 0.06 * Math.sin(t * 2.3 + k))); }
    for (let i = 0; i < 5; i++) this.setLocal('t' + i, euler((i === 0 ? o.tailP : 0) + o.tailC, o.tailS * Math.sin(t * 3.1 - i * 0.75) * (0.35 + i * 0.22), 0));

    for (const l of d.limbs) {
      const [A, B, C] = l.bones, R = this.limbRest.get(l.foot)!, rootBone = this.design.joints[A].parent!;
      const a = this.bones.get(A)!.position.clone().applyQuaternion(this.q.get(rootBone)!).add(this.p.get(rootBone)!);
      const target = r.get(C)!.clone(); target.x += o[`${l.foot}x`]; target.y += o[`${l.foot}y`]; target.z += o[`${l.foot}z`];
      const to = target.clone().sub(a), dist = Math.max(to.length(), 0.04), full = (R.l1 + R.l2) * 0.985;
      const stretch = Math.min(1.45, Math.max(1, dist / full)), l1 = R.l1 * stretch, l2 = R.l2 * stretch, reach = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(dist, (l1 + l2) * 0.9995));
      to.normalize();
      const pole = R.pole.clone().applyQuaternion(new THREE.Quaternion().slerp(this.q.get(rootBone)!, 0.35));
      const side = pole.sub(to.clone().multiplyScalar(pole.dot(to)));
      if (side.lengthSq() < 1e-5) side.set(0, 0.2, 1).sub(to.clone().multiplyScalar(to.z)); side.normalize();
      const cos = Math.min(1, Math.max(-1, (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach))), sin = Math.sqrt(1 - cos * cos);
      const mid = a.clone().addScaledVector(to, l1 * cos).addScaledVector(side, l1 * sin), end = a.clone().addScaledVector(to, reach);
      this.bones.get(B)!.position.copy(r.get(B)!).sub(r.get(A)!).multiplyScalar(stretch);
      this.bones.get(C)!.position.copy(r.get(C)!).sub(r.get(B)!).multiplyScalar(stretch);
      this.setModel(A, aim(mid.clone().sub(a), side, new THREE.Quaternion()).multiply(R.a));
      this.setModel(B, aim(end.clone().sub(mid), side, new THREE.Quaternion()).multiply(R.b));
      this.setModel(C, euler(o[`${l.foot}p`], 0, 0));
    }
    this.u.uMouth.value = o.mouth; this.u.uSmile.value = o.smile; this.u.uBlush.value = o.blush;
    this.look.value.set(o.lookX, o.lookY);
    this.u.uLid.value = Math.min(1, Math.max(-0.4, o.lid)); this.u.uSquint.value = Math.min(1, Math.max(0, o.squint)); this.u.uBrow.value = Math.min(1, Math.max(-1, o.brow));
    this.lids.forEach(({ up, low }, i) => {
      const shut = Math.max(0, this.u.uLid.value), sq = this.u.uSquint.value;
      up.rotation.x = -1.02 + shut * 1.6; low.rotation.x = 1 - sq * 0.75 - shut * 0.36; up.rotation.z = (i ? 1 : -1) * o.brow * 0.42;
    });
    this.tears.forEach((m, i) => {
      const f = (t * 0.9 + i * 0.45) % 1, e = d.eye, h = d.joints.head.pos;
      m.visible = o.tear > 0.3; m.scale.setScalar(Math.min(1, f * 5) * o.tear);
      m.position.set((i ? -1 : 1) * (e.pos[0] + 0.03) - h[0], e.pos[1] - e.r[1] * 0.8 - f * f * 0.4 - h[1], e.pos[2] + e.r[2] * 0.95 - h[2]);
    });
  }
  dispose() { this.muzzle?.dispose(); this.root.traverse(o => { if (o instanceof THREE.Mesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); }); }
}
export { FEET, REST };
