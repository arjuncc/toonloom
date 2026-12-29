// The heads of the flat 2D friends, without eyes, brows and mouth (those move). Each is
// painted once, the same size and with the face in the same place as Minnu's picture.
import { INK, FUR, STRIPE, WHITE, LIGHT, SHADE, SKINS, along, area, dress, ink, inside, trace, type P, type Pen } from './flatpen';

const PINK = 'rgb(250,190,172)', ROSE = 'rgb(232,150,130)';
function canvas(who: keyof typeof SKINS, draw: (c: Pen) => void) {
  const k = document.createElement('canvas'); k.width = 1344; k.height = 1212; const c = k.getContext('2d', { willReadFrequently: true })!; dress(SKINS[who]); draw(c); return k;
}
const fill = (c: Pen, p: P[], colour: string, w = 16) => { area(c, p, colour); c.beginPath(); trace(c, p, true); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
/** An ear: its outline and the hollow inside. */
function ear(c: Pen, edge: P[], hollow: P[], dark: P[], pale: string, deep: string) {
  fill(c, edge, FUR); inside(c, () => trace(c, edge, true), () => along(c, edge.slice(1, 5), 40, LIGHT, false));
  area(c, hollow, pale); inside(c, () => trace(c, hollow, true), () => area(c, dark, deep)); c.beginPath(); trace(c, hollow, true); c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
}
function nose(c: Pen, colour: string, shine: string, s = 1) {
  const n = ([[482, 848], [500, 830], [545, 826], [592, 832], [608, 852], [592, 878], [562, 902], [542, 906], [520, 900], [494, 874]] as P[]).map(p => [545 + (p[0] - 545) * s, 866 + (p[1] - 866) * s] as P);
  fill(c, n, colour, 11); inside(c, () => trace(c, n, true), () => { c.beginPath(); c.ellipse(536, 842, 38 * s, 13 * s, 0.05, 0, 7); c.fillStyle = shine; c.fill(); });
}
const whiskers = (c: Pen, colour: string) => { for (const w of [[[430, 880], [300, 850], [180, 846], [52, 868]], [[375, 900], [260, 902], [160, 920], [70, 958]], [[372, 936], [270, 966], [170, 1022]], [[676, 902], [790, 890], [920, 900], [1070, 940]], [[758, 930], [880, 952], [1030, 1022]], [[755, 978], [840, 1020], [915, 1084]]] as P[][]) ink(c, w, 5, 0.2, 0.6, colour); };
const soft = (c: Pen, skull: P[]) => inside(c, () => trace(c, skull, true), () => { const low = skull.findIndex(p => p[1] > 900); along(c, skull.slice(0, 4), 56, LIGHT, false); along(c, skull.slice(low < 9 ? 4 : low, low < 9 ? 13 : low + 8), 92, SHADE); });

const SKULL: P[] = [[480, 236], [660, 208], [850, 236], [1036, 338], [1164, 492], [1222, 650], [1238, 770], [1290, 836, 1], [1222, 842, 1], [1262, 920, 1], [1186, 908, 1], [1196, 984, 1], [1120, 1016], [1010, 1092], [850, 1152], [650, 1178], [450, 1152], [276, 1080], [170, 994], [128, 958, 1], [146, 906, 1], [56, 888, 1], [104, 830, 1], [34, 786, 1], [90, 740], [106, 640], [172, 480], [300, 334]];
const LEFT: P[] = [[150, 560], [98, 400], [84, 230], [104, 70], [142, 18], [205, 36], [360, 128], [510, 250], [330, 420]];
const LEFTIN: P[] = [[182, 470], [140, 360], [126, 230], [140, 104], [166, 66], [250, 120], [330, 210], [372, 300], [280, 400]];
const RIGHT: P[] = [[890, 268], [1040, 150], [1215, 58], [1272, 58], [1310, 120], [1330, 280], [1306, 450], [1240, 640], [1080, 480]];
const RIGHTIN: P[] = [[1008, 350], [1066, 236], [1160, 146], [1244, 106], [1276, 160], [1290, 290], [1262, 430], [1204, 570], [1110, 470]];
/** Kathu and Kittu: a round face with a white blaze that runs up between the eyes. */
function kitten(c: Pen, young: boolean) {
  const pale = young ? 'rgb(226,222,236)' : 'rgb(250,243,238)', deep = young ? 'rgb(190,186,208)' : 'rgb(232,205,192)'; // white inside, as in the film
  ear(c, LEFT, LEFTIN, [[250, 100], [300, 230], [230, 300], [230, 470], [420, 470], [420, 200]], pale, deep);
  ear(c, RIGHT, RIGHTIN, [[1170, 120], [1120, 250], [1180, 330], [1180, 560], [980, 480], [980, 260]], pale, deep);
  // fluff at the inner edge of the ears, as in the drawing of Minnu
  for (const p of [[[372, 250], [300, 196, 1], [318, 262, 1], [226, 238, 1], [272, 306, 1], [188, 318, 1], [246, 366, 1], [186, 410, 1], [270, 440], [420, 380]], [[1000, 250], [1090, 206, 1], [1066, 272, 1], [1160, 262, 1], [1108, 330, 1], [1196, 352, 1], [1128, 398, 1], [1196, 452, 1], [1110, 480], [960, 380]]] as P[][]) { area(c, p, LIGHT); ink(c, p.slice(0, 9), 8, 0.2, 0.2); }
  fill(c, SKULL, FUR);
  inside(c, () => trace(c, SKULL, true), () => {
    // darker fur on the brow, as if brushed back
    for (const p of [[[430, 250], [400, 350], [330, 450], [345, 460], [440, 390], [500, 300], [520, 220]], [[700, 200], [716, 310], [690, 430], [704, 438], [762, 350], [800, 240], [800, 200]], [[930, 260], [930, 360], [900, 470], [916, 476], [980, 400], [1010, 330], [1000, 290]]] as P[][]) area(c, p, STRIPE);
    area(c, [[60, 850], [170, 868], [280, 872], [380, 846], [456, 770], [496, 660], [522, 540], [552, 430], [590, 356, 1], [622, 440], [642, 550], [660, 660], [694, 772], [770, 868], [900, 916], [1040, 916], [1170, 880], [1300, 850], [1300, 1250], [40, 1250]], WHITE);
    for (const p of [[[84, 872], [150, 850, 1], [168, 876, 1], [226, 858, 1], [250, 884]], [[1230, 872], [1160, 868, 1], [1140, 896, 1], [1080, 890, 1], [1056, 926]]] as P[][]) area(c, [...p, [p[4][0], p[4][1] + 50], [p[0][0], p[0][1] + 50]], WHITE);
  });
  soft(c, SKULL); c.beginPath(); trace(c, SKULL, true); c.strokeStyle = INK; c.lineWidth = 16; c.stroke();
  for (const [a, b] of [[[430, 262], [505, 232]], [[905, 262], [882, 282]]] as [P, P][]) ink(c, [a, b], 12, 0.3, 0.6);
  if (young) { const t: P[] = [[590, 214], [566, 150], [578, 92, 1], [630, 150], [648, 70, 1], [690, 146], [752, 108, 1], [730, 170], [724, 214]]; area(c, [...t, [700, 250], [620, 250]], FUR); ink(c, t, 14); }
  nose(c, 'rgb(240,132,140)', 'rgb(252,178,180)'); ink(c, [[520, 790], [548, 782], [584, 790]], 5, 0.4, 0.4, 'rgb(206,190,184)');
  whiskers(c, young ? 'rgb(120,118,150)' : 'rgb(172,117,86)');
}
/** Appu the squirrel: full cheeks, small round ears and three stripes over the head. */
function squirrel(c: Pen) {
  const skull: P[] = [[450, 262], [650, 224], [870, 258], [1050, 366], [1168, 520], [1236, 690], [1252, 850], [1190, 990], [1050, 1086], [860, 1150], [650, 1180], [440, 1152], [250, 1080], [116, 970], [68, 830], [88, 680], [152, 515], [276, 358]];
  const round = (x: number, y: number, r: number, tilt: number): P[] => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, u = Math.cos(a) * r * 0.84, v = Math.sin(a) * r; return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)] as P; });
  for (const [x, y, r, a] of [[276, 262, 168, -0.32], [1056, 288, 176, 0.36]]) { fill(c, round(x, y, r, a), FUR); const h = round(x, y + 14, r * 0.62, a); area(c, h, PINK); inside(c, () => trace(c, h, true), () => area(c, round(x + (x < 600 ? 40 : -40), y + 50, r * 0.6, a), ROSE)); }
  fill(c, skull, FUR);
  inside(c, () => trace(c, skull, true), () => {
    area(c, [[610, 200], [612, 330], [626, 470], [650, 560, 1], [676, 470], [694, 330], [700, 200]], STRIPE);
    area(c, [[440, 230], [428, 340], [410, 450], [420, 456], [474, 370], [508, 220]], STRIPE); area(c, [[820, 230], [850, 350], [896, 456], [906, 450], [908, 350], [890, 240]], STRIPE);
    area(c, [[40, 800], [150, 850], [270, 880], [380, 866], [450, 800], [500, 740], [556, 716], [620, 742], [680, 810], [770, 880], [900, 916], [1060, 900], [1290, 830], [1300, 1250], [20, 1250]], WHITE);
  });
  soft(c, skull); c.beginPath(); trace(c, skull, true); c.strokeStyle = INK; c.lineWidth = 16; c.stroke();
  nose(c, 'rgb(92,52,34)', 'rgb(160,108,84)', 1.12); whiskers(c, 'rgb(172,117,86)');
}
export const HEADS = { kathu2d: () => canvas('kathu2d', c => kitten(c, false)), kittu2d: () => canvas('kittu2d', c => kitten(c, true)), appu2d: () => canvas('appu2d', squirrel) };
