// Copies a finished video into the folder episodes/, which holds the newest version of every episode. node keep.mjs data/exports/minnu-episode-NN-<word>-title-at-end.mp4
// finish.mjs does this by itself. A corrected version (-v2) takes the place of the older copy; the originals in data/exports are never touched.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const same = (a, b) => fs.statSync(a).size === fs.statSync(b).size && fs.readFileSync(a).equals(fs.readFileSync(b));
export function keep(video, dir = path.join(root, 'episodes')) {
  const m = /^(minnu-episode-\d\d-.+?)(-v\d+)?-title-at-end\.mp4$/.exec(path.basename(video)); if (!m) throw new Error('not a finished episode: ' + video);
  fs.mkdirSync(dir, { recursive: true }); let to = path.join(dir, m[1] + '.mp4'); const ex = path.dirname(path.resolve(video));
  if (fs.existsSync(to)) {
    if (same(video, to)) return to;
    // the older copy is replaced only when its original still exists; anything else may be the user's own
    if (!fs.readdirSync(ex).some(f => f.endsWith('.mp4') && same(path.join(ex, f), to))) { to = path.join(dir, m[1] + (m[2] ?? '-new') + '.mp4'); if (fs.existsSync(to) && !same(video, to)) throw new Error('another video is already there: ' + to); }
  }
  fs.copyFileSync(video, to); if (!same(video, to)) throw new Error('the copy differs from the original: ' + to); return to;
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === fs.realpathSync(process.argv[1]).toLowerCase()) console.log('copied to', keep(process.argv[2]));
