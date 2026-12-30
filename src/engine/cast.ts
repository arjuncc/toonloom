// The cast. The cats live in cats.ts; Appu the squirrel is sculpted here.
import { KATHU, KITTU } from './cats';
import { cone, ellipsoid, type Field, type V3 } from './sdf';
import type { Design, Look, Part } from './character';
import type { CharKey } from './types';

const mirror = (p: V3): V3 => [-p[0], p[1], p[2]];
/** A pointed, slightly flattened ear with a hollow front. */
function ear(base: V3, h: number, w: number, lean: number, round = 0.018): { solid: Field; hollow: Field } {
  const c = Math.cos(lean), s = Math.sin(lean);
  const local = (f: Field): Field => (x, y, z) => { x -= base[0]; y -= base[1]; z -= base[2]; return f(x * c - y * s, x * s + y * c, z * 2.1) * 0.6; };
  return { solid: local(cone([0, -0.04, 0], [0, h, 0], w, round)), hollow: local(cone([0, 0.015, w * 0.95], [0, h * 0.86, w * 0.42], w * 0.78, round * 0.4)) };
}
const both = (bone: (s: 'l' | 'r') => string, k: number, make: (m: (p: V3) => V3, s: number) => Field): Part[] =>
  [{ bone: bone('l'), k, d: make(p => p, 1) }, { bone: bone('r'), k, d: make(mirror, -1) }];

/** A painted smile that opens into a dark interior with a tongue. */
const mouth = (y: number, z: number, w: number, noseY: number) => `
 if(P.z>${z.toFixed(3)}&&aux.x>.4){vec2 m=vec2(P.x,P.y-${y.toFixed(4)});float q=abs(m.x)/${w.toFixed(3)};float aa=fwidth(P.y)+.0012;
  float up=uSmile*.052*q*q-.011*sin(min(q*1.7,1.)*3.1416)*(1.-uMouth*.6);
  float lo=up-uMouth*.082*pow(max(1.-q*q*1.15,0.),.55);
  float in_=smoothstep(-aa,aa,up-m.y)*smoothstep(-aa,aa,m.y-lo)*step(.02,uMouth)*smoothstep(.99,.93,q);
  vec3 ins=mix(rgb(120.,28.,34.),rgb(48.,8.,14.),smoothstep(lo,up,m.y));
  float tg=length(vec2(m.x/(${w.toFixed(3)}*.62),(m.y-(lo-.004))/(.012+uMouth*.034)));ins=mix(rgb(236.,120.,128.),ins,smoothstep(.9,1.05,tg));
  ins=mix(ins,rgb(250.,248.,242.),smoothstep(.2,.4,uMouth)*smoothstep(-aa,aa,m.y-(up-.012))*step(q,.6));
  col=mix(col,ins,in_);rough=mix(rough,.4,in_);
  float ln=smoothstep(.0055+aa,.0035,abs(m.y-up))*smoothstep(1.02,.86,q);
  ln=max(ln,smoothstep(.004+aa,.002,abs(P.x))*step(up,m.y)*step(P.y,${noseY.toFixed(3)}));
  col=mix(col,rgb(70.,30.,24.),ln*.85);}
`;

// -------------------------------------------------------------------- squirrel
const sqJoints: Design['joints'] = {
  hips: { parent: null, pos: [0, 0.36, 0] }, spine: { parent: 'hips', pos: [0, 0.48, 0] }, chest: { parent: 'spine', pos: [0, 0.62, 0] },
  neck: { parent: 'chest', pos: [0, 0.74, 0.01] }, head: { parent: 'neck', pos: [0, 0.82, 0.02] }, jaw: { parent: 'head', pos: [0, 0.87, 0.2] },
  earL: { parent: 'head', pos: [0.17, 1.16, 0.0] }, earR: { parent: 'head', pos: [-0.17, 1.16, 0.0] },
  t0: { parent: 'hips', pos: [0, 0.27, -0.13] }, t1: { parent: 't0', pos: [0, 0.24, -0.3] }, t2: { parent: 't1', pos: [0, 0.36, -0.46] }, t3: { parent: 't2', pos: [0, 0.56, -0.54] }, t4: { parent: 't3', pos: [0, 0.76, -0.55] },
};
const sqLimb: Record<'f' | 'b', V3[]> = { f: [[0.13, 0.67, 0.03], [0.225, 0.54, 0.04], [0.225, 0.42, 0.13]], b: [[0.1, 0.33, 0.01], [0.145, 0.21, 0.07], [0.125, 0.075, 0.0]] };
for (const s of ['l', 'r'] as const) for (const f of ['f', 'b'] as const) sqLimb[f].forEach((p, i) => {
  sqJoints[`${f}${s}${i}`] = { parent: i ? `${f}${s}${i - 1}` : f === 'f' ? 'chest' : 'hips', pos: s === 'l' ? p : mirror(p) };
});
const sqEar = ear([0.185, 1.17, 0.0], 0.1, 0.092, 0.5, 0.055), sqEarR = ear([-0.185, 1.17, 0.0], 0.1, 0.092, -0.5, 0.055);
const sqParts: Part[] = [
  { bone: 'hips', k: 0.1, d: ellipsoid([0, 0.36, 0.01], [0.185, 0.17, 0.17]) },
  { bone: 'spine', k: 0.12, d: ellipsoid([0, 0.49, 0.015], [0.168, 0.17, 0.155]) },
  { bone: 'chest', k: 0.1, d: ellipsoid([0, 0.64, 0.0], [0.142, 0.13, 0.13]) },
  { bone: 'neck', k: 0.08, d: cone([0, 0.68, 0], [0, 0.84, 0.03], 0.11, 0.12) },
  { bone: 'head', k: 0.09, d: ellipsoid([0, 1.02, 0.04], [0.27, 0.225, 0.235]) },
  ...both(() => 'head', 0.09, m => ellipsoid(m([0.12, 0.93, 0.1]), [0.145, 0.115, 0.14])),
  { bone: 'head', k: 0.09, d: ellipsoid([0, 0.94, 0.25], [0.105, 0.075, 0.115]) },
  { bone: 'head', k: 0.02, d: ellipsoid([0, 0.985, 0.36], [0.034, 0.026, 0.024]) },
  { bone: 'jaw', k: 0.045, d: ellipsoid([0, 0.875, 0.24], [0.08, 0.042, 0.085]) },
  { bone: 'earL', k: 0.04, d: sqEar.solid }, { bone: 'earR', k: 0.04, d: sqEarR.solid },
  { bone: 'earL', k: 0.015, d: sqEar.hollow, cut: true }, { bone: 'earR', k: 0.015, d: sqEarR.hollow, cut: true },
  ...([['t0', [0, 0.3, -0.1], [0, 0.24, -0.3], 0.06, 0.075], ['t1', [0, 0.24, -0.3], [0, 0.36, -0.46], 0.075, 0.105], ['t2', [0, 0.36, -0.46], [0, 0.56, -0.54], 0.105, 0.135], ['t3', [0, 0.56, -0.54], [0, 0.76, -0.55], 0.135, 0.135], ['t4', [0, 0.76, -0.55], [0, 0.93, -0.5], 0.135, 0.05]] as [string, V3, V3, number, number][])
    .map(([bone, a, b, r1, r2]) => ({ bone, k: 0.05, d: cone(a, b, r1, r2) })),
  ...both(s => `f${s}0`, 0.05, m => cone(m([0.11, 0.67, 0.02]), m(sqLimb.f[1]), 0.066, 0.05)),
  ...both(s => `f${s}1`, 0.03, m => cone(m(sqLimb.f[1]), m(sqLimb.f[2]), 0.05, 0.042)),
  ...both(s => `f${s}2`, 0.03, m => ellipsoid(m([0.225, 0.4, 0.158]), [0.045, 0.045, 0.052])),
  ...[-1, 0, 1].flatMap(i => both(s => `f${s}2`, 0.015, m => cone(m([0.225 + i * 0.026, 0.39, 0.175]), m([0.225 + i * 0.034, 0.368, 0.215]), 0.019, 0.015))),
  ...both(s => `b${s}0`, 0.07, m => cone(m([0.09, 0.32, 0.01]), m(sqLimb.b[1]), 0.115, 0.085)),
  ...both(s => `b${s}1`, 0.05, m => cone(m(sqLimb.b[1]), m(sqLimb.b[2]), 0.08, 0.055)),
  ...both(s => `b${s}2`, 0.04, m => ellipsoid(m([0.13, 0.05, 0.07]), [0.068, 0.05, 0.13])),
  ...[-1, 0, 1].flatMap(i => both(s => `b${s}2`, 0.018, m => ellipsoid(m([0.13 + i * 0.04, 0.036, 0.185 - Math.abs(i) * 0.012]), [0.026, 0.03, 0.036]))),
];
const sqPaint = `
 float n=fbm(P*7.);float fine=fbm(vec3(P.x*46.,P.y*24.,P.z*30.));
 vec3 fur=mix(rgb(150.,98.,48.),rgb(186.,130.,70.),smoothstep(.25,.75,n))*(.84+.32*fine);
 vec3 cream=rgb(240.,222.,190.)*(.9+.16*fine);
 float body=1.-max(aux.x,max(aux.y,aux.z));
 float bs=max(smoothstep(.022,.010,abs(P.x)),smoothstep(.022,.010,abs(abs(P.x)-.082)));
 fur=mix(fur,cream,bs*smoothstep(-.03,-.08,P.z)*(1.-aux.y)*(1.-aux.z)*smoothstep(1.12,1.0,P.y));
 float w=smoothstep(.0,.05,P.z-.035-(n-.5)*.04)*smoothstep(.155,.115,abs(P.x))*(1.-aux.x)*(1.-aux.z);
 float mz=smoothstep(1.1,.92,length((vec2(P.x,P.y)-vec2(0.,.90))/vec2(.19,.085)))*smoothstep(.1,.18,P.z);
 w=mix(w,max(mz,smoothstep(.87,.83,P.y)*step(0.,P.z)),smoothstep(.3,.7,aux.x));
 w*=1.-smoothstep(.5,.9,aux.y);
 col=mix(fur,cream,w);
 float ey=smoothstep(1.25,.85,length((vec2(abs(P.x),P.y)-vec2(.125,1.025))/vec2(.105,.095)))*smoothstep(.05,.15,P.z)*aux.x;col=mix(col,rgb(104.,62.,28.),ey*.75);
 float cap=smoothstep(.055,.035,abs(P.x))*smoothstep(1.02,1.1,P.y)*aux.x;col=mix(col,rgb(112.,70.,34.),cap*.5);
 col=mix(col,mix(rgb(158.,96.,42.),rgb(206.,150.,86.),fbm(vec3(P.x*30.,P.y*8.,P.z*8.))),smoothstep(.4,.8,aux.z));
 col=mix(col,rgb(214.,150.,120.),aux.w*.8);
 float ns=length((P-vec3(0.,.988,.375))/vec3(.036,.026,.034));float isN=smoothstep(1.1,.95,ns);col=mix(col,rgb(58.,34.,30.),isN);rough=mix(rough,.3,isN);
 float ck=exp(-pow(length((vec2(abs(P.x),P.y)-vec2(.17,.915))/vec2(.055,.036)),2.))*smoothstep(.05,.15,P.z)*aux.x;col=mix(col,rgb(255.,130.,110.),ck*uBlush);
 ${mouth(0.908, 0.17, 0.1, 0.97)}
`;

export const DESIGNS: Record<CharKey, Design | Look> = {
  kathu: KATHU, kittu: KITTU,
  minnu: { key: 'minnu', plan: 'flat', scale: 1, headTop: 1.55, headMid: 1.1 }, // drawn in flat.ts, like the next three
  mittu: { key: 'mittu', plan: 'flat', scale: 1, headTop: 1.5, headMid: 1.07 }, // the puppy, drawn in flatpup.ts
  malu: { key: 'malu', plan: 'flat', scale: 1.25, headTop: 1.55, headMid: 1.12 }, july: { key: 'july', plan: 'flat', scale: 1.25, headTop: 1.62, headMid: 1.12 }, // the grown-ups, drawn in flatmum.ts
  kunju: { key: 'kunju', plan: 'flat', scale: 0.66, headTop: 1.45, headMid: 0.97 }, // the chick, drawn in flatchick.ts
  chikku: { key: 'chikku', plan: 'flat', scale: 1.01, headTop: 1.38, headMid: 1.02 }, // the squirrel, drawn in flatchikku.ts
  kakkachan: { key: 'kakkachan', plan: 'flat', scale: 1.04, headTop: 1.4, headMid: 1.06 }, // the crow, drawn in flatcrow.ts
  kathu2d: { key: 'kathu2d', plan: 'flat', scale: 1, headTop: 1.55, headMid: 1.1 }, kittu2d: { key: 'kittu2d', plan: 'flat', scale: 0.86, headTop: 1.55, headMid: 1.1 }, appu2d: { key: 'appu2d', plan: 'upright', scale: 0.84, headTop: 1.5, headMid: 1.1 },
  appu: {
    key: 'appu', plan: 'biped', scale: 0.86, joints: sqJoints, parts: sqParts,
    limbs: (['fl', 'fr', 'bl', 'br'] as const).map(foot => ({ foot, bones: [`${foot}0`, `${foot}1`, `${foot}2`], pole: foot[0] === 'f' ? [foot[1] === 'l' ? 0.7 : -0.7, -0.35, -0.6] : [foot[1] === 'l' ? 0.35 : -0.35, 0, 1] })),
    bounds: [[-0.42, -0.06, -0.74], [0.42, 1.38, 0.46]],
    eye: { pos: [0.118, 1.03, 0.205], r: [0.08, 0.09, 0.075], yaw: 0.34, iris: [150, 92, 44], iris2: [64, 32, 14], lid: [150, 98, 50], under: [196, 150, 96] },
    paint: sqPaint, fuzz: 0.6, headTop: 1.28, headMid: 1.0,
  },
};
