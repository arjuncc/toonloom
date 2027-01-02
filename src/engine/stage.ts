// Draws one instant of a project onto an ordinary 2D canvas, subtitles included.
// Preview and export both call draw(), so what you see is what you save.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Character, type Design } from './character';
import { FlatCharacter } from './flat';
import { DESIGNS } from './cast';
import { evaluateActor, evaluateCamera, fadeAt, sceneAt, shown, speechOf, FOV, type ActorState, type CameraState, type Loudness } from './evaluate';
import { getSet, type SetView } from './sets';
import { frame } from './sets/mango';
import { picOf } from './orchard';
import { Things } from './sets/things';
import { rain, SHELTER, Toys } from './sets/toys';
import { Brook, flutterTalk } from './sets/brook';
import { daylight, Life, stages } from './sets/life';
import { Shine } from './sets/shine';
import { Pond } from './sets/pond';
import { echoes } from './sets/echo';
import { evening, fireflies } from './sets/firefly';
import { Floating } from './sets/float';
import { above, flying, Paint } from './sets/paint';
import { Seats } from './sets/seat';
import { Water } from './sets/water';
import { Breezes } from './sets/breeze';
import { Hollows } from './sets/hollow';
import { Lenses } from './sets/lens';
import { Mimosas } from './sets/mimosa';
import { Beans } from './sets/bean';
import { Sunlight } from './sets/light';
import { fall, longShadows } from './light';
import { paleAt, skyAt } from './toys';
import { uTime } from './sets/nature';
import { groundHeight } from './sets/ground';
import type { CharKey, Project, Scene, SetKey, Spot } from './types';

type Puppet = Character | FlatCharacter;
export class Stage {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 300);
  private sun = new THREE.DirectionalLight(); private fill = new THREE.HemisphereLight();
  private set?: SetView; private setKey?: SetKey;
  private pool = new Map<CharKey, Puppet[]>(); private onStage: { id: string; c: Puppet }[] = [];
  private things = new Things(); private toys = new Toys(); private brook = new Brook(); private life = new Life(); private sunlight = new Sunlight(); private shine = new Shine(); private pond = new Pond(); private paint = new Paint(); private seats = new Seats(); private water = new Water(); private floating = new Floating(); private breezes = new Breezes(); private hollows = new Hollows(); private lenses = new Lenses(); private mimosas = new Mimosas(); private beans = new Beans(); private now?: { scene: Scene; t: number; half: number };
  private w = 0; private h = 0;

  constructor() {
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.scene.add(this.things.group, this.toys.group, this.brook.group, this.life.group, this.sunlight.group, this.shine.group, this.pond.group, this.paint.group, this.seats.group, this.water.group, this.floating.group, this.breezes.group, this.hollows.group, this.lenses.group, this.mimosas.group, this.beans.group);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.034; this.sun.shadow.radius = 5;
    Object.assign(this.sun.shadow.camera, { left: -8.5, right: 8.5, top: 7, bottom: -5, near: 0.5, far: 30 });
    this.scene.add(this.sun, this.sun.target, this.fill);
  }
  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  private useSet(k: SetKey) {
    if (k === this.setKey) { if (this.set!.group.parent !== this.scene) this.scene.add(this.set!.group); return; } // every place exists once: a second stage at work (two videos being saved) may have borrowed it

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
    this.useSet(scene.set); uTime.value = t; this.set!.update(t); this.set!.play?.(scene, local);
    const all_ = scene.actors.map(a => ({ id: a.id, char: a.char, s: evaluateActor(a, scene, local, t, loud, speechOf(a, scene, p.cues, local, t)) })); this.place(all_, t);
    const cam = free ?? evaluateCamera(scene, local, this.camera.aspect);
    this.camera.fov = cam.fov; this.camera.position.set(...cam.pos); this.camera.lookAt(...cam.look); this.camera.updateProjectionMatrix();
    const pic = picOf(scene.set), drawn = pic ? frame(this.camera, cam.look, Math.hypot(...cam.look.map((v, i) => v - cam.pos[i])) * Math.tan((cam.fov * Math.PI) / 360), this.camera.aspect, pic) : 0; // this place is one big drawing: the camera moves inside it
    const grey = skyAt(scene, local).cloud, tint = grey ? new THREE.Color(1 - 0.13 * grey, 1 - 0.09 * grey, 1 - 0.05 * grey).getHex(THREE.LinearSRGBColorSpace) : 0xffffff, eye = drawn ? null : this.camera.position; this.now = { scene, t: local, half: drawn };
    this.things.update(scene, local, eye); this.toys.update(scene, local, eye, all_.map(({ char, s }) => ({ char, x: s.x, y: s.y, z: s.z, heading: s.heading, pose: s.pose, scale: DESIGNS[char].scale })), tint, pic); this.brook.update(scene, local, tint, scene.things?.some(q => q.kind === 'butterfly') ? flutterTalk(loud, p.cues, t) : 0); this.life.update(scene, local, tint, this.camera, this.w, this.h, loud, p.cues, t);
    const long = pic ? longShadows(scene, local) : 0, F = fall(scene.set), d = long ? [-F.x, 1, -F.z].map(v => (v * 9.5) / Math.hypot(F.x, 1, F.z)) as [number, number, number] : this.set!.sun.dir; this.sun.position.set(...d).multiplyScalar(1.4); // things that throw a shadow of the old kind throw it the same way
    this.sunlight.update(scene, local, this.camera, pic, all_.map(({ char, s }) => ({ char, x: s.x, z: s.z })), this.w, this.h);
    this.pond.update(scene, local, tint, this.camera, this.w, this.h, loud, p.cues, t);
    this.shine.update(scene, local, tint, this.camera, all_, this.w, this.h); this.paint.update(scene, local, tint, this.camera.position); this.seats.update(scene, local, tint); this.water.update(scene, local, tint, this.camera.position); this.floating.update(scene, local, tint, this.camera.position); this.breezes.update(scene, local, tint, this.camera.position); this.hollows.update(scene, local, tint); this.mimosas.update(scene, local, tint); this.beans.update(scene, local, tint);
    for (const { c } of this.onStage) if (c instanceof FlatCharacter) { c.long = long; c.falls = F; }
    // the round bowl shows once more, larger, what stands behind it
    const light = scene.set === 'room' ? 0xf2e3d2 : tint; this.lenses.update(scene, local, tint, this.camera, this.renderer.domElement, (z, zoom) => { const front = this.onStage.filter(o => o.c.root.position.z > z); for (const o of front) o.c.root.visible = false; for (const { c } of this.onStage) if (c instanceof FlatCharacter && c.root.visible) c.face(this.camera, drawn ? this.h : this.h * zoom, light, drawn ? drawn / zoom : 0); this.renderer.render(this.scene, this.camera); for (const o of front) o.c.root.visible = true; });
    for (const { c } of this.onStage) if (c instanceof FlatCharacter) c.face(this.camera, this.h, scene.set === 'room' ? 0xf2e3d2 : tint, drawn);
    this.sunlight.shadows(this.renderer, this.camera, this.onStage.flatMap(({ c }) => (long && c instanceof FlatCharacter && c.shade?.visible ? [c.shade] : [])), long, this.w, this.h);
    this.renderer.render(this.scene, this.camera);
    return cam;
  }
  draw(ctx: CanvasRenderingContext2D, p: Project, t: number, loud?: Loudness, free?: CameraState, fades = true): CameraState {
    const { width: w, height: h } = ctx.canvas; this.resize(w, h);
    const cam = this.render(p, t, loud, free);
    ctx.globalAlpha = 1; ctx.drawImage(this.renderer.domElement, 0, 0, w, h); this.weather(ctx, t); const n = this.now!, pale = paleAt(n.scene, n.t), show = n.scene.things?.find(q => q.kind === 'lifecycle'); const v = new THREE.Vector3(), at = (x: number, y: number, z: number): [number, number] => { v.set(x, y, z).project(this.camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; }; daylight(ctx, n.scene, n.t); evening(ctx, n.scene, n.t, at, picOf(n.scene.set)); fireflies(ctx, n.scene, n.t, at); echoes(ctx, n.scene, n.t, at); flying(ctx, n.scene, n.t, at); if (!free) above(ctx, n.scene, n.t); if (show && !free) stages(ctx, n.t - (show.show?.start ?? 0), show.show?.sec ?? n.scene.duration, t); if (pale > 0.004) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = pale; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } if (n.scene.dream) dream(ctx); if (n.scene.title && n.t > n.scene.title.start) lettering(ctx, n.scene.title.text, n.t - n.scene.title.start);
    if (!free && fades) { const f = fadeAt(p, t); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, w, h); } }
    if (!p.hideSubtitles) subtitles(ctx, p, t);
    return cam;
  }
  private weather(ctx: CanvasRenderingContext2D, t: number) { // the rain in front of everything, but not under Chikku's leaf
    const n = this.now; if (!n || n.scene.set !== 'mango') return; const { rain: hard } = skyAt(n.scene, n.t); if (hard < 0.02) return;
    const at = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(this.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, by = this.onStage.find(o => o.c instanceof FlatCharacter && o.c.pose.leaf > 0.6)?.c.root;
    const s = by && Math.sin(by.rotation.y) < 0 ? -1 : 1, a = by && at(by.position.x + (s > 0 ? SHELTER.back : -SHELTER.front), SHELTER.up, by.position.z), b = by && at(by.position.x + (s > 0 ? SHELTER.front : -SHELTER.back), 0, by.position.z); rain(ctx, t, hard, n.half, at(0, 0, 0)[0], a && b ? { l: a[0], r: b[0], top: a[1], foot: b[1] } : undefined);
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
  /** The friend, or the thing to hide behind, at a point of the picture: whichever is in front. */
  pick(nx: number, ny: number): { kind: 'actor' | 'thing'; id: string } | null {
    const id = this.pickActor(nx, ny), z = this.onStage.find(o => o.id === id)?.c.root.position.z ?? -Infinity, thing = this.things.pick(this.ray(nx, ny), z) ?? this.toys.pick(this.ray(nx, ny), this.now?.scene, this.now?.t ?? 0, z) ?? this.life.pick(this.ray(nx, ny), this.now?.scene, this.now?.t ?? 0, z) ?? this.pond.pick(this.ray(nx, ny), this.now?.scene, this.now?.t ?? 0, z) ?? this.brook.pick(this.ray(nx, ny), this.now?.scene, this.now?.t ?? 0, z); return thing ? { kind: 'thing', id: thing } : id ? { kind: 'actor', id } : null;
  }
}

/** The soft white edge of something they remember. */
function dream(ctx: CanvasRenderingContext2D) {
  const { width: w, height: h } = ctx.canvas, g = ctx.createRadialGradient(0, 0, 0.55, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,253,246,.42)'); g.addColorStop(0.8, 'rgba(255,253,246,.93)'); g.addColorStop(1, 'rgb(255,253,246)');
  ctx.save(); ctx.fillStyle = 'rgba(255,250,232,.12)'; ctx.fillRect(0, 0, w, h); ctx.translate(w / 2, h / 2); ctx.scale(w * 0.66, h * 0.68); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}
const CANDY = ['#ff6b6b', '#ff9f43', '#ffd23f', '#5fd068', '#4cc3ff', '#a77bff'];
/** Large round letters that hop in one after another and go on bobbing a little. */
function lettering(ctx: CanvasRenderingContext2D, text: string, u: number) {
  const { width: w, height: h } = ctx.canvas, tall = h > w; let size = tall ? w * 0.14 : h * 0.19; ctx.save(); ctx.lineJoin = 'round'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const font = () => { ctx.font = `700 ${size}px "Baloo Chettan 2", "Nirmala UI", sans-serif`; }; font(); size *= Math.min(1, (w * 0.86) / ctx.measureText(text).width); font();
  const all = ctx.measureText(text).width, letters = [...text], y0 = h * (tall ? 0.24 : 0.25); let n = 0;
  letters.forEach((l, i) => { if (l === ' ') return; const x = w / 2 - all / 2 + ctx.measureText(letters.slice(0, i).join('')).width, lw = ctx.measureText(l).width, v = u - 0.07 * i; const colour = CANDY[n++ % CANDY.length]; if (v <= 0) return; const e = 1 - Math.exp(-v * 7) * Math.cos(v * 13), y = y0 + 0.05 * size * Math.sin(u * 2.2 + i * 0.6);
    ctx.save(); ctx.translate(x + lw / 2, y); ctx.scale(Math.max(0, e), Math.max(0, e)); ctx.rotate(0.05 * Math.sin(i * 2.1 + u * 1.4)); ctx.fillStyle = colour; ctx.shadowColor = 'rgba(60,24,70,.45)'; ctx.shadowOffsetY = size * 0.07; ctx.strokeStyle = 'rgb(92,40,110)'; ctx.lineWidth = size * 0.3; ctx.strokeText(l, -lw / 2, 0); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.17; ctx.strokeText(l, -lw / 2, 0); ctx.fillText(l, -lw / 2, 0); ctx.restore(); });
  ctx.restore();
}
export function subtitles(ctx: CanvasRenderingContext2D, p: Project, t: number) {
  const cue = p.cues.find(c => t >= c.start && t < c.end); if (!cue?.text.trim()) return;
  const { width: w, height: h } = ctx.canvas, tall = h > w, size = tall ? w * 0.07 : h * 0.052, lh = size * 1.42;
  ctx.font = `700 ${size}px "Baloo Chettan 2", "Nirmala UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const lines: string[] = [];
  for (const para of cue.text.split('\n')) { let line = ''; for (const word of para.split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && ctx.measureText(next).width > w * (tall ? 0.8 : 0.86)) { lines.push(line); line = word; } else line = next; } lines.push(line); }
  lines.forEach((l, i) => { const y = h * (tall ? 0.8 : 0.945) - /* above the buttons and the caption that Reels and Shorts put over the picture */ (lines.length - 0.5 - i) * lh; ctx.strokeStyle = 'rgba(18,24,16,.92)'; ctx.lineWidth = size * 0.24; ctx.strokeText(l, w / 2, y); ctx.fillStyle = '#fff'; ctx.fillText(l, w / 2, y); });
}
