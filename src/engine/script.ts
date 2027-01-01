// A script is a short list of steps ("Kathu walks to the tree"). The story box
// produces one, and this file turns it into a full timeline.
import { ANGLES, ACTIONS, CHARACTERS, KINDS, MOODS, SETS, isOn, nearest, onScreen } from '../../shared/catalog.mjs';
import { suggestedDuration } from './evaluate';
import { spotAt } from './places';
import { AFLOAT, MOOR } from './river';
import { uid, yard, type ActionKey, type Actor, type CharKey, type Kind, type Cue, type Mood, type Scene, type SetKey, type Shot, type Spot, type Thing } from './types';

export interface Step {
  who: CharKey[]; action: ActionKey; to?: string | null; face?: string | null; mood?: Mood | null; say?: string | null; together?: boolean;
  camera?: { framing: Shot['framing']; angle?: Shot['angle']; move?: Shot['move'] } | null;
}
export interface Script { title: string; scenes: { set: SetKey; starts?: { who: CharKey; spot: string }[]; steps: Step[] }[] }
const A = ACTIONS as any, S = SETS as any, C = CHARACTERS as any;
const FLAT = { malu: { x: -2.05, z: 0.1 }, july: { x: 2.05, z: 0.1 }, mittu: { x: 1.7, z: 0.4 }, kunju: { x: -1.35, z: 0.75 }, chikku: { x: -2.05, z: 0.4 }, kakkachan: { x: 2.6, z: 0.2 }, kathu2d: { x: 1.9, z: 0.35 }, kittu2d: { x: -1.95, z: 0.4 }, appu2d: { x: 3.75, z: 0.35 } };
const HOME: Record<SetKey, Record<CharKey, Spot>> = {
  meadow: { kathu: { x: 0, z: 0.3 }, kittu: { x: -1.5, z: 0.5 }, appu: { x: 1.4, z: 0.4 }, minnu: { x: 2.7, z: 0.2 }, ...FLAT },
  treehouse: { kathu: { x: 0.9, z: 1.5 }, kittu: { x: -0.7, z: 1.8 }, appu: { x: 2.3, z: 1.4 }, minnu: { x: -2.1, z: 1.4 }, ...FLAT },
  room: { kathu: { x: -0.35, z: -1.3 }, kittu: { x: -2.2, z: 0.3 }, appu: { x: 2.1, z: 0.3 }, minnu: { x: 1.1, z: 1.3 }, ...FLAT }, // around the milk bowl, never in front of it
  garden: { kathu: { x: 1.6, z: 0.2 }, kittu: { x: -1.6, z: 0.3 }, appu: { x: 2.9, z: 0.2 }, minnu: { x: 0, z: 0.4 }, ...FLAT },
  mango: { kathu: { x: 1.6, z: 0.2 }, kittu: { x: -1.6, z: 0.3 }, appu: { x: 2.9, z: 0.2 }, ...FLAT, minnu: { x: -0.4, z: 0.3 }, malu: { x: -2.4, z: 0.1 }, july: { x: 3.2, z: 0.1 }, mittu: { x: 2.7, z: 0.4 } },
  ...Object.fromEntries(['path', 'oldtree', 'shore', 'underwater', 'rocks'].map(k => [k, { kathu: { x: 0, z: 0.4 }, kittu: { x: -1.6, z: 0.5 }, appu: { x: 1.6, z: 0.5 }, ...FLAT, minnu: { x: -0.1, z: 0.4 }, mittu: { x: 1.9, z: 0.5 }, malu: { x: -3.6, z: 0.1 }, july: { x: 3.6, z: 0.1 } }])) as Record<'path' | 'oldtree' | 'shore' | 'underwater' | 'rocks', Record<CharKey, Spot>>,
  river: { kathu: { x: 0, z: 0.5 }, kittu: { x: -1.6, z: 0.5 }, appu: { x: 1.6, z: 0.5 }, ...FLAT, minnu: { x: -0.4, z: 0.7 }, mittu: { x: 1.3, z: 0.6 }, kunju: { x: 0.55, z: 1.1 }, chikku: { x: -1.9, z: 0.9 }, malu: { x: -1.6, z: 0.1 }, july: { x: 1.9, z: 0.1 } },
};
const SIDE: Record<CharKey, Spot> = { malu: { x: -2.2, z: 0.1 }, july: { x: 2.2, z: 0.1 }, kathu: { x: 0, z: 0 }, kittu: { x: -1.05, z: 0.35 }, appu: { x: 1.05, z: 0.3 }, minnu: { x: 2.1, z: 0.2 }, mittu: { x: -2.4, z: 0.25 }, kunju: { x: 1.15, z: 0.55 }, chikku: { x: -2, z: 0.35 }, kakkachan: { x: 1.7, z: 0.2 }, kathu2d: { x: 1.3, z: 0.2 }, kittu2d: { x: -1.25, z: 0.3 }, appu2d: { x: 2.4, z: 0.25 } };
const BIG = new Set<CharKey>(['malu', 'july']);
/** How far apart two friends stand to play: close enough to pat each other. */
export const PLAY_GAP = 2, playGap = (a: CharKey, b: CharKey) => (BIG.has(a) || BIG.has(b) ? (BIG.has(a) && BIG.has(b) ? 2.5 : a === 'kunju' || b === 'kunju' ? 1.9 : a === 'chikku' || b === 'chikku' ? 2.1 : 2.25) : a === 'chikku' || b === 'chikku' ? (a === 'kunju' || b === 'kunju' ? 1.55 : 1.85) : a === 'kunju' || b === 'kunju' ? 1.65 : PLAY_GAP); // Kunju is small, so it stands nearer
const PLATFORMS = new Set(['branch', 'door', 'step1', 'step2']);
const r2 = (v: number) => Math.round(v * 20) / 20;

/** A bush in front of everybody who hides or shakes the bush; two who sit close together share one. */
function hidingPlaces(scene: Scene): Thing[] | undefined {
  const list: Thing[] = [];
  for (const a of scene.actors) for (const c of a.clips) if (c.action === 'hide' || c.action === 'rustle') { const p = spotAt(a, scene, c.start + 0.1), z = r2(p.z + 0.55), x = r2((p.x * (10 - z)) / (10 - p.z)); if (!list.some(q => Math.hypot(q.x - x, q.z - z) < 1)) list.push({ id: uid(), kind: a.char === 'kunju' ? 'lowbush' : 'bush', x, z }); }
  return list.length ? list : undefined;
}
export function buildScenes(script: Script): { scenes: Scene[]; cues: Cue[] } {
  const scenes: Scene[] = [], cues: Cue[] = []; let base = 0, boatFlower = false; // the flower stays in the boat from then on
  for (const [n, sc] of script.scenes.entries()) {
    const set: SetKey = S[sc.set] ? sc.set : 'meadow', spots = S[set].spots, steps = (sc.steps ?? []).filter(s => A[s.action] && s.who?.some(w => C[w])).map(s => ({ ...s }));
    const cast = [...new Set(steps.flatMap(s => [...s.who, ...(['play', 'hug', 'whisper'].includes(s.action) && s.face ? [s.face as CharKey] : [])].filter(w => C[w])).concat((sc.starts ?? []).map(s => s.who).filter(w => C[w])))] as CharKey[];
    if (!cast.length) cast.push('kathu');
    if (cast.length < 2) for (const s of steps) if (s.action === 'play') s.action = 'bat'; // alone there is still the butterfly
    const taken: Spot[] = [], actors = new Map<CharKey, Actor>(), at = new Map<CharKey, Spot>(), busy = new Map<CharKey, number>(), low = new Map<CharKey, string>();
    const place = (who: CharKey, name: string): Spot => { // two friends never stand on the same spot
      const q = spots[name]; let p = { x: q.x, z: q.z };
      const busyAt = (q: Spot) => [...at.entries()].some(([o, s]) => o !== who && Math.hypot(s.x - q.x, s.z - q.z) < 0.75);
      if (name.startsWith('bowl')) for (const b of [name, 'bowl', 'bowlright', 'bowlback']) if (spots[b] && !busyAt(spots[b])) return { x: spots[b].x, z: spots[b].z }; // share the bowl
      const clash = busyAt(p);
      if (clash) p = PLATFORMS.has(name) ? { x: S[set].spots[set === 'meadow' ? 'tree' : 'center'].x + SIDE[who].x, z: S[set].spots[set === 'meadow' ? 'tree' : 'center'].z + 0.3 } : { x: p.x + (set === 'mango' ? Math.abs(SIDE[who].x || 0.9) : SIDE[who].x || 0.9), z: p.z + SIDE[who].z }; /* the mango tree stands on the left, the open grass is on the right */ if (clash && yard(set) && cast.includes('chikku')) p.x = Math.max(-4.3, Math.min(4.3, p.x)); // still in the picture
      return p;
    };
    for (const who of cast) {
      const given = sc.starts?.find(s => s.who === who && spots[s.spot]), first = steps.find(s => s.who.includes(who));
      let p = given ? place(who, given.spot) : who === 'mittu' && cast.filter(o => o !== 'kunju' && o !== 'chikku' && !BIG.has(o)).length > 2 ? { x: -3.8, z: 0.4 } : who === 'kunju' && cast.includes('kittu2d') ? { x: -0.95, z: 1.75 } : who === 'chikku' && cast.includes('kunju') ? { x: -3.1, z: 0.4 } : who === 'malu' && cast.some(o => o === 'kunju' || o === 'chikku') ? { x: !cast.includes('chikku') ? -3.15 : cast.includes('kunju') ? -4.95 : -3.9, z: 0.05 } : who === 'july' && cast.includes('mittu') ? { x: 3.65, z: 0.05 } : HOME[set][who]; // beside Minnu, or at the end of the row when more friends are there
      const climbs = !given && who === 'chikku' && set === 'mango' && (first?.action === 'climb' || first?.action === 'nudge'); if (climbs) p = { x: -0.72, z: -0.1 }; // ready beside the trunk, so that it need not run past the others
      if (!climbs && !given && first && A[first.action].travels && first.to && spots.offleft) { const goal = spots[first.to]?.x ?? 0; p = yard(set) ? { x: goal < -0.5 || (goal <= 0.5 && HOME[set][who].x < 0 && set !== 'mango') ? -6.9 : 6.9, z: spots.offleft.z + SIDE[who].z } : { x: (goal > 0.5 ? spots.offleft.x : spots.offright.x), z: spots.offleft.z + SIDE[who].z }; }
      if (yard(set) && Math.abs(p.x) > 6) while (taken.some(q => Math.abs(q.x - p.x) < 1.8)) p = { x: p.x + 1.9 * Math.sign(p.x), z: p.z }; // friends who come in from the same side wait in a row, not on one spot
      actors.set(who, { id: who + '-' + uid(), char: who, at: p, face: p.x > (yard(set) ? 4 : 3) ? 'left' : p.x < (yard(set) ? -4 : -3) ? 'right' : 'camera', clips: [] }); at.set(who, p); busy.set(who, 0); taken.push(p);
    }
    const shots: Shot[] = [{ id: uid(), start: 0, framing: 'wide', target: 'all', angle: 'front', height: 'eye', move: 'still' }];
    const shoot = (start: number, o: Partial<Shot>) => {
      const last = shots[shots.length - 1], next = { framing: 'group', target: 'all', angle: 'front', height: 'eye', move: 'still', ...o } as Shot;
      if (last.framing === next.framing && last.target === next.target && last.angle === next.angle && last.move === next.move) return;
      if (start - last.start < 1.3 && shots.length > 1) { Object.assign(last, { ...next, id: last.id, start: last.start }); return; }
      if (start < 1.2 && shots.length === 1) start = Math.max(start, 1.2); // let the opening view settle
      shots.push({ ...next, id: uid(), start: r2(start) });
    };
    const side = new Map<CharKey, number>(); // which way each character is turned: -1 left, 1 right, 0 the audience
    /** Can the camera see this character from here, with no friend standing in the way? */
    const clear = (w: CharKey, angle: Shot['angle']) => { const az = (ANGLES[angle].deg * Math.PI) / 180, me = at.get(w)!; return cast.every(o => { if (o === w) return true; const p = at.get(o)!, x = p.x - me.x, z = p.z - me.z, near = x * Math.sin(az) + z * Math.cos(az); return near < 0.2 || Math.abs(x * Math.cos(az) - z * Math.sin(az)) > 0.95; }); };
    /** A pounce goes towards the middle, unless a friend is there. */
    const leapFrom = (w: CharKey, p: Spot) => { const m = p.x > 0 ? -1 : 1; return [1.3 * m, -1.3 * m, 0.7 * m, -0.7 * m].find(d => Math.abs(p.x + d) < 4.6 && cast.every(o => o === w || Math.abs(at.get(o)!.z - p.z) > 1.7 || Math.abs(at.get(o)!.x - p.x - d) > 1.7 && !((at.get(o)!.x - p.x) * d > 0 && Math.abs(at.get(o)!.x - p.x) < Math.abs(d)))) ?? 0.4 * m; };
    let clock = 0.6, prevStart = 0.6;
    steps.forEach((st, i) => {
      const who = st.who.filter(w => C[w]); let mates: CharKey[] | undefined;
      if (st.action === 'play') { // it takes two: whoever is named, or else the nearest friend, joins in
        const mate = st.face && actors.has(st.face as CharKey) && !who.includes(st.face as CharKey) ? st.face as CharKey : who.length === 1 ? cast.filter(o => o !== who[0]).sort((p, q) => Math.abs(at.get(p)!.x - at.get(who[0])!.x) - Math.abs(at.get(q)!.x - at.get(who[0])!.x))[0] : undefined;
        if (mate) who.push(mate); mates = who.length % 2 ? [...who, who[0]] : who;
        let ready = clock; const wide = (who.some(w => BIG.has(w)) ? Math.max : Math.min)(...who.slice(1).map((q, n) => playGap(who[n], q)), who.some(w => BIG.has(w)) ? 0 : PLAY_GAP), free = (x: number, z: number, me: CharKey[]) => Math.abs(x) < 4.4 && cast.every(o => me.includes(o) || Math.abs(at.get(o)!.x - x) > 1.35 || Math.abs(at.get(o)!.z - z) > 1.6);
        const go = (w: CharKey, to: Spot, t0: number) => { const d = suggestedDuration('run', at.get(w)!, to, w); actors.get(w)!.clips.push({ id: uid(), action: 'run', start: r2(t0), duration: r2(d), to }); at.set(w, to); busy.set(w, r2(t0 + d)); ready = Math.max(ready, t0 + d); };
        for (let k = 1; k < who.length; k += 2) { // they need open grass beside each other
          const [p, q] = [who[k - 1], who[k]], a = at.get(p)!, b = at.get(q)!, s = Math.sign(b.x - a.x) || 1, t0 = Math.max(clock, busy.get(p)!, busy.get(q)!);
          if (Math.abs(Math.abs(b.x - a.x) - wide) < 0.15 && Math.abs(b.z - a.z) < 0.3 && free(a.x, a.z, [p, q]) && free(b.x, b.z, [p, q])) continue;
          const beside = free(a.x, a.z, [p, q]) ? [s, -s].map(v => a.x + v * wide).find(x => free(x, a.z, [p, q])) : undefined;
          if (beside !== undefined) { go(q, { x: r2(beside), z: a.z }, t0); continue; }
          const z = 0.9, mid = Array.from({ length: 29 }, (_, n) => (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.25 + a.x).find(x => free(x - wide / 2, z, [p, q]) && free(x + wide / 2, z, [p, q])) ?? 0;
          go(p, { x: r2(mid - (s * wide) / 2), z }, t0); go(q, { x: r2(mid + (s * wide) / 2), z }, t0 + 0.2);
        }
        for (const w of who) busy.set(w, Math.max(busy.get(w)!, r2(ready)));
        if (ready > clock + 0.2) { shoot(clock, { framing: 'group' }); clock = r2(ready); }
      }
      const start0 = st.together && i ? prevStart : clock; let end = start0;
      for (const [k, w] of who.entries()) {
        const doing = nearest(st.action, w, set) as ActionKey, actor = actors.get(w)!; if (doing === 'nudge' && at.get(w)!.z > -1.25) { const to = { x: spots.branch.x, z: spots.branch.z }, d = suggestedDuration('climb', at.get(w)!, to, w), t0 = Math.max(start0, busy.get(w)!); actor.clips.push({ id: uid(), action: 'climb', start: r2(t0), duration: r2(d), to }); at.set(w, to); busy.set(w, r2(t0 + d)); } // the mango is up there
        const from = at.get(w)!, travels = A[st.action].travels, to = doing === 'climb' ? { x: spots.branch.x, z: spots.branch.z } : travels && st.to && spots[st.to] ? place(w, st.to) : st.action === 'pounce' ? { x: r2(from.x + leapFrom(w, from)), z: from.z } : undefined;
        const start = Math.max(start0 + (travels ? k * 0.25 : 0), busy.get(w)!);
        let dur = suggestedDuration(doing, from, to, w);
        if (st.say) dur = Math.max(dur, 0.9 + st.say.length * 0.07);
        const mate = mates?.[k % 2 ? k - 1 : k + 1], face = mate ? actors.get(mate)!.id : st.face && actors.has(st.face as CharKey) && st.face !== w ? actors.get(st.face as CharKey)!.id : ['camera', 'left', 'right', 'away'].includes(st.face ?? '') ? st.face! : undefined;
        const roomy = ['bat', 'yarn', 'tug', 'peek'].includes(doing) || (set === 'mango' && doing === 'eat' && w !== 'kunju' && w !== 'chikku') || (w === 'kunju' && ['peck', 'scratch', 'sniff', 'eat', 'stretch'].includes(doing) && from.z < 1.6) || (BIG.has(w) && ['sniff', 'eat', 'stretch', 'roll', 'tumble'].includes(doing)) || (w === 'chikku' && ['bury', 'stretch', 'sniff', 'roll', 'tumble'].includes(doing)), near = roomy ? cast.filter(o => o !== w).map(o => at.get(o)!.x - from.x).filter(x => Math.abs(x) < 3).sort((p, q) => Math.abs(p) - Math.abs(q)) : []; // room for the butterfly or the ball
        actor.clips.push({ id: uid(), action: doing, start: r2(start), duration: r2(dur), to, face: roomy && !face ? (near.length && Math.max(...near) < 0 ? 'right' : 'left') : face, mood: st.mood && (MOODS as any)[st.mood] ? st.mood : undefined });
        const seen = st.face === 'left' ? -1 : st.face === 'right' ? 1 : st.face === 'camera' || st.face === 'away' ? 0 : face ? at.get(mate ?? st.face as CharKey)!.x - from.x : to ? to.x - from.x : side.get(w) ?? 0;
        side.set(w, Math.abs(seen) < 0.3 ? 0 : Math.sign(seen));
        if (to) at.set(w, to); if (['sit', 'sleep', 'bat', 'wash', 'roll', 'shy'].includes(doing)) low.set(w, doing);
        busy.set(w, r2(start) + r2(dur)); end = Math.max(end, r2(start) + r2(dur));
      }
      if (st.say?.trim()) cues.push({ id: uid(), start: r2(base + start0), end: r2(base + end), text: st.say.trim() });
      const id = who.length === 1 ? actors.get(who[0])!.id : 'all', travels = A[st.action].travels, way = id === 'all' ? 0 : side.get(who[0]) ?? 0;
      const facing: Shot['angle'] = way < 0 ? 'frontleft' : way > 0 ? 'frontright' : i % 3 === 1 ? 'frontright' : 'front'; // from the side the face is on
      const turned = st.action === 'eat' && set === 'room' ? -Math.sign(at.get(who[0])!.x) : way, sides: Shot['angle'][] = turned < 0 ? ['frontleft'] : turned > 0 ? ['frontright'] : ['frontright', 'frontleft'];
      const free = yard(set) ? 'front' as const : ([...(st.action === 'eat' ? ['front'] as const : [facing, 'front'] as const), ...sides] as Shot['angle'][]).find(q => id === 'all' || clear(who[0], q)), angle = free ?? 'front';
      if (st.camera) shoot(start0, { ...st.camera, angle: st.camera.angle ?? (travels ? 'front' : angle), target: st.camera.framing === 'group' || st.camera.framing === 'wide' ? 'all' : id });
      else if (st.together) { if (id !== shots[shots.length - 1].target) shoot(start0, { framing: 'group' }); }
      else if (st.action === 'nudge' && set === 'mango') shoot(start0, { framing: 'full', target: 'mango', move: 'follow' }); // down with the mango
      else if (mates) shoot(start0, who.length === 2 ? { target: actors.get(who[0])!.id, framing: 'full', angle: 'front' } : { framing: 'group' });
      else if (travels) shoot(start0, st.to && !PLATFORMS.has(st.to) ? { framing: cast.length > 1 ? 'group' : 'full', target: cast.length > 1 ? 'all' : id, move: 'follow' } : { framing: 'wide' });
      else if (id === 'all') shoot(start0, { framing: 'group', angle: i % 2 && !yard(set) ? 'frontleft' : 'front' });
      else if (!free || ((st.action === 'hug' || st.action === 'play') && actors.has(st.face as CharKey))) shoot(start0, { framing: 'group' }); // someone is in the way from everywhere, or it takes two
      else shoot(start0, { target: id, framing: ['cry', 'laugh', 'surprise', 'sing', 'talk', 'whisper', 'shy', 'pep'].includes(st.action) ? (i % 2 ? 'medium' : 'close') : 'full', angle, move: st.action === 'sing' ? 'push' : 'still' });
      prevStart = start0; clock = Math.max(clock, end + 0.1);
    });
    const duration = Math.max(3, Math.ceil((clock + 0.7) * 2) / 2);
    const does = (a: ActionKey) => [...actors.values()].some(o => o.clips.some(c => c.action === a));
    scenes.push({ id: uid(), set, duration, fade: n > 0, actors: [...actors.values()], shots, ...(set === 'mango' && does('share') && !does('nudge') ? { mango: 'grass' as const } : {}) }); const made = scenes[scenes.length - 1]; if (yard(set)) made.things = hidingPlaces(made); if (set === 'river') made.things = [...(made.things ?? []), { id: uid(), kind: 'boat', ...(does('guide') ? AFLOAT : MOOR), ...(boatFlower ? { flower: true } : {}) }]; if (set === 'river' && does('flower')) boatFlower = true; base += duration;
  }
  return { scenes, cues };
}

// ------------------------------------------------ reading a story without any AI
const SPOT_WORDS: Record<string, string[]> = {
  branch: ['branch', 'up the tree', 'on the tree', 'കൊമ്പ', 'മരത്തിൽ'], tree: ['tree', 'മരം', 'മരത്ത'], flowers: ['flower', 'പൂവ', 'പൂക്ക'], plant: ['plant', 'ചെടി'], door: ['door', 'വാതിൽ'], step1: ['step', 'പടി'],
  bush: ['bush', 'കുറ്റിച്ചെടി'], bowl: ['bowl', 'milk', 'പാല്', 'പാൽ', 'പാത്രം'], window: ['window', 'ജനൽ', 'ജനാല'], can: ['toy', 'can ', 'കളിപ്പാട്ട'], left: ['left', 'ഇടത്'], right: ['right', 'വലത്'], front: ['closer', 'camera', 'near us'], back: ['far away', 'far back', 'fence', 'വേലി'], center: ['middle', 'center', 'centre', 'നടുവ'],
};
const SET_WORDS: [SetKey, string[]][] = [['rocks', ['rocky hill', 'rocks', 'hill', 'echo', 'പാറ', 'കുന്ന്', 'പ്രതിധ്വനി']], ['underwater', ['underwater', 'under water', 'under the water', 'bottom of the river', 'bottom of the pond', 'വെള്ളത്തിനടിയിൽ', 'വെള്ളത്തിനടി']], ['shore', ['shore', 'sandy bank', 'pond', 'lake', 'കുളം', 'കുളക്കര', 'പുഴക്കര', 'മണൽത്തീര']], ['oldtree', ['old tree', 'ancient tree', 'hollow tree', 'പഴയ മര', 'പഴയ മാവ']], ['path', ['garden path', 'along the path', 'on the path', 'footpath', 'വഴിയിലൂടെ']], ['river', ['river', 'boat', 'bridge', 'lotus', 'riverbank', 'വള്ളം', 'പുഴ', 'പാലത്ത', 'താമര']], ['mango', ['mango', 'mangoes', 'mango tree', 'mango garden', 'climbs the tree', 'climb the tree', 'മരത്തിൽ കയ', 'മാമ്പഴ', 'മാവിൻ', 'മാങ്ങ']], ['garden', ['cartoon garden', 'cartoon place', 'fence', 'കാർട്ടൂൺ']], ['treehouse', ['treehouse', 'tree house', 'door', 'steps', 'മരവീട്', 'വാതിൽ']], ['room', ['inside', 'room', 'house', 'home', 'kitchen', 'milk', 'bowl', 'window', 'വീട്', 'മുറി', 'പാല്', 'പാൽ']], ['meadow', ['meadow', 'field', 'garden', 'outside', 'grass', 'flower', 'forest', 'പുൽമേട്', 'തോട്ട', 'പുറത്ത്', 'പൂവ', 'പൂക്ക']]];
const MOOD_WORDS: Record<string, string[]> = { happy: ['happily', 'happy', 'joyful', 'സന്തോഷ'], sad: ['sadly', 'sad', 'lonely', 'സങ്കട'], cheeky: ['naughty', 'cheeky', 'കുസൃതി'], sleepy: ['sleepy', 'tired', 'ക്ഷീണ'], surprised: ['surprised', 'അത്ഭുത'] };
const latin = (w: string) => /^[\x00-\x7f]+$/.test(w);
const find = (text: string, w: string) => (w[0] === ' ' && !latin(w) ? (' ' + text).indexOf(w) : latin(w) ? text.search(new RegExp('(^|[^a-z])' + w.trim() + (w.length > 4 ? '' : 's?(?![a-z])'))) : text.indexOf(w));
const any = (text: string, ws: string[]) => ws.some(w => find(text, w) >= 0);

/** An action made for one of them comes first when a word means two things: Kunju hops in tiny hops, the others jump. */
const own_ = (a: ActionKey, who: CharKey[]) => (A[a].only ? (who.some(w => A[a].only.includes(w)) ? 1 : -1) : 0);

/** Makes a script fit one screen: anyone or anywhere from the other screen is replaced by its own. */
export function fitScript(script: Script, kind: Kind): Script {
  const here = (k: string) => { const q = onScreen(k, kind); return q && isOn(q) ? q : undefined; }, who = (k: CharKey) => (here(k) ?? KINDS[kind].lead) as CharKey, can = (a: ActionKey) => !A[a]?.kind || A[a].kind === kind, one = <T,>(l: T[]) => [...new Set(l)];
  return { ...script, scenes: script.scenes.map(s => ({ set: S[s.set]?.kind === kind ? s.set : KINDS[kind].set as SetKey, starts: s.starts?.map(q => ({ ...q, who: who(q.who) })).filter((q, i, l) => l.findIndex(x => x.who === q.who) === i),
    steps: s.steps.filter(t => can(t.action)).map(t => ({ ...t, who: one(t.who.map(who)), face: C[t.face ?? ''] ? here(t.face!) : t.face })) })) };
}
/** The place a text names first, if this screen has it. */
export function placeIn(text: string, kind: Kind): SetKey | undefined {
  for (const s of text.toLowerCase().split(/[.!?\n]+/)) { const k = SET_WORDS.find(([k, w]) => S[k].kind === kind && any(' ' + s + ' ', w))?.[0]; if (k) return k; if (/\bgarden\b|തോട്ട/.test(s)) return KINDS[kind].set as SetKey; }
}
/** others: characters the story names who live on the other screen, or are switched off. cast: who "they" are before anybody is named. */
export function readStory(story: string, kind: Kind = '3d', cast: CharKey[] = []): { script: Script; missed: string[]; others: CharKey[] } {
  const lead = KINDS[kind].lead as CharKey, home = KINDS[kind].set as SetKey, own = (k: CharKey) => C[k].kind === kind && isOn(k), others = new Set<CharKey>();
  const mine = (Object.keys(C) as CharKey[]).filter(own), away = (Object.keys(C) as CharKey[]).filter(k => !onScreen(k, kind) || (C[k].kind === kind && !isOn(k))), acts = (Object.keys(A) as ActionKey[]).filter(a => !A[a].kind || A[a].kind === kind), acting = (text: string) => acts.some(a => any(text, A[a].words));
  const byName = (text: string, k: CharKey) => any(text, C[k].words.filter((w: string) => w !== 'cat' && w !== 'kitten')), kitty = onScreen('kittu', kind) as CharKey;
  const script: Script = { title: story.trim().split(/[.!?\n]/)[0].slice(0, 40) || 'My story', scenes: [] }, missed: string[] = [];
  let scene: Script['scenes'][number] | undefined, last: CharKey[] = [lead]; const known = new Set<CharKey>(cast);
  const quoted: string[] = [], plain = story.replace(/["“”]([^"“”]+)["“”]/g, (_, q, at: number) => { // a quote that ends a sentence also ends the step, as in: says "Hi!" Kittu laughs
    const before = story.slice(0, at).split(/[.!?\n]/).pop()!.trim(), after = story.slice(at + q.length + 2).trimStart();
    const ends = /[.!?]\s*$/.test(q) && before && (/^[A-Z]/.test(after) || Object.values(C).some((c: any) => after.startsWith(c.ml) || c.words.some((w: string) => /^[\u0d00-\u0d7f]/.test(w) && after.startsWith(w))));
    return ` \u0001${quoted.push(q) - 1}\u0002${ends ? '.' : ''} `; });
  for (const sentence of plain.split(/[.!?\n]+/).map(s => s.trim()).filter(Boolean)) {
    const low = ' ' + sentence.toLowerCase() + ' ', named = SET_WORDS.find(([, w]) => any(low, w))?.[0], place = named && (S[named].kind === kind ? named : home);
    if (!scene || (place && place !== scene.set)) {
      if (!scene || S[place!]) script.scenes.push((scene = { set: place ?? home, steps: [] }));
    }
    const parts = low.split(/,\s*(?:and\s+|then\s+)?|\s+(?:and then|then|and also)\s+|;\s*/).flatMap(p => { // split "sits and sings" but keep "Kathu and Kittu"
      const bits = p.split(/\s+and\s+/), out: string[] = [];
      for (const b of bits) { const has = acting(b); if (out.length && !acting(out[out.length - 1])) out[out.length - 1] += ' and ' + b; else if (has || !out.length) out.push(b); else out[out.length - 1] += ' and ' + b; }
      return out;
    });
    let hit = false;
    for (const part of parts) {
      let group = false, who = [...mine.filter(k => any(part, C[k].words)), ...away.filter(k => any(part, C[k].words.filter((w: string) => w !== 'cat' && w !== 'kitten' && !mine.some(m => C[m].words.includes(w)))))];
      if (who.includes(kitty) && who.includes(lead) && !byName(part, lead) && !any(part, ['cat'])) who = who.filter(k => k !== lead); // "the grey kitten" is Kittu alone
      if (who.some(k => !own(k)) && who.includes(lead) && !byName(part, lead)) who = who.filter(k => k !== lead); // "the cartoon cat" is Minnu alone
      const found = acts.map(a => A[a].words.map((w: string) => ({ a, i: find(part, w), l: w.length })).filter((x: any) => x.i >= 0).sort((p: any, q: any) => p.i - q.i || q.l - p.l)[0]).filter(Boolean).sort((p, q) => p.i - q.i || q.l - p.l || own_(q.a, who) - own_(p.a, who)) as { a: ActionKey; i: number }[]; // the first word counts, and "plays with a butterfly" before "plays"
      const quote = /\u0001(\d+)\u0002/.exec(part), say = quote ? quoted[Number(quote[1])] : undefined;
      if (any(part, ['they', 'everyone', 'all of them', 'friends', 'together', 'എല്ലാവരും', 'അവർ', 'കൂട്ടുകാർ']) && who.length < 2) { group = true; who = known.size > 1 ? [...known] : [...mine]; }
      let face: string | undefined; // "Kathu waves to Appu": the first is acting, the other is faced
      if (!group && who.length > 1 && !/\sand\s|,|ഉം/.test(part)) { const order = who.map(k => ({ k, i: Math.min(...C[k].words.map((w: string) => find(part, w)).filter((x: number) => x >= 0)) })).sort((p, q) => p.i - q.i); face = order[1].k; who = [order[0].k]; }
      if (!who.length) who = last; if (!found.length && !say) continue;
      last = who; for (const k of [...who, ...(face ? [face as CharKey] : [])]) if (!own(k)) others.add(k);
      if (face && !own(face as CharKey)) face = undefined; who = who.filter(own); if (!who.length) continue;
      who.forEach(w => known.add(w)); if (face && ['hug', 'whisper'].includes(found[0]?.a)) known.add(face as CharKey); hit = true;
      let action: ActionKey = say && !found.some(f => ['sing', 'wave', 'laugh', 'cry', 'whisper', 'shy', 'pep'].includes(f.a)) ? 'talk' : found[0].a;
      if (say && action !== 'talk') action = found.find(f => ['sing', 'wave', 'laugh', 'cry', 'whisper', 'shy', 'pep'].includes(f.a))!.a;
      const spots = S[scene!.set].spots, to = A[action].travels ? Object.keys(SPOT_WORDS).find(k => spots[k] && any(part, SPOT_WORDS[k])) ?? (action === 'jump' || action === 'pounce' ? undefined : 'center') : undefined;
      const before = scene!.steps[scene!.steps.length - 1]; if (action === 'bury' && !say && before?.action === 'bury' && before.who.join() === who.join()) continue; // 'digs and hides the acorn' is one thing
      if (action === 'eat' && spots.bowl) scene!.steps.push({ who, action: 'walk', to: 'bowl' });
      scene!.steps.push({ who, action, to, face, say, mood: Object.keys(MOOD_WORDS).find(m => any(part, MOOD_WORDS[m])) as Mood | undefined });
    }
    if (!hit) missed.push(sentence.replace(/\u0001(\d+)\u0002/g, (_, i) => `"${quoted[i]}"`));
  }
  script.scenes = script.scenes.filter(s => s.steps.length);
  return { script, missed, others: [...others] };
}
