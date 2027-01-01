// The page Characters: who is in the show, and what the creator writes down about somebody new. Everything of
// one character lies in ref-img/<id>/: the pictures, motion/ with videos, and character.json with the words and links.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { CHARACTERS } from './shared/catalog.mjs';
import { PROFILES } from './shared/profiles.mjs';
import { smaller } from './pictures.mjs';
import { DATA, problem, readJson, ROOT, writeJson } from './show.mjs';

const REFS = process.env.TOONLOOM_REFS ? path.resolve(process.env.TOONLOOM_REFS) : path.join(ROOT, 'ref-img'); // another folder is for tests
const AWAY = path.join(DATA, 'removed-references');
const main = id => ({ group: PROFILES[id].side ? 'side' : 'main', name: CHARACTERS[id].name, ml: CHARACTERS[id].ml, about: CHARACTERS[id].about.replace(/^flat 2D cartoon /, '') });
/** The folder names of those who are drawn. Paru, Grandpa Fish and the small ones are things in the app, so their names stand here. */
const DRAWN = { ...Object.fromEntries(['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'].map(id => [id, main(id)])), kakkachan: { ...main('kakkachan'), group: 'guest' }, paru: { group: 'guest', name: 'Paru', ml: 'പാറു', about: 'talking butterfly' }, meenammavan: { group: 'guest', name: 'Grandpa Fish', ml: 'മുത്തശ്ശൻ മീൻ', about: 'old catfish in the pond' }, catepiller: { group: 'guest', name: 'Caterpillar', ml: '', about: 'turns into a butterfly, does not speak' }, firefly: { group: 'guest', name: 'Firefly', ml: '', about: 'tiny light of the evening, does not speak' } };
const TAKEN = new Set([...Object.keys(CHARACTERS), ...Object.keys(DRAWN), ...Object.values(DRAWN).map(c => slug(c.name)), 'asset-imges', 'backgrounds', 'size-ratio', 'narrator', 'new', 'con', 'prn', 'aux', 'nul']);
const PICTURE = /\.(png|jpe?g|webp)$/i, VIDEO = /\.(mp4|webm|mov)$/i, FIELDS = { ml: 60, animal: 100, look: 3000, nature: 2000, wears: 300, write: 300, size: 300, voice: 500, moves: 2000, notes: 3000 };
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
const dirOf = id => { if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) throw problem(404, 'This character is not there'); return path.join(REFS, id); };
const names = async (dir, kind) => (await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])).filter(f => f.isFile() && kind.test(f.name)).map(f => f.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
/** Only words and links that belong here, each cut to a sensible length. */
function clean(o) {
  const t = (v, n) => String(v ?? '').replace(/\0/g, '').trim().slice(0, n), out = Object.fromEntries(Object.entries(FIELDS).map(([k, n]) => [k, t(o?.[k], n)]).filter(([, v]) => v));
  out.links = (Array.isArray(o?.links) ? o.links : []).filter(l => /^https:\/\/www\.youtube\.com\/(shorts\/|watch\?v=)[\w-]{11}$/.test(l?.url)).slice(0, 40).map(l => ({ url: l.url, ...(t(l.shows, 200) ? { shows: t(l.shows, 200) } : {}) })); return out;
}
async function one(id, whole) {
  const dir = dirOf(id), drawn = Object.hasOwn(DRAWN, id) ? DRAWN[id] : null, own = await readJson(path.join(dir, 'character.json'), null).catch(() => null); if (!drawn && !own) return null;
  const pictures = await names(dir, PICTURE), videos = await names(path.join(dir, 'motion'), VIDEO), { links = [], name, ...words } = own ?? {};
  const head = { id, group: drawn?.group ?? 'new', name: drawn?.name ?? name ?? id, ml: drawn?.ml || words.ml || '', about: drawn?.about ?? words.animal ?? '', face: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan'].includes(id) ? `/thumbs/who-${id}.jpg` : null, pictures: pictures.length, motion: videos.length + links.length, first: pictures[0] ?? null };
  return whole ? { ...head, words, links, files: pictures, videos } : head;
}
export async function characters() {
  const there = (await fsp.readdir(REFS, { withFileTypes: true }).catch(() => [])).filter(d => d.isDirectory()).map(d => d.name).filter(n => !Object.hasOwn(DRAWN, n) && /^[a-z0-9][a-z0-9-]{0,39}$/.test(n) && fs.existsSync(path.join(REFS, n, 'character.json')));
  return (await Promise.all([...Object.keys(DRAWN), ...there].map(id => one(id)))).filter(Boolean);
}
export async function character(id) { const c = await one(id, true); if (!c) throw problem(404, 'This character is not there'); return c; }
export async function create(o) {
  const name = String(o?.name ?? '').trim().slice(0, 60), id = slug(name); if (!id) throw problem(400, 'Write the name in English letters. The Malayalam name has its own field');
  if (TAKEN.has(id) || (await characters()).some(c => c.id === id)) throw problem(409, `${name} is there already`);
  await writeJson(path.join(dirOf(id), 'character.json'), { name, ...clean(o) }); return character(id); // a folder with pictures that lies there already is taken over
}
export async function save(id, o) { const c = await character(id), name = c.group === 'new' ? { name: c.name } : {}; await writeJson(path.join(dirOf(id), 'character.json'), { ...name, ...clean(o) }); return character(id); }

const SIGNS = [b => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), b => b[0] === 0xff && b[1] === 0xd8, b => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'];
/** Nothing is written over: a second file of the same name gets a number. */
export async function addFile(id, name, data) {
  await character(id); const ext = path.extname(String(name ?? '')).toLowerCase(), video = VIDEO.test(ext), picture = PICTURE.test(ext);
  if (!video && !picture) throw problem(400, 'Use PNG, JPG or WebP pictures, and MP4, WebM or MOV videos'); if (!data.length) throw problem(400, 'This file is empty');
  if (picture ? !SIGNS.some(f => f(data)) : !(data.toString('latin1', 4, 8) === 'ftyp' || data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) || /^(moov|mdat|wide|free)$/.test(data.toString('latin1', 4, 8)))) throw problem(400, `${name} is not really a ${picture ? 'picture' : 'video'}`);
  const dir = video ? path.join(dirOf(id), 'motion') : dirOf(id), base = path.basename(String(name), path.extname(String(name))).replace(/[^\p{L}\p{M}\p{N} _().-]+/gu, '_').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || 'file'; await fsp.mkdir(dir, { recursive: true });
  for (let n = 1; ; n++) try { await fsp.writeFile(path.join(dir, base + (n > 1 ? ` (${n})` : '') + ext), data, { flag: 'wx' }); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  return character(id);
}
/** Where a file lies. Only names that are really in the folder are found, so a made-up path leads nowhere. */
async function find(id, name) { const c = await character(id); if (c.files.includes(name)) return path.join(dirOf(id), name); if (c.videos.includes(name)) return path.join(dirOf(id), 'motion', name); throw problem(404, 'This file is not there'); }
export const fileOf = find;
/** Out of the character, but not gone: it is moved to data/removed-references. */
export async function removeFile(id, name) { const from = await find(id, name), to = path.join(AWAY, `${id}-${Date.now()}`); await fsp.mkdir(to, { recursive: true }); await move(from, path.join(to, name)); return character(id); }
export async function remove(id) { const c = await character(id); if (c.group !== 'new') throw problem(400, `${c.name} is drawn in the app and stays`); await fsp.mkdir(AWAY, { recursive: true }); await move(dirOf(id), path.join(AWAY, `${id}-${Date.now()}`)); return characters(); }
async function move(from, to) { try { await fsp.rename(from, to); } catch (e) { if (e.code !== 'EXDEV') throw e; await fsp.cp(from, to, { recursive: true }); await fsp.rm(from, { recursive: true }); } }
/** A small picture for the page; the sheets themselves are 5 MB each. */
export const thumb = async (id, name) => smaller(await find(id, name), 480, VIDEO.test(name) ? ['-ss', '0.3'] : []);
