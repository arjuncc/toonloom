// Which mouth belongs to which sound, after the lip-sync sheet of Minnu. The spoken words themselves
// (the subtitle) say which mouths come one after another, in Malayalam or English letters; no AI is used.
import { clamp, lerp, smooth } from './types';

/** open: how far the jaw drops; round: towards a small ring; wide: corners pulled apart; teeth: how much of them shows; tongue: up behind the teeth. */
export interface Mouth { open: number; round: number; wide: number; teeth: number; tongue: number }
const M = (open: number, round = 0, wide = 0, teeth = 0, tongue = 0): Mouth => ({ open, round, wide, teeth, tongue });
const SHAPES = { a: M(0.85, 0, 0.12), e: M(0.42, 0, 1, 0.45), o: M(0.72, 1), u: M(0.22, 1), m: M(0), f: M(0.2, 0, 0.55, 1), l: M(0.6, 0, 0.1, 0, 1), w: M(0.06, 1), s: M(0.3, 0, 0.9, 1), k: M(0.4, 0, 0.12), rest: M(0) };
type Sound = keyof typeof SHAPES;
const sets = (s: string, k: Sound) => [...s].map(c => [c, k] as [string, Sound]);
/** Malayalam consonants carry an "a" unless a vowel sign or the chandrakkala follows. */
const CONSONANT = new Map<string, Sound>([...sets('പബഭമ', 'm'), ...sets('ഫവ', 'f'), ...sets('തഥദധനലളഴറര', 'l'), ...sets('ടഠഡഢണ', 'l'), ...sets('സഷശചഛജഝഞ', 's'), ...sets('കഖഗഘങഹയ', 'k')]);
const VOWEL = new Map<string, Sound>([...sets('അആാഐഔ', 'a'), ...sets('ഇഈഎഏിീെേൈ', 'e'), ...sets('ഒഓൊോൌൗ', 'o'), ...sets('ഉഊുൂഋൃ', 'u')]), CLOSED = new Map<string, Sound>([...sets('ം', 'm'), ...sets('ൻൽൾൺർൿ', 'l')]);
const LATIN = new Map<string, Sound>([...sets('a', 'a'), ...sets('eiy', 'e'), ...sets('o', 'o'), ...sets('u', 'u'), ...sets('w', 'w'), ...sets('q', 'w'), ...sets('mbp', 'm'), ...sets('fv', 'f'), ...sets('ltdnr', 'l'), ...sets('szcjx', 's'), ...sets('kgh', 'k')]);

interface Beat { k: Sound; n: number }
function read(text: string): Beat[] {
  const out: Beat[] = [], s = [...text.toLowerCase()], put = (k: Sound, n: number) => { const l = out[out.length - 1]; if (l?.k === k) l.n = Math.min(l.n + n * 0.5, 2.4); else out.push({ k, n }); };
  for (let i = 0; i < s.length; i++) {
    const c = s[i], next = s[i + 1] ?? '';
    if (CONSONANT.has(c)) { put(CONSONANT.get(c)!, 0.65); if (next !== '്' && !VOWEL.has(next)) put('a', 0.9); }
    else if (VOWEL.has(c)) put(VOWEL.get(c)!, 'ാീൂേോആഈഊഏഓ'.includes(c) ? 1.6 : 1.1);
    else if (CLOSED.has(c)) put(CLOSED.get(c)!, 0.8);
    else if (c === 't' && next === 'h') { put('l', 0.8); i++; } else if (c === 'o' && next === 'o') { put('u', 1.5); i++; } else if (c === 'e' && next === 'e') { put('e', 1.6); i++; }
    else if (LATIN.has(c)) put(LATIN.get(c)!, 'aeiou'.includes(c) ? 1.1 : 0.65);
    else if (/\s/.test(c)) put('rest', 0.35); else if (/[.,!?…]/.test(c)) put('rest', 1.3);
  }
  while (out[out.length - 1]?.k === 'rest') out.pop();
  return out;
}
const known = new Map<string, { beats: Beat[]; total: number }>();
const BABBLE = 'la ma vo ne tu sa bi mo la fe';
const loopable = (text?: string) => !(text?.trim() && /\p{L}/u.test(text));
/** The mouth at a moment. u: seconds since the words began, dur: how long they are on the screen, slow: 1 for talking, more for singing. */
export function mouthOf(text: string | undefined, u: number, dur: number, slow = 1, recorded = false): Mouth { // recorded: a voice that may stretch its words, so the shapes last until it ends
  if (!loopable(text) && dur < 1e5) slow = 1; // written words always fit their time
  const t = loopable(text) ? BABBLE : text!; let q = known.get(t); if (!q) { const beats = read(t); if (known.size > 200) known.clear(); known.set(t, (q = { beats, total: beats.reduce((s, b) => s + b.n, 0) })); }
  if (!q.beats.length) return SHAPES.rest;
  const loop = t === BABBLE, each = (loop ? 0.12 : clamp((dur * 0.9) / q.total, 0.05, recorded ? 0.26 : 0.155)) * slow; let x = (u - 0.08) / each; if (recorded && !loop && x > q.total) x %= q.total; if (loop) { if (u > dur - 0.15 || u < 0) return SHAPES.rest; x = ((x % (q.total + 1)) + q.total + 1) % (q.total + 1); }
  if (x < 0) return SHAPES.rest;
  let i = 0; while (i < q.beats.length && x >= q.beats[i].n) x -= q.beats[i++].n;
  const now = SHAPES[q.beats[i]?.k ?? 'rest'], was = SHAPES[q.beats[i - 1]?.k ?? 'rest'], g = smooth((x * each) / 0.06); // it glides quickly from one to the next
  return { open: lerp(was.open, now.open, g), round: lerp(was.round, now.round, g), wide: lerp(was.wide, now.wide, g), teeth: lerp(was.teeth, now.teeth, g), tongue: lerp(was.tongue, now.tongue, g) };
}
/** Follows a recorded voice: the words give the shape, the loudness says how far it opens and when it is shut. */
export const voiced = (m: Mouth, loud: number): Mouth => { const l = clamp(loud * 1.5, 0, 1); return loud < 0.04 ? SHAPES.rest : { ...m, open: Math.max(m.open, 0.12) * lerp(0.35, 1.1, l) }; };
