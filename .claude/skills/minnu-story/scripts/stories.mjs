// What stories there are, and whether a new one is well made.
//   node stories.mjs list                 every story: title, what it teaches, whether its video is made
//   node stories.mjs check <file.md>      times, lines, words, title and characters of a new story
//   node stories.mjs app                  what the app can already show: places, things, weather and what each friend can do
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), at = (...p) => path.join(root, ...p);
const ML = /[\u0D00-\u0D7F]/, plain = s => s.replace(/\\$/gm, '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim();
/** Small differences in a title (signs, spaces) do not make it another story. */
const key = s => (s ?? '').replace(/[^\u0D00-\u0D7F]/g, '');

function read(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), head = text.split(/^#{1,4} .*scene\s*\d/im)[0];
  const label = n => plain(new RegExp(`\\*\\*${n}:?\\*\\*:?[ \\t]*(.+(?:\\n(?![\\n#*-]).+)*)`, 'i').exec(text)?.[1] ?? '');
  const heads = [...head.matchAll(/^#{1,3}[ \t]+(.+)$/gm)].map(m => plain(m[1])), title = plain((heads.find(h => ML.test(h)) ?? label('Episode') ?? '').split(/\s-{2,3}\s|\s[—–]\s/).pop() ?? '') || heads[0];
  const learn = plain(/^#{2,4}[ \t]+Learning Point[ \t]*\n+(.+(?:\n(?!\n).+)*)/im.exec(text)?.[1] ?? '') || label('Core idea') || label('Theme');
  const scenes = [...text.matchAll(/^#{2,4} .*?scene\s*\d+\s*[-—–:]*\s*(.+)$/gim)].map(m => plain(m[1])); // older ones have no Story: their scene titles tell the plot
  return { file, text, title, learn, story: label('Story'), plot: scenes.join(' > ') };
}
const boards = dir => fs.existsSync(at(dir)) ? fs.readdirSync(at(dir)).filter(f => f.endsWith('.md') && f !== 'feedback.md').map(f => read(at(dir, f))) : [];
const projects = () => fs.readdirSync(at('data/projects')).filter(f => f.endsWith('.json')).flatMap(f => { try { return [{ id: f.slice(0, -5), key: key(JSON.parse(fs.readFileSync(at('data/projects', f), 'utf8')).name) }]; } catch { return []; } });
/** The folder of an episode names the title in the first line of its make.mjs. */
const folders = () => fs.readdirSync(at('data/episodes')).flatMap(d => { const f = at('data/episodes', d, 'make.mjs'); return fs.existsSync(f) ? [{ d, key: key(fs.readFileSync(f, 'utf8').split('\n').slice(0, 4).join(' ')) }] : []; });

function list() {
  const P = projects(), F = folders(), line = b => { const k = key(b.title), p = k && P.find(p => p.key.startsWith(k)), f = k && F.find(f => f.key.includes(k)); return `- ${b.title}  [${p ? 'project ' + p.id : f ? 'begun: data/episodes/' + f.d : 'NO VIDEO YET'}]\n    ${b.story || b.plot || '-'}\n    teaches: ${b.learn || '-'}\n    ${path.relative(root, b.file).replaceAll('\\', '/')}`; };
  console.log('STORIES\n' + boards('storyboard').map(line).join('\n'));
  const d = boards('storyboard/drafts'); if (d.length) console.log('\nDRAFTS, not approved by the creator\n' + d.map(line).join('\n'));
  const no = boards('storyboard/drafts/not-used'); if (no.length) console.log('\nNOT LIKED, do not tell again\n' + no.map(b => `- ${b.title}: ${b.story}`).join('\n'));
  if (fs.existsSync(at('storyboard/drafts/feedback.md'))) console.log('\nWHAT THE CREATOR SAID (storyboard/drafts/feedback.md)\n' + fs.readFileSync(at('storyboard/drafts/feedback.md'), 'utf8'));
}

/** Letters that carry a vowel: about how many syllables are spoken. A line lasts about .91 s + .168 s for each (measured on 224 recorded lines of 14 episodes). */
const syllables = s => (s.match(/[\u0D05-\u0D14]|[\u0D15-\u0D39](?!\u0D4D)/g) ?? []).length;
const secs = (m, s) => +m * 60 + +s, clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
function check(file) {
  const b = read(file), bad = [], look = [], length = secs(...(/(\d+)\s*min/i.test(plain(/\*\*Duration:\*\*(.*)/i.exec(b.text)?.[1] ?? '')) ? [RegExp.$1, 0] : [0, /\*\*Duration:\*\*\s*(\d+)/i.exec(b.text)?.[1] ?? 60]));
  const parts = b.text.split(/^### Scene \d+/m).slice(1).map(p => p.split(/^#{1,3} /m)[0]); if (parts.length < 4) bad.push(`only ${parts.length} scenes found; each begins with "### Scene 1 --- Title"`);
  let end = 0, talk = 0, count = 0, silent = 0; const who = new Map(), seen = new Map();
  parts.forEach((p, i) => {
    const n = i + 1, t = /\*\*Time:\*\*\s*(\d+):(\d\d)\s*(?:--|–|-)\s*(\d+):(\d\d)/.exec(p); if (!t) return bad.push(`scene ${n}: no time`);
    const a = secs(t[1], t[2]), z = secs(t[3], t[4]), said = +(/\((\d+) seconds?\)/.exec(p)?.[1] ?? z - a); if (a !== end) bad.push(`scene ${n} begins at ${clock(a)}, but the one before ends at ${clock(end)}`); if (said !== z - a) bad.push(`scene ${n}: says ${said} seconds, but the times make ${z - a}`); end = z;
    for (const k of ['Visual', 'Camera', 'Dialogue', 'Audio']) if (!new RegExp(`\\*\\*${k}\\*\\*`).test(p)) bad.push(`scene ${n}: no **${k}**`);
    const lines = [...(p.split('**Dialogue**')[1] ?? '').split('**Audio**')[0].matchAll(/\*\*([^*:]+):\*\*\s*["“]([^"”]+)["”]/g)]; let s = 0;
    for (const [, w, x] of lines) { count++; who.set(w, (who.get(w) ?? 0) + 1); const y = syllables(x), words = x.replace(/[^\u0D00-\u0D7FA-Za-z\s]/g, ' ').trim().split(/\s+/).length; s += .91 + .168 * y; if (words > 8) look.push(`scene ${n}: ${words} words in one line: ${x}`); if (!ML.test(x)) bad.push(`scene ${n}: not in Malayalam letters: ${x}`); seen.set(x, (seen.get(x) ?? 0) + 1); }
    talk += s; silent = lines.length ? 0 : silent + z - a; if (silent > 8) look.push(`scene ${n}: nobody speaks for ${silent} seconds; more than 8 drags`);
    if (s > z - a - .3) look.push(`scene ${n}: about ${s.toFixed(1)} s of talk in ${z - a} s: too full`); else if (lines.length && z - a - s > 7) look.push(`scene ${n}: about ${s.toFixed(1)} s of talk in ${z - a} s: rather empty`);
  });
  // what the Instagram numbers ask for: a quick opening, something to do at home, a question to answer
  const opening = parts[0] ?? '', first = /\*\*[^*:]+:\*\*\s*["“]([^"”]+)["”]/.exec(opening.split('**Dialogue**')[1]?.split('**Audio**')[0] ?? '')?.[1];
  if (!first) bad.push('scene 1: nobody speaks; many people swipe on within 3 seconds');
  else if (first.replace(/[^\u0D00-\u0D7FA-Za-z\s]/g, ' ').trim().split(/\s+/).length > 6 || !/[?!]/.test(first)) look.push(`scene 1: the first line should have at most 6 words and ask or call out: ${first}`);
  if (/(?<!no |not an |without an? )establishing/i.test(opening.split('**Camera**')[1]?.split('**Dialogue**')[0] ?? '')) look.push('scene 1: begins with an establishing shot; begin close, in the middle of something');
  if (!/\*\*Note for parents[^*]*\*\*:?[ \t]*\S/i.test(b.text)) bad.push('no **Note for parents, to try at home:** (something to do at home is what gets saved)');
  if (!ML.test(/^#{2,4}[ \t]+Question for the comments[ \t]*\n+(.+)/im.exec(b.text)?.[1] ?? '')) bad.push('no "### Question for the comments" with a question in Malayalam under it');
  if (talk > length * .78) look.push(`about ${talk.toFixed(0)} s of talk in ${length} s leaves little time to look, laugh and answer`);
  if (end !== length) bad.push(`the scenes end at ${clock(end)}, the story should last ${clock(length)}`);
  if (!ML.test(b.title)) bad.push('no title in Malayalam in the first heading'); if (!b.learn) bad.push('no "### Learning Point"'); if (!b.story) bad.push('no **Story:** in one or two sentences'); if (/minnu\s*(&|and)\s*friends/i.test(b.text)) bad.push('the show is called "Minnu & Mittu", not "Minnu & Friends"');
  if (!who.has('Minnu')) bad.push('Minnu does not speak; she leads the show');
  for (const o of [...boards('storyboard'), ...boards('storyboard/drafts/not-used')]) if (path.resolve(o.file) !== path.resolve(file) && key(o.title) && key(o.title) === key(b.title)) bad.push('there is already a story with this title: ' + path.relative(root, o.file));
  console.log(`${b.title}\n${parts.length} scenes, ${length} s, ${count} lines, about ${talk.toFixed(0)} s of talk; ${[...who].map(([w, n]) => `${w} ${n}`).join(', ')}`);
  for (const x of look) console.log('look at it:', x); for (const x of bad) console.log('MUST CHANGE:', x);
  const cast = spawnSync(process.execPath, [at('data/episodes/common/cast.mjs'), path.resolve(file)], { encoding: 'utf8' }); console.log('\ncharacters:\n' + (cast.stdout + cast.stderr).trim());
  if (bad.length || cast.status) process.exit(1); console.log('\nOK');
}
/** Names only, for the 2D screen and the six who are always allowed. */
async function app() {
  const m = await import('../../../../shared/catalog.mjs'), is2d = x => !x.kind || x.kind === '2d', six = ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], can = k => six.filter(c => m.canDo(k, c));
  console.log('PLACES'); for (const [k, s] of Object.entries(m.SETS)) if (is2d(s)) console.log('  ' + k + ': ' + s.name + ', ' + s.about);
  const names = o => Object.entries(o).map(([k, x]) => k + ' (' + (x.name ?? x) + ')').join(', '); console.log('THINGS\n  ' + names(m.THINGS) + '\nWEATHER\n  ' + names(m.WEATHER));
  const A = Object.entries(m.ACTIONS).filter(([k, a]) => is2d(a) && can(k).length), say = ([k, a]) => k + ' (' + a.name + (a.set ? ', only in ' + a.set : '') + ')';
  console.log('MOVEMENTS of all six\n  ' + A.filter(([k]) => can(k).length === 6).map(say).join(', ') + '\nMOVEMENTS of some'); for (const x of A) if (can(x[0]).length < 6) console.log('  ' + say(x) + ': ' + can(x[0]).join(', '));
}
const [what, file] = process.argv.slice(2); if (what === 'list') list(); else if (what === 'app') await app(); else if (what === 'check' && file && fs.existsSync(file)) check(file); else { console.error('node stories.mjs list | app | check <file.md>'); process.exit(2); }
