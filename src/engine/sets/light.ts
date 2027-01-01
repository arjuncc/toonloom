// Draws the sun of the long shadows and the sunbeams. Where they are is worked out in ../light.ts.
import * as THREE from 'three';
import { DESIGNS } from '../cast';
import { beamsAt, fall, longShadows, SUN } from '../light';
import { skyAt } from '../toys';
import type { Pic } from '../orchard';
import { clamp, lerp, type CharKey, type Scene } from '../types';
import { paper } from './life';

type Pen = CanvasRenderingContext2D; type P = [number, number]; const { sin, cos, PI } = Math, DOTS = 512, AWAY = 60;
const sheet = (draw: (c: Pen) => void) => { const e = document.createElement('canvas'); e.width = e.height = DOTS; const c = e.getContext('2d')!; c.translate(DOTS / 2, DOTS / 2); draw(c); const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; };
/** The soft light round it, the rays that turn slowly, and the round sun itself. It has no face: it is nobody. */
const glow = (c: Pen) => { const g = c.createRadialGradient(0, 0, 50, 0, 0, 256); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(0.35, 'rgba(255,238,160,.5)'); g.addColorStop(1, 'rgba(255,244,190,0)'); c.fillStyle = g; c.fillRect(-256, -256, 512, 512); };
const rays = (c: Pen) => { c.lineJoin = 'round'; for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * PI) / 6); const l = i % 2 ? 150 : 176; c.beginPath(); c.moveTo(-17, -104); c.quadraticCurveTo(-7, -l + 18, 0, -l); c.quadraticCurveTo(7, -l + 18, 17, -104); c.closePath(); c.fillStyle = 'rgb(255,206,74)'; c.strokeStyle = 'rgb(226,150,40)'; c.lineWidth = 7; c.stroke(); c.fill(); c.restore(); } };
const disc = (c: Pen) => { c.beginPath(); c.arc(0, 0, 92, 0, 7); const g = c.createRadialGradient(-26, -30, 8, 0, 0, 96); g.addColorStop(0, 'rgb(255,250,196)'); g.addColorStop(0.6, 'rgb(255,226,96)'); g.addColorStop(1, 'rgb(253,200,62)'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgb(226,150,40)'; c.lineWidth = 7; c.stroke(); c.beginPath(); c.ellipse(-36, -42, 24, 14, -0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); };

export class Sunlight {
  group = new THREE.Group(); private parts: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]; private back = paper(-2, true); private v = new THREE.Vector3();
  constructor() {
    this.parts = [glow, rays, disc].map((d, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sheet(d), transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = -3.9 + i * 0.1; m.frustumCulled = false; m.visible = false; return m; });
    this.cover.frustumCulled = false; this.cover.renderOrder = -3; this.cover.visible = false; this.dark.matrixWorldAutoUpdate = false; this.group.add(...this.parts, this.cover, this.back.mesh);
  }
  // All shadows are first drawn into a picture of their own, so that two of them on top of each other do not get darker, and then laid on the grass with soft edges.
  private mask = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false, generateMipmaps: false }); private dark = new THREE.Scene(); private cover = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { mask: { value: this.mask.texture }, dot: { value: new THREE.Vector2() }, strong: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 at; uniform sampler2D mask; uniform vec2 dot; uniform float strong; void main() { float a = texture2D(mask, at).r * 2., n = 2.; for (int i = 0; i < 12; i++) { float w = float(i) * .5236, r = mod(float(i), 2.) < .5 ? 1. : .55; a += texture2D(mask, at + dot * r * vec2(cos(w), sin(w))).r; n += 1.; } a /= n; if (a < .004) discard; gl_FragColor = vec4(.10, .25, .07, a * strong); }' }));
  shadows(r: THREE.WebGLRenderer, cam: THREE.Camera, list: THREE.Mesh[], strong: number, w: number, h: number) {
    this.cover.visible = list.length > 0; if (!list.length) return; if (this.mask.width !== w || this.mask.height !== h) this.mask.setSize(w, h);
    for (const m of [...this.dark.children]) if (!list.includes(m as THREE.Mesh)) this.dark.remove(m); for (const m of list) if (m.parent !== this.dark) this.dark.add(m);
    const before = r.getRenderTarget(), alpha = r.getClearAlpha(), colour = r.getClearColor(new THREE.Color()); r.setRenderTarget(this.mask); r.setClearColor(0, 0); r.clear(); r.render(this.dark, cam); r.setRenderTarget(before); r.setClearColor(colour, alpha);
    const u = this.cover.material.uniforms; u.dot.value.set((0.0022 * h) / w, 0.0022); u.strong.value = 0.44 * strong;
  }
  update(scene: Scene, t: number, cam: THREE.PerspectiveCamera, pic: Pic | undefined, who: { char: CharKey; x: number; z: number }[], w: number, h: number) {
    const long = pic ? longShadows(scene, t) : 0, at = SUN[scene.set], on = Math.max(long, pic && at && scene.things?.some(q => q.kind === 'sunshine') ? 1 - 0.85 * skyAt(scene, t).cloud : 0); this.back.used = false; for (const m of this.parts) m.visible = on > 0.01; if (!on || !pic || !at) { this.back.mesh.visible = false; return; } // 'sunshine': the sun is seen, without long shadows
    const k = (pic.far + AWAY) / pic.far / pic.s, eye = (pic.floor - pic.sky) / pic.s, pulse = 1 + 0.025 * sin(t * 1.7);
    this.parts.forEach((m, i) => { m.position.set((at[0] - pic.x) * k, eye + (pic.sky - at[1]) * k, -AWAY); m.scale.setScalar([4.6, 2.7, 2.7][i] * pic.s * k * (i === 1 ? pulse : 1)); m.rotation.z = i === 1 ? -t * 0.09 : 0; m.material.opacity = on; });
    for (const q of scene.things ?? []) if (q.kind === 'sunbeams') this.beams(scene, q, t, cam, who, w, h, on, this.parts[2].position);
    if (!this.back.used) this.back.mesh.visible = false;
  }
  /** Light comes down from the sun. Left and right of a friend it reaches the grass; in the middle the friend stops it, and there the shadow lies. */
  private beams(scene: Scene, q: NonNullable<Scene['things']>[number], t: number, cam: THREE.PerspectiveCamera, who: { char: CharKey; x: number; z: number }[], w: number, h: number, on: number, sun: THREE.Vector3) {
    const b = beamsAt(q, t, scene.duration); if (b.seen <= 0.01) return; const f = who.map(o => ({ o, d: Math.hypot(o.x - q.x, o.z - q.z) })).filter(o => o.d < 1.1).sort((a, c) => a.d - c.d)[0]?.o, x = f?.x ?? q.x, z = f?.z ?? q.z, s = f ? DESIGNS[f.char].scale : 1;
    const c = this.back.pen; cam.updateMatrixWorld(); if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; this.back.map.dispose(); } c.setTransform(1, 0, 0, 1, 0, 0); if (!this.back.used) { c.globalAlpha = 1; c.clearRect(0, 0, w, h); this.back.used = true; this.back.map.needsUpdate = true; this.back.mesh.visible = true; this.back.mesh.material.uniforms.deep.value = this.v.set(x, 0, z - 0.3).project(cam).z; }
    const spot = (px: number, py: number, pz: number): P => { const v = this.v.set(px, py, pz).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; }, S = spot(sun.x, sun.y, sun.z), one = spot(x + 1, 0, z)[0] - spot(x, 0, z)[0], size = q.size ?? 1, F = fall(scene.set); c.globalAlpha = b.seen * on; c.lineCap = c.lineJoin = 'round';
    const ray = (to: P, wide: number, hits: boolean, n: number) => {
      const d: P = [to[0] - S[0], to[1] - S[1]], l = Math.hypot(...d), u: P = [d[0] / l, d[1] / l], r: P = [-u[1], u[0]], from = 0.42 * one, end = lerp(from, l, b.down), a = 0.09 * one, e = lerp(a, wide, b.down); c.beginPath(); c.moveTo(S[0] + u[0] * from + r[0] * a, S[1] + u[1] * from + r[1] * a); c.lineTo(S[0] + u[0] * end + r[0] * e, S[1] + u[1] * end + r[1] * e); c.lineTo(S[0] + u[0] * end - r[0] * e, S[1] + u[1] * end - r[1] * e); c.lineTo(S[0] + u[0] * from - r[0] * a, S[1] + u[1] * from - r[1] * a); c.closePath();
      const g = c.createLinearGradient(S[0], S[1], to[0], to[1]); g.addColorStop(0, 'rgba(255,232,110,.75)'); g.addColorStop(1, 'rgba(255,240,140,.5)'); c.fillStyle = g; c.fill();
      for (let i = 0; i < 5; i++) { const v = (t * 0.42 + i / 5 + n * 0.07) % 1, p = lerp(from + 0.25 * one, l - 0.2 * one, v); if (p > end) continue; const m = 0.085 * one, o = Math.min(1, v * 6, (1 - v) * 6), px = S[0] + u[0] * p, py = S[1] + u[1] * p; c.beginPath(); c.moveTo(px - u[0] * m + r[0] * m, py - u[1] * m + r[1] * m); c.lineTo(px, py); c.lineTo(px - u[0] * m - r[0] * m, py - u[1] * m - r[1] * m); c.strokeStyle = `rgba(240,158,36,${0.95 * o})`; c.lineWidth = 0.045 * one; c.stroke(); }
      if (b.down >= 1 && !hits) { const k = clamp((b.u - 1.1) / 0.3, 0, 1), y = c.createRadialGradient(0, 0, 0, 0, 0, 1); y.addColorStop(0, 'rgba(255,248,170,.95)'); y.addColorStop(1, 'rgba(255,248,170,0)'); c.save(); c.translate(...to); c.scale(wide * 2.1 * k + 0.01, wide * 0.8 * k + 0.01); c.fillStyle = y; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
    };
    [-1.6, -0.95, 0.95, 1.6].forEach((o, i) => ray(spot(x + o * size + F.x * (i % 3 ? 0.95 : 0.6), 0, z + F.z * (i % 3 ? 0.95 : 0.6)), 0.2 * one, false, i)); [-0.24, 0.26].forEach((o, i) => ray(spot(x + o * s, 1.05 * s, z), 0.17 * one, true, i + 4));
  }
}
