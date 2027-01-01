// "New script" on the page Scripts: a story the creator writes in the app, kept in storyboard/ in the same form as
// all others (minnu-story, references/template.md), so that the reader, the assessment and the agent understand it.
import { upload } from './agent.mjs';
import { PROFILES } from './shared/profiles.mjs';
import { CHARACTERS } from './shared/catalog.mjs';
import { problem, readStory, sayable, spoken } from './show.mjs';

export const CAST = ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], RULE = '-'.repeat(72); // only these may be in every episode
const one = (v, n) => String(v ?? '').replace(/[*_\\`#\0]/g, '').replace(/\s+/g, ' ').trim().slice(0, n), need = (ok, text) => { if (!ok) throw problem(400, text); };
const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
/** What was typed, cleaned: signs that mean something in the file are taken out, empty lines and scenes too. */
function clean(o) {
  const title = one(o?.title, 100).replace(/[()]/g, '').replace(/\s*(?:-{2,}|[—–])\s*/g, ' ').trim(), english = one(o?.english, 80).replace(/[()]/g, '').trim();
  const scenes = (Array.isArray(o?.scenes) ? o.scenes : []).slice(0, 40).map(s => ({
    title: one(s?.title, 100), visual: String(s?.visual ?? '').slice(0, 3000).split(/\r?\n/).map(l => one(l.replace(/^\s*[-+•]\s+/, ''), 1000)).filter(Boolean),
    lines: (Array.isArray(s?.lines) ? s.lines : []).slice(0, 60).map(l => ({ who: l?.who, text: one(l?.text, 300).replace(/["“”]/g, '’') })).filter(l => l.text),
  })).filter(s => s.title || s.visual.length || s.lines.length);
  return { title, english, story: one(o?.story, 600), learn: one(o?.learn, 300), home: one(o?.home, 400), scenes };
}
/** How long each scene takes: its words, and time to look. An episode has 60 seconds at least. */
export function times(scenes) {
  const raw = scenes.map(s => 3.5 + s.lines.reduce((n, l) => n + spoken(l.text) + .5, 0)), sum = raw.reduce((a, b) => a + b, 0), whole = Math.max(60, Math.ceil(sum / 5) * 5); let t = 0;
  return raw.map((r, i) => { const from = Math.round(t); t += r * whole / sum; return [from, i === raw.length - 1 ? whole : Math.round(t)]; });
}
export function compose(o) {
  const s = clean(o); need(s.title, 'Give the story a title first.'); need(s.scenes.length, 'Write at least one scene.');
  s.scenes.forEach((c, i) => c.lines.forEach(l => { need(CAST.includes(l.who), `Scene ${i + 1}: choose who says “${l.text}”.`); need(sayable(l.text), `Scene ${i + 1}: “${l.text}” has signs that nobody can say. Use letters, numbers and . , ! ? only.`); }));
  need(s.scenes.some(c => c.lines.length), 'Nobody says anything yet. Add at least one line.');
  const t = times(s.scenes), whole = t.at(-1)[1], name = id => CHARACTERS[id].name, words = s.scenes.flatMap(c => [c.title, ...c.visual, ...c.lines.map(l => l.who)]).join(' ').toLowerCase(), cast = CAST.filter(id => new RegExp(`\\b${id}\\b`).test(words));
  const looks = id => { const p = PROFILES[id]; return `${p.look}${p.wears && p.wears !== 'Nothing' ? `. Wears ${p.wears[0].toLowerCase() + p.wears.slice(1)}` : ''}.`; };
  return [`# Minnu & Mittu --- ${s.title}`, '## Vertical Storyboard',
    [`**Episode:** ${s.title}${s.english ? ` (${s.english})` : ''}`, `**Duration:** ${whole} seconds`, '**Format:** Vertical 9:16', '**Resolution:** 1080 × 1920', '**Frame rate:** 30 FPS', '**Audience:** Preschool children (under 5)'].join('\\\n'),
    s.story && `**Story:** ${s.story}`, RULE, '## Characters', cast.map(id => `-   **${name(id)}:** ${looks(id)}`).join('\n'), '**Visual continuity:** Follow the approved character PDF for exact designs, colours, proportions, accessories and relative sizes.', RULE, '## Storyboard',
    ...s.scenes.flatMap((c, i) => [`### Scene ${i + 1} --- ${c.title || 'Scene ' + (i + 1)}`, `**Time:** ${clock(t[i][0])}--${clock(t[i][1])} (${t[i][1] - t[i][0]} seconds)`,
      c.visual.length && `**Visual**\n\n${c.visual.map(v => `-   ${v}`).join('\n')}`, `**Dialogue**\n\n${c.lines.map(l => `-   **${name(l.who)}:** "${l.text}"`).join('\n') || '-   None.'}`, RULE]),
    s.learn && `### Learning Point\n\n**${s.learn}**`, s.home && `**Note for parents, to try at home:** ${s.home}`, '**End card:** Minnu & Mittu'].filter(Boolean).join('\n\n') + '\n';
}
/** Writes the file, after reading it back: what the creator typed must come out again, line by line. */
export async function create(o, dir) {
  const md = compose(o), s = clean(o), back = readStory(md), same = back.title === s.title && back.scenes.length === s.scenes.length && back.scenes.every((c, i) => c.lines.length === s.scenes[i].lines.length && c.lines.every((l, k) => l.text === s.scenes[i].lines[k].text && l.who.toLowerCase() === s.scenes[i].lines[k].who));
  if (!same) throw problem(500, 'This script could not be read back as you wrote it, so it was not kept. Your text is still here.');
  return upload(`minnu_mittu_${s.english || 'my_script_' + new Date().toLocaleDateString('sv')}_vertical_storyboard.md`, md, dir);
}
