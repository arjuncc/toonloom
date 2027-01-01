// Reads a storyboard written as a .md file: "### Scene 1", a time, what is seen, and who says
// what. Every spoken line is kept word for word. What is seen goes through the same reader as
// the story box, so it is understood only as far as that one understands it.
import { CHARACTERS, KINDS, SETS, isOn } from '../../shared/catalog.mjs';
import { placeIn, readStory, type Script, type Step } from './script';
import { type CharKey, type Cue, type Kind, type Scene, type SetKey, type Shape } from './types';

export interface Line { who: string; cast: CharKey[]; voice?: Cue['who']; text: string }
export interface BoardScene { title: string; seconds?: number; set: SetKey; lines: Line[]; missed: string[] }
/** fresh: those the app cannot draw yet. */
export interface Board { title: string; shape?: Shape; scenes: BoardScene[]; fresh: { name: string; about: string; links: string[] }[]; script: Script; missed: string[]; others: CharKey[] }

const C = CHARACTERS as any, S = SETS as any;
const SCENE = /^(#{1,6})[ \t]*(?:\d+[.)][ \t]*)?\**(?:scene|sequence|രംഗം|സീൻ)[ \t]*\d+[ \t]*[:.\-–—]*[ \t]*(.*?)\**[ \t]*$/i;
/** Drawn as things, not as friends, but they do have a voice. */
const THINGS: [RegExp, NonNullable<Cue['who']>][] = [[/grand(?:pa|father) fish|മുത്തശ്ശൻ മീൻ/i, 'grandpafish'], [/\bparu\b|പാറു/i, 'paru'], [/minnaminni|മിന്നാമിന്നി/i, 'minnaminni']];
const NARRATOR = /^(?:narrator|narration|voice[- ]?over|vo|song|singer|കഥ പറയുന്നയാൾ|ആഖ്യാതാവ്)\b/i, EVERYONE = /^(?:all|everyone|everybody|friends|together|group|എല്ലാവരും)(?![a-z])/i;
const LABEL = /(?:^|\n|[ \t])(?:[-*+][ \t]+)?\*\*[ \t]*(visuals?(?:[ \t]*(?:\/|and|&)[ \t]*actions?)?|actions?|description|camera[^*\n:]*|shots?|dialogues?|spoken lines?|audio[^*\n:]*|sounds?[^*\n:]*|music|sfx|transitions?|time|timing|duration|location|setting|place|props?|on-screen text|notes?|purpose|learning[^*\n:]*)[ \t]*:?[ \t]*\*\*[ \t]*:?/gi;

const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
/** Takes the signs of Markdown out that stand between words. */
const plain = (s: string) => flat(s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]+/g, ''));
const tidy = (md: string) => md.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\\([|*_#\-.()[\]"'!>])/g, '$1').replace(/\\$/gm, '').replace(/[ \t]+$/gm, '').replace(/(\S)[ \t]*---[ \t]*(?=\S)/g, '$1 — ').replace(/(\d)[ \t]*--[ \t]*(?=\d)/g, '$1–');
export const isBoard = (text: string) => tidy(text).split('\n').some(l => SCENE.test(l)) && /^#{1,6}[ \t]|\*\*/m.test(text);

export const YOUTUBE = /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:shorts\/|watch\?(?:[^\s"'<>)]*&)?v=|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])[^\s"'<>)\]]*/gi;
/** Every YouTube video a text links to, each once, without the tracking that phones add. */
export const videosIn = (text: string) => [...new Set([...text.matchAll(YOUTUBE)].map(m => (/shorts\//i.test(m[0]) ? 'https://www.youtube.com/shorts/' : 'https://www.youtube.com/watch?v=') + m[1]))];

const named = (name: string) => { const n = name.toLowerCase().replace(/\(.*?\)/g, '').trim(), brackets = /\(([^)]+)\)/.exec(name)?.[1].trim(); return (Object.keys(C) as CharKey[]).filter(k => [C[k].name.toLowerCase(), C[k].ml].some(w => w === n || w === brackets)); };
const own = (k: CharKey, kind: Kind) => C[k].kind === kind && isOn(k);
const seconds = (text: string) => { const m = /(\d+(?:\.\d+)?)[ \t]*(?:minutes?|mins?|m)\b/i.exec(text), s = /(\d+(?:\.\d+)?)[ \t]*(?:seconds?|secs?|s)\b/i.exec(text), r = /(\d+):(\d\d)[ \t]*(?:–|—|-|to)[ \t]*(\d+):(\d\d)/.exec(text); const v = m || s ? Number(m?.[1] ?? 0) * 60 + Number(s?.[1] ?? 0) : r ? Number(r[3]) * 60 + Number(r[4]) - Number(r[1]) * 60 - Number(r[2]) : 0; return v > 0 && v <= 600 ? v : undefined; };

/** The parts of one scene, by the name in bold or in a small heading above them. */
function parts(body: string) {
  const t = body.replace(/^#{2,6}[ \t]+(.+)$/gm, '\n**$1**'), found = [...t.matchAll(LABEL)], out: Record<string, string> = { head: t.slice(0, found[0]?.index ?? t.length) };
  found.forEach((m, i) => { const k = m[1].toLowerCase(), key = /^(visual|action|description)/.test(k) ? 'seen' : /^(dialogue|spoken)/.test(k) ? 'said' : /^(time|timing|duration)/.test(k) ? 'time' : /^(location|setting|place)/.test(k) ? 'place' : 'rest'; out[key] = `${out[key] ?? ''}\n${t.slice(m.index! + m[0].length, found[i + 1]?.index ?? t.length)}`; });
  return out;
}
/** **Minnu:** *(whispering)* "Hello", one below the other or one after the other. */
function linesOf(said: string): { who: string; text: string }[] {
  const bold = /(?:^|\n|[ \t])(?:[-*+•][ \t]+|\d+[.)][ \t]+)?\*\*([^*:"“”]{1,48}?):?[ \t]*\*\*[ \t]*:?/g, bare = /(?:^|\n)[ \t]*(?:[-*+•][ \t]+|\d+[.)][ \t]+)?([^\n:"“”*]{1,48}?)[ \t]*:(?=[ \t\n]*[("“*]|[ \t]*[\u0d00-\u0d7f])/g;
  const marks = [...said.matchAll(bold)], who = marks.length ? marks : [...said.matchAll(bare)];
  return who.flatMap((m, i) => {
    const rest = said.slice(m.index! + m[0].length, who[i + 1]?.index ?? said.length), quotes = [...rest.matchAll(/["“”]([^"“”]+)["“”]/g)].map(q => flat(q[1])).filter(Boolean);
    const text = quotes.length ? quotes.join(' ') : flat(rest.split(/\n[ \t]*\n/)[0].replace(/^[ \t*_]*\([^)]*\)[ \t*_:]*/, '').replace(/[*_]/g, '').replace(/[ \t]+-[ \t]*$/, ''));
    return text && !/^(none|no dialogue|nothing|[-–—.]+)\.?$/i.test(text) ? [{ who: flat(m[1]), text }] : [];
  });
}

export function readBoard(md: string, kind: Kind): Board {
  const text = tidy(md), rows = text.split('\n'), starts = rows.flatMap((l, i) => { const m = SCENE.exec(l); return m ? [{ i, level: m[1].length, title: plain(m[2]) }] : []; }), head = rows.slice(0, starts[0]?.i).join('\n');
  const raw = starts.map((s, n) => { let end = starts[n + 1]?.i ?? rows.length; for (let i = s.i + 1; i < end; i++) { const h = /^(#{1,6})[ \t]/.exec(rows[i]); if (h && h[1].length <= s.level) end = i; } return { title: s.title, body: rows.slice(s.i + 1, end).join('\n') }; });
  // the name: the first heading in Malayalam, or else what follows the dash in the first heading
  const titles = [...head.matchAll(/^#{1,3}[ \t]+(.+)$/gm)].map(m => plain(m[1])), first = titles[0] ?? '', tail = first.split(/\s[—–-]\s/).pop()!, ml = titles.find(t => /[\u0d00-\u0d7f]{3}/.test(t));
  const title = (ml ? ml.split(/\s[—–-]\s/).find(t => /[\u0d00-\u0d7f]{3}/.test(t))! : tail).replace(/\s*\([^)\u0d00-\u0d7f]*\)\s*$/, '').slice(0, 80);
  const shape: Shape | undefined = /9\s*[:：]\s*16|1080\s*[×x]\s*1920/i.test(head) ? 'tall' : /16\s*[:：]\s*9|1920\s*[×x]\s*1080/i.test(head) ? 'wide' : undefined;

  const read = raw.map(r => { const p = parts(r.body); return { ...r, time: `${p.time ?? ''} ${p.head}`, seen: (p.seen ?? '').replace(/(^|\s)[-*+•][ \t]+/g, '$1\n').split('\n\n').join('\n'), place: p.place ?? '', said: linesOf(p.said ?? '') }; });
  // everybody in the character list and everybody who speaks
  const people = new Map<string, string>(); let section = false;
  for (const m of text.matchAll(/^(#{1,6})[ \t]+(.+)$|^[ \t]*[-*+•][ \t]+\*\*([^*\n]{1,48}?):?\*\*:?[ \t]*((?:.+\n?)(?:(?![ \t]*[-*+•#\n]).+\n?)*)/gm)) { if (m[1]) section = /character|\bcast\b|കഥാപാത്ര/i.test(m[2]) && !SCENE.test(m[0]); else if (section) people.set(flat(m[3]).replace(/:$/, ''), m[4]); }
  for (const l of read.flatMap(r => r.said)) if (![...people.keys()].some(k => k.toLowerCase().startsWith(l.who.toLowerCase()))) people.set(l.who, '');
  const others = new Set<CharKey>(), fresh: Board['fresh'] = [];
  for (const [name, about] of people) {
    const who = named(name); if (who.length) { if (!who.some(k => own(k, kind))) others.add(who.find(k => C[k].kind === kind) ?? who[0]); continue; }
    if (NARRATOR.test(name) || EVERYONE.test(name) || THINGS.some(([r]) => r.test(name)) || name.split(/\s*(?:&|,|\band\b)\s*/i).every(n => named(n).length)) continue;
    fresh.push({ name, about: plain(about.replace(YOUTUBE, '')), links: videosIn(about) });
  }
  const loose = videosIn(text).filter(u => !fresh.some(f => f.links.includes(u))); if (fresh.length === 1) fresh[0].links.push(...loose); // a link that stands elsewhere can only be about the one new friend

  const says = (l: { who: string; text: string }): Line => { const each = l.who.split(/\s*(?:&|,|\band\b)\s*/i).flatMap(n => named(n).filter(k => own(k, kind))); return { ...l, cast: each, voice: each.length === 1 ? each[0] : NARRATOR.test(l.who) ? 'narrator' : THINGS.find(([r]) => r.test(l.who))?.[1] ?? (each.length || EVERYONE.test(l.who) ? undefined : 'narrator') }; }; // whoever is not drawn moves nobody's mouth
  const mentions = (t: string) => (Object.keys(C) as CharKey[]).filter(k => own(k, kind) && (new RegExp(`(^|[^a-z])${C[k].name.toLowerCase()}(?![a-z])`).test(t.toLowerCase()) || t.includes(C[k].ml)));
  const known = [...new Set(read.flatMap(r => [...r.said.flatMap(l => says(l).cast), ...mentions(r.seen)]))], lead = KINDS[kind].lead as CharKey, scenes: BoardScene[] = [], script: Script = { title, scenes: [] };
  /** A sentence that begins with somebody who cannot be drawn is not about the friend named before. */
  const strangers = [...fresh.map(f => f.name.replace(/\s*\(.*$/, '').replace(/^(.{3,}?)\s+the\s.*$/i, '$1').toLowerCase()), 'grandpa fish', 'paru', 'minnaminni'], stranger = (s: string) => { const l = s.toLowerCase(), at = (w: string) => l.search(new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`)), them = strangers.map(at).filter(i => i >= 0); return them.length > 0 && !known.some(k => { const i = at(C[k].name.toLowerCase()); return i >= 0 && i < Math.min(...them); }); };
  let set = KINDS[kind].set as SetKey;
  for (const r of read) {
    set = [r.place, r.seen, r.title].map(t => placeIn(t, kind)).find(Boolean) ?? set;
    const spots = S[set].spots, lines = r.said.map(says), all = /\b(friends|everyone|everybody|they all|all (?:four|five|three|of them)|the others|group)\b|എല്ലാവരും/i.test(r.seen) || lines.some(l => EVERYONE.test(l.who)), here = all && known.length ? known : [...new Set([...lines.flatMap(l => l.cast), ...mentions(r.seen)])], cast = here.length ? here : [known[0] ?? lead];
    const told = plain(r.seen.replace(/["“”]/g, '').replace(/([^.!?\n])\n(?=\s*\S)/g, '$1 ')).split(/(?<=[.!?])\s+/), got = readStory(told.filter(s => !stranger(s)).join(' '), kind, cast), seen: Step[] = got.script.scenes.flatMap(s => s.steps).map(s => ({ ...s, who: s.who.filter(w => cast.includes(w)), face: s.face && cast.includes(s.face as CharKey) ? s.face : undefined, to: s.to && !spots[s.to] ? 'center' : s.to })).filter(s => s.who.length && s.action !== 'talk');
    const said: Step[] = lines.map((l, i) => { const before = lines[i - 1]?.cast[0], who = l.cast.length ? l.cast : EVERYONE.test(l.who) ? cast : undefined; return who ? { who, action: 'talk', say: l.text, face: who.length === 1 && before && before !== who[0] ? before : undefined } : { who: [cast[0]], action: 'idle', say: l.text, camera: { framing: 'group' } }; }); // whoever cannot be seen is heard, and the others listen
    // what is seen and what is said take turns, and run at the same time where different friends do them
    const steps: Step[] = [], share = said.length ? seen.length / said.length : 0; let k = 0, chain: CharKey[] = [], talk = false;
    const put = (s: Step) => { const t = Boolean(s.say); if (steps.length && !(t && talk) && !s.who.some(w => chain.includes(w))) { steps.push({ ...s, together: true }); chain.push(...s.who); talk ||= t; } else { steps.push(s); chain = [...s.who]; talk = t; } };
    said.forEach((s, i) => { while (k < Math.ceil(share * (i + 1)) && k < seen.length) put(seen[k++]); put(s); }); while (k < seen.length) put(seen[k++]);
    const idle = cast.filter(w => !steps.some(s => s.who.includes(w))); if (idle.length || !steps.length) steps.push({ who: idle.length ? idle : cast, action: 'idle', together: steps.length > 0 });
    script.scenes.push({ set, steps }); scenes.push({ title: r.title, seconds: seconds(r.time), set, lines, missed: [...told.filter(stranger).map(s => s.replace(/[.!?]+$/, '')), ...got.missed] });
  }
  return { title, shape, scenes, fresh, script, missed: scenes.flatMap(s => s.missed), others: [...others] };
}

/** Gives every line its speaker, and every scene the length the storyboard asks for, or longer where the words need it. */
export function fitBoard(made: { scenes: Scene[]; cues: Cue[] }, board: Board) {
  const lines = board.scenes.flatMap(s => s.lines); made.cues.forEach((c, i) => { if (lines[i]?.voice) c.who = lines[i].voice; });
  let from = 0; for (const [i, s] of made.scenes.entries()) { const by = Math.max(0, (board.scenes[i]?.seconds ?? 0) - s.duration), end = from + s.duration; if (by) for (const c of made.cues) if (c.start >= end - 1e-6) { c.start += by; c.end += by; } s.duration += by; from += s.duration; }
  return made;
}
