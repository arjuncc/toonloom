// Draws one instant of a project onto an ordinary 2D canvas, subtitles included.
// Preview and export both call draw(), so what you see is what you save.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Character, type Design } from './character';
import { FlatCharacter } from './flat';
import { DESIGNS } from './cast';
import { evaluateActor, evaluateCamera, fadeAt, sceneAt, shown, speechOf, FOV, type ActorState, type CameraState, type Loudness } from './evaluate';
import { getSet, type SetView } from './sets';
import { uTime } from './sets/nature';
import { groundHeight } from './sets/ground';
import type { CharKey, Project, SetKey, Spot } from './types';

type Puppet = Character | FlatCharacter;
export class Stage {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 300);
  private sun = new THREE.DirectionalLight(); private fill = new THREE.HemisphereLight();
  private set?: SetView; private setKey?: SetKey;
  private pool = new Map<CharKey, Puppet[]>(); private onStage: { id: string; c: Puppet }[] = [];
  private w = 0; private h = 0;

  constructor() {
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.034; this.sun.shadow.radius = 5;
    Object.assign(this.sun.shadow.camera, { left: -8.5, right: 8.5, top: 7, bottom: -5, near: 0.5, far: 30 });
    this.scene.add(this.sun, this.sun.target, this.fill);
  }
  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  private useSet(k: SetKey) {
    if (k === this.setKey) return;
    if (this.set) this.scene.remove(this.set.group);
    const s = (this.set = getSet(k)); this.setKey = k; this.scene.add(s.group);
    this.sun.position.set(...s.sun.dir).multiplyScalar(1.4); this.sun.color.set(s.sun.color); this.sun.intensity = s.sun.power;
    this.fill.color.set(s.fill.sky); this.fill.groundColor.set(s.fill.ground); this.fill.intensity = s.fill.power; this.scene.environmentIntensity = s.env;
  }
  private place(states: { id: string; char: CharKey; s: ActorState }[], t: number) {
    const used = new Map<CharKey, number>(); this.onStage = [];
    for (const { id, char, s } of states) {
      const n = used.get(char) ?? 0; used.set(char, n + 1);
      const list = this.pool.get(char) ?? []; this.pool.set(char, list);
      if (!list[n]) { const d = DESIGNS[char]; list[n] = d.plan === 'flat' || d.plan === 'upright' ? new FlatCharacter(d) : new Character(d as Design); this.scene.add(list[n].root); }
      const c = list[n]; c.root.visible = true; c.root.position.set(s.x, s.y, s.z); c.root.rotation.y = s.heading; if (c instanceof FlatCharacter) c.still = Boolean(s.still); c.apply(s.pose, t); this.onStage.push({ id, c });
    }
    for (const [k, list] of this.pool) list.forEach((c, i) => { if (i >= (used.get(k) ?? 0)) c.root.visible = false; });
  }
  /** Renders the 3D picture. `free` replaces the project camera while framing by hand. */
  render(p: Project, t: number, loud?: Loudness, free?: CameraState): CameraState {
    const { scene: all, local } = sceneAt(p, t), scene = shown(all);
    this.useSet(scene.set); uTime.value = t; this.set!.update(t);
    this.place(scene.actors.map(a => ({ id: a.id, char: a.char, s: evaluateActor(a, scene, local, t, loud, speechOf(a, scene, p.cues, local, t)) })), t);
    const cam = free ?? evaluateCamera(scene, local, this.camera.aspect);
    this.camera.fov = cam.fov; this.camera.position.set(...cam.pos); this.camera.lookAt(...cam.look); this.camera.updateProjectionMatrix();
    for (const { c } of this.onStage) if (c instanceof FlatCharacter) c.face(this.camera, this.h, scene.set === 'room' ? 0xf2e3d2 : 0xffffff);
    this.renderer.render(this.scene, this.camera);
    return cam;
  }
  draw(ctx: CanvasRenderingContext2D, p: Project, t: number, loud?: Loudness, free?: CameraState, fades = true): CameraState {
    const { width: w, height: h } = ctx.canvas; this.resize(w, h);
    const cam = this.render(p, t, loud, free);
    ctx.globalAlpha = 1; ctx.drawImage(this.renderer.domElement, 0, 0, w, h);
    if (!free && fades) { const f = fadeAt(p, t); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, w, h); } }
    subtitles(ctx, p, t);
    return cam;
  }
  private ray(nx: number, ny: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(nx, ny), this.camera); return r; }
  /** Ground position under a point of the picture (-1..1 coordinates). */
  pickGround(nx: number, ny: number): Spot | null {
    if (!this.setKey) return null; const { origin: o, direction: d } = this.ray(nx, ny).ray;
    for (let s = 0.4, last = s; s < 40; last = s, s += 0.04) if (o.y + d.y * s < groundHeight(this.setKey, o.x + d.x * s, o.z + d.z * s)) { const q = (s + last) / 2; return { x: o.x + d.x * q, z: o.z + d.z * q }; }
    return null;
  }
  pickActor(nx: number, ny: number): string | null {
    const r = this.ray(nx, ny); let best: string | null = null, far = Infinity;
    for (const { id, c } of this.onStage) {
      const s = c.design.scale, p = c.root.position, balls = [new THREE.Sphere(new THREE.Vector3(p.x, p.y + 0.62 * s, p.z), 0.6 * s), new THREE.Sphere(c.headCentre(), 0.46 * s)];
      for (const ball of balls) { const hit = r.ray.intersectSphere(ball, new THREE.Vector3()); if (hit) { const d = hit.distanceTo(r.ray.origin); if (d < far) { far = d; best = id; } } }
    }
    return best;
  }
}

export function subtitles(ctx: CanvasRenderingContext2D, p: Project, t: number) {
  const cue = p.cues.find(c => t >= c.start && t < c.end); if (!cue?.text.trim()) return;
  const { width: w, height: h } = ctx.canvas, tall = h > w, size = tall ? w * 0.07 : h * 0.052, lh = size * 1.42;
  ctx.font = `700 ${size}px "Baloo Chettan 2", "Nirmala UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const lines: string[] = [];
  for (const para of cue.text.split('\n')) { let line = ''; for (const word of para.split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && ctx.measureText(next).width > w * (tall ? 0.8 : 0.86)) { lines.push(line); line = word; } else line = next; } lines.push(line); }
  lines.forEach((l, i) => { const y = h * (tall ? 0.8 : 0.945) - /* above the buttons and the caption that Reels and Shorts put over the picture */ (lines.length - 0.5 - i) * lh; ctx.strokeStyle = 'rgba(18,24,16,.92)'; ctx.lineWidth = size * 0.24; ctx.strokeText(l, w / 2, y); ctx.fillStyle = '#fff'; ctx.fillText(l, w / 2, y); });
}
