// The garden path and the old tree: places that are one big picture, with grey clouds when the scene asks for them.
import * as THREE from 'three';
import type { SetView } from './index';
import { heavens } from './mango';
import { OLDTREE, PATHWAY, type Pic } from '../orchard';
import { skyAt } from '../toys';
import { lerp, type Scene } from '../types';

interface View { view: SetView; ready: Promise<unknown> }
const made = new Map<string, View>();
function build(url: string, PIC: Pic): View {
  const old = made.get(url); if (old) return old; const g = new THREE.Group(), FAR = 60, k = (PIC.far + FAR) / PIC.far / PIC.s, EYE = (PIC.floor - PIC.sky) / PIC.s; let air: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  const paint = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthWrite: false }), wall = new THREE.Mesh(new THREE.PlaneGeometry(PIC.w * k, PIC.h * k), paint); wall.position.set((PIC.w / 2 - PIC.x) * k, EYE + (PIC.sky - PIC.h / 2) * k, -FAR); wall.renderOrder = -5; wall.frustumCulled = false; wall.visible = false; g.add(wall);
  const ready = new THREE.TextureLoader().loadAsync(url).then(m => { m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; paint.map = m; paint.needsUpdate = true; wall.visible = true; air = new THREE.Mesh(wall.geometry, heavens(m.image, PIC)); air.position.copy(wall.position); air.renderOrder = -4; air.frustumCulled = false; air.visible = false; g.add(air); window.dispatchEvent(new Event('picture-ready')); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(40, 13).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2c4a18, opacity: 0.32 })); shade.position.set(0, 0.004, -2.5); shade.receiveShadow = true; g.add(shade);
  const view: SetView = { group: g, sun: { dir: [-2.2, 7.5, 5.5], color: 0xfff4e0, power: 2.3 }, fill: { sky: 0xffffff, ground: 0xb8d890, power: 1.5 }, env: 0.4, update: () => {}, play: (scene: Scene, t: number) => { const s = skyAt(scene, t); paint.color.setRGB(lerp(1, 0.66, s.cloud), lerp(1, 0.72, s.cloud), lerp(1, 0.8, s.cloud)); shade.material.opacity = 0.32 * (1 - 0.6 * s.cloud); if (air) { air.visible = s.cloud > 0.005 || s.bow > 0.005; const u = air.material.uniforms; u.cloud.value = s.cloud; u.bow.value = s.bow; u.drift.value = t * 0.006; } } };
  const v = { view, ready }; made.set(url, v); return v;
}
export const pathway = () => build('/art/path.jpg', PATHWAY), oldTree = () => build('/art/oldtree.jpg', OLDTREE);
/** Done when the pictures have arrived. A video must not start before. */
export const pathReady = () => pathway().ready, oldTreeReady = () => oldTree().ready;
