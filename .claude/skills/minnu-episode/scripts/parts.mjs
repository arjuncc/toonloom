// Puts the shares of one project, saved by saveShare in two pages, together and gives them the project's own sound, mixed as server.mjs does it.
// node parts.mjs <project id> <share1.mp4> <share2.mp4> ...     (in order; prints the new reel; never overwrites)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), [id, ...shares] = process.argv.slice(2); if (shares.length < 2) throw new Error('give a project and its shares');
const p = JSON.parse(fs.readFileSync(path.join(root, 'data/projects', id + '.json'))), sec = p.scenes.reduce((n, s) => n + s.duration, 0), frames = Math.round(sec * p.fps);
const count = f => { const [w, h, r, n] = execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets', '-of', 'csv=p=0', f]).toString().trim().split(','); return { size: w + 'x' + h, r, n: +n }; };
const all = shares.map(count); console.log(all); if (all.reduce((n, s) => n + s.n, 0) !== frames || new Set(all.map(s => s.size + s.r)).size > 1) throw new Error(`the shares do not make ${frames} pictures of one size`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'share-')), stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15), out = path.join(root, 'data/exports', `reel-${id}-${stamp}.mp4`); if (fs.existsSync(out)) throw new Error('already there: ' + out);
fs.writeFileSync(path.join(tmp, 'v.txt'), shares.map(f => `file '${path.resolve(f).replace(/\\/g, '/')}'`).join('\n'));
const audio = p.audio.filter(a => a.start < sec), files = [...new Set(audio.map(a => a.asset))], chains = files.map((f, k) => { const u = audio.flatMap((a, i) => a.asset === f ? [i] : []); return `[${k + 1}:a]asplit=${u.length}${u.map(i => `[f${i}]`).join('')}`; });
audio.forEach((a, i) => chains.push(`[f${i}]atrim=start=${a.offset}:duration=${Math.min(a.duration, sec - a.start)},asetpts=PTS-STARTPTS,aresample=48000,volume=${a.volume},adelay=${Math.round(a.start * 1000)}:all=1[a${i}]`));
chains.push(`${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:normalize=0:duration=longest,apad=whole_dur=${sec}[s]`);
execFileSync('ffmpeg', ['-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'v.txt'), ...files.flatMap(f => ['-i', f]), '-filter_complex', chains.join(';'), '-map', '0:v', '-map', '[s]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(sec), out], { cwd: path.join(root, 'data/assets'), stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true }); console.log(out, count(out));
