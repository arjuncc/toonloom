// Local server: serves the app, stores projects and audio on disk, and turns
// rendered frames into an MP4 with ffmpeg. Listens on this computer only.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer as createVite } from 'vite';
import { banner } from './banner.mjs';
import react from '@vitejs/plugin-react';
import { kindOf } from './shared/catalog.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5180;
const DATA = process.env.TOONLOOM_DATA ? path.resolve(process.env.TOONLOOM_DATA) : path.join(ROOT, 'data'); // another folder is for tests, away from the real cartoons
const DIRS = { projects: path.join(DATA, 'projects'), assets: path.join(DATA, 'assets'), exports: path.join(DATA, 'exports') };
for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* .env is optional */ }

const ffmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }), hasFfmpeg = ffmpeg.status === 0;
const LIST_FLAG = Number(/^ffmpeg version n?(\d+)\./.exec(ffmpeg.stdout || '')?.[1] ?? 99) >= 7 ? '-/filter_complex' : '-filter_complex_script'; // newer versions read a list from a file with another name
const MIME = { '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.flac': 'audio/flac', '.webm': 'audio/webm', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mov': 'video/quicktime' };
const AUDIO_EXT = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.flac', '.webm']);
const ID = /^[a-z0-9-]{1,64}$/i;
const ASSET = /^[a-f0-9]{16}\.[a-z0-9]{2,5}$/;

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const need = (ok, status, message) => { if (!ok) throw new HttpError(status, message); };
const num = (v, lo, hi, name) => { const n = Number(v); need(Number.isFinite(n) && n >= lo && n <= hi, 400, `Bad ${name}`); return n; };

async function body(req, limit) {
  const parts = []; let size = 0;
  for await (const c of req) { size += c.length; need(size <= limit, 413, 'File is too large'); parts.push(c); }
  return Buffer.concat(parts);
}
const json = async (req, limit = 5e6) => { try { return JSON.parse((await body(req, limit)).toString('utf8')); } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(400, 'Bad JSON'); } };
const send = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); };

function sendFile(req, res, file, download) {
  const stat = fs.existsSync(file) && fs.statSync(file);
  need(stat, 404, 'Not found');
  const head = { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'accept-ranges': 'bytes' };
  if (download) head['content-disposition'] = `attachment; filename="${path.basename(file)}"`;
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (m && Number(m[1]) < stat.size) {
    const start = Number(m[1]), end = Math.min(m[2] ? Number(m[2]) : stat.size - 1, stat.size - 1);
    res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${stat.size}`, 'content-length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...head, 'content-length': stat.size });
  fs.createReadStream(file).pipe(res);
}

// ---------------------------------------------------------------- video export
const jobs = new Map();
function startExport(o) {
  need(hasFfmpeg, 500, 'ffmpeg was not found on this computer. Install it, then restart the app.');
  const fps = num(o.fps, 1, 60, 'fps'), frames = num(o.frames, 1, 200000, 'frames');
  const seconds = frames / fps;
  const audio = (o.audio || []).map(a => {
    need(ASSET.test(a.asset) && fs.existsSync(path.join(DIRS.assets, a.asset)), 400, 'An audio file is missing');
    return { file: path.join(DIRS.assets, a.asset), start: num(a.start, 0, 36000, 'audio start'), offset: num(a.offset, 0, 36000, 'audio offset'), duration: num(a.duration, 0.01, 36000, 'audio length'), volume: num(a.volume, 0, 4, 'volume') };
  });
  const id = crypto.randomUUID();
  const slug = String(o.name || 'animation').normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40) || 'animation';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const file = `${slug}-${stamp}.mp4`, out = path.join(DIRS.exports, file);
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0'];
  // Windows allows only a short command line, and a long film has hundreds of sounds: every file is named once, and the list of sounds goes into a file.
  const files = [...new Set(audio.map(a => a.file))], list = path.join(DIRS.exports, id + '.txt');
  for (const f of files) args.push('-i', path.basename(f));
  if (audio.length) {
    const uses = files.map(f => audio.flatMap((a, i) => a.file === f ? [i] : []));
    const chains = uses.map((u, k) => `[${k + 1}:a]asplit=${u.length}${u.map(i => `[f${i}]`).join('')}`);
    audio.forEach((a, i) => chains.push(`[f${i}]atrim=start=${a.offset}:duration=${a.duration},asetpts=PTS-STARTPTS,aresample=48000,volume=${a.volume},adelay=${Math.round(a.start * 1000)}:all=1[a${i}]`));
    chains.push(`${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:normalize=0:duration=longest,apad=whole_dur=${seconds}[aout]`); // silence up to the end of the picture and no further: with endless silence ffmpeg now and then never stopped
    fs.writeFileSync(list, chains.join(';')); args.push(LIST_FLAG, list, '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k');
  }
  args.push('-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-t', String(seconds), out);
  const proc = spawn('ffmpeg', args, { cwd: DIRS.assets, stdio: ['pipe', 'ignore', 'pipe'] });
  const job = { id, file, out, proc, next: 0, frames, err: '', touched: Date.now() };
  proc.stderr.on('data', d => { job.err = (job.err + d).slice(-4000); });
  proc.stdin.on('error', () => {});
  job.done = new Promise(r => { proc.on('close', r); proc.on('error', e => { job.err += e.message; r(-1); }); });
  job.done.then(code => { job.code = code; fs.rmSync(list, { force: true }); });
  jobs.set(id, job);
  return { id };
}
function cancelExport(job) {
  jobs.delete(job.id);
  job.proc.kill();
  job.done.then(() => fsp.rm(job.out, { force: true }));
}
setInterval(() => { for (const j of jobs.values()) if (!j.finishing && Date.now() - j.touched > 10 * 60e3) cancelExport(j); }, 60e3).unref();

// ------------------------------------------------------------------------ API
async function api(req, res, url) {
  const parts = url.pathname.split('/').slice(2).map(decodeURIComponent), m = req.method;
  const [kind, id, action] = parts;

  if (kind === 'status') return send(res, 200, { ffmpeg: hasFfmpeg });

  if (kind === 'projects') {
    if (!id && m === 'GET') {
      const list = [];
      for (const f of await fsp.readdir(DIRS.projects)) {
        if (!f.endsWith('.json')) continue;
        try {
          const full = path.join(DIRS.projects, f), p = JSON.parse(await fsp.readFile(full, 'utf8'));
          list.push({ id: p.id, name: p.name, kind: kindOf(p), modified: (await fsp.stat(full)).mtimeMs });
        } catch { /* skip unreadable files */ }
      }
      return send(res, 200, list.sort((a, b) => b.modified - a.modified));
    }
    need(ID.test(id || ''), 400, 'Bad project id');
    const file = path.join(DIRS.projects, id + '.json');
    if (m === 'GET') { need(fs.existsSync(file), 404, 'Project not found'); return send(res, 200, JSON.parse(await fsp.readFile(file, 'utf8'))); }
    if (m === 'PUT') {
      const p = await json(req);
      need(p && p.id === id, 400, 'Project id does not match');
      const tmp = file + '.' + crypto.randomUUID() + '.tmp';
      await fsp.writeFile(tmp, JSON.stringify(p, null, 1));
      await fsp.rename(tmp, file);
      return send(res, 200, { ok: true });
    }
  }

  if (kind === 'assets') {
    if (m === 'POST') {
      const ext = path.extname(url.searchParams.get('name') || '').toLowerCase();
      need(AUDIO_EXT.has(ext), 400, 'Use an MP3, WAV, M4A, OGG or FLAC file');
      const data = await body(req, 200e6);
      need(data.length, 400, 'The file is empty');
      const asset = crypto.createHash('sha256').update(data).digest('hex').slice(0, 16) + ext;
      await fsp.writeFile(path.join(DIRS.assets, asset), data);
      return send(res, 200, { asset });
    }
    need(ASSET.test(id || ''), 400, 'Bad file name');
    return sendFile(req, res, path.join(DIRS.assets, id));
  }

  if (kind === 'exports' && m === 'GET') {
    need(/^[a-z0-9-]+\.mp4$/.test(id || ''), 400, 'Bad file name');
    return sendFile(req, res, path.join(DIRS.exports, id), url.searchParams.has('download'));
  }

  if (kind === 'export' && m === 'POST') {
    if (id === 'start') return send(res, 200, startExport(await json(req)));
    const job = jobs.get(id);
    need(job, 404, 'This export is no longer running');
    job.touched = Date.now();
    if (action === 'frame') {
      const i = Number(url.searchParams.get('i')), data = await body(req, 40e6);
      need(i === job.next, 409, `Expected frame ${job.next}, got ${i}`);
      need(job.code === undefined, 500, 'ffmpeg stopped: ' + job.err);
      job.next++;
      if (!job.proc.stdin.write(data)) await Promise.race([new Promise(r => job.proc.stdin.once('drain', r)), job.done]);
      return send(res, 200, { ok: true });
    }
    if (action === 'finish') {
      need(job.next === job.frames, 409, `Only ${job.next} of ${job.frames} frames arrived`);
      job.finishing = true;
      job.proc.stdin.end();
      const code = await job.done;
      jobs.delete(id);
      need(code === 0, 500, 'ffmpeg failed: ' + job.err);
      return send(res, 200, { url: '/api/exports/' + job.file, path: job.out, size: (await fsp.stat(job.out)).size });
    }
    if (action === 'cancel') { cancelExport(job); return send(res, 200, { ok: true }); }
  }

  if (kind === 'story' && m === 'POST') {
    const { writeStory } = await import('./story.mjs');
    return send(res, 200, await writeStory(await json(req, 200e3)));
  }

  if (kind === 'instagram' && m === 'GET') {
    const { statistics } = await import('./instagram.mjs');
    return send(res, 200, await statistics(num(url.searchParams.get('days') ?? 30, 1, 90, 'days'), url.searchParams.has('fresh')));
  }
  if (kind === 'strategy' && m === 'GET') return send(res, 200, await (await import('./strategy.mjs')).strategy(url.searchParams.has('fresh'), undefined, url.searchParams.has('kept')));
  if (kind === 'videos' && m === 'GET') return send(res, 200, id ? await (await import('./strategy.mjs')).wordsFor(id) : await (await import('./show.mjs')).videos());
  if (kind === 'finished' && m === 'GET') { // the folder episodes/
    const { EPISODES, finished, poster, VIDEO } = await import('./show.mjs');
    if (!id) return send(res, 200, await finished());
    need(VIDEO.test(id), 400, 'Bad file name');
    return action === 'poster' ? sendFile(req, res, await poster(id)) : sendFile(req, res, path.join(EPISODES, id), url.searchParams.has('download'));
  }
  if (kind === 'studio' && m === 'GET') return send(res, 200, await (await import('./agent.mjs')).studio(id));
  if (kind === 'studio' && id === 'new' && m === 'POST') return send(res, 200, await (await import('./newscript.mjs')).create(await json(req, 1e6)));
  if (kind === 'studio' && !id && m === 'POST') { const o = await json(req, 2e6); return send(res, 200, await (await import('./agent.mjs')).upload(o.name, o.text)); }
  if (kind === 'characters') { // ref-img/<id>/
    const c = await import('./characters.mjs'), name = url.searchParams.get('name');
    if (!action) return send(res, 200, m === 'GET' ? id ? await c.character(id) : await c.characters() : m === 'POST' && !id ? await c.create(await json(req, 1e5)) : m === 'PUT' ? await c.save(id, await json(req, 1e5)) : m === 'DELETE' ? await c.remove(id) : need(false, 405, 'Not possible'));
    if (action === 'thumb' && m === 'GET') return sendFile(req, res, await c.thumb(id, name));
    if (action === 'file') return m === 'GET' ? sendFile(req, res, await c.fileOf(id, name)) : send(res, 200, m === 'POST' ? await c.addFile(id, name, await body(req, 200e6)) : m === 'DELETE' ? await c.removeFile(id, name) : need(false, 405, 'Not possible'));
  }
  if (kind === 'telegram') { // one video into the creator's own chat
    const t = await import('./telegram.mjs');
    return send(res, 200, m === 'GET' ? await t.state() : m === 'POST' ? id === 'stop' ? await t.stopSending() : await t.sendFilm(await json(req, 1e5)) : need(false, 405, 'Not possible'));
  }
  if (kind === 'youtube') { // the show's channel
    const y = await import('./youtube.mjs');
    if (m === 'GET' && id === 'back') { const to = await y.signedIn(url.searchParams); need(to, 400, 'This sign-in is not known any more. Open Toonloom, and press “Sign in with Google” again.'); res.writeHead(302, { location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return res.end(); }
    if (m === 'GET') return send(res, 200, id === 'words' ? await y.words(action) : await y.state({ fresh: url.searchParams.has('fresh'), brief: url.searchParams.has('brief') }));
    const does = { signin: () => y.signIn(PORT, req.headers.host), signout: y.signOut, upload: y.upload, stop: y.stop, change: y.change, match: y.match }; need(m === 'POST' && Object.hasOwn(does, id ?? ''), 404, 'Not found');
    return send(res, 200, await does[id](await json(req, 1e5)));
  }
  if (kind === 'calendar' && m === 'GET') return send(res, 200, await (await import('./calendar.mjs')).calendar(url.searchParams.has('fresh')));
  if (kind === 'pictures' && m === 'GET') { // backgrounds and sheets with things
    const p = await import('./pictures.mjs');
    return id ? sendFile(req, res, await p.pictureOf(id, action, parts[3])) : send(res, 200, await p.pictures());
  }
  if (kind === 'agent') { // the Minnu Mittu agent in the background
    const { agentPage, brief, stop, tell } = await import('./agent.mjs');
    if (m === 'GET') return send(res, 200, id === 'brief' ? await brief() : await agentPage(id));
    if (m === 'POST') { const o = await json(req, 1e5); return send(res, 200, id === 'stop' ? await stop(o.id) : await tell(o.text, o.id, o.only)); }
  }
  if (kind === 'elsewhere' && m === 'PUT') { const { file } = await json(req, 1e4); return send(res, 200, await (await import('./show.mjs')).markElsewhere(file)); }
  if (kind === 'posted' && m === 'PUT') { const { file, on, reel } = await json(req, 1e4); return send(res, 200, await (await import('./show.mjs')).markPosted(file, Boolean(on), reel)); }
  if (kind === 'stories') {
    const { storyList, look, review } = await import('./assessment.mjs');
    if (m === 'GET') return send(res, 200, id ? await look(id) : await storyList());
    if (m === 'POST' && id) return send(res, 200, await review(id));
  }
  if (kind === 'post') { // on Instagram
    const { posting, post, cancel } = await import('./posting.mjs');
    if (m === 'GET') return send(res, 200, await posting());
    if (m === 'POST') return send(res, 200, id === 'cancel' ? await cancel() : await post(await json(req, 1e5)));
  }
  if (kind === 'plans') { // at the twin, which posts them on time
    const t = await import('./twin.mjs');
    if (m === 'GET' && !id) return send(res, 200, await t.planned());
    if (m === 'PATCH' && id) return send(res, 200, await t.change(id, await json(req, 1e5)));
    if (m === 'POST' && action === 'now') return send(res, 200, await t.hurry(id));
    if (m === 'DELETE' && id) return send(res, 200, await t.remove(id));
  }
  throw new HttpError(404, 'Not found');
}

banner(ROOT);
const vite = await createVite({ root: ROOT, configFile: false, appType: 'spa', plugins: [react()], server: { middlewareMode: true, hmr: { port: PORT + 1, host: '127.0.0.1' }, watch: { ignored: ['**/data/**', '**/episodes/**'] }, fs: { deny: ['.env', '.env.*', 'data/**'] } } });

const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/')) return vite.middlewares(req, res);
  try {
    // Only this app's own page may talk to the API, never another website.
    need(HOSTS.has(req.headers.host), 403, 'Forbidden');
    const origin = req.headers.origin;
    need(!origin || HOSTS.has(origin.replace(/^http:\/\//, '')), 403, 'Forbidden');
    await api(req, res, url);
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.message || 'Something went wrong', trouble: (await import('./service.mjs')).troubleOf(e) ?? undefined });
    else res.end();
  }
}).listen(PORT, '127.0.0.1', () => { console.log(`Toonloom: http://localhost:${PORT}`); void import('./twin.mjs').then(t => t.watch()); });
