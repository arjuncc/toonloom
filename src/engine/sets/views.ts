// The garden path and the old tree: places that are one big picture, with grey clouds when the scene asks for them.
import * as THREE from 'three';
import type { SetView } from './index';
import { heavens } from './mango';
import { OLDTREE, PATHWAY, ROCKS, SHORE, UNDERWATER, type Pic } from '../orchard';
import { flow, waters } from './river';
import { skyAt } from '../toys';
import { lerp, type Scene } from '../types';

interface View { view: SetView; ready: Promise<unknown> }
const made = new Map<string, View>();
/** The picture seen through water that moves: it sways a little, and the sunlight wanders through it. */
const deep = () => new THREE.ShaderMaterial({ depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, t: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 at; uniform sampler2D map; uniform float t; uniform vec3 tint;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main() { vec2 p = vec2(at.x, 1. - at.y); float high = 1. - smoothstep(.1, .75, p.y); vec2 off = vec2(sin(p.y * 34. + t * 1.1) + .5 * sin(p.y * 61. - t * 1.5), .5 * sin(p.x * 25. + t * .9)) * mix(.00022, .0011, high); vec4 c = texture2D(map, clamp(at + off, 0., 1.));
      float a = (p.x - .56) / (p.y + .3), r = smoothstep(.52, .88, n(vec2(a * 11. + t * .16, t * .22)) * .7 + n(vec2(a * 23. - t * .1, 5. + t * .3)) * .35); c.rgb += vec3(.62, .78, .6) * r * .15 * (1. - smoothstep(.5, .95, p.y));
      float q = abs(n(p * vec2(26., 44.) + vec2(t * .35, t * .2)) - n(p * vec2(23., 39.) + vec2(9. - t * .3, t * .25))); c.rgb += vec3(.7, .66, .42) * smoothstep(.09, .0, q) * .1 * smoothstep(.72, .86, p.y); gl_FragColor = vec4(c.rgb * tint, 1.);
      #include <colorspace_fragment>
    }` });
function build(url: string, PIC: Pic, wet?: 'flows' | 'deep'): View {
  const old = made.get(url); if (old) return old; const g = new THREE.Group(), FAR = 60, k = (PIC.far + FAR) / PIC.far / PIC.s, EYE = (PIC.floor - PIC.sky) / PIC.s; let air: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  const living = wet === 'flows' ? flow(PIC) : wet === 'deep' ? deep() : undefined, paint = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthWrite: false }), wall = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(PIC.w * k, PIC.h * k), living ?? paint); wall.position.set((PIC.w / 2 - PIC.x) * k, EYE + (PIC.sky - PIC.h / 2) * k, -FAR); wall.renderOrder = -5; wall.frustumCulled = false; wall.visible = false; g.add(wall);
  const ready = new THREE.TextureLoader().loadAsync(url).then(m => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; if (living) { living.uniforms.map.value = m; if (wet === 'flows') living.uniforms.wet.value = new THREE.CanvasTexture(waters(m.image, PIC, (PIC.sky + 10) / 2, 30, 5)); } else { paint.map = m; paint.needsUpdate = true; } wall.visible = true; air = new THREE.Mesh(wall.geometry, heavens(m.image, PIC)); air.position.copy(wall.position); air.renderOrder = -4; air.frustumCulled = false; air.visible = false; g.add(air); window.dispatchEvent(new Event('picture-ready')); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(40, 13).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2c4a18, opacity: 0.32, depthWrite: false })); /* it must not hide the soles, which are drawn a little below the ground line */ shade.renderOrder = -1; shade.position.set(0, 0.004, -2.5); shade.receiveShadow = true; g.add(shade);
  const view: SetView = { group: g, sun: { dir: [-2.2, 7.5, 5.5], color: 0xfff4e0, power: 2.3 }, fill: { sky: 0xffffff, ground: 0xb8d890, power: 1.5 }, env: 0.4, update: t => { if (living) living.uniforms.t.value = t; }, play: (scene: Scene, t: number) => { const s = skyAt(scene, t); paint.color.setRGB(lerp(1, 0.66, s.cloud), lerp(1, 0.72, s.cloud), lerp(1, 0.8, s.cloud)); if (living) (living.uniforms.tint.value as THREE.Color).copy(paint.color); shade.material.opacity = 0.32 * (1 - 0.6 * s.cloud); if (air) { air.visible = s.cloud > 0.005 || s.bow > 0.005; const u = air.material.uniforms; u.cloud.value = s.cloud; u.bow.value = s.bow; u.drift.value = t * 0.006; } } };
  const v = { view, ready }; made.set(url, v); return v;
}
export const pathway = () => build('/art/path.jpg', PATHWAY), oldTree = () => build('/art/oldtree.jpg', OLDTREE), shore = () => build('/art/shore.jpg', SHORE, 'flows'), underwater = () => build('/art/underwater.jpg', UNDERWATER, 'deep'), rockyHill = () => build('/art/rocks.jpg', ROCKS);
/** Done when the pictures have arrived. A video must not start before. */
export const pathReady = () => pathway().ready, oldTreeReady = () => oldTree().ready, shoreReady = () => shore().ready, underwaterReady = () => underwater().ready, rocksReady = () => rockyHill().ready;
