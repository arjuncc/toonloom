// A standard lit material whose colour is painted by a snippet of shader code.
// The snippet sees P (resting position), N (resting normal), WP (world position)
// and aux (vec4 per-vertex data); it sets col, and may change rough and glow.
import * as THREE from 'three';

export const NOISE = /* glsl */ `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s/.9375;}
vec3 rgb(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
`;

export interface PaintOptions extends THREE.MeshStandardMaterialParameters {
  paint: string; head?: string; uniforms?: Record<string, THREE.IUniform>;
  move?: string;  // vertex snippet, may change `transformed`; sees P, aux
  turn?: string;  // goes with move: vertex snippet that turns `objectNormal` the same way
  fuzz?: number;  // soft light on the edges, like short fur
  aux?: boolean; ao?: boolean;
  rest?: boolean; // the surface changes shape: P comes from the attribute aRest
}
const SHADOW_KEYS = new WeakMap<THREE.Material, THREE.Material>();

export function painted(o: PaintOptions): THREE.MeshStandardMaterial {
  const { paint, head = '', uniforms = {}, move = '', turn = '', fuzz = 0, aux = false, ao = false, rest = false, ...std } = o;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...std });
  const all: Record<string, THREE.IUniform> = { ...uniforms, uFuzz: { value: fuzz } };
  const vertexHead = `varying vec3 vP;varying vec3 vN0;varying vec3 vWP;varying vec4 vAux;varying float vAo;\n${aux ? 'attribute vec4 aAux;' : ''}\n${ao ? 'attribute float aAo;' : ''}\n${rest ? 'attribute vec3 aRest;' : ''}\n${NOISE}\n${head}\n#include <common>`;
  const vertexMove = `#include <begin_vertex>\n{vec3 P=position;vec4 aux=${aux ? 'aAux' : 'vec4(0.)'};${move}}`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, all);
    s.vertexShader = s.vertexShader.replace('#include <common>', vertexHead)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{vec3 P=position;vec4 aux=${aux ? 'aAux' : 'vec4(0.)'};${turn}}\nvN0=objectNormal;`)
      .replace('#include <begin_vertex>', `${vertexMove}\nvP=${rest ? 'aRest' : 'position'};vAux=${aux ? 'aAux' : 'vec4(0.)'};vAo=${ao ? 'aAo' : '1.'};`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWP=(modelMatrix*q).xyz;}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN0;varying vec3 vWP;varying vec4 vAux;varying float vAo;uniform float uFuzz;float gRough;vec3 gGlow;\n${NOISE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 P=vP;vec3 N=normalize(vN0);vec3 WP=vWP;vec4 aux=vAux;vec3 col=diffuseColor.rgb;float rough=roughness;vec3 glow=vec3(0.);\n${paint}\ndiffuseColor.rgb=col*mix(.45,1.,vAo);gRough=rough;gGlow=glow;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace('#include <opaque_fragment>', `{float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);outgoingLight+=diffuseColor.rgb*rim*uFuzz+gGlow;}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => paint + head + move + aux + ao + rest;
  if (move) { // shadows must move with the surface
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: std.side });
    d.onBeforeCompile = s => {
      Object.assign(s.uniforms, all);
      s.vertexShader = s.vertexShader.replace('#include <common>', vertexHead).replace('#include <begin_vertex>', vertexMove);
    };
    d.customProgramCacheKey = () => 'depth' + head + move + aux;
    SHADOW_KEYS.set(m, d);
  }
  return m;
}
export const shadowMaterial = (m: THREE.Material) => SHADOW_KEYS.get(m);

export function toGeometry(d: { position: Float32Array; normal: Float32Array; ao: Float32Array; index: Uint32Array }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 3));
  g.setAttribute('aAo', new THREE.BufferAttribute(d.ao, 1));
  g.setIndex(new THREE.BufferAttribute(d.index, 1));
  return g;
}
