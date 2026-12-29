// Movement as a row of pictures. node strip.mjs <video> <start> <seconds> <new jpg> [pictures a second, 6] [width, 200]
import { execFileSync } from 'child_process'; const [film, at, sec, out, fps = 6, w = 200] = process.argv.slice(2); if (!out) throw new Error('video, start, seconds, new jpg');
const n = Math.max(1, Math.round(sec * fps)), cols = Math.min(n, Math.floor(1800 / w)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', at, '-t', sec, '-i', film, '-vf', `fps=${fps},scale=${w}:-1,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', out]); console.log(out, n, 'pictures');
