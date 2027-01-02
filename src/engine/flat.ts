// Minnu, a flat 2D cartoon cat drawn like the picture she came from. The head is the
// picture itself (public/art/minnu-head.png, without eyes, brows and mouth); everything
// that moves is drawn again for every frame, with the same lines and colours.
// Numbers are thirds of a picture dot: (0, 0) is dot (360, 440) of the picture.
import * as THREE from 'three';
import type { Look } from './character';
import { pose, type Pose } from './pose';
import { clamp, lerp, smooth } from './types';

import { drawChick } from './flatchick';
import { drawCrow } from './flatcrow';
import { drawChikku } from './flatchikku';
import { INK, FUR, STRIPE, WHITE, BEIGE, LIGHT, SHADE, SKIN, SKINS, MINNU, CUBS, MUMS, LINE, K, GROUND, MIDDLE, BOX, ROOMY, dress, mixP, shift, trace, area, points, ink, inside, along, dim, carry, REACH, type P, type Pen } from './flatpen';
import { HEADS } from './flatheads';
import { drawSquirrel, tail as brush } from './squirrel';
import { drawSide, ratio } from './flatside';
import { drawKitten } from './flatkitten';
import { drawPup, patches, plume, pupHead, PUP } from './flatpup';
import { drawTurning } from './pupturn';
import { drawMum } from './flatmum';
import { dab, hueOf } from './paint';

const load = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** A head picture in full, half and quarter size, so that small pictures of the character stay smooth. */
const sizes = (plate: HTMLImageElement | HTMLCanvasElement | null) => plate ? [1, 2, 4].map(k => { const c = document.createElement('canvas'); c.width = plate.width / k; c.height = plate.height / k; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(plate, 0, 0, c.width, c.height); return c; }) : [];

// ---------------------------------------------------------------- the parts, traced from the picture
const FRONT: P[] = [[175, 40], [160, 90], [97, 180, 1], [150, 172, 1], [115, 230], [103, 315, 1], [137, 268, 1], [124, 330], [150, 440], [178, 540], [250, 610], [420, 668], [520, 735]];
const TORSO = {
  sit: [...FRONT, [620, 850], [740, 914], [900, 925], [1080, 910], [1172, 868], [1232, 750], [1243, 640], [1225, 500], [1160, 360], [1060, 250], [960, 172], [870, 125], [830, 50]] as P[],
  stand: [...FRONT, [630, 742], [780, 736], [930, 716], [1080, 704], [1220, 730], [1330, 676], [1366, 580], [1356, 460], [1302, 352], [1196, 268], [1030, 200], [885, 140], [800, 50]] as P[],
  lie: [[330, 600], [290, 690], [215, 750, 1], [262, 748, 1], [215, 800], [190, 868, 1], [228, 840, 1], [215, 890], [250, 930], [300, 955], [400, 968], [520, 972], [640, 974], [760, 976], [900, 978], [1050, 978], [1200, 972], [1380, 940], [1465, 850], [1480, 750], [1440, 650], [1350, 572], [1200, 522], [1020, 512], [850, 530], [700, 560]] as P[],
};
const BACK = 17;
const BIB: P[] = [[235, -20], [230, 105], [205, 160], [175, 212, 1], [213, 210, 1], [195, 262], [180, 322, 1], [207, 312, 1], [208, 372], [235, 443, 1], [241, 412, 1], [262, 482], [320, 575], [420, 668], [520, 738], [530, 640], [525, 540], [518, 440], [545, 360], [583, 282, 1], [593, 305, 1], [616, 250], [618, 205, 1], [640, 222, 1], [645, 170], [628, 130], [600, -20]];
const VLINE: P[] = [[240, 408], [262, 485], [323, 578, 1], [321, 540, 1], [360, 612], [420, 668], [520, 738]];
const BELLY = { sit: [[812, 648], [835, 740], [890, 850], [905, 950], [600, 960], [560, 800], [700, 760]] as P[], stand: [[640, 690], [800, 690], [960, 672], [1130, 660], [1200, 820], [900, 840], [540, 830]] as P[] };
const MARKS: [number, P[]][] = [ // stripes along the back, each tied to a place on the outline
  [24.4, [[812, 30], [808, 130], [765, 208], [718, 260], [735, 268], [800, 236], [864, 165], [870, 90]]],
  [23.2, [[888, 120], [907, 240], [904, 310], [885, 383], [890, 398], [925, 350], [962, 305], [992, 190]]],
  [21.8, [[1052, 235], [1035, 330], [984, 438], [992, 451], [1080, 400], [1140, 330]]],
];
interface Leg { c: P[]; w: number[]; stripes: P[][]; sock: P[] }
interface Paw { edge: P[]; top: P[]; toes: [P[], P[]] }
const FAR: Leg = { c: [[238, 430], [262, 560], [310, 680], [311, 780], [298, 870]], w: [90, 95, 111, 99, 90], stripes: [[[180, 566], [250, 576], [330, 636], [322, 645], [260, 634], [190, 640]], [[195, 698], [260, 704], [316, 728], [260, 742], [195, 756]]], sock: [] };
const NEAR: Leg = { c: [[677, 455], [680, 580], [667, 685], [642, 785], [612, 880]], w: [155, 147, 137, 121, 104], stripes: [[[530, 640], [590, 640], [662, 662], [600, 682], [525, 692]], [[850, 572], [720, 566], [624, 602], [700, 618], [790, 660], [850, 662]], [[800, 742], [680, 724], [598, 740], [640, 764], [720, 792], [800, 830]]], sock: [] };
const FARPAW: Paw = { edge: [[208, 828], [160, 838], [129, 872], [123, 918], [142, 952], [172, 966], [200, 977], [238, 979], [268, 972], [308, 972], [345, 958], [370, 925], [382, 890], [386, 860]], top: [[208, 830], [255, 832], [298, 854], [308, 847, 1], [330, 868, 1], [356, 866], [386, 868]], toes: [[[193, 874], [167, 915], [178, 966]], [[263, 886], [243, 928], [263, 973]]] };
const NEARPAW: Paw = { edge: [[506, 866], [462, 888], [441, 925], [440, 965], [460, 994], [490, 1003], [520, 1014], [560, 1016], [590, 1009], [630, 1010], [668, 995], [694, 965], [708, 920], [717, 882]], top: [[506, 868], [560, 862], [618, 876], [650, 896], [660, 884, 1], [684, 898, 1], [716, 886]], toes: [[[513, 908], [486, 948], [492, 1003]], [[598, 921], [573, 965], [588, 1008]]] };
// hind legs: outline on the left, outline on the right, and the foot
interface Hind { l: P[]; r: P[]; paw: Paw }
const move = (p: Paw, x: number, y: number, s = 1): Paw => { const m = (q: P[]) => q.map(v => [612 + x + (v[0] - 612) * s, 880 + y + (v[1] - 880) * s, v[2]] as P); return { edge: m(p.edge), top: m(p.top), toes: [m(p.toes[0]), m(p.toes[1])] }; };
const SITPAW: Paw = { edge: [[885, 838], [832, 854], [796, 886], [782, 930], [798, 962], [826, 974], [858, 987], [892, 991], [915, 989], [955, 988], [990, 979], [1015, 971], [1035, 965], [1050, 961]], top: [[885, 840], [930, 842], [985, 853], [1030, 872], [1018, 884, 1], [1040, 918], [1050, 961]], toes: [[[857, 888], [825, 925], [829, 974]], [[928, 903], [896, 942], [912, 990]]] };
const HIND: Record<'sit' | 'stand' | 'lie', Hind> = {
  sit: { l: [[1064, 489], [1010, 479], [940, 498], [870, 588], [838, 700], [850, 780], [885, 838]], r: [[1225, 500], [1243, 640], [1234, 745], [1172, 868, 1], [1187, 905], [1150, 938], [1050, 961]], paw: SITPAW },
  stand: { l: [[1096, 400], [1052, 500], [1052, 600], [1086, 690], [1126, 770], [1144, 836], [1142, 880]], r: [[1356, 460], [1366, 580], [1360, 676], [1342, 756], [1332, 820], [1332, 860], [1336, 890]], paw: move(NEARPAW, 624, -4, 0.94) },
  lie: { l: [[1230, 640], [1170, 632], [1096, 655], [1030, 730], [1008, 810], [1016, 860], [1040, 895]], r: [[1440, 650], [1480, 750], [1465, 850], [1392, 930, 1], [1380, 955], [1330, 970], [1200, 978]], paw: { edge: shift(SITPAW.edge, 150, 8), top: shift(SITPAW.top, 150, 14), toes: [shift(SITPAW.toes[0], 150, 8), shift(SITPAW.toes[1], 150, 8)] } },
};
const THIGH: [number, P[]][] = [[0.0, [[1225, 455], [1140, 505], [1040, 600], [1050, 611], [1150, 606], [1270, 540]]], [1.4, [[1270, 645], [1150, 680], [1050, 709], [1060, 722], [1150, 762], [1270, 772]]]];
const TAIL = {
  sit: [[1150, 775], [1285, 762], [1388, 655], [1413, 520], [1394, 380], [1378, 250], [1412, 160], [1462, 112]] as P[],
  stand: [[1276, 440], [1430, 460], [1580, 385], [1612, 250], [1590, 110], [1572, -20], [1606, -110], [1656, -158]] as P[],
  lie: [[1380, 850], [1530, 892], [1665, 868], [1742, 775], [1735, 655], [1662, 575], [1565, 560], [1500, 585]] as P[],
  roll: [[1140, 775], [1185, 930], [1185, 1080], [1120, 1205], [1005, 1255], [900, 1225], [860, 1140], [905, 1075]] as P[],
}, TAILW = [78, 82, 86, 88, 91, 97, 97, 93], THICK = [93, 95, 97, 97, 100, 106, 108, 99]; // THICK: Minnu's tail, measured on her WALKING and BOUNCING drawings

// ---------------------------------------------------------------- drawing the body
const between = (s: number, l: number, sit: P[], stand: P[], lie: P[]) => mixP(mixP(stand, sit, s), lie, l);
function paw(c: Pen, p: Paw, closed: number, far = false) {
  const shape = () => { trace(c, p.edge); trace(c, [...p.top].reverse(), false, false); c.closePath(); };
  c.beginPath(); shape(); c.fillStyle = WHITE; c.fill();
  inside(c, shape, () => { along(c, p.edge.slice(4), 46, SHADE); if (far) dim(c, () => { c.fillStyle = SHADE; c.fillRect(-3000, -3000, 9000, 9000); }); });
  ink(c, p.edge, LINE, 0, closed); for (const t of p.toes) ink(c, t, 10, 0.6);
}
/** The white part of a front leg, with a furry upper edge. */
const sockOf = (leg: Leg): P[] => { const [x, y0] = leg.c[2], y = y0 + (SKIN.chub ? 74 : 0), w = leg.w[2] + 60; return [[x - w, y + 30], [x - w * 0.5, y - 6, 1], [x - w * 0.42, y + 34, 1], [x, y - 22, 1], [x + w * 0.1, y + 22, 1], [x + w * 0.55, y - 12, 1], [x + w, y + 20, 1], [x + w, y + 420, 1], [x - w, y + 420, 1]]; };
/** A front leg from the shoulder to a paw that can be anywhere. Everything on it goes along. */
function frontLeg(c: Pen, leg: Leg, foot: Paw, top: number[], end: number[], side: number, behind: boolean, flat = 0) {
  const S = leg.c[0], E = leg.c[4], rest = Math.hypot(E[0] - S[0], E[1] - S[1]), d = [E[0] + end[0] - S[0] - top[0], E[1] + end[1] - S[1] - top[1]], now = Math.hypot(d[0], d[1]) || 1, bow = now < rest ? 0.42 * Math.sqrt(rest * rest - now * now) * side : 0, n = [d[1] / now, -d[0] / now];
  const mid = leg.c.map((p, i) => { const u = i / 4, b = bow * Math.sin(Math.PI * u), e = lerp(u, u * u * (3 - 2 * u), 0.3); return [p[0] + lerp(top[0], end[0], e) + n[0] * b, p[1] + lerp(top[1], end[1], e) + n[1] * b] as P; });
  const dir = (q: P[], i: number) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(4, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, turn = leg.c.map((_, i) => { const r = dir(mid, i) - dir(leg.c, i); return Math.atan2(Math.sin(r), Math.cos(r)); });
  const set = (i: number, x: number, y: number): P => { const co = Math.cos(turn[i]), si = Math.sin(turn[i]); return [mid[i][0] + x * co - y * si, mid[i][1] + x * si + y * co]; };
  const go = (p: P[]): P[] => p.map(q => { let i = 0; while (i < 3 && q[1] > leg.c[i + 1][1]) i++; const k = clamp((q[1] - leg.c[i][1]) / (leg.c[i + 1][1] - leg.c[i][1]), 0, 1), x = q[0] - lerp(leg.c[i][0], leg.c[i + 1][0], k), a = set(i, x, 0), b = set(i + 1, x, 0); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), q[2]] as P; });
  const L = leg.c.map((_, i) => set(i, -leg.w[i], 0)), R = leg.c.map((_, i) => set(i, leg.w[i], 0)), shape = () => { trace(c, L); trace(c, [...R].reverse(), false, false); c.closePath(); };
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  const lift = smooth(-end[1] / 500);
  if (lift > 0.02) { c.beginPath(); c.arc(mid[0][0], mid[0][1], leg.w[0] * 0.98, 0, 7); c.fill(); }
  inside(c, shape, () => { if (SKIN.stripes) for (const s of leg.stripes.slice(0, SKIN.chub ? 2 : 9).filter((_, i) => !SKIN.chub || leg !== FAR || i < 1)) area(c, go(s), STRIPE); if (SKIN.socks) area(c, go(sockOf(leg)), WHITE); if (SKIN.stripes) { along(c, L.slice(1), 34, LIGHT, false); for (const s of leg.stripes.slice(0, SKIN.chub ? 2 : 9).filter((_, i) => !SKIN.chub || leg !== FAR || i < 1)) area(c, go(s).map(q => [q[0] + 6, q[1], q[2]] as P), STRIPE); } along(c, R.slice(1), 84, SHADE); });
  ink(c, L, LINE, behind ? 0.12 : 0.3); ink(c, R.slice(behind ? 1 : lift > 0.1 ? 0 : 1), LINE, 0.25);
  const g = turn[4] * (1 - flat), co = Math.cos(g), si = Math.sin(g), t = (p: P[]) => p.map(q => [mid[4][0] + (q[0] - E[0]) * co - (q[1] - E[1]) * si, mid[4][1] + (q[0] - E[0]) * si + (q[1] - E[1]) * co, q[2]] as P);
  c.beginPath(); c.arc(mid[4][0], mid[4][1] + 8, 88, 0, 7); c.fillStyle = WHITE; c.fill();
  paw(c, { edge: t(foot.edge), top: t(foot.top), toes: [t(foot.toes[0]), t(foot.toes[1])] }, 0);
}
function tail(c: Pen, o: Pose, t: number, line: P[], thin = 1) {
  const q: P[] = [line[0]]; let r = -o.tailP * 0.7, [x, y] = line[0];
  for (let i = 1; i < line.length; i++) { r += o.tailS * Math.sin(t * 2.6 - i * 0.62) * (0.1 + i * 0.035) - o.tailC * 0.25 + (i > 3 ? o.tailF * 0.2 * (i - 3) : 0); const dx = line[i][0] - line[i - 1][0], dy = line[i][1] - line[i - 1][1], co = Math.cos(r), si = Math.sin(r); x += dx * co - dy * si; y += dx * si + dy * co; q.push([x, y]); }
  const fine = points(q, 8), n = fine.length - 1, own = SKIN.chub || !!SKIN.mum, wide = own ? THICK : TAILW, round = own ? 100 : 96;
  const at = (u: number, s: number): P => { const f = clamp(u, 0, 1) * n, i = Math.min(Math.floor(f), n - 1), k = f - i, a = fine[i], b = fine[i + 1], p0 = fine[Math.max(0, i - 2)], p1 = fine[Math.min(n, i + 3)], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, g = clamp(u, 0, 1) * 7, j = Math.min(Math.floor(g), 6), w = lerp(wide[j], wide[j + 1], g - j) * s * thin; return [lerp(a[0], b[0], k) - ((p1[1] - p0[1]) / l) * w, lerp(a[1], b[1], k) + ((p1[0] - p0[0]) / l) * w]; };
  const rows = Array.from({ length: 13 }, (_, i) => i / 12), L = rows.map(u => at(u, -1)), R = rows.map(u => at(u, 1)), e = at(1, 0), a = at(0.96, 0), f = Math.atan2(e[1] - a[1], e[0] - a[0]);
  const cap: P[] = (own ? [-1.45, -0.95, -0.45, 0, 0.45, 0.95, 1.45] : [-1.1, -0.55, 0, 0.55, 1.1]).map(v => [e[0] + Math.cos(f + v) * round * thin, e[1] + Math.sin(f + v) * round * thin] as P), edge: P[] = [...(own ? L.slice(0, -1) : L), ...cap, ...(own ? R.slice(0, -1) : [...R]).reverse()], shape = () => trace(c, edge);
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  const jag = (u: number, d: number, k: number): P[] => Array.from({ length: k * 2 + 1 }, (_, i) => { const s = -1.08 + (2.16 * i) / (k * 2), p = at(u + (i % 2 ? d : 0) - 0.02 * (1 - s * s), s); return [p[0], p[1], 1] as P; });
  inside(c, shape, () => {
    if (own) { // soft rings, the last one up to the furry edge of the white tip
      const ring = (u: number, bow: number): P[] => Array.from({ length: 9 }, (_, i) => { const s = -1.1 + i * 0.275; return at(u + bow * (1 - s * s), s); }), FURRY = [0.012, 0.03, -0.012, 0.022, -0.016, 0.014, -0.02, -0.004];
      for (const [u, v] of [[0.17, 0.275], [0.4, 0.52], [0.65, 0.8]]) { c.beginPath(); trace(c, ring(u, 0.008)); trace(c, ring(v, 0.014).reverse(), false, false); c.closePath(); c.fillStyle = STRIPE; c.fill(); }
      c.beginPath(); FURRY.forEach((d, i) => { const p = at(0.765 + d, -1.1 + (i * 2.2) / 7); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); for (const p of [at(1, 1.35), [e[0] + Math.cos(f) * 260, e[1] + Math.sin(f) * 260], at(1, -1.35)]) c.lineTo(p[0]!, p[1]!); c.closePath(); c.fillStyle = SKIN.tip; c.fill();
    }
    if (SKIN.stripes && !own) for (const [u, v] of [[0.13, 0.26], [0.365, 0.475], [0.545, 0.665]]) { const A = jag(u, 0.010, 8), B = jag(v, 0.012, 8).reverse(); c.beginPath(); [...A, ...B].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fillStyle = STRIPE; c.fill(); }
    if (!own) { c.beginPath(); const J = jag(0.755, 0.045, 4); J.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); const far = [at(1, 3), [e[0] + Math.cos(f) * 260, e[1] + Math.sin(f) * 260], at(1, -3)].map((q, i) => (SKIN.chub && i !== 1 ? at(1, i ? -1.35 : 1.35) : q)) as P[]; far.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fillStyle = SKIN.tip; c.fill(); }
    along(c, [...R, cap[own ? 5 : 4]], 72, SHADE);
  });
  ink(c, edge, LINE);
  if (own) return;
  const nick = (p: P, b: number) => ink(c, [[p[0], p[1]], [p[0] + Math.cos(f + b) * 26, p[1] + Math.sin(f + b) * 26]], 11, 0, 0.9); nick(cap[4], -2.5); nick(cap[0], 2.4);
}

/** The back bends up (arch above 0) and brings the ends together, or stretches out. */
const flex = (o: Pose, x: number, y: number) => { const u = clamp((1330 - x) / 900, 0, 1); return [x + o.arch * 105 * smooth(u), y - o.arch * 120 * Math.sin(Math.PI * u) * clamp((1000 - y) / 500, 0.35, 1)]; };
function drawBody(c: Pen, o: Pose, t: number, flip: number, head: (over?: boolean) => void, neck: number[]) {
  const s = clamp(o.sit, 0, 1), l = clamp(o.lie, 0, 1), up = clamp(1 - s - l, 0, 1), sit = up + s > 0 ? s / (up + s) : 0, form = (k: 'l' | 'r') => between(sit, l, HIND.sit[k], HIND.stand[k], HIND.lie[k]);
  // the body turns around the hips
  const a = clamp(-o.hp * 0.55 - (o.sp + o.cp) * 0.3, -0.7, 0.7), hub = [lerp(1200, 1120, sit), 700], mx = -o.hz * K + o.hx * K * flip, my = -o.hy * K, co = Math.cos(a), si = Math.sin(a);
  const go = (p: P[]): P[] => p.map(v => { const q = flex(o, v[0], v[1]); return [hub[0] + (q[0] - hub[0]) * co - (q[1] - hub[1]) * si + mx, hub[1] + (q[0] - hub[0]) * si + (q[1] - hub[1]) * co + my, v[2]] as P; }), by = (x: number, y: number) => { const [q] = go([[x, y]]); return [q[0] - x, q[1] - y]; };
  const foot = (f: string, x: number, y: number) => [-o[f + 'z'] * K + o[f + 'x'] * K + x * l, -o[f + 'y'] * K + y * l];
  const base = between(sit, l, TORSO.sit, TORSO.stand, TORSO.lie).slice(), bare = clamp((neck[1] + 3 * Math.max(0, -neck[0])) / 420, 0, 1) * (1 - l); // the nape goes down with the head
  if (bare > 0) { const n = base.length; base[n - 1] = [lerp(base[n - 1][0], 640, bare), lerp(base[n - 1][1], 215, bare)]; base[n - 2] = [base[n - 2][0], base[n - 2][1] + 45 * bare]; }
  const body = go(base), shape = () => trace(c, body, true);
  const lies = (p: P[]) => go(shift(p, 60 * l, 330 * l)), step = (f: string) => { const [x, y] = foot(f, 0, 0), p = o[f + 'p']; return { x, y, r: p * 0.55 }; };
  const rests = SKIN.pup && l > 0.5 && !o.roll, fluff = () => { const [q] = go([[lerp(lerp(1290, 1150, sit), 1425, l), lerp(lerp(430, 790, sit), 800, l)]]); c.save(); c.scale(PUP, PUP); plume(c, [q[0] / PUP, q[1] / PUP], o, t, a + 0.36 * sit * (1 - l) + 0.9 * smooth(o.roll / 1.5), 0, l * (1 - smooth(o.roll)), 344); c.restore(); }; // asleep, Mittu's tail lies in front of the hind legs
  if (SKIN.pup) { if (!rests) fluff(); } else
  tail(c, o, t, go(mixP(between(sit, l, TAIL.sit, TAIL.stand, TAIL.lie), TAIL.roll, smooth(o.roll / 1.5))));

  // the hind leg on the far side
  const hind = (f: string, far: boolean) => {
    const q0 = step(f), q = { ...q0, y: Math.max(q0.y, lerp(-88, -600, Math.max(sit, l))) }, dx = far ? lerp(lerp(-175, -395, sit), -200, l) : 0, dy = far ? lerp(-34, -62, sit) : 0, still = 1 - Math.max(sit, l), base: Paw = { edge: between(sit, l, HIND.sit.paw.edge, HIND.stand.paw.edge, HIND.lie.paw.edge), top: between(sit, l, HIND.sit.paw.top, HIND.stand.paw.top, HIND.lie.paw.top), toes: [0, 1].map(i => between(sit, l, HIND.sit.paw.toes[i], HIND.stand.paw.toes[i], HIND.lie.paw.toes[i])) as [P[], P[]] };
    const ax = 1280, ay = 885, r = (q.r * 0.7 + clamp(q.x / 900, -0.3, 0.3) * -0.6) * still, cr = Math.cos(r), sr = Math.sin(r), P0 = (p: P[]) => p.map(v => [ax + (v[0] - ax) * cr - (v[1] - ay) * sr + q.x + dx, ay + (v[0] - ax) * sr + (v[1] - ay) * cr + q.y + dy, v[2]] as P);
    const edge = (p: P[]) => { const h = go(p); return p.map((v, i) => { const k = smooth(i / (p.length - 1)); const knee = Math.sin(Math.PI * (i / (p.length - 1))) * still * -Math.max(0, -q.y) * 0.35; const [e] = P0([v]); return [lerp(h[i][0] + dx * 0.8, e[0], k) + knee, lerp(h[i][1], e[1], k), v[2]] as P; }); };
    const l0 = form('l'), r0 = form('r'), L = edge(l0), R = edge(r0);
    if (still > 0.01) { // a leg that swings out keeps its thickness
      const mid = (a: P[], b: P[]) => a.map((v, i) => [(v[0] + b[i][0]) / 2, (v[1] + b[i][1]) / 2]), way = (m: number[][], i: number) => { const u = m[Math.max(0, i - 1)], v = m[Math.min(m.length - 1, i + 1)]; return Math.atan2(v[1] - u[1], v[0] - u[0]); }, m0 = mid(l0, r0), m1 = mid(L, R);
      for (let i = 1; i < L.length; i++) { const w = way(m1, i) - way(m0, i), g = Math.atan2(Math.sin(w), Math.cos(w)) * still, hx = (r0[i][0] - l0[i][0]) / 2, hy = (r0[i][1] - l0[i][1]) / 2, x = hx * Math.cos(g) - hy * Math.sin(g), y = hx * Math.sin(g) + hy * Math.cos(g), k = still * smooth(i / 2); L[i] = [lerp(L[i][0], m1[i][0] - x, k), lerp(L[i][1], m1[i][1] - y, k), L[i][2]]; R[i] = [lerp(R[i][0], m1[i][0] + x, k), lerp(R[i][1], m1[i][1] + y, k), R[i][2]]; }
    }
    const whole = () => { trace(c, L); trace(c, [...R].reverse(), false, false); c.closePath(); };
    c.beginPath(); whole(); c.fillStyle = far ? SKIN.far : FUR; c.fill();
    if (!far) inside(c, whole, () => { const m = R; if (SKIN.stripes) for (const [at, p] of THIGH) area(c, carry(HIND.sit.r, m, at)(p), STRIPE); if (SKIN.socks) area(c, shift([[L[4][0] - 60, L[4][1] + 20, 1], [lerp(L[4][0], R[4][0], 0.35), L[4][1] - 26, 1], [lerp(L[4][0], R[4][0], 0.55), L[4][1] + 24, 1], [R[4][0] + 60, R[4][1] - 10, 1], [R[6][0] + 90, R[6][1] + 60, 1], [L[6][0] - 90, L[6][1] + 60, 1]], 0, SKIN.chub ? lerp(30, 105, sit) : 0), WHITE); along(c, L.slice(1, 5), 26, LIGHT, false); along(c, [...R.slice(0, 6)], 110, SHADE); along(c, L.slice(4), lerp(26, 44, sit), SHADE); });
    if (far) { ink(c, L.slice(2), LINE); ink(c, R.slice(2), LINE); } else { ink(c, L, LINE, 0.35); ink(c, R, LINE, 0.12); }
    { const heel = P0(base.edge); ink(c, [R[R.length - 1], heel[heel.length - 1]], LINE); ink(c, [L[L.length - 1], heel[0]], LINE); }
    paw(c, { edge: P0(base.edge), top: P0(base.top), toes: [P0(base.toes[0]), P0(base.toes[1])] }, 0, far);
    if (!far && still < 0.6) ink(c, P0(base.top).slice(0, 4), LINE, 0, 0.8);
  };
  hind('bl', true);

  // Mittu's patches, from the sheet onto this body
  const spots = () => patches(c, p => go(p.map(q => { const x = (q[0] - 412) / 245, y = (q[1] - 360) / 160, S = [lerp(lerp(840, 850, sit), 930, l), lerp(lerp(150, 105, sit), 480, l)], R = [lerp(lerp(1390, 1262, sit), 1500, l), lerp(lerp(330, 470, sit), 640, l)], ax = R[0] - S[0], ay = R[1] - S[1]; return [S[0] + ax * x - ay * 0.1 * y - 120 * sit * y, S[1] + ay * Math.sign(x) * Math.abs(x) ** 1.3 + lerp(430, 400, sit) * y, q[2]] as P; })));
  c.beginPath(); shape(); c.fillStyle = FUR; c.fill();
  inside(c, shape, () => {
    if (SKIN.pup) spots();
    if (SKIN.stripes) for (const [at, p] of MARKS) area(c, carry(TORSO.sit, body, at)(p), STRIPE);
    area(c, go(mixP(BELLY.stand, BELLY.sit, sit)).map(q => [q[0], q[1] + 90 * l, q[2]] as P), BEIGE);
    along(c, body.slice(BACK, -1), 104, SHADE); along(c, body.slice(6, 10), 44, LIGHT, false);
  });
  c.beginPath(); trace(c, body, true); c.strokeStyle = INK; c.lineWidth = LINE; c.lineJoin = 'round'; c.stroke();

  const F = foot('fl', -150, 24), N = foot('fr', -150, 4), glide = (e: number[], most: number) => (1 - Math.max(s, l)) * clamp(e[0] * 0.3, -most, 90), top = by(262, 470), ntop = by(677, 455), high = (e: number[]) => -e[1] > 330;
  const S = [top[0] + 60 * l + glide(F, 14), top[1] + 330 * l], T = [ntop[0] + 10 * l + glide(N, 90), ntop[1] + 310 * l], farLeg = () => frontLeg(c, FAR, FARPAW, S, F, lerp(-0.6, 0.9, smooth(-F[1] / 420)), true, l), nearLeg = () => frontLeg(c, NEAR, NEARPAW, T, N, -0.8, false, l);
  const over = high(F) && o.roll > 0.3; /* the far leg comes from behind the chest; only on its back does it lie on top */ if (!over) farLeg();
  // the white chest lies over the far leg
  const bare2 = smooth(-N[1] / 330) * (1 - l), bib = lies(BIB).map((p, i) => { const e = ({ 14: [432, 674], 15: [470, 606], 16: [508, 530] } as Record<number, number[]>)[i]; return e ? [lerp(p[0], e[0], bare2), lerp(p[1], e[1], bare2), p[2]] as P : p; }); /* with the leg lifted the chest runs out in a point */ c.save(); c.beginPath(); shape(); c.clip(); area(c, bib, WHITE);
  inside(c, () => trace(c, bib, true), () => dim(c, () => area(c, lies([[262, 470], [330, 540], [388, 580, 1], [384, 546, 1], [430, 582], [480, 592], [540, 568], [560, 800], [300, 760]]), SHADE)));
  dim(c, () => area(c, shift([[60, -160], [140, 90], [230, 140], [330, 174], [430, 184], [560, 172], [680, 136], [780, 125], [860, 150], [980, 190], [1010, -160]], neck[0], neck[1]), SHADE)); c.restore();
  if (l < 0.5) ink(c, lies(VLINE), LINE * (1 - l), 0.25);
  if (l < 0.5) ink(c, lies([[318, 240], [288, 300], [291, 333, 1], [318, 306, 1], [320, 350], [341, 395, 1], [347, 362]]), 8, 0.2, 0.2, 'rgb(203,170,148)');
  const nape = (1 - l) * clamp(1 - bare * 4, 0, 1) * clamp(1.3 - Math.abs(o.headR) * 9, 0, 1); if (nape > 0.05) ink(c, go([[826, 48], [852, 104], [882, 168]]), LINE * nape, 0, 0.6);
  if (!high(N)) nearLeg();
  if (l < 0.3 && Math.hypot(N[0], N[1]) < 85) ink(c, go([[832, 435], [847, 530], [845, 586, 1], [826, 562, 1], [830, 612], [812, 645]]), 11 * (1 - Math.hypot(N[0], N[1]) / 90), 0.3, 0.2);
  hind('br', false); if (rests) fluff();
  head();
  if (over) farLeg(); else if (o.cover > 0.02 && high(F)) { c.save(); c.beginPath(); c.ellipse(CX + neck[0], CY + neck[1], 640, 590, 0, 0, 7); c.clip(); farLeg(); c.restore(); } /* both paws over the eyes: the far one is in front of the face too */ if (high(N)) nearLeg();
}

// ---------------------------------------------------------------- the face, in dots of the head picture
type FlatKey = keyof typeof SKINS;
const HX = -210, HY = -1095, ellipse = (c: Pen, x: number, y: number, a: number, b: number, colour: string, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = colour; c.fill(); };
const EYES = [{ x: 362, y: 702, a: 121, b: 127, px: 392, py: 715, pa: 88, pb: 95, hx: 361, hy: 667, h: 25, corner: 1, tip: [240, 690] }, { x: 861, y: 739, a: 146, b: 131, px: 854, py: 742, pa: 92, pb: 95, hx: 820, hy: 700, h: 27, corner: -1, tip: [1012, 742] }];
/** An eye with a white around the iris and an upright pupil, like Kathu's in the film. */
function clearEye(c: Pen, e: (typeof EYES)[0], gx: number, gy: number) {
  const s = e.corner > 0 ? 0.94 : 1.05, x = e.x + e.corner * 4 + gx * 0.8, y = e.y + 8 + gy, R = 121 * s, soft = SKIN.pupil === 'round';
  ellipse(c, e.x, e.y, e.a, e.b, 'rgb(252,252,250)'); inside(c, () => c.ellipse(e.x, e.y, e.a, e.b, 0, 0, 7), () => { c.fillStyle = 'rgba(120,130,160,.28)'; c.beginPath(); c.rect(0, 0, 1400, 1200); c.ellipse(e.x, e.y + 34, e.a + 14, e.b + 4, 0, 0, 7, true); c.fill('evenodd'); });
  ellipse(c, x, y, R, R * 1.06, 'rgb(14,40,44)'); ellipse(c, x, y, R - 11, R * 1.06 - 11, SKIN.iris[1]); ellipse(c, x, y + 20 * s, R - 24, R - 32, SKIN.iris[0]);
  ellipse(c, x, y, (soft ? 72 : 68) * s, (soft ? 76 : 86) * s, 'rgb(10,18,24)'); ellipse(c, x - 34 * s, y - 44 * s, 32 * s, 34 * s, '#fff'); ellipse(c, x + 33 * s, y + 40 * s, 12 * s, 12 * s, 'rgba(255,255,255,.75)');
}
function eye(c: Pen, e: (typeof EYES)[0], o: Pose, flip: number) {
  const round = () => c.ellipse(e.x, e.y, e.a, e.b, 0, 0, 7), wide = 1 + 0.07 * clamp(-o.lid / 0.3, 0, 1), shut = clamp(o.lid * (1 + 0.5 * clamp(o.squint, 0, 1)), 0, 1), gx = clamp(o.lookX * flip + o.headY * flip * 0.12 - o.gaze, -0.45, 0.45) * 78 * (1 - o.cross) + o.cross * (e.x < 553 ? 34 : -34), gy = -(clamp(o.lookY, -0.4, 0.4) - 0.6 * clamp((-o.lookY - 0.6) / 0.3, 0, 1)) * 70;
  c.save(); c.translate(e.x, e.y); c.scale(wide, wide); c.translate(-e.x, -e.y);
  if (shut < 0.97) {
    c.save(); c.beginPath(); round(); c.clip(); c.fillStyle = 'rgb(12,30,30)'; c.fillRect(0, 0, 1400, 1200);
    if (SKIN.clear) clearEye(c, e, gx, gy); else {
    ellipse(c, e.x, e.y + 8, e.a - 14, e.b - 17, SKIN.iris[0]);
    c.save(); c.beginPath(); c.ellipse(e.x, e.y + 8, e.a - 14, e.b - 17, 0, 0, 7); c.clip(); c.beginPath(); c.rect(0, 0, 1400, 1200); c.ellipse(e.x + (e.corner > 0 ? 14 : -4), e.y + 74, e.a + 22, e.b + 6, 0, 0, 7, true); c.fillStyle = SKIN.iris[1]; c.fill('evenodd'); c.restore();
    c.save(); c.translate(gx, gy);
    ellipse(c, e.px, e.py, e.pa, e.pb, 'rgb(11,29,29)'); ellipse(c, e.px + 1, e.py + 55, 53, 28, 'rgb(24,78,72)'); ellipse(c, e.px + (e.corner > 0 ? 33 : 42), e.py + (e.corner > 0 ? 50 : 60), 14, 14, 'rgb(72,157,140)'); ellipse(c, e.hx, e.hy, e.h, e.h, '#fff');
    c.restore(); }
    c.restore();
    c.beginPath(); c.ellipse(e.x, e.y, e.a, e.b, 0, 0, 7); c.strokeStyle = 'rgb(12,30,30)'; c.lineWidth = 8; c.stroke();
    ink(c, e.corner > 0 ? [[e.x + 40, e.y - e.b + 6], [e.x - 50, e.y - e.b + 18], [e.x - 104, e.y - 62], [e.tip[0] - 1, e.tip[1] - 6]] : [[e.x - 50, e.y - e.b + 9], [e.x + 50, e.y - e.b + 14], [e.x + 116, e.y - 66], [e.tip[0] + 1, e.tip[1] + 2]], 24, 0.5, 0.35, 'rgb(12,30,30)');
  }
  if (shut > 0.02 || o.squint > 0.05) { // lids: fur coloured, closing towards a curved line
    const smile = smooth((o.squint - 0.45) / 0.3) * shut, sx = e.a + 7, y0 = e.y + 26 - 58 * smile, sag = lerp(52, -62, smile), lidY = lerp(e.y - e.b * 1.25, y0, shut), curve = lerp(-86, sag, shut ** 4), low = lerp(e.y + e.b * 1.3, y0, Math.max(shut * shut, o.squint * 0.28 * (1 - shut) + shut * shut)), lc = lerp(70, sag, Math.max(shut * shut, 0));
    const lid: P[] = [[e.x - sx, lidY], [e.x - sx * 0.55, lidY + curve * 0.72], [e.x, lidY + curve], [e.x + sx * 0.55, lidY + curve * 0.72], [e.x + sx, lidY]], under: P[] = [[e.x - sx, low], [e.x - sx * 0.55, low + lc * 0.72], [e.x, low + lc], [e.x + sx * 0.55, low + lc * 0.72], [e.x + sx, low]];
    inside(c, () => c.ellipse(e.x, e.y, e.a + 8, e.b + 9, 0, 0, 7), () => {
      c.fillStyle = SKIN.lid; if (shut > 0.02) { c.beginPath(); trace(c, lid); c.lineTo(e.x + 400, e.y - 500); c.lineTo(e.x - 400, e.y - 500); c.closePath(); c.fill(); }
      c.beginPath(); trace(c, under); c.lineTo(e.x + 400, e.y + 500); c.lineTo(e.x - 400, e.y + 500); c.closePath(); c.fill();
      if (shut > 0.04) ink(c, lid, lerp(13, 17, shut), 0, 0, shut > 0.9 ? INK : 'rgb(12,30,30)'); if (shut < 0.9 && o.squint > 0.05) ink(c, under, 8, 0.1, 0.1, 'rgb(12,30,30)');
    });
  }
  c.restore();
}
/** Minnu's mouth for a sound of speech, as on her lip-sync sheet: a ring, a wide smile, a row of teeth or the tongue. */
function speaks(c: Pen, o: Pose) {
  const open = clamp(o.mouth, 0, 1), r = clamp(o.mRound, 0, 1), w = clamp(o.mWide, 0, 1), teeth = clamp(o.mTeeth, 0, 1), X = 556, big = 1 + (r > 0.5 ? 0.08 : 0.28) * Math.min(1, Math.max(open * 3, teeth)); c.translate(X, 940); c.scale(big, big); c.translate(-X, -940);
  if (r > 0.5) { // a small round mouth under the nose
    const a = (30 + 34 * open) * lerp(1.35, 1, (r - 0.5) * 2), b = 17 + 88 * open, y = 962 + b * 0.82, ring = () => c.ellipse(X, y, a, b, 0, 0, 7);
    ink(c, [[554, 902], [X, y - b]], 12); c.beginPath(); ring(); c.fillStyle = 'rgb(118,34,36)'; c.fill(); if (open > 0.12) inside(c, ring, () => ellipse(c, X + 2, y + b * 0.86, a * 0.85, b * 0.6, 'rgb(240,128,132)'));
    c.beginPath(); ring(); c.strokeStyle = INK; c.lineWidth = 12; c.stroke();
    if (open < 0.12) { ink(c, [[X - a - 34, y - 3], [X - a + 4, y + 1]], 10, 0.4, 0.1); ink(c, [[X + a - 4, y + 1], [X + a + 34, y - 1]], 10, 0.1, 0.4); }
    ink(c, [[X - 40, y + b + 40], [X, y + b + 50], [X + 44, y + b + 42]], 12, 0.4, 0.4, 'rgb(226,197,173)'); return;
  }
  const s = (1 - 0.62 * Math.min(1, r * 2)) * (1 - 0.1 * open + 0.09 * w), px = (x: number) => X + (x - X) * s, Y = 966 - 6 * open, up = 16 * w, bow = lerp(-0.7, 1, clamp((o.smile + 0.7) / 0.9, 0, 1)), fy = (y: number) => Y + (y - Y) * bow, deep = Math.max(20 + 132 * open, 44 * teeth);
  const left: P[] = [[px(424), fy(936 - up)], [px(438), fy(964 - up * 0.5)], [px(464), fy(985)], [px(498), fy(992)], [px(530), fy(984)], [X, Y]], right: P[] = [[X, Y], [px(584), fy(992)], [px(620), fy(1004)], [px(652), fy(1004 - up * 0.3)], [px(692), fy(992 - up * 0.6)], [px(716), fy(974 - up)], [px(732), fy(952 - up)]];
  const a = left[w > 0.4 ? 1 : 2], b = right[w > 0.4 ? 5 : 4], top = [...left.slice(w > 0.4 ? 1 : 2), ...right.slice(1, w > 0.4 ? 6 : 5)], low: P[] = [b, [lerp(X, b[0], 0.84), b[1] + deep * 0.62], [lerp(X, b[0], 0.36), Y + 22 + deep], [lerp(X, a[0], 0.36), Y + 18 + deep], [lerp(X, a[0], 0.86), a[1] + deep * 0.6], a];
  const hole = () => { trace(c, top); trace(c, low, false, false); c.closePath(); };
  if (open > 0.03 || teeth > 0.1) {
    c.beginPath(); hole(); c.fillStyle = 'rgb(118,34,36)'; c.fill();
    inside(c, hole, () => {
      if (o.mTongue < 0.5 && teeth < 0.8) ellipse(c, X + 14, Y + 34 + deep, 96, 24 + 44 * open, 'rgb(240,128,132)');
      if (teeth > 0.04) { const h = lerp(24, deep + 60, smooth((teeth - 0.4) / 0.5)); c.save(); c.translate(0, h); c.beginPath(); trace(c, top); c.lineTo(b[0] + 60, 700); c.lineTo(a[0] - 60, 700); c.closePath(); c.fillStyle = WHITE; c.fill(); if (h < deep) ink(c, top, 6); c.restore();
        if (teeth > 0.75) { ink(c, top.map(q => [q[0], q[1] + (deep + 14) * 0.52] as P), 6.5, 0.1, 0.1); for (const u of [-0.62, -0.3, 0.02, 0.34, 0.66]) ink(c, [[X + u * 128 * s, Y - 10], [X + u * 122 * s, Y + 30 + deep]], 3.5, 0.3, 0.3, 'rgb(190,170,160)'); } }
      else if (open > 0.25) { c.fillStyle = WHITE; for (const x of [px(502), px(634)]) { c.beginPath(); c.moveTo(x - 15, 984); c.lineTo(x + 15, 984); c.lineTo(x, 1022); c.fill(); } }
    });
    ink(c, low, 10);
    if (o.mTongue > 0.05) { const g = clamp(o.mTongue, 0, 1), y = Y + 4 + deep * 0.72 + 30 * g, tip = () => c.ellipse(X + 8, y, 52, 48 + 14 * g, 0, 0, 7); // the tongue comes over the lower lip
      c.save(); c.beginPath(); c.rect(X - 200, Y + 14 + deep * 0.35, 400, 400); c.clip(); c.beginPath(); tip(); c.fillStyle = 'rgb(240,128,132)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); ink(c, [[X + 8, y - 20], [X + 8, y + 26]], 6, 0.4, 0.4, 'rgb(196,84,92)'); c.restore(); }
  }
  ink(c, [[554, 902], [X, Y]], 12); ink(c, left, 13.5, 0.08); ink(c, right, 13.5, 0, 0.08);
  const chin = 1055 + Math.max(open, 0.3 * teeth) * 84 + 30 * o.mTongue; if (chin < 1105) ink(c, [[507, chin], [540, chin + 32], [575, chin + 42], [612, chin + 36]], 13, 0.4, 0.4, 'rgb(226,197,173)');
}
function mouth(c: Pen, o: Pose) {
  if (o.gape > 0 && o.mRound < 0.02) { const g = clamp(o.gape, 0, 1); c.save(); c.translate(553, 957); c.scale(1 - 0.02 * g, 1 + 0.38 * g); c.translate(-553, -957); mouth(c, { ...o, gape: 0 } as Pose); c.restore(); return; }
  if (o.mRound > 0.02 || o.mWide > 0.02 || o.mTeeth > 0.02 || o.mTongue > 0.02) return speaks(c, o);
  const open = clamp(o.mouth, 0, 1), sm = clamp(o.smile, -1.1, 1.3), k = lerp(-0.75, 1, clamp((sm + 0.9) / 1.4, 0, 1)), wide = 1 - 0.13 * open + 0.03 * Math.max(0, sm - 0.6), up = -6 * open, X = 553, Y = 963 + up;
  const px = (x: number) => X + (x - X) * wide, py = (y: number) => Y + (y - 963) * k; // k: 1 smiles, below 0 the corners hang
  const left: P[] = [[px(424), py(934)], [px(438), py(966)], [px(462), py(987)], [px(494), py(996)], [px(528), py(986)], [X, Y]], right: P[] = [[X, Y], [px(584), py(996)], [px(618), py(1010)], [px(648), py(1013)], [px(690), py(1002)], [px(716), py(980)], [px(732), py(956)]];
  if (open > 0.03) {
    const deep = 22 + 128 * open, a = left[2], b = right[4], low: P[] = [[b[0], b[1]], [lerp(X, b[0], 0.86), b[1] + deep * 0.5], [lerp(X, b[0], 0.35), Y + 24 + deep], [lerp(X, a[0], 0.35), Y + 20 + deep], [lerp(X, a[0], 0.9), a[1] + deep * 0.5], [a[0], a[1]]];
    const hole = () => { trace(c, left.slice(2)); trace(c, right.slice(0, 5), false, false); trace(c, low, false, false); c.closePath(); };
    c.beginPath(); hole(); c.fillStyle = 'rgb(118,34,36)'; c.fill();
    inside(c, hole, () => { ellipse(c, X + 14, Y + 34 + deep, 92, 26 + 44 * open, 'rgb(240,128,132)'); if (open > 0.25) { c.fillStyle = WHITE; for (const x of [px(500), px(636)]) { c.beginPath(); c.moveTo(x - 15, py(985)); c.lineTo(x + 15, py(985)); c.lineTo(x, py(994) + 28); c.fill(); } } });
    ink(c, low, 10);
  }
  ink(c, [[554, 902], [X, Y]], 12); ink(c, left, 13.5, 0.08); ink(c, right, 13.5, 0, 0.08);
  if (k > 0.2) { ink(c, [[px(411), py(944)], [px(424), py(934)], [px(430), py(944)]], 8, 0.4, 0.3); ink(c, [[px(720), py(957)], [px(732), py(958)], [px(743), py(970)]], 9, 0.3, 0.5); }
  const chin = 1055 + open * 78; if (chin < 1105) ink(c, [[507, chin], [540, chin + 32], [575, chin + 42], [612, chin + 36]], 13, 0.4, 0.4, 'rgb(226,197,173)');
}
/** Minnu's head picture with what her model sheets add: a white stripe up the forehead and cream fluff in the ears. */
function blaze(i: HTMLImageElement | null) {
  if (!i) return null; const d = document.createElement('canvas'); d.width = i.width; d.height = i.height; const c = d.getContext('2d', { willReadFrequently: true })!, z = i.width / 1344; c.drawImage(i, 0, 0); c.setTransform(z, 0, 0, z, -18 * z, -15 * z);
  for (const p of [[[524, 380], [564, 380], [572, 530], [536, 530]], [[640, 520], [690, 388], [742, 384], [712, 510], [668, 544]]] as P[][]) area(c, p, MINNU.fur); // the two small marks make room
  area(c, [[466, 852], [500, 806], [512, 730], [520, 650], [530, 590, 1], [548, 622, 1], [566, 566], [598, 512, 1], [624, 566], [640, 618, 1], [658, 588, 1], [672, 650], [682, 730], [694, 800], [728, 850], [600, 835]], MINNU.white);
  ink(c, [[536, 800], [570, 790], [606, 802]], 8, 0.4, 0.4, 'rgb(226,205,184)');
  for (const p of [[[388, 304], [283, 262], [330, 318], [242, 329], [303, 356], [242, 388], [290, 392], [346, 338]], [[1020, 366], [1148, 328], [1083, 383], [1178, 401], [1110, 423], [1174, 468], [1130, 466], [1092, 424], [1062, 388]]]) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const q = p.map(([x, y]) => [(x - 18) * z, (y - 15) * z]), x0 = Math.floor(Math.min(...q.map(v => v[0]))), y0 = Math.floor(Math.min(...q.map(v => v[1]))), w = Math.ceil(Math.max(...q.map(v => v[0]))) - x0, h = Math.ceil(Math.max(...q.map(v => v[1]))) - y0, path = new Path2D(); q.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
    const data = c.getImageData(x0, y0, w, h), a = data.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (c.isPointInPath(path, x + x0, y + y0)) { const k = (y * w + x) * 4, t = smooth((a[k] - 150) / 80) * (a[k + 2] > a[k + 1] * 0.78 ? 0 : 1); [253, 244, 227].forEach((v, j) => { a[k + j] = lerp(a[k + j], v, t); }); } // only what is light orange, never the lines
    c.putImageData(data, x0, y0); c.restore(); }
  return d;
}
const PLATES = { minnu: sizes(blaze(await load('/art/minnu-head.png'))), ...Object.fromEntries(Object.entries(HEADS).map(([k, draw]) => [k, sizes(draw())])) } as Record<FlatKey, HTMLCanvasElement[]>;
/** Turning the head to the side: the middle of the face slides over, the outline stays. x is in dots of the head picture. */
const YAW = 0.27, yaw = (x: number, k: number) => { const u = clamp((x - 660) / 640, -1, 1), g = (1 - u * u) ** 2; return x - 640 * YAW * k * g; };
const turned = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>(); let spare: HTMLCanvasElement | null = null;
/** The head picture as seen when the head is turned by k (0 to 1). */
function turnPlate(p: HTMLCanvasElement, k: number) {
  if (k <= 0.001) return p; const full = k > 0.999 || k === TURN, kept = full && turned.get(p); if (kept) return kept;
  const d = full ? document.createElement('canvas') : (spare ??= document.createElement('canvas')); d.width = p.width; d.height = p.height; const x = d.getContext('2d', { willReadFrequently: true })!, z = p.width / 1344; x.imageSmoothingQuality = 'high';
  if (full) { // the lasting picture is worked out dot by dot, so its lines stay smooth
    const w = p.width, h = p.height, from = p.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data, to = x.createImageData(w, h), out = to.data; let j = 0;
    for (let X = 0; X < w; X++) { const want = (X + 0.5) / z + 18; while (j < 1343 && yaw(j + 1 + 18, k) < want) j++; const l = yaw(j + 18, k), r = yaw(j + 19, k), sx = clamp((j + (want - l) / (r - l || 1)) * z - 0.5, 0, w - 1.001), i = Math.floor(sx), g = sx - i;
      for (let Y = 0; Y < h; Y++) { const A = (Y * w + i) * 4, B = A + 4, D = (Y * w + X) * 4, u = from[A + 3] * (1 - g), v = from[B + 3] * g, q = u + v; if (q) { for (let n = 0; n < 3; n++) out[D + n] = (from[A + n] * u + from[B + n] * v) / q; out[D + 3] = q; } } }
    x.putImageData(to, 0, 0); turned.set(p, d); return d;
  }
  const n = 168; for (let i = 0; i < n; i++) { const a = (i / n) * 1344, b = ((i + 1) / n) * 1344, l = yaw(a + 18, k) - 18, r = yaw(b + 18, k) - 18; x.drawImage(p, a * z, 0, (b - a) * z, p.height, l * z, 0, (r - l) * z + 0.8, p.height); }
  return d;
}
export function drawHead(c: Pen, o: Pose, t: number, flip: number, plates: HTMLCanvasElement[], side = 0) {
  if (SKIN.pup) { c.save(); c.translate(CX, CY); c.scale(PUP, PUP); pupHead(c, o, t, flip, side / TURN, !onSide); c.restore(); return; }
  c.save(); c.translate(HX, HY);
  const wisp = Math.sin(t * 1.7) * 3; for (const w of side > 0.5 ? [] : [[[75, 862], [48, 868], [22, 878]], [[134, 948], [85, 966], [38, 990]], [[208, 1028], [172, 1046], [140, 1072]]] as P[][]) ink(c, w.map((p, i) => [p[0], p[1] + wisp * i * 0.5] as P), 5, 0, 0.7, SKIN.ink === SKINS.kittu2d.ink ? 'rgb(120,118,150)' : 'rgb(172,117,86)');
  const m = c.getTransform(), size = Math.hypot(m.a, m.b) * 1344, found = plates.filter(p => p.width >= size * 0.95).pop() ?? plates[0], plate = found && turnPlate(found, side);
  const at = (x: number, thin: number, draw: () => void) => { c.save(); c.translate(yaw(x, side), 0); c.scale(lerp(1, thin, side), 1); c.translate(-x, 0); draw(); c.restore(); }; // what is painted on the face goes along with it
  if (plate) { // the ears are bent by sliding thin slices of the picture sideways
    const k = plate.width / 1344, x0 = 18, y0 = 15, W = 1344, H = 1212, EAR = 250, N = 64, over = Math.max(1.5, (1.6 * 1344) / size), back = clamp(o.earP, -0.95, 1), flick = Math.sin(t * 2.3) * 0.03;
    c.drawImage(plate, 0, EAR * k, W * k, (H - EAR) * k, x0, y0 + EAR, W, H - EAR);
    for (const side of [0, 1]) for (let i = N - 1; i >= 0; i--) { const v = (i / N) * EAR, h = EAR / N, up = (EAR - v) / EAR, out = (side ? 1 : -1) * (back * 95 + flick * 200 + (side ? o.earR : o.earL) * 130) * up * up, drop = back * 85 * up * up, mid = 16, sx = side ? W * 0.5 - mid : 0, next = (EAR - v - h) / EAR, tall = h + back * 85 * (next * next - up * up) + over; c.drawImage(plate, sx * k, v * k, (W / 2 + mid) * k, (h + over) * k, x0 + sx + out, y0 + v + drop, W / 2 + mid, Math.max(tall, 1)); }
  }
  if (o.blush > 0.02) for (const [x0, y] of [[235, 868], [905, 930]]) { const x = yaw(x0, side); const g = c.createRadialGradient(x, y, 0, x, y, 92); g.addColorStop(0, `rgba(255,96,90,${0.5 * clamp(o.blush, 0, 1)})`); g.addColorStop(1, 'rgba(255,96,90,0)'); c.fillStyle = g; c.fillRect(x - 95, y - 95, 190, 190); }
  for (const e of EYES) at(e.x, e.corner > 0 ? 0.76 : 1.04, () => { if (SKIN.clear) { c.translate(e.x - e.corner * 6, e.y - 14); c.scale(1.17, 1.17); c.translate(-e.x, -e.y); } eye(c, e, o, flip); });
  const b = clamp(o.brow, -1, 1), rise = -clamp(-o.lid, 0, 0.35) * 90 + clamp(o.lid, 0, 1) * 16 + o.squint * 5; // sad: the inner ends go up; cheeky: they go down
  const brow = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => { c.beginPath(); c.moveTo(x0, y0 + rise); c.quadraticCurveTo(x1, y1 + rise - 12, x2, y2 + rise); c.quadraticCurveTo(x1 + 4, y1 + rise + 26, x0, y0 + rise); c.closePath(); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.fill(); c.stroke(); };
  at(362, 0.76, () => brow(319, 500 + b * 22, 382, 440 - b * 4, 440, 487 - b * 42)); at(861, 1, () => brow(813, 506 - b * 42, 896, 456 - b * 4, 947, 537 + b * 14));
  at(553, 0.9, () => mouth(c, o));
  if (o.tear > 0.3) for (const [i, x0, y] of [[0, 300, 800], [1, 940, 838]]) { const x = yaw(x0, side); const f = (t * 0.9 + i * 0.45) % 1, s = Math.min(1, f * 5) * o.tear, yy = y + f * f * 330; c.beginPath(); c.moveTo(x, yy - 44 * s); c.bezierCurveTo(x + 34 * s, yy + 4, x + 26 * s, yy + 36 * s, x, yy + 36 * s); c.bezierCurveTo(x - 26 * s, yy + 36 * s, x - 34 * s, yy + 4, x, yy - 44 * s); c.fillStyle = 'rgb(140,208,250)'; c.fill(); c.strokeStyle = 'rgb(70,140,200)'; c.lineWidth = 6; c.stroke(); }
  const spot = hueOf(o.dab); if (spot) dab(c, yaw(553, side), 826, 27, spot);
  if (o.perch > 0.5) guest(c, yaw(553, side) + o.perchX * K * (flip < 0 ? -1 : 1), 770 - o.perchY * K, o, flip);
  if (o.drop > 0.01 && o.drop < 1.99) { // a raindrop on its way to the nose; there it bursts
    const x = yaw(554, side), v = o.drop; c.save(); c.translate(x, v < 1 ? lerp(-260, 830, v) : 850); c.scale(1.9, 1.9); if (v < 1) { c.beginPath(); c.moveTo(0, -78); c.bezierCurveTo(10, -44, 38, -20, 38, 8); c.arc(0, 8, 38, 0, Math.PI); c.bezierCurveTo(-38, -20, -10, -44, 0, -78); c.closePath(); c.fillStyle = 'rgb(130,206,246)'; c.fill(); c.strokeStyle = 'rgb(44,112,170)'; c.lineWidth = 8; c.stroke(); c.beginPath(); c.ellipse(-13, 6, 8, 14, 0.3, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    else { const q = v - 1; c.globalAlpha *= 1 - smooth((q - 0.6) / 0.4); for (let n = 0; n < 7; n++) { const a = Math.PI + (n / 6) * Math.PI, d = 46 + 110 * q; c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9 + 190 * q * q, 17 - 5 * q, 22 - 6 * q, a + Math.PI / 2, 0, 7); c.fillStyle = 'rgb(130,206,246)'; c.fill(); c.strokeStyle = 'rgb(44,112,170)'; c.lineWidth = 7; c.stroke(); } } c.restore();
  }
  c.restore();
}

/** Rolls the drawing over backwards. It always rests on the ground, in the middle of its picture. */
const EDGE = [[123, 960], [460, 1010], [780, 960], [1050, 985], [1187, 900], [1243, 640], [1130, 250], [1110, -200], [1100, -760], [-120, -200], [-150, -760]];
function tumble(c: Pen, a: number) {
  const co = Math.cos(a), si = Math.sin(a), k = Math.sin(Math.min(Math.abs(a), Math.PI / 2)), low = Math.max(...EDGE.map(([x, y]) => (x - 700) * si + (y - 400) * co)), flat = 1010 - 400;
  c.translate(lerp(700, 560 - 260, k), 400 + flat - low); c.rotate(a); c.translate(-700, -400);
}
/** Something to play with. */
/** The same little butterfly, sitting on a nose: the wings open and close slowly; in the air they beat. */
function guest(c: Pen, x: number, y: number, o: Pose, flip: number) {
  const beat = 0.25 + 0.75 * Math.abs(Math.sin((o.perchX + o.perchY) * 60)), f = lerp(0.8, beat, clamp(o.perchT, 0, 1)), wing = (s: number, w: number, h: number, dy: number, colour: string) => { c.beginPath(); c.ellipse(s * w * f, dy, w * f, h, s * 0.35, 0, 7); c.fillStyle = colour; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); };
  c.save(); c.translate(x, y); const near = clamp((o.perch - 0.55) / 0.45, 0, 1), s_ = lerp(0.95, 1.85, near); c.globalAlpha *= clamp(near * 3.5, 0, 1); c.scale(s_, s_); c.rotate(-0.16 * flip); for (const s of [-1, 1]) { wing(s, 40, 34, 30, 'rgb(255,214,92)'); wing(s, 58, 50, -28, 'rgb(120,176,250)'); c.beginPath(); c.ellipse(s * 62 * f, -32, 20 * f, 18, 0, 0, 7); c.fillStyle = 'rgb(236,246,255)'; c.fill(); ink(c, [[0, -62], [s * 16, -92], [s * 38, -106]], 7, 0, 0.6); }
  c.beginPath(); c.ellipse(0, 0, 12, 62, 0, 0, 7); c.fillStyle = INK; c.fill(); c.restore();
}
function butterfly(c: Pen, o: Pose, t: number) {
  const x = MIDDLE - o.toyX * K, y = GROUND - o.toyY * K, f = 0.25 + 0.75 * Math.abs(Math.sin(t * 15)), wing = (s: number, w: number, h: number, dy: number, colour: string) => { c.beginPath(); c.ellipse(s * w * f, dy, w * f, h, s * 0.35, 0, 7); c.fillStyle = colour; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); };
  c.save(); c.globalAlpha = clamp(o.toy, 0, 1); c.translate(x, y); c.scale(1.45, 1.45); c.rotate(0.35 + 0.15 * Math.sin(t * 4));
  for (const s of [-1, 1]) { wing(s, 40, 34, 30, 'rgb(255,214,92)'); wing(s, 58, 50, -28, 'rgb(120,176,250)'); c.beginPath(); c.ellipse(s * 62 * f, -32, 20 * f, 18, 0, 0, 7); c.fillStyle = 'rgb(236,246,255)'; c.fill(); ink(c, [[0, -62], [s * 16, -92], [s * 38, -106]], 7, 0, 0.6); }
  c.beginPath(); c.ellipse(0, 0, 12, 62, 0, 0, 7); c.fillStyle = INK; c.fill(); c.restore();
}

/** Where the head is: its middle, how it leans, and its size. */
export interface Held { x: number; y: number; r: number; s: number }
const CX = HX + 660, CY = HY + 690; let blank: Pen | null = null, onSide = false, faceTurn = 1; // onSide: the side view is being drawn; faceTurn: how far Mittu's face has turned with it
/** Draws one view on a throw-away dot, only to learn where that view puts the head. */
function whereHead(o: Pose, t: number, flip: number, who: FlatKey, side: boolean): Held {
  if (!blank) { const k = document.createElement('canvas'); k.width = k.height = 1; blank = k.getContext('2d', { willReadFrequently: true })!; }
  const c = blank; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(5, 5, 0, 0); c.clip(); let h: Held = { x: CX, y: CY, r: 0, s: 1 };
  view(c, o, t, flip, who, side, () => { const m = c.getTransform(); h = { x: m.a * CX + m.c * CY + m.e, y: m.b * CX + m.d * CY + m.f, r: Math.atan2(-m.c, m.d), s: Math.hypot(m.c, m.d) }; });
  c.restore(); return h;
}
function view(c: Pen, o: Pose, t: number, flip: number, who: FlatKey, side: boolean, head: () => void, held?: Held) {
  if (!side && who !== 'appu2d' && !o.roll) o = { ...o, hy: o.hy + 0.062 * clamp(1 - o.sit - o.lie, 0, 1) }; // on its feet the body is carried higher
  if (side) { if (o.toy > 0.01) butterfly(c, o, t); onSide = true; (SKIN.pup ? drawPup : SKIN.chub ? drawKitten : drawSide)(c, o, t, { tail, brush, turn: held ? faceTurn : 1, head: () => { c.translate(-CX, -CY); head(); } }, held); onSide = false; return; }
  if (who === 'appu2d') { drawSquirrel(c, o, t, flip, () => { const k = ratio().front; c.translate(430, 60); c.scale(k, k); c.translate(-430, -60); head(); }, butterfly); return; }
  c.save(); if (o.roll) tumble(c, o.roll); if (o.toy > 0.01) butterfly(c, o, t);
  const l = clamp(o.lie, 0, 1), dip = clamp(o.dip, 0, 1), a = clamp(-o.hp * 0.55 - (o.sp + o.cp) * 0.3, -0.7, 0.7), rx = 430 - 1160, ry = 60 - 700;
  const nx = rx * Math.cos(a) - ry * Math.sin(a) - rx - o.hz * K + o.hx * K * flip + o.arch * 105 + 30 * l - 240 * dip + clamp(o.headY * flip, -1, 1) * 46, ny = rx * Math.sin(a) + ry * Math.cos(a) - ry - o.hy * K + 640 * l + 520 * dip + clamp(o.headP, -0.6, 0.6) * 130 * (1 - l * 0.6) + clamp(o.np, -0.5, 1) * 60;
  drawBody(c, o, t, flip, () => {
    c.save(); c.translate(430 + nx, 60 + ny); c.rotate(clamp(o.headR * flip + (dip ? -0.2 * dip : 0) + a * 0.35, -0.6, 0.6)); c.transform(1 - 0.05 * Math.min(1, Math.abs(o.headY)), 0, 0, 1 - 0.05 * Math.min(1, Math.abs(o.headP)), 0, 0); c.scale(ratio().front, ratio().front); c.translate(-430, -60);
    head(); c.restore();
  }, held ? [held.x - CX, held.y - CY] : [nx, ny]);
  c.restore();
}

/** Draws the whole cat with its feet on y = GROUND. flip: 1 looks left as in the picture, -1 looks right. */
const TURN = 0.6; // how far Minnu turns her face when she is on her feet
export function drawFlat(c: Pen, o: Pose, t: number, flip: number, who: FlatKey = 'minnu') {
  const round = ROUND[who]; if (round) { round(c, o, t, flip < 0 ? 0.6 : -0.6, butterfly); return; }
  dress(SKINS[who]); if (SKIN.mum) { c.imageSmoothingQuality = 'high'; drawMum(c, o, t, flip, SKIN.mum, { butterfly, mouth, tail, eye }); return; } if (SKIN.chub && o.rush > 0.01) o = { ...o, mouth: Math.max(o.mouth, Math.min(0.42, 2.4 * o.rush)) }; /* she runs and trots with a happy open mouth */ c.imageSmoothingQuality = 'high'; const down = clamp(Math.max(o.sit, o.lie, Math.abs(o.roll)), 0, 1); let k = clamp(o.side, 0, 1); if (SKIN.chub) { k = Math.max(k, 1 - down); if (k > 0.5 && down > 0) { const s = clamp(o.sit, 0, 1), l = clamp(o.lie, 0, 1); o = { ...o, hy: o.hy - 0.3 * s - 0.34 * l, hp: o.hp - 0.62 * s * (1 - l) }; } else if (down < 1 && k <= 0.5) { const s = clamp(o.sit, 0, 1), l = clamp(o.lie, 0, 1), n = s + l || 1; o = { ...o, sit: s / n, lie: l / n }; } } // Minnu stands and walks with the same body, and lowers her hips to sit
  if (SKIN.pup && o.curl > 0.015) { c.save(); c.translate(MIDDLE - 400 * PUP, GROUND - 752 * PUP); c.scale(PUP, PUP); drawTurning(c, o, t); c.restore(); return; } // round and round: seen from all sides
  const side = k > 0.5, paint = (turn: number) => drawHead(c, turn ? { ...o, gaze: o.gaze + 0.2 * turn } : o, t, flip, PLATES[who], turn); // on the move the eyes look ahead
  if (k < 0.001 || k > 0.999) { view(c, o, t, flip, who, side, () => paint(side ? (SKIN.chub ? TURN : 1) : 0)); return; }
  // between the two views the same head glides across and turns, while the body changes underneath with a small dip
  const A = whereHead(o, t, flip, who, false), B = whereHead(o, t, flip, who, true), g = smooth(k), m = c.getTransform(), H: Held = { x: lerp(A.x, B.x, g), y: lerp(A.y, B.y, g), r: lerp(A.r, B.r, g), s: lerp(A.s, B.s, g) }, low = 1 - 0.07 * Math.sin(Math.PI * k);
  const own = side ? B : A, tall = own.y - GROUND, lean = SKIN.chub; // Minnu's body leans and stretches along, so that her neck stays under her head
  faceTurn = g; c.save(); c.translate(MIDDLE, GROUND); if (lean) c.transform(1, 0, (H.x - own.x) / tall, (H.y + (1 - low) * 500 - GROUND) / tall, 0, 0); else c.scale(2 - low, low); c.translate(-MIDDLE, -GROUND);
  view(c, o, t, flip, who, side, () => { c.save(); c.setTransform(m); c.translate(H.x, H.y + (1 - low) * 500); c.rotate(H.r); c.scale(H.s * lerp(1, 0.93, g), H.s); c.translate(-CX, -CY); paint(SKIN.chub ? g * TURN : g); c.restore(); }, lean ? own : H);
  c.restore();
}

/** Drawn all round by flatchick.ts and flatchikku.ts, so they are never turned over. */
const ROUND: Partial<Record<string, typeof drawChick>> = { kunju: drawChick, chikku: drawChikku, kakkachan: drawCrow };
/** Only the face, looking out at us as from a mirror: its middle is at (0, 0) and it reaches about 1 to each side. */
export function facePicture(c: Pen, key: string, o: Pose, t: number, turned: boolean) {
  const face = pose({ mouth: o.mouth, mRound: o.mRound, mWide: o.mWide, mTeeth: o.mTeeth, mTongue: o.mTongue, lid: Math.min(o.lid, 0.15), squint: o.squint, smile: Math.max(0.4, o.smile), brow: Math.max(0.25, o.brow), headR: 0.08 * Math.sin(t * 2.6) + (turned ? -0.1 : 0.1) }), round = ROUND[key], [x, y, r] = round ? [0, key === 'kakkachan' ? 1.0 : 0.98, key === 'kunju' ? 0.36 : 0.33] : [0.47, 1.06, 0.46], flip = turned ? 1 : -1;
  c.save(); c.scale(1 / (r * K), 1 / (r * K)); if (!round) c.scale(flip, 1); c.translate(-MIDDLE + (round ? 0 : x * K), -GROUND + y * K); if (round) round(c, face, t, 0); else drawFlat(c, face, t, flip, key as FlatKey); c.restore();
}
/** Chikku in the clay pot: cut off at its mouth, and a little smaller, for he is further in (hollow.ts). */
function inPot(c: Pen, o: Pose) {
  const x = MIDDLE + o.holeX * K, y = GROUND - o.holeY * K, a = o.holeA * K, b = o.holeB * K;
  if (o.pot > 1.5) { c.beginPath(); if (o.pot > 2.5) { c.moveTo(x - 4000, y); c.lineTo(x - a, y); c.ellipse(x, y, a, b, 0, Math.PI, 0, true); c.lineTo(x + 4000, y); c.lineTo(x + 4000, y - 5000); c.lineTo(x - 4000, y - 5000); c.closePath(); } else c.ellipse(x, y, a, b, 0, 0, 7); c.clip(); }
  c.translate(MIDDLE + o.potX * K, GROUND - o.potY * K); c.scale(o.potK, o.potK); c.translate(-MIDDLE, -GROUND);
}
export class FlatCharacter {
  root = new THREE.Group();
  private canvas = document.createElement('canvas'); private pen = this.canvas.getContext('2d', { willReadFrequently: true })!;
  private map = this.texture(); private mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false, fog: false });
  private box = BOX; private mesh: THREE.Mesh;
  pose!: Pose; private t = 0; private flip = 1; private view = 0;
  constructor(public design: Look) {
    if (CUBS.has(design.key) || MUMS.has(design.key) || ROUND[design.key]) this.box = design.key === 'chikku' ? { ...ROOMY, x: ROOMY.x - 0.45 * K, w: ROOMY.w + 0.9 * K } : ROOMY; // his tail reaches far back in the longest leap
    const B = this.box; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(B.w / K, B.h / K).translate((B.x + B.w / 2 - MIDDLE) / K, (GROUND - B.y - B.h / 2) / K, 0), this.mat);
    // The nearer paws are drawn lower than the ground line; count the drawing as 25 cm nearer so the grass never cuts them off.
    this.mat.onBeforeCompile = m => { m.vertexShader = m.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vec4 nearer = projectionMatrix * vec4(mvPosition.xyz + vec3(0., 0., .25), 1.); gl_Position.z = nearer.z / nearer.w * gl_Position.w;'); };
    this.mat.map = this.map; this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.root.add(this.mesh); this.root.scale.setScalar(design.scale); }
  private texture() { const m = new THREE.CanvasTexture(this.canvas); m.colorSpace = THREE.SRGBColorSpace; m.generateMipmaps = false; m.minFilter = m.magFilter = THREE.LinearFilter; return m; }
  still = false;
  /** Long shadows of the low sun: how strong (0: none) and which way they fall. The stage draws them (sets/light.ts). */
  long = 0; falls = { x: 0, z: 0 }; shade?: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  apply(o: Pose, t: number) { this.pose = o; this.t = o.frozen > 0.98 ? 0.4 : t; }
  /** Turns the drawing towards the camera and draws it just as finely as the picture needs. */
  face(cam: THREE.PerspectiveCamera, height: number, tint: number, page = 0) { // page: seen flat, as on a page this many cat-lengths high from its middle
    const p = this.root.position, dx = cam.position.x - p.x, dz = cam.position.z - p.z, az = page ? 0 : Math.atan2(dx, dz), o = this.pose, side = this.still && (CUBS.has(this.design.key) || MUMS.has(this.design.key)) ? Math.sin(this.root.rotation.y) : Math.sin(this.root.rotation.y - az); // Minnu stands in profile, so a camera that moves around must not turn her over
    const round = ROUND[this.design.key]; this.view = this.root.rotation.y - (this.still ? 0 : az); this.flip = round ? 1 : side > 0.12 ? -1 : 1; this.mat.color.set(tint);
    const s = Math.max(0.5, 1 + o.squash); this.mesh.rotation.set(0, az - this.root.rotation.y, page ? o.wall : 0); this.mesh.castShadow = !this.long && (!page || this.root.position.y < 0.3); this.mesh.scale.set(this.flip / Math.sqrt(s), s, 1); this.mesh.position.y = o.lift; this.mesh.updateMatrix();
    this.mesh.visible = !page || this.seen(cam); this.throwShadow(); if (!this.mesh.visible) return; // drawing a friend nobody sees is what makes close-ups slow to save
    const far = Math.max(0.6, Math.hypot(dx, dz, cam.position.y - p.y - 0.8)), need = (page ? (height * this.design.scale) / (2 * page) : (height * this.design.scale) / (2 * far * Math.tan((cam.fov * Math.PI) / 360))) / K, q = [0.25, 0.4, 0.6, 0.85].find(v => v >= need * 1.05) ?? 1.1, B = this.box, w = Math.round(B.w * q), h = Math.round(B.h * q), c = this.pen;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.map.dispose(); this.map = this.texture(); this.mat.map = this.map; if (this.shade) this.shade.material.uniforms.map.value = this.map; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(q, 0, 0, q, -B.x * q, -B.y * q);
    this.reaches(o.rim > 0.74, w, h); c.save(); if (o.tilt) { c.translate(MIDDLE, GROUND); c.rotate(-o.tilt * this.flip); c.translate(-MIDDLE, -GROUND); } if (round) { if (o.pot) inPot(c, o); round(c, o, this.t, this.view, butterfly); } else drawFlat(c, o, this.t, this.flip, this.design.key as FlatKey); c.restore(); this.map.needsUpdate = true; this.reached(tint);
  }
  /** The arm that goes over the rim of the tub, once more: in front of the water and the coconut, behind the near side of the glass. Its shape is drawn alone; the colours above the shoulder are those of the whole picture. */
  private arm?: { e: HTMLCanvasElement; pen: Pen; map: THREE.CanvasTexture; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> };
  private reaches(on: boolean, w: number, h: number) {
    REACH.on = false; REACH.pen = undefined; if (this.arm) this.arm.mesh.visible = false; if (!on) return; let a = this.arm;
    if (!a) { const e = document.createElement('canvas'), map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter; const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(this.mesh.geometry, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, toneMapped: false, fog: false, depthTest: false, depthWrite: false })); mesh.frustumCulled = false; mesh.renderOrder = 1; this.mesh.add(mesh); a = this.arm = { e, pen: e.getContext('2d', { willReadFrequently: true })!, map, mesh }; }
    if (a.e.width !== w || a.e.height !== h) { a.e.width = w; a.e.height = h; a.map.dispose(); } a.pen.setTransform(1, 0, 0, 1, 0, 0); a.pen.globalAlpha = 1; a.pen.globalCompositeOperation = 'source-over'; a.pen.clearRect(0, 0, w, h); REACH.pen = a.pen;
  }
  private reached(tint: number) { const a = this.arm; REACH.pen = undefined; if (!a || !REACH.on) return; const p = a.pen, y = Math.round(clamp(REACH.top, 0, a.e.height)); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; if (y > 0) { p.globalCompositeOperation = 'source-atop'; p.drawImage(this.canvas, 0, 0, a.e.width, y, 0, 0, a.e.width, y); p.globalCompositeOperation = 'source-over'; } a.map.needsUpdate = true; a.mesh.visible = true; a.mesh.material.color.set(tint); }
  /** The same drawing once more, dark and lying on the grass: it moves, jumps and lifts a paw at the very same moment. */
  private throwShadow() {
    if (!this.long || !this.mesh.visible) { if (this.shade) this.shade.visible = false; return; }
    if (!this.shade) {
      this.shade = new THREE.Mesh(this.mesh.geometry, new THREE.ShaderMaterial({ uniforms: { map: { value: this.map } }, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 at; uniform sampler2D map; void main() { gl_FragColor = vec4(texture2D(map, at).a); }' })); // only the outline counts, not the colours
      this.shade.matrixAutoUpdate = false; this.shade.frustumCulled = false;
    }
    this.root.updateMatrixWorld(true); this.shade.visible = true; const f = this.falls;
    this.shade.matrixWorld.set(1, f.x, 0, 0, 0, 0, 0, 0.01, 0, f.z, 1, 0, 0, 0, 0, 1).multiply(this.mesh.matrixWorld);
  }
  /** Is any of the drawing in the picture? With room to spare, for the shadow on the ground. */
  private seen(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld(); this.root.updateMatrixWorld(true); const { min, max } = (this.mesh.geometry.boundingBox ?? (this.mesh.geometry.computeBoundingBox(), this.mesh.geometry.boundingBox!)), m = this.mesh.matrixWorld;
    const corners = [[min.x, min.y], [min.x, max.y], [max.x, min.y], [max.x, max.y]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m)), at = [...corners, ...(this.long ? corners.map(v => new THREE.Vector3(v.x + v.y * this.falls.x, 0, v.z + v.y * this.falls.z)) : [])].map(v => v.project(cam)); if (at.some(v => v.z > 1)) return true;
    const xs = at.map(v => v.x), ys = at.map(v => v.y), l = Math.min(...xs), r = Math.max(...xs), b = Math.min(...ys), t = Math.max(...ys), w = (r - l) * 0.3, h = (t - b) * 0.15; return r + w > -1 && l - w < 1 && t + h > -1 && b - h < 1;
  }
  headCentre() { const o = this.pose, s = this.design.scale; if (this.design.key === 'chikku') return new THREE.Vector3(this.root.position.x, this.root.position.y + (1.03 - 0.42 * (o?.quad ?? 0) - 0.25 * (o?.lie ?? 0)) * s, this.root.position.z); if (MUMS.has(this.design.key)) return new THREE.Vector3(this.root.position.x, this.root.position.y + (1.14 - 0.72 * (o?.lie ?? 0) - 0.5 * Math.max(0, o?.dip ?? 0) - 0.06 * (o?.sit ?? 0)) * s, this.root.position.z); if (ROUND[this.design.key]) return new THREE.Vector3(this.root.position.x, this.root.position.y + (0.97 - 0.4 * (o?.lie ?? 0)) * s, this.root.position.z); return new THREE.Vector3(this.root.position.x, this.root.position.y + (1.1 - 0.48 * (o?.lie ?? 0) - 0.4 * (o?.dip ?? 0)) * s, this.root.position.z); }
  dispose() { this.arm?.map.dispose(); this.arm?.mesh.material.dispose(); this.map.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
