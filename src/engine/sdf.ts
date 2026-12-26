// Sculpting with distance fields: shapes are blended like clay, then turned into
// one smooth mesh. Used for the characters and for organic scenery such as trees.
export type V3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;

export const cone = (a: V3, b: V3, r1: number, r2: number): Field => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2];
    let t = (x * bx + y * by + z * bz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = x - bx * t, dy = y - by * t, dz = z - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * t);
  };
};
/** pitch turns about x, roll about z. */
export const ellipsoid = (c: V3, r: V3, pitch = 0, roll = 0): Field => {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return (x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (roll) { const q = x * cr + y * sr; y = -x * sr + y * cr; x = q; }
    if (pitch) { const q = y * cp + z * sp; z = -y * sp + z * cp; y = q; }
    const ax = x / r[0], ay = y / r[1], az = z / r[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    const bx = ax / r[0], by = ay / r[1], bz = az / r[2], k1 = Math.sqrt(bx * bx + by * by + bz * bz);
    return k1 < 1e-6 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
  };
};
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

export interface MeshData { position: Float32Array; normal: Float32Array; ao: Float32Array; index: Uint32Array }

/** Surface nets. Blocks far from the surface are skipped, so fine grids stay fast. */
export function polygonize(f: Field, min: V3, max: V3, h: number, aoRange = h * 6): MeshData {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz), B = 6, reach = B * h * 0.87 * 1.6 + 0.02;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const m = (B - 1) / 2, d = f(min[0] + (i0 + m) * h, min[1] + (j0 + m) * h, min[2] + (k0 + m) * h);
    const k1 = Math.min(k0 + B, nz), j1 = Math.min(j0 + B, ny), i1 = Math.min(i0 + B, nx), far = Math.abs(d) > reach;
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
      F[at(i, j, k)] = far ? d : f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[at(i + C[c][0], j + C[c][1], k + C[c][2])]; if (v[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
    }
    vid[at(i, j, k)] = P.length / 3;
    P.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h);
  }
  const I: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], !s);
  }
  const position = new Float32Array(P), normal = new Float32Array(P.length), ao = new Float32Array(P.length / 3), e = h * 0.7;
  for (let q = 0; q < P.length; q += 3) {
    let x = position[q], y = position[q + 1], z = position[q + 2], gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 2; it++) {
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      const g2 = Math.max(gx * gx + gy * gy + gz * gz, 1e-9);
      if (it === 0) { // slide the vertex onto the true surface
        const s = Math.max(-h, Math.min(h, (f(x, y, z) * 2 * e) / Math.sqrt(g2))) / Math.sqrt(g2);
        x -= gx * s; y -= gy * s; z -= gz * s;
      }
    }
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    position[q] = x; position[q + 1] = y; position[q + 2] = z;
    normal[q] = gx; normal[q + 1] = gy; normal[q + 2] = gz;
    let occ = 0, w = 1, ws = 0;
    for (let s = 1; s <= 4; s++) { const r = (aoRange * s) / 4; occ += w * Math.max(0, r - f(x + gx * r, y + gy * r, z + gz * r)) / r; ws += w; w *= 0.8; }
    ao[q / 3] = 1 - Math.min(1, occ / ws);
  }
  return { position, normal, ao, index: new Uint32Array(I) };
}
