// The lower face of the cats: rolled lips around a hollow mouth, with fangs, a tongue and a nose.
// The face skin leaves a hole here. One fine grid fills it: every column runs down the upper lip,
// rolls over its edge, goes round the inside of the mouth and comes back out over the lower lip.
import * as THREE from 'three';
import { painted } from './material';
import { smax, type Field, type V3 } from './sdf';

/** Head units: 1 is half the width of the head, measured from the middle of the head. */
export const U = 0.37, CY = 1.11, CZ = 0.44;
export const H = (x: number, y: number, z: number): V3 => [x * U, CY + y * U, CZ + z * U];
export const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Muzzle { skin: Field; paint: string }

// The patch is an oval on the face; the hole in the skin is a little smaller, so the two overlap.
const WIDE = 0.46, MID = -0.69, TALL = 0.245, LINE = -0.757, REST = { mouth: 0, smile: 0.4 }, EDGE = 0.93;
export const HOLE_GL = `length(vec2(h.x/${(WIDE * EDGE).toFixed(4)},(h.y-(${MID.toFixed(3)}))/${(TALL * EDGE).toFixed(4)}))<1.`;
/** The jaw takes the chin down with it. The skin around the patch moves by the same rule. */
const DROP = 0.115, BACK = 0.03;
export const JAW_HEAD = `\nfloat jawAt(vec3 p){vec3 h=(p-vec3(0.,${CY},${CZ}))/${U};return smoothstep(-.76,-.93,h.y)*smoothstep(.78,.2,abs(h.x))*smoothstep(0.,.45,h.z);}\n`;
export const JAW_MOVE = `transformed-=uMouth*aux.x*jawAt(P)*vec3(0.,${(DROP * U).toFixed(5)},${(BACK * U).toFixed(5)});`;
export const JAW_TURN = `vec2 e=vec2(.004,0.);float w=jawAt(P);vec3 slope=(vec3(jawAt(P+e.xyy),jawAt(P+e.yxy),jawAt(P+e.yyx))-w)/e.x;\n vec3 way=uMouth*aux.x*vec3(0.,${(DROP * U).toFixed(5)},${(BACK * U).toFixed(5)});objectNormal=normalize(objectNormal+slope*dot(objectNormal,way)/(1.-dot(slope,way)));`;
const jaw = (x: number, y: number, z: number) => step(-0.76, -0.93, y) * step(0.78, 0.2, Math.abs(x)) * step(0, 0.45, z);

const NC = 50, NO = 13, NU = 64, NR = 9, NP = 8, NL = 24, COLS = 2 * NC + 2 * NO + 1, ROWS = NU + NR + NP + NR + NL;

/** How far forward the face is at a point of the picture, read from a small table. */
function depthTable(skin: Field) {
  const s = 0.0125, x0 = 0, y0 = -0.98, nx = 43, ny = 48, T = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [x, y] = H(x0 + i * s, y0 + j * s, 0); let a = CZ + 1.3 * U, b = CZ;
    for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (skin(x, y, m) > 0) a = m; else b = m; }
    T[j * nx + i] = (a - CZ) / U;
  }
  const g = (i: number, j: number) => T[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.abs(i))];
  const cubic = (a: number, b: number, c: number, d: number, f: number) => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  return (x: number, y: number) => {
    const u = Math.abs(x) / s, v = (y - y0) / s, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j;
    const row = (n: number) => cubic(g(i - 1, n), g(i, n), g(i + 1, n), g(i + 2, n), f);
    return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), h);
  };
}

/** The mouth line and its opening for one expression, by distance from the middle (n = 1 is the corner). */
function shape(mouth: number, smile: number) {
  const half = 0.222 + 0.036 * mouth + 0.012 * Math.max(0, smile - 0.4), sad = step(0, -0.8, smile), bend = (smile > 0 ? smile : smile * 0.38) * (0.150 - 0.030 * mouth), pow = 2.9 - 1.0 * Math.max(mouth, 0.9 * sad);
  const inner = (n: number) => LINE + bend * Math.pow(n, pow) + (0.004 - 0.009 * Math.sin(Math.min(n * 1.5, 1) * Math.PI)) * (1 - 0.7 * mouth) + 0.03 * mouth;
  const corner = inner(1), out = WIDE - half, slope = Math.max(-0.06, Math.min(0.9, (bend * pow) / half)) * out;
  return {
    half, corner,
    line: (x: number) => { const a = Math.abs(x); if (a <= half) return inner(a / half);
      const t = Math.min(1, (a - half) / out); return corner + (MID - corner) * step(0, 1, t) + slope * t * (1 - t) ** 2; },
    gap: (x: number) => { const n = Math.abs(x) / half; return n >= 1 ? 0 : 0.158 * mouth * Math.pow(1 - n * n, 0.58); },
  };
}
type Shape = ReturnType<typeof shape>;

/** The nose is a soft triangle: how far a point is outside it, and how far it stands out there. */
const NOSE = { top: -0.550, low: -0.609, side: 0.063, round: 0.024, dome: 3.5 }, SLANT = Math.hypot(NOSE.side, NOSE.top - NOSE.low);
export const NOSE_GL = `max((hx*${(NOSE.top - NOSE.low).toFixed(4)}-(h.y-(${NOSE.low}))*${NOSE.side})/${SLANT.toFixed(5)},h.y-(${NOSE.top})+${NOSE.dome.toFixed(2)}*hx*hx)-${NOSE.round}`;
/** The bridge that runs down to the nose. It is part of the skin. */
export const bridge = (x: number, y: number) => 0.046 * Math.exp(-((x / 0.085) ** 2)) * step(-0.32, -0.55, y) * step(-0.61, -0.55, y);
const nose = (x: number, y: number) => {
  if (Math.abs(x) > 0.21) return 0;
  const a = Math.sqrt(x * x + 0.0001), out = smax((a * (NOSE.top - NOSE.low) - (y - NOSE.low) * NOSE.side) / SLANT, y - NOSE.top + NOSE.dome * x * x, 0.03) - NOSE.round, t = Math.min(1, Math.max(0, (0.004 - out) / 0.048));
  const pillow = 0.044 * (1 - Math.pow(1 - t, 2.1)), under = bridge(x, y), base = 0.020 * Math.exp(-((x / 0.10) ** 2) - ((y + 0.59) / 0.06) ** 2);
  const hole = 0.011 * Math.exp(-(((out - 0.001) / 0.0105) ** 2)) * step(0.012, 0.030, a) * step(NOSE.top - 0.002, NOSE.top - 0.026, y);
  return (smax(pillow, under, 0.02) - smax(0, under, 0.02) + base - hole) * step(0.21, 0.14, a);
};

/** Folds that belong to the lips and move with them. `d` is the height above the mouth line. */
const folds = (s: Shape, x: number, d: number, upper: boolean) => {
  const a = Math.abs(x), n = a / s.half, on = step(1, 0.5, n);
  let z = -0.026 * Math.exp(-(((a - s.half * 1.03) / 0.042) ** 2) - (d / 0.05) ** 2) - 0.012 * Math.exp(-(((a - s.half * 1.2 - d * 0.5) / 0.035) ** 2) - ((d - 0.06) / 0.07) ** 2);
  if (upper) z += 0.012 * Math.exp(-(((d - 0.045) / 0.045) ** 2)) * on * (1 - Math.exp(-((a / 0.03) ** 2))) - 0.016 * Math.exp(-((a / 0.011) ** 2)) * step(-0.01, 0.02, d) * step(0.16, 0.10, d);
  else z += (-0.015 * step(-0.19, -0.02, d) + 0.008 * Math.exp(-(((d + 0.036) / 0.030) ** 2))) * on;
  return z;
};

interface Built { index: THREE.BufferAttribute; rest: Float32Array; ao: Float32Array; depth: (x: number, y: number) => number }
const built = new Map<Field, Built>();

function build(m: Muzzle, body: THREE.BufferGeometry): Built {
  const depth = depthTable(m.skin), I: number[] = [];
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c, b = a + 1, d = a + COLS, e = d + 1; I.push(a, d, b, b, d, e); }
  const b: Built = { index: new THREE.BufferAttribute(new Uint32Array(I), 1), rest: new Float32Array(ROWS * COLS * 3), ao: new Float32Array(ROWS * COLS).fill(1), depth };
  fill(b, REST.mouth, REST.smile, b.rest, null);
  // the soft shading of the skin around the patch carries on across it
  const P = body.getAttribute('position'), A = body.getAttribute('aAo'), near: number[] = [];
  for (let i = 0; i < P.count; i++) if (P.getZ(i) > CZ + 0.25 * U && Math.abs(P.getX(i)) < 0.6 * U && Math.abs(P.getY(i) - CY - MID * U) < 0.36 * U) near.push(i);
  for (let v = 0; v < ROWS * COLS; v++) {
    let s = 0, w = 1e-9; const x = b.rest[v * 3], y = b.rest[v * 3 + 1], z = b.rest[v * 3 + 2];
    for (const i of near) { const q = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (q < 0.0016) { const k = Math.exp(-q / 0.0002); s += k * A.getX(i); w += k; } }
    b.ao[v] = w > 1e-6 ? s / w : 1;
  }
  return b;
}

/** Column c as a place across the face: close together at the corners of the mouth. */
const across = (c: number, half: number) => {
  const k = c - NC - NO, a = Math.abs(k), x = a <= NC ? half * Math.sin((a / NC) * Math.PI / 2) : half + (WIDE - half) * Math.pow((a - NC) / NO, 1.7);
  return k < 0 ? -x : x;
};
/** 0 in the middle of the patch, 1 on its edge. */
const out01 = (x: number, y: number) => { const a = x / WIDE, b = (y - MID) / TALL; return Math.sqrt(a * a + b * b); };
const rim = (x: number) => TALL * Math.sqrt(Math.max(1 - (x / WIDE) ** 2, 0));

/** Works out every point of the patch. `tint`: x = pink of the lips, y = dark of the inside (up to 2). */
function fill(b: Built, mouth: number, smile: number, out: Float32Array, tint: Float32Array | null) {
  const s = shape(mouth, smile), r0 = shape(REST.mouth, REST.smile), moving = out !== b.rest, edge = { z: 0, y: 0 };
  for (let c = 0; c < COLS; c++) {
    const x0 = across(c, r0.half), x1 = across(c, s.half), n = Math.abs(x1) / s.half, open = Math.sqrt(Math.max(1 - n * n, 0));
    const line = s.line(x1), gap = s.gap(x1), full = Math.pow(open, 0.65), rollU = 0.013 * full, rollL = 0.024 * full, soft = n < 1 ? s.gap(0) * Math.pow(1 - n * n, 1.5) : 0, shutness = 1 - Math.min(1, gap / 0.05);
    const top = MID + rim(x0), low = MID - rim(x0), hide = (x: number, y: number) => -0.0008 * step(EDGE, 1, out01(x, y)), calm = (x: number, y: number) => step(0.90, 0.62, out01(x, y)), lips = step(1.03, 0.90, n);
    let v = c;
    const put = (x: number, y: number, z: number, pink: number, dark: number, jawed: number) => {
      const i = v * 3; let yy = y, zz = z;
      if (moving && jawed && mouth) { const k = mouth * jaw((b.rest[i]) / U, (b.rest[i + 1] - CY) / U, (b.rest[i + 2] - CZ) / U) * jawed; yy -= k * DROP; zz -= k * BACK; }
      out[i] = x * U; out[i + 1] = CY + yy * U; out[i + 2] = CZ + zz * U;
      if (tint) { tint[v * 4] = 1; tint[v * 4 + 1] = pink; tint[v * 4 + 2] = dark; tint[v * 4 + 3] = 0; }
      v += COLS;
    };
    // Near the edge every point stays where it is at rest, so the coat runs on into the skin without a step.
    const p = [0, 0], settle = (x: number, y: number) => {
      p[0] = x; p[1] = y; if (!moving) return;
      const rx = b.rest[v * 3] / U, ry = (b.rest[v * 3 + 1] - CY) / U, w = step(0.94, 0.72, out01(rx, ry)); p[0] = rx + (x - rx) * w; p[1] = ry + (y - ry) * w;
    };
    // upper lip, from the top of the patch down to its edge
    const bottom = line + rollU; let zu = 0;
    for (let k = 0; k < NU; k++) {
      const t = k / (NU - 1), g = 1 - Math.pow(1 - t, 1.25); settle(x0 + (x1 - x0) * g, top + (bottom - top) * g); const [x, y] = p, d = y - s.line(x), fade = calm(x, y);
      zu = b.depth(x, y) + folds(s, x, d, true) * fade + nose(x0, y) * step(0.93, 0.76, out01(x0, y)) + hide(x, y); put(x, y, zu, 0.15 * step(0.05, 0.018, d) * lips, 0.16 * step(0.034, 0.016, d) * open, 1);
    }
    if (n >= 1) { const [x, y] = p; for (let k = 0; k < 2 * NR + NP; k++) put(x, y, zu, 0, 0, 1); }
    else for (let k = 1; k <= NR; k++) {
      const a = (k / NR) * Math.PI * 0.95; put(x1, bottom - rollU * Math.sin(a), zu - rollU * (1 - Math.cos(a)), (0.15 + 0.65 * step(0.05, 0.6, a / Math.PI)) * lips, step(0.25, 0.85, a / Math.PI) + shutness * 1.5 * step(0.04, 0.32, a / Math.PI), 0);
    }
    const inU = { y: bottom - rollU * Math.sin(Math.PI * 0.95), z: zu - rollU * 1.99 };
    // where the lower lip starts: just behind the upper one, then down with the jaw
    const y0 = line - rollL + 0.021 * open * shutness, zl0 = b.depth(x1, y0) + folds(s, x1, y0 - line, false) * calm(x1, y0), yl = y0 - gap, zl = zl0 - 0.2 * gap;
    const inL = { y: yl + rollL * Math.sin(Math.PI * 0.95), z: zl - rollL * 1.99 };
    const deep = 0.36 * open * Math.min(1, 0.2 + gap * 9), room = 0.05 * open * Math.min(1, gap * 12);
    if (n < 1) for (let k = 1; k <= NP; k++) {
      const a = (k / (NP + 1)) * Math.PI, f = (1 - Math.cos(a)) / 2; put(x1 * (1 - 0.12 * Math.sin(a)), inU.y + (inL.y - inU.y) * f + room * Math.sin(2 * a), inU.z + (inL.z - inU.z) * f - deep * Math.sin(a), 1, 1 + Math.sin(a), 0);
    }
    if (n < 1) for (let k = NR; k >= 1; k--) {
      const a = (k / NR) * Math.PI * 0.95; put(x1, yl + rollL * Math.sin(a), zl - rollL * (1 - Math.cos(a)), (0.62 + 0.30 * step(0.05, 0.6, a / Math.PI)) * lips, step(0.42, 0.95, a / Math.PI) + shutness * 1.5 * step(0.02, 0.36, a / Math.PI), 0);
    }
    for (let k = NL - 1; k >= 0; k--) {
      const t = k / (NL - 1), g = 1 - Math.pow(1 - t, 1.6); settle(x0 + (x1 - x0) * g, low + (y0 - low) * g); const [x, y] = p, d = y - s.line(x), w = step(0, 1, t) * step(0.92, 0.70, out01(x, y)), fade = calm(x, y);
      const g1 = (soft + (gap - soft) * step(-0.13, 0, y - y0)) * w;
      put(x, y - g1, b.depth(x, y) + folds(s, x, d, false) * fade + hide(x, y) - 0.2 * g1, 0.62 * step(-0.095, -0.010, d) * step(1.08, 0.45, n), 0.10 * step(-0.05, -0.028, d) * open * shutness, 1);
    }
    if (c === NC + NO) { edge.y = yl + rollL; edge.z = zl; }
  }
  return { s, tongue: edge };
}

const fangGeometry = (() => {
  const g = new THREE.LatheGeometry([[0.0001, -1], [0.10, -0.965], [0.24, -0.86], [0.46, -0.6], [0.68, -0.3], [0.86, 0], [0.95, 0.3], [0.9, 0.5], [0.0001, 0.6]].map(p => new THREE.Vector2(p[0], p[1])), 18), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.35 * Math.min(0, p.getY(i)) ** 2); // the tips lean back
  g.computeVertexNormals(); return g;
})();
const tongueGeometry = (() => {
  const g = new THREE.SphereGeometry(1, 32, 20), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (y > 0) p.setY(i, y * (1 - 0.22 * Math.exp(-((x / 0.2) ** 2)))); }
  g.computeVertexNormals(); return g;
})();

export class MuzzleMesh {
  group = new THREE.Group();
  private b: Built; private geo = new THREE.BufferGeometry(); private fangs: THREE.Mesh[] = []; private tongue: THREE.Mesh; private last = '';
  constructor(m: Muzzle, body: THREE.BufferGeometry, head: string, uniforms: Record<string, THREE.IUniform>, fuzz: number) {
    if (!built.has(m.skin)) built.set(m.skin, build(m, body));
    const b = this.b = built.get(m.skin)!, n = ROWS * COLS, g = this.geo;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aRest', new THREE.BufferAttribute(b.rest, 3)); g.setAttribute('aAo', new THREE.BufferAttribute(b.ao, 1)); g.setAttribute('aAux', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(b.index);
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => { const o = new THREE.Mesh(geometry, material); o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; };
    add(g, painted({ paint: m.paint, head, uniforms, fuzz, aux: true, ao: true, rest: true, roughness: 0.78 }));
    const ivory = painted({ paint: 'col=mix(rgb(250.,247.,240.),rgb(196.,176.,160.),smoothstep(-.3,.5,P.y));', roughness: 0.3 });
    for (const side of [1, -1]) { const f = add(fangGeometry, ivory); f.userData.side = side; this.fangs.push(f); }
    this.tongue = add(tongueGeometry, painted({ paint: 'col=mix(rgb(70.,18.,24.),rgb(196.,88.,96.),smoothstep(-.5,.95,P.z))*mix(.5,1.,smoothstep(-.4,.6,N.y))*mix(.86,1.,smoothstep(0.,.25,abs(P.x)));', roughness: 0.42 }));
    this.set(REST.mouth, REST.smile);
  }
  /** Depends only on its arguments. */
  set(mouth: number, smile: number) {
    const key = mouth.toFixed(4) + '/' + smile.toFixed(4); if (key === this.last) return; this.last = key;
    const P = this.geo.getAttribute('position') as THREE.BufferAttribute, A = this.geo.getAttribute('aAux') as THREE.BufferAttribute;
    const { s, tongue } = fill(this.b, mouth, smile, P.array as Float32Array, A.array as Float32Array);
    P.needsUpdate = A.needsUpdate = true; this.geo.computeVertexNormals(); this.close(s.half);
    for (const f of this.fangs) {
      const x = s.half * 0.5, y = s.line(x), z = this.b.depth(x, y + 0.02) - 0.050; f.visible = s.gap(x) > 0.004;
      f.position.set(...H(x * f.userData.side, y + 0.016, z)); f.scale.set(0.0180 * U, 0.052 * U, 0.0180 * U); f.rotation.set(0.05, 0, -0.06 * f.userData.side);
    }
    this.tongue.visible = mouth > 0.12; this.tongue.position.set(...H(0, tongue.y - 0.002 - 0.045 * step(0.6, 0.2, mouth), tongue.z - 0.27)); this.tongue.scale.set((0.115 + 0.05 * mouth) * U, 0.040 * U, 0.20 * U); this.tongue.rotation.x = 0.16;
  }
  /** Beyond the corners the lips are one skin, so both sides share their normals. */
  private close(half: number) {
    const N = this.geo.getAttribute('normal') as THREE.BufferAttribute, a = N.array as Float32Array, up = NU - 1, low = ROWS - NL;
    for (let c = 0; c < COLS; c++) {
      if (Math.abs(across(c, half)) < half * 0.9999) continue;
      const i = (up * COLS + c) * 3, j = (low * COLS + c) * 3, x = a[i] + a[j], y = a[i + 1] + a[j + 1], z = a[i + 2] + a[j + 2], l = Math.sqrt(x * x + y * y + z * z) || 1;
      for (let r = up; r <= low; r++) { const v = (r * COLS + c) * 3; a[v] = x / l; a[v + 1] = y / l; a[v + 2] = z / l; }
    }
    N.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); }
}
