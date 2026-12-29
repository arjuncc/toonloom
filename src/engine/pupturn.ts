// Mittu seen from all round, for chasing the tail. Everything stands on the grass in real depth and is then drawn flat: the spine bends
// into a C, the head reaches for the tail and the back shows on the far half of the circle, after the turnaround sheet (side,
// three-quarter back, back). Measured from film of dogs chasing their tails: about 1.6 seconds a round, the hind paws stepping
// nearly on the spot while the front paws walk round them. Units are the sheet dots of flatpup.ts.
import type { Pose } from './pose';
import { clamp, lerp, smooth } from './types';
import { INK, FUR, SHADE, trace, area, ink, inside, dim, type P, type Pen } from './flatpen';
import { fluffTail } from './furtails';
import { joint } from './flatside';
import { collarTag, ear, eye, limb, plume, pupHead, SKULL, TAN, BROWN, CREAM, FAINT, LW, type Limb } from './flatpup';

type V = [number, number]; type W = [number, number, number]; // W: right, up, towards us
const DEG = Math.PI / 180, BASE = 735, TILT = 0.13, { sin, cos, max, min, abs, hypot, PI } = Math;
const flat = (p: W): V => [p[0], BASE - p[1] + p[2] * TILT];
/** Thickness and height of the trunk along the spine: 0 at the hips, 300 at the shoulders. */
const TRUNK = [[-10, 118, 252], [70, 119, 254], [150, 112, 256], [230, 117, 254], [305, 124, 252]];
const thick = (s: number, k: 1 | 2) => { let i = 0; while (i < TRUNK.length - 2 && s > TRUNK[i + 1][0]) i++; const a = TRUNK[i], b = TRUNK[i + 1]; return lerp(a[k], b[k], smooth((s - a[0]) / (b[0] - a[0]))); };

/** Where the body is when it has turned so far (radians) and bends so much. way(s): the direction it points at that place. */
function body(turned: number, curl: number) {
  const rear = 150 * DEG - turned, way = (s: number) => rear + curl * 0.5 - curl * 2.75 * smooth((s - 10) / 420), line: V[] = [[0, 0]]; let sx = 0, sz = 0, n = 0;
  for (let s = 0; s < 440; s += 10) { const p = line[line.length - 1], w = way(s + 5); if (s <= 300) { sx += p[0]; sz += p[1]; n++; } line.push([p[0] + cos(w) * 10, p[1] + sin(w) * 10]); }
  const mx = lerp(488, 425, curl) - sx / n, mz = -sz / n;
  return { way, at: (s: number, up: number, side = 0): W => { const g = clamp(s, 0, 439) / 10, i = Math.floor(g), k = g - i, w = way(clamp(s, 0, 440)), more = min(s, 0); return [mx + lerp(line[i][0], line[i + 1][0], k) + sin(w) * side + cos(w) * more, up, mz + lerp(line[i][1], line[i + 1][1], k) - cos(w) * side + sin(w) * more]; } };
}
// patches on the skin: how far along the spine, and how far round it from the top of the back in degrees; the other side is the mirror image
const SADDLE: P[] = [[236, 0], [233, 24], [243, 42, 1], [229, 48], [224, 68], [206, 90, 1], [199, 82], [172, 97], [151, 82, 1], [130, 68], [106, 50, 1], [112, 36], [95, 20, 1], [101, 0]];
const RUMP: P[] = [[66, 0], [58, 22, 1], [63, 42], [44, 58, 1], [42, 76], [14, 94, 1], [-6, 82], [-46, 84, 1], [-80, 62], [-128, 52, 1], [-112, 30], [-70, 16], [-40, 0]];
const both = (p: P[]) => [...p, ...p.slice(1, -1).reverse().map(q => [q[0], -q[1], q[2]] as P)];

/** The head from the side and from behind. d: how far it looks away from us, in radians; positive to the left. */
export function headRound(c: Pen, o: Pose, t: number, d: number, long = 1) {
  const R = 163, H = 181, X0 = 245, Y0 = 225, left = d >= 0, mirror = (p: P[]) => (left ? p : p.map(q => [490 - q[0], q[1], q[2]] as P)), face = cos(d), look = -sin(d);
  const on = (az: number, el: number): P & { z?: number } => { const a = d + az * DEG, e = (cos(a) < 0 ? max(el, 52) : el) * DEG, x = -sin(a) * cos(e), z = cos(a) * cos(e), y = sin(e); if (z >= 0) return [X0 + x * R, Y0 - y * H]; const l = hypot(x, y) || 1; return [X0 + (x / l) * R * 1.15, Y0 - (y / l) * H * 1.15]; };
  const skull = () => trace(c, mirror(SKULL), true), mx = X0 + look * 128, my = 304, mw = lerp(70, 92, abs(face)), snout: P[] = mirror([[-0.9, -0.62], [-0.4, -0.95], [0.3, -0.9], [0.95, -0.35], [0.98, 0.3], [0.8, 0.62], [0.92, 0.9, 1], [0.5, 0.86], [0.1, 1.02], [-0.35, 0.98], [-0.5, 1.1, 1], [-0.72, 0.72], [-1.04, 0.3], [-1.08, -0.2]].map(q => [245 + q[0] * mw, my + q[1] * 74, q[2]] as P)).map(q => [q[0] - 245 + mx, q[1], q[2]] as P), muzzle = () => trace(c, snout, true);
  const ears = [-1, 1].map(s => { const a = d + s * 86 * DEG; return { x: -sin(a), z: cos(a), s }; }), lobe = (e: { x: number; z: number; s: number }) => { // it hangs from its root, flat against the cheek when that side is turned to us
    const k = clamp(e.x * 1.05 - look * 0.22, -1, 1), sign = k >= 0 ? 1 : -1, wide = lerp(0.86, 1, abs(k)), x = X0 + e.x * 138 - look * 26 + 62 * k - 62 * sign * wide; c.save(); c.translate(x, 0); if (long > 1) { c.translate(0, 108); c.scale(1.06, long); c.translate(0, -108); } c.scale(sign * wide, 1); c.translate(-384, 0); ear(c, true, 1.5 * o.flop * lerp(0.25, 1, abs(k)) + o.flopS * k + 0.03 * sin(t * 9 + e.s), 0); c.restore(); };
  c.save(); c.translate(-X0, -Y0); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW * 2;
  for (const e of ears) if (e.z < -0.3) lobe(e);
  c.strokeStyle = INK; c.lineWidth = LW * 2; c.beginPath(); muzzle(); c.stroke(); c.fillStyle = CREAM; if (face < -0.15) c.fill(); c.beginPath(); skull(); c.lineWidth = LW; c.stroke(); c.fillStyle = TAN; c.fill();
  inside(c, skull, () => {
    const cap: P[] = []; for (let i = 0; i < 48; i++) { const az = -180 + i * 7.5, b = abs(az), el = b < 22 ? -18 : b < 34 ? lerp(-18, 44, (b - 22) / 12) : b < 60 ? 48 : b < 135 ? 60 : lerp(56, 20, smooth((b - 135) / 45)); cap.push([...on(az, el + (i % 2 ? 6 : -5))].slice(0, 2).concat(i % 2 ? 0 : 1) as unknown as P); }
    area(c, cap, CREAM); dim(c, () => { c.save(); c.globalAlpha *= 0.7; area(c, mirror([[395, 210], [382, 330], [330, 372], [240, 392], [150, 380], [140, 420], [360, 420], [430, 330], [430, 200]]), SHADE); c.restore(); });
    if (face > -0.15) for (const s of [-1, 1]) { const w = cos(d + s * 38 * DEG); if (w > 0.1) { const [x, y] = on(s * 38, 4); c.save(); c.globalAlpha *= 0.75; c.beginPath(); c.ellipse(x, y, 52 * (0.3 + 0.7 * w), 48, 0, 0, 7); c.fillStyle = 'rgb(203,150,99)'; c.fill(); c.restore(); } }
  });
  if (face >= -0.15) { // the muzzle stands out in front
    c.beginPath(); muzzle(); c.fillStyle = CREAM; c.fill(); inside(c, muzzle, () => dim(c, () => area(c, [[mx - 90, 352], [mx - 30, 364], [mx + 40, 356], [mx + 100, 330], [mx + 110, 400], [mx - 110, 400]], 'rgb(229,205,180)')));
    const n = snout, back = left ? n.slice(2, 8) : n.slice(2, 8); ink(c, back, 4.6, 0.5, 0.4);
    const open = clamp(o.mouth, 0, 1), jx = mx + look * 22, jy = 326; // a happy open mouth
    if (open > 0.1) { const m: P[] = [[jx + look * 34, jy - 4], [jx, jy + 5], [jx - look * 44, jy - 9], [jx - look * 34, jy + 12 + 22 * open], [jx, jy + 16 + 26 * open], [jx + look * 28, jy + 14 + 12 * open]]; area(c, m, 'rgb(84,34,32)'); inside(c, () => trace(c, m, true), () => { c.beginPath(); c.ellipse(jx, jy + 16 + 22 * open, 26, 16, 0, 0, 7); c.fillStyle = 'rgb(233,140,136)'; c.fill(); }); ink(c, [...m, m[0]], 4.4); }
    ink(c, [[jx + look * 42, 300], [jx + look * 36, jy - 6], [jx, jy + 4], [jx - look * 46, jy - 10], [jx - look * 56, jy - 2]], 4.8, 0, 0.3);
    if (o.mTongue > 0.05) { const tx = jx + look * 12, ty = jy + 26 + 12 * o.mTongue; c.beginPath(); c.ellipse(tx, ty, 16, 24, -look * 0.35, 0, 7); c.fillStyle = 'rgb(233,140,136)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); ink(c, [[tx, ty - 12], [tx + look * 3, ty + 8]], 2.4, 0.4, 0.4, 'rgb(190,92,94)'); }
    for (const s of [-1, 1]) { const w = cos(d + s * 37 * DEG); if (w > 0.16) { const [x] = on(s * 37, 0), k = 0.35 + 0.65 * w; eye(c, { x: x, y: 229, a: 34 * k, b: 33.8, ix: x + look * 4, iy: 230, ia: 28.4 * k, ib: 30, h: 8.4 * k, out: s }, o, 1); ink(c, [[x - 22 * k, 158], [x - 8 * k, 147], [x + 8 * k, 147], [x + 22 * k, 158]], 5, 0.5, 0.5, 'rgb(66,38,26)'); } }
    const nx = X0 + look * 205, nw = lerp(24, 31, abs(face)); c.beginPath(); c.ellipse(nx, 281, nw, 22, look * 0.12, 0, 7); c.fillStyle = 'rgb(66,50,44)'; c.fill(); c.strokeStyle = 'rgb(58,34,26)'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.ellipse(nx - 3, 270, nw * 0.55, 6, 0, 0, 7); c.fillStyle = 'rgb(130,111,97)'; c.fill();
  } else for (const p of [[[230, 250], [234, 272], [231, 290]], [[262, 240], [268, 262], [266, 284]], [[205, 300], [212, 322], [210, 338]], [[285, 306], [290, 326], [286, 342]]] as P[][]) ink(c, mirror(p), 2.8, 0.4, 0.4, 'rgb(196,146,96)'); // soft fur on the back of the head
  for (const e of ears) if (e.z >= -0.3) lobe(e);
  c.restore();
}

/** The sole of Malu's hind paw, from the heel at a to the toes at b, after "Chasing tail": white, with pink pads. */
function under(c: Pen, a: V, b: V) {
  const g = Math.atan2(b[1] - a[1], b[0] - a[0]), at = (u: number, v: number): V => [a[0] + cos(g) * u - sin(g) * v, a[1] + sin(g) * u + cos(g) * v], ring = (u: number, v: number, r: number) => { const p = at(u, v); c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 7); };
  const shape = (from: number) => { c.beginPath(); for (let i = from; i <= 8; i++) ring(i * 8, 0, lerp(31, 39, i / 8)); for (const v of [-23, 0, 23]) ring(v ? 74 : 80, v, 17); };
  c.save(); c.save(); c.beginPath(); const e = [at(8, -400), at(8, 400), at(400, 400), at(400, -400)]; e.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip(); shape(0); c.strokeStyle = INK; c.lineWidth = LW * 2; c.stroke(); c.restore();
  shape(0); c.fillStyle = 'rgb(253,244,228)'; c.fill(); c.save(); shape(0); c.clip(); const d = [at(-20, 16), at(70, 24), at(110, 30), at(110, 70), at(-20, 70)]; c.beginPath(); d.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = 'rgba(214,170,146,.45)'; c.fill(); c.restore();
  const pad = (u: number, v: number, x: number, y: number) => { const p = at(u, v); c.beginPath(); c.ellipse(p[0], p[1], x, y, g, 0, 7); c.fillStyle = 'rgb(232,146,132)'; c.fill(); c.strokeStyle = 'rgb(150,70,56)'; c.lineWidth = 2.4; c.stroke(); };
  pad(46, 0, 15, 19); for (const v of [-22, 0, 22]) pad(v ? 73 : 80, v, 9, 8.2); for (const v of [-11.5, 11.5]) ink(c, [at(97, v), at(82, v * 0.95)], 4, 0, 0.7); c.restore();
}

/** What is different when one of the mothers goes round (mumheads.ts). thin: the trunk; marks: painted on the back, as the patches above; d: how far the head looks away from us; seen: the front half of the neck; front: the throat, and how much of it shows. drop: how much lower the head is than Mittu's; neck: its thickness; chest: its colour in front; low, ring: how far under the head the neck wear lies, and how wide it is. */
export interface Around { drop: number; neck: number; low: number; ring: number; chest?: string; thin: number; marks?: P[][]; mark?: string; tan?: string; tag?: boolean; brush?: (c: Pen, p: V, o: Pose, k: number, curl: number, risen: number) => void; head: (c: Pen, o: Pose, d: number, t: number) => void; band: (c: Pen, seen: P[], front: W, sway: number) => void }
/** The whole puppy going round. o.spin: how far round, o.curl: how far bent. */
export function drawTurning(c: Pen, o: Pose, t: number, mum?: Around) {
  const curl = clamp(o.curl, 0, 1), low = body(o.spin, curl), risen = mum?.brush ? clamp(o.rise, 0, 1) : 0, P = risen * 44 * DEG, cp = cos(P), sp = sin(P), now = P ? { way: low.way, at: (s: number, up: number, side = 0): W => low.at(s * cp - (up - 230) * sp, 230 + s * sp + (up - 230) * cp, side) } : low, wayX = (s: number) => cos(now.way(s)), wayZ = (s: number) => sin(now.way(s)), rise = o.hy * 494;
  const mid = (s: number): [V, number] => { const p = flat(now.at(s, thick(s, 2) + rise)); return [p, thick(s, 1) * (mum?.thin ?? 1)]; };
  // the trunk: many rounds along the spine, and the neck up to the head
  const headAt = low.at(lerp(lerp(432, 380, curl), 296, risen), lerp(lerp(515, 436, curl) + rise * 0.6 - (mum?.drop ?? 0), 560, risen)), hp = flat(headAt), d = ((now.way(430) - 90 * DEG - curl * 0.5) % (2 * PI) + 3 * PI) % (2 * PI) - PI;
  const discs: [number, number, number][] = []; for (let s = -10; s <= 310; s += 16) { const [p, r] = mid(s); discs.push([p[0], p[1], r]); }
  const [chest] = mid(300); for (let i = 0; i <= 5; i++) { const k = i / 5; discs.push([lerp(chest[0], hp[0], k * 0.8), lerp(chest[1] - 20, hp[1] + 60, k), lerp(118 * (mum?.thin ?? 1), mum?.neck ?? 108, k)]); }
  const tuft: P[][] = []; if (!mum?.marks) for (const [s, side] of [[-10, -1], [306, 1]] as const) { const [p, r] = mid(s), hx = wayX(s) * side; if (abs(hx) > 0.25) for (const q of s < 0 ? [-0.35, 0.25] : [0.05, 0.42, 0.75]) { const a = hx > 0 ? q : PI - q, dn = hx > 0 ? 0.13 : -0.13, r1 = r - 3; tuft.push([[p[0] + cos(a - dn) * r1, p[1] + sin(a - dn) * r1], [p[0] + cos(a + dn * 0.7) * (r + 15), p[1] + sin(a + dn * 0.7) * (r + 15)], [p[0] + cos(a + dn) * r1, p[1] + sin(a + dn) * r1]]); } }
  const trunk = (m?: number, up = 0) => { const X = (x: number) => (m === undefined ? x : 2 * m - x); for (const [x, y, r] of discs) { c.moveTo(X(x) + r, y - up); c.arc(X(x), y - up, r, 0, 2 * PI, false); } for (const q of tuft) { const w = m === undefined ? q : q, cr = (X(w[1][0]) - X(w[0][0])) * (w[2][1] - w[0][1]) - (w[1][1] - w[0][1]) * (X(w[2][0]) - X(w[0][0])), v = cr > 0 ? w : [w[0], w[2], w[1]]; v.forEach((p, i) => (i ? c.lineTo(X(p[0]), p[1] - up) : c.moveTo(X(p[0]), p[1] - up))); c.closePath(); } };

  // each paw stays where it was put until the body has turned past it, then steps to its next place
  const STEP = 58 * DEG, stood = 0.62, leg = (front: boolean, side: number, off: number) => {
    const s = front ? 292 : 8, spot = (turn: number) => body(clamp(turn, 0, max(o.turns, 0.001)), curl).at(s, 0, side * (front ? 58 : 64)), q = o.spin / STEP + off, n = Math.floor(q), f = q - n, put = (i: number) => spot((i + stood / 2 - off) * STEP), a = put(n), b = put(n + 1), going = smooth((f - stood) / (1 - stood)), up = f > stood ? sin(PI * (f - stood) / (1 - stood)) : 0;
    const g: W = [lerp(a[0], b[0], going) + (front ? 0 : 34 * side * risen * sin(now.way(s))), 0, lerp(a[2], b[2], going)], foot = flat(g); foot[1] -= up * (front ? 40 : 30); if (front && risen) { const h = flat(now.at(side > 0 ? 236 : 262, side > 0 ? 6 : 70, side > 0 ? 150 : 40)); foot[0] = lerp(foot[0], h[0], risen); foot[1] = lerp(foot[1], h[1], risen); }
    const out = !front && side === 1 ? risen : 0, sole = out > 0.5; if (out) { foot[0] -= 62 * out; foot[1] -= 34 * sin(PI * out); } // Malu's hind paw on the side of the tail steps out and stands on its toes, so that its sole shows
    const top = flat(now.at(s, (front ? 208 : 224) + rise, side * 42)), l1 = front ? 98 : 104, l2 = front ? 88 : 92, reach = front ? 246 : 232, far = hypot(foot[0] - top[0], foot[1] - 32 - top[1]); if (far > reach) { foot[0] = top[0] + ((foot[0] - top[0]) * reach) / far; foot[1] = top[1] + ((foot[1] - 32 - top[1]) * reach) / far + 32; }
    const w = now.way(s), hs = -cos(w), ankle: V = sole ? [foot[0] + 34, foot[1] - 84] : [foot[0], foot[1] - 48], long = max(1, hypot(ankle[0] - top[0], ankle[1] - top[1]) / (l1 + l2 - 2)), knee = joint(top, ankle, l1 * long, l2 * long, (front ? -0.5 : 0.9) * hs), near = sin(w) * (front ? 0.62 : -0.62) - cos(w) * side * 0.8 > 0, k = hs >= 0 ? 1 : -1, M = (p: V): V => (k > 0 ? p : [2 * foot[0] - p[0], p[1]]);
    const m: Limb = { mid: (front ? [[top[0], top[1] - 14], [lerp(top[0], knee[0], 0.55), lerp(top[1], knee[1], 0.55)], knee, ankle] : [[top[0], top[1] - 10], [lerp(top[0], knee[0], 0.5), lerp(top[1], knee[1], 0.5)], knee, ankle] as V[]).map(p => M(p as V)), w: (front ? (near ? [122, 116, 102, 88] : [112, 108, 92, 80]) : near ? [160, 144, 92, 78] : [142, 126, 80, 70]).map(w => w * (mum?.thin ?? 1)), foot, a: 0.5 * up * (front ? 1 - risen : 1) + (front ? 0.35 * risen : 0), front, far: !near, palm: 0, up: 0, ...(sole ? { small: 0.4, foot: [foot[0] + 8, foot[1] - 18] as V, a: 0 } : {}) };
    return { near, z: g[2], draw: (only: 'line' | 'fill' | 'all') => { c.save(); if (k < 0) { c.translate(foot[0], 0); c.scale(-1, 1); c.translate(-foot[0], 0); } limb(c, m, only, only === 'fill' ? () => trunk(k < 0 ? foot[0] : undefined) : undefined); c.restore(); if (sole && only !== 'line') under(c, ankle, foot); } };
  };
  const legs = [leg(false, 1, 0), leg(true, -1, 0.08), leg(false, -1, 0.5), leg(true, 1, 0.58)].sort((a, b) => a.z - b.z);

  const behind = wayZ(0) < 0.1, brush = () => { const p = flat(now.at(-34, 356 + rise)), k = -wayX(0), q = (k >= 0 ? 1 : -1) * max(abs(k), 0.5); if (mum?.brush) return mum.brush(c, p, o, k, curl, risen); c.save(); c.translate(p[0], 0); c.scale(q, 1); c.translate(-p[0], 0); (mum ? fluffTail : plume)(c, p, o, t, -0.1 * curl, 0); c.restore(); };
  if (!behind) brush();
  for (const l of legs) l.draw(l.near ? 'line' : 'all');
  c.beginPath(); trunk(); c.strokeStyle = INK; c.lineWidth = LW * 2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = FUR; c.fill();
  inside(c, () => trunk(), () => {
    dim(c, () => { c.fillStyle = mum?.marks ? SHADE : 'rgb(233,212,192)'; c.fillRect(-2000, -2000, 5000, 5000); }); c.beginPath(); trunk(undefined, 34); c.fillStyle = FUR; c.fill();
    for (const [shape, colour] of (mum?.marks ? mum.marks.map(m => [m, mum.mark!]) : [[SADDLE, BROWN], [RUMP, mum?.tan ?? TAN]]) as [P[], string][]) {
      let seen = false; const p = (mum?.marks ? shape : both(shape)).map(q => { const s = q[0], a = q[1] * DEG, w = now.way(max(s, 0)), r = thick(s, 1) * (mum?.thin ?? 1), back = s < 0 ? -s / r : 0, n: W = [sin(a) * sin(w) * cos(back) - cos(w) * (sin(back) * cp + cos(a) * cos(back) * sp), cos(a) * cos(back) * cp - sin(back) * sp, -sin(a) * cos(w) * cos(back) - sin(w) * (sin(back) * cp + cos(a) * cos(back) * sp)], [m] = mid(max(s, 0)), v = n[2] + n[1] * TILT, x = n[0], y = -n[1] + n[2] * TILT; if (v > 0) { seen = true; return [m[0] + x * r, m[1] + y * r, q[2]] as P; } const l = hypot(x, y) || 1; return [m[0] + (x / l) * r * 1.1, m[1] + (y / l) * r * 1.1, 0] as P; });
      if (!seen) continue; if (colour === BROWN) { const y0 = min(...p.map(q => q[1])), g = c.createLinearGradient(0, y0, 0, y0 + 170); g.addColorStop(0, BROWN); g.addColorStop(0.4, BROWN); g.addColorStop(1, 'rgb(227,179,120)'); c.beginPath(); trace(c, p, true); c.fillStyle = g; c.fill(); } else area(c, p, colour);
    }
    if (mum?.chest && wayZ(300) > 0.05) { const [p, r] = mid(306), z = wayZ(300), x = p[0] + wayX(300) * r * 0.62; c.beginPath(); c.ellipse(x, p[1] - 30, r * (0.2 + 0.42 * z), r * 1.15, 0, 0, 7); c.fillStyle = mum.chest; c.fill(); }
    dim(c, () => { c.beginPath(); c.ellipse(hp[0] + 6, hp[1] + 38, 172, 186, 0, 0, 7); c.fillStyle = SHADE; c.fill(); }); // the shadow of the head
  });
  for (const l of legs) if (l.near) l.draw('fill');
  // the collar goes round the neck
  const w = now.way(330), N: V = [lerp(chest[0], hp[0], 0.72), hp[1] + (mum?.low ?? 168)], wide = mum?.ring ?? 116, ring = (a: number): [V, number] => { const f = sin(a), l = cos(a), x = l * sin(w) + f * cos(w) * 0.9, z = -l * cos(w) + f * sin(w) * 0.9; return [[N[0] + x * wide, N[1] + z * 22 + f * 24], z]; };
  const seen: P[] = []; let from = 0; for (let i = 0; i < 48; i++) if (ring((i / 48) * 2 * PI)[1] < 0 && ring(((i + 1) / 48) * 2 * PI)[1] >= 0) from = i + 1; for (let i = 0; i < 48; i++) { const [p, z] = ring(((from + i) / 48) * 2 * PI); if (z < 0) break; seen.push(p as unknown as P); }
  if (mum) { const [f, z] = ring(PI / 2); mum.band(c, seen.filter((_, i) => i % 3 === 0 || i === seen.length - 1), [f[0], f[1], z], 0.4 * wayX(300) + 0.12 * sin(t * 9)); } else if (seen.length > 3) { const few = seen.filter((_, i) => i % 3 === 0 || i === seen.length - 1); ink(c, few, 38, 0, 0, 'rgb(40,58,76)'); ink(c, few, 28, 0, 0, 'rgb(106,164,200)'); }
  const [tag, tz] = ring(PI / 2); if (tz > 0.15 && (!mum || mum.tag)) { c.save(); c.translate(tag[0], tag[1] + 4); collarTag(c, 0.4 * wayX(300) + 0.12 * sin(t * 9)); c.restore(); }
  c.save(); c.translate(hp[0], hp[1]); c.rotate(0.12 * curl * cos(now.way(430)) + 0.03 * sin(t * 8)); if (mum) mum.head(c, o, d, t); else if (abs(d) < 60 * DEG) { if (d < 0) c.scale(-1, 1); pupHead(c, d < 0 ? { ...o, lookX: -o.lookX } : o, t, 1, min(1, abs(d) / (45 * DEG)), false); } else headRound(c, o, t, d); c.restore();
  if (behind) brush();
  if (risen > 0.3) for (const [x, y, r, m] of [[hp[0] - 60, 470, 250, PI], [hp[0] + 40, 470, 300, 0]]) for (const e of [0, 26]) ink(c, Array.from({ length: 5 }, (_, i) => { const a = m + (i - 2) * (0.13 - e * 0.0016); return [x + cos(a) * (r + e), y + sin(a) * (r + e)] as P; }), 4 * smooth((risen - 0.3) / 0.4), 0.35, 0.35, 'rgb(150,110,84)');
}
void FAINT;
