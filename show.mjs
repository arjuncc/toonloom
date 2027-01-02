// What there is of the show: the stories (storyboard/), the videos (data/exports/), the finished
// episodes (episodes/) and which of them are on Instagram already (data/instagram-posts.json).
// Used by the window Episodes and the pages Strategy, Assessment and Post.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DATA = process.env.TOONLOOM_DATA ? path.resolve(process.env.TOONLOOM_DATA) : path.join(ROOT, 'data');
export const EXPORTS = path.join(DATA, 'exports');
export const EPISODES = path.join(ROOT, 'episodes'); // the newest version of every finished episode, each once
export const problem = (status, message) => Object.assign(new Error(message), { status });
export const VIDEO = /^[a-z0-9-]{1,120}\.mp4$/i;

export async function readJson(file, otherwise) { try { return JSON.parse(await fsp.readFile(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return otherwise; throw e; } }
export async function writeJson(file, value) { await fsp.mkdir(path.dirname(file), { recursive: true }); const tmp = `${file}.${crypto.randomUUID()}.tmp`; await fsp.writeFile(tmp, JSON.stringify(value, null, 1));
  for (let i = 0; ; i++) try { return await fsp.rename(tmp, file); } catch (e) { if (i > 50 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) { await fsp.rm(tmp, { force: true }).catch(() => {}); throw e; } await new Promise(r => setTimeout(r, Math.min(60, 5 + i * 5) * (0.5 + Math.random()))); } // Windows refuses while somebody is just reading the file
}

// ---------------------------------------------------------------- stories
const MALAYALAM = /[\u0D00-\u0D7F]/, plain = s => s.replace(/\\(?=\s|$)/g, '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim();
const letters = s => (s ?? '').replace(/[^\u0D00-\u0D7F]/g, ''); // small differences in a title (signs, spaces) do not make it another story
/** Letters that carry a vowel, about as many as syllables are spoken; the seconds were measured on 224 recorded lines (minnu-story, stories.mjs). */
const syllables = s => (s.match(/[\u0D05-\u0D14]|[\u0D15-\u0D39](?!\u0D4D)/g) ?? []).length;
export const spoken = s => 0.91 + 0.168 * syllables(s);

/** Malayalam, or plain words: what can be a spoken line, and not a note in quotation marks. */
export const sayable = s => MALAYALAM.test(s) || /^[\w\s!?.,…'’-]+$/.test(s);

export function readStory(md) {
  const text = md.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), begin = /^#{1,4} .*(?:scene|sequence)\s*\d/im, head = text.split(begin)[0];
  const label = n => plain(new RegExp(`\\*\\*${n}:?\\*\\*:?[ \\t]*(.+(?:\\n(?![\\n#*-]).+)*)`, 'i').exec(text)?.[1] ?? '');
  const heads = [...head.matchAll(/^#{1,3}[ \t]+(.+)$/gm)].map(m => plain(m[1])), whole = heads.find(h => MALAYALAM.test(h)) ?? label('Episode');
  const title = plain((whole ?? '').split(/\s-{2,3}\s|\s[—–]\s/).pop() ?? '').replace(/\s*\([^)]*\)\s*$/, '') || heads[0] || 'Story';
  const learn = plain(/^#{2,4}[ \t]+Learning Point[ \t]*\n+(.+(?:\n(?!\n).+)*)/im.exec(text)?.[1] ?? '') || label('Core idea') || label('Theme');
  const home = /\*\*Note for parents[^*]*\*\*/i.test(text) ? label('Note for parents[^*]*?') : '';
  const story = label('Story') || plain(/^#{2,3}[ \t]+(?:\d+\.\s*)?Story Summary[ \t]*\n+(.+(?:\n(?!\n).+)*)/im.exec(text)?.[1] ?? '');
  const found = [...text.matchAll(/^#{2,4} .*?(?:scene|sequence)\s*(\d+)\s*[-—–:]*\s*(.*)$/gim)];
  const scenes = found.map((m, i) => {
    const body = text.slice(m.index + m[0].length, found[i + 1]?.index).split(new RegExp(`^#{1,${/^#+/.exec(m[0])[0].length}} `, 'm'))[0], t = /(\d+):(\d\d)\s*(?:-{1,3}|–|—)\s*(\d+):(\d\d)/.exec(body), at = t && [t[1] * 60 + +t[2], t[3] * 60 + +t[4]];
    const lines = [...body.replace(/\s+/g, ' ').matchAll(/\*\*([^*:"]{1,40}?):?\*\*:?\s*(?:\([^)]*\)\s*)?["“]([^"”]+)["”]/g)].map(l => ({ who: plain(l[1]), text: l[2].trim() })).filter(l => sayable(l.text));
    const seen = /(?:^|\n)\s*(?:\*\*|#{2,4} )Visual[^\n*]*(?:\*\*)?:?\s*([\s\S]*?)(?=\n\s*(?:\*\*(?:Camera|Dialogue|Audio|Sound|Transition|Text)|#{1,4} |-{5,})|$)/i.exec(body)?.[1] ?? '', visual = plain(seen.replace(/(^|\s)[-*+]\s+/g, ' '));
    return { n: Number(m[1]), title: plain(m[2]), visual, from: at?.[0] ?? null, to: at?.[1] ?? null, lines };
  });
  return { title, learn, home, story, scenes, text };
}

const KINDS = {
  nature: { name: 'Little discoveries', about: 'How something in nature works: rain, shadows, an echo' },
  play: { name: 'Playing together', about: 'Games, counting, taking turns' },
  heart: { name: 'Kind hearts', about: 'Sharing, helping, being patient' },
};
export const kinds = KINDS;
const kindOf = learn => /play\w* together|your turn|count|കളിക്ക/i.test(learn) ? 'play' : /natur|curio|discover|grow|echo|light|colou?r|leaves|float|plant|sound/i.test(learn) ? 'nature' : 'heart';

/** Every storyboard, with the number of its episode when it has one. */
export async function stories() {
  const names = async dir => { try { return (await fsp.readdir(path.join(ROOT, dir))).filter(f => f.endsWith('.md') && f !== 'feedback.md').map(f => `${dir}/${f}`); } catch { return []; } };
  const projects = []; // a newer storyboard has no number in its name, but the id of its cartoon has one
  for (const f of await fsp.readdir(path.join(ROOT, 'data/projects')).catch(() => [])) if (/^[a-z]+\d+\.json$/i.test(f)) try { projects.push({ n: Number(/(\d+)\.json$/.exec(f)[1]), name: letters(JSON.parse(await fsp.readFile(path.join(ROOT, 'data/projects', f), 'utf8')).name) }); } catch { /* skip unreadable files */ }
  return Promise.all([...await names('storyboard'), ...await names('storyboard/drafts')].map(async file => {
    const s = readStory(await fsp.readFile(path.join(ROOT, file), 'utf8')), special = /special/i.test(file), k = letters(s.title);
    const n = special ? null : Number(/episode_0*(\d+)|_ep0*(\d+)/i.exec(file)?.slice(1).find(Boolean) ?? projects.find(p => k && p.name.startsWith(k))?.n ?? 0) || null;
    return { ...s, begun: projects.some(p => k && p.name.startsWith(k)), id: path.basename(file, '.md'), file, draft: file.includes('/drafts/'), special, number: n, kind: kindOf(s.learn) };
  }));
}

// ---------------------------------------------------------------- finished videos
/** minnu-episode-03-... and minnu-short-03-... show the same story. */
export const numberOf = file => Number(/^minnu-(?:episode|short)-0*(\d+)-/i.exec(file)?.[1] ?? 0) || null;
const measured = new Map(), KNOWN = path.join(DATA, 'measured.json'); let known = null; // in a file too, so that not every video is opened again after a restart
export async function measure(file, dir = EXPORTS) {
  const full = path.join(dir, file), stat = await fsp.stat(full).catch(() => null); if (!stat) return null;
  const old = measured.get(full); if (old?.modified === stat.mtimeMs && old.size === stat.size) return old;
  const p = await new Promise(done => execFile('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=duration', '-of', 'json', full], { windowsHide: true, timeout: 20e3 }, (e, out) => { try { done(e ? null : JSON.parse(out)); } catch { done(null); } }));
  const v = p?.streams?.find(s => s.codec_type === 'video'); if (!v) return null; // still being written, or broken
  const m = { file, size: stat.size, modified: stat.mtimeMs, seconds: Number(p.format?.duration) || 0, width: v.width, height: v.height, codec: v.codec_name, sound: p.streams.some(s => s.codec_type === 'audio'), number: numberOf(file) }; measured.set(full, m); return m;
}
export async function videos() {
  await (known ??= readJson(KNOWN, []).then(l => { for (const [k, m] of l) if (!measured.has(k)) measured.set(k, m); }).catch(() => {})); const before = new Set(measured.values());
  const files = (await fsp.readdir(EXPORTS).catch(() => [])).filter(f => VIDEO.test(f)), out = []; let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < files.length) { const m = await measure(files[i++]); if (m) out.push(m); } }));
  if ([...measured.values()].some(m => !before.has(m))) await writeJson(KNOWN, [...measured].filter(([k]) => fs.existsSync(k))).catch(() => {});
  return out.sort((a, b) => b.modified - a.modified);
}
/** The finished episodes: the ones with the title at the end, each once. */
export const episodes = list => { const by = new Map(); for (const v of list) if (/^minnu-episode-\d+-.*-title-at-end\.mp4$/i.test(v.file) && !by.has(v.number)) by.set(v.number, v); return [...by.values()].sort((a, b) => a.number - b.number); };

/** The texts for posting, out of a file in posts/ (written by minnu-post): "## Instagram", "### Description", then a block ```text. */
export function readTexts(md) {
  const out = []; let place = null, part = null, block = null;
  for (const line of md.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
    if (block) { if (!line.startsWith('```')) { block.push(line); continue; } const text = block.join('\n').trim(); if (text && place) { let p = out.find(o => o.place === place); if (!p) out.push(p = { place, parts: [] }); p.parts.push({ name: part ?? 'Text', text }); } block = null; continue; }
    const h = /^(##|###)\s+(.+?)\s*$/.exec(line); if (h?.[1] === '##') { place = h[2]; part = null; } else if (h) part = h[2]; else if (line.startsWith('```')) block = [];
  }
  return out;
}
const bare = f => f.replace(/\.(?:mp4|md)$/i, '').replace(/-title-at-end$/i, '');
/** For a video: the file with its own name, otherwise the one of the same episode. */
async function textsOf(files, video) {
  const n = numberOf(video), f = files.find(f => bare(f) === bare(video)) ?? (n && files.find(f => /^minnu-episode-/i.test(f) && numberOf(f) === n)); if (!f) return null;
  const places = readTexts(await fsp.readFile(path.join(ROOT, 'posts', f), 'utf8').catch(() => '')); return places.length ? { file: 'posts/' + f, places } : null;
}

export const textsFor = async video => textsOf((await fsp.readdir(path.join(ROOT, 'posts')).catch(() => [])).filter(f => f.endsWith('.md')), video);

/** The folder episodes/ for the window Episodes: the episodes with the newest first, then other videos such as a greeting. */
export async function finished(dir = EPISODES) {
  const files = (await fsp.readdir(dir).catch(() => [])).filter(f => VIDEO.test(f)), [list, boards, done] = await Promise.all([Promise.all(files.map(f => measure(f, dir))), stories(), posted()]);
  // The page Post takes its videos from data/exports: there the same video may have a longer name.
  const made = await Promise.all((await fsp.readdir(EXPORTS).catch(() => [])).filter(f => VIDEO.test(f)).map(async f => ({ f, size: (await fsp.stat(path.join(EXPORTS, f)).catch(() => null))?.size })));
  const words = (await fsp.readdir(path.join(ROOT, 'posts')).catch(() => [])).filter(f => f.endsWith('.md'));
  return (await Promise.all(list.filter(Boolean).map(async v => ({ ...v, texts: await textsOf(words, v.file) })))).map(v => {
    const twins = made.filter(m => m.size === v.size).map(m => m.f), p = done.find(p => p.state === 'posted' && same(p.file, v.file)), words = v.file.replace(/\.mp4$/i, '').replace(/^minnu-(?:episode-\d+|mittu)-/i, '').replace(/-/g, ' ');
    return { ...v, title: v.number && boards.find(s => s.number === v.number)?.title || null, english: words[0].toUpperCase() + words.slice(1), post: twins.find(f => f === v.file || numberOf(f) === v.number) ?? null, posted: p ? { at: p.at, link: p.link } : null };
  }).sort((a, b) => (b.number ?? 0) - (a.number ?? 0) || b.modified - a.modified);
}
const drawing = new Map();
/** A picture out of the video for its tile, drawn once and kept in data/posters. */
export async function poster(file, dir = EPISODES) {
  const v = VIDEO.test(file ?? '') ? await measure(file, dir) : null; if (!v) throw problem(404, 'This video is not there');
  const out = path.join(DATA, 'posters', `${path.basename(file, path.extname(file))}-${v.size}-${Math.round(v.modified)}.jpg`); if (fs.existsSync(out)) return out;
  if (!drawing.has(out)) drawing.set(out, (async () => {
    await fsp.mkdir(path.dirname(out), { recursive: true }); const tmp = out + '.tmp';
    await new Promise((ok, no) => execFile('ffmpeg', ['-v', 'error', '-y', '-ss', String(v.seconds * .3), '-i', path.join(dir, file), '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', '-f', 'mjpeg', tmp], { windowsHide: true, timeout: 30e3 }, e => e ? no(problem(500, 'The picture of this video could not be drawn')) : ok()));
    await fsp.rename(tmp, out); return out;
  })().finally(() => drawing.delete(out)));
  return drawing.get(out);
}

// ---------------------------------------------------------------- what is on Instagram already
// { file, state: 'posted' | 'sending' | 'planned' | 'other', id, link, at, by: 'app' | 'hand', container }; 'planned' waits at the twin (twin.mjs); 'elsewhere' was planned in the Instagram app, which Toonloom cannot see, so the creator says it; 'other' is a reel that is none of the finished videos, without a file
const POSTS = path.join(DATA, 'instagram-posts.json');
export const posted = () => readJson(POSTS, []);
export const same = (a, b) => a === b || (numberOf(a) != null && numberOf(a) === numberOf(b));
let writing = Promise.resolve();
/** Changes the list; one change waits for the other. */
export const changePosted = fn => (writing = writing.catch(() => {}).then(async () => { const next = fn(await posted()); await writeJson(POSTS, next); return next; }));
/** The creator has planned this story in the Instagram app: it is not offered here any more. markPosted(file, false) takes it back. */
export async function markElsewhere(file) {
  if (!VIDEO.test(file ?? '') || !fs.existsSync(path.join(EXPORTS, file))) throw problem(404, 'This video is not there');
  const here = (await posted()).find(p => same(p.file, file));
  if (here) { if (here.state === 'elsewhere') return posted(); throw problem(409, here.state === 'posted' ? 'This story is on Instagram already' : here.state === 'planned' ? 'This story is planned here. Take the plan away on the page Planned first.' : 'First find out how the last try ended.'); }
  return changePosted(l => l.some(p => same(p.file, file)) ? l : [...l, { file, state: 'elsewhere', id: null, link: null, at: null, by: 'hand' }]);
}
/** Ticked or unticked by hand; with `reel` also which reel on Instagram it is. Without a file: the reel is none of these videos. */
export async function markPosted(file, on, reel = null) {
  const known = reel && /^\d{5,30}$/.test(reel.id ?? '') ? { id: reel.id, link: /^https:\/\/www\.instagram\.com\/[\w/.-]*$/.test(reel.link ?? '') ? reel.link : null, at: Number.isFinite(Date.parse(reel.at)) ? new Date(reel.at).toISOString() : null } : { id: null, link: null, at: null };
  if (!file && known.id) return changePosted(l => [...l.filter(p => p.id !== known.id), { file: '', state: 'other', ...known, by: 'hand' }]);
  if (!VIDEO.test(file ?? '') || !fs.existsSync(path.join(EXPORTS, file))) throw problem(404, 'This video is not there');
  const list = await posted(), here = list.find(p => same(p.file, file));
  if (here?.state === 'planned') throw problem(409, 'This story is planned. Take the plan away on the page Planned first.');
  if (!on && here?.by === 'app' && here.state === 'posted') throw problem(409, 'Toonloom posted this video itself, so it stays marked');
  if (on && here?.state === 'posted' && (here.id || !known.id)) return list;
  return changePosted(l => [...l.filter(p => !same(p.file, file)), ...(on ? [{ file, state: 'posted', ...known, by: here?.by ?? 'hand' }] : [])]);
}
