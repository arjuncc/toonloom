// Lets the app's own page load page.js. node page.mjs on | off      "off" takes the helper and the episode copies away again
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), thumbs = path.resolve(here, '../../../../public/thumbs'), f = path.join(thumbs, 'page-tmp.txt'), mode = process.argv[2];
if (mode === 'on') { fs.copyFileSync(path.join(here, 'page.js'), f); console.log('on: /thumbs/page-tmp.txt'); }
else if (mode === 'off') { const gone = fs.readdirSync(thumbs).filter(n => n === 'page-tmp.txt' || /^[a-z0-9]+-proj\.txt$/.test(n)); for (const n of gone) fs.unlinkSync(path.join(thumbs, n)); console.log('off, removed:', gone.join(', ') || 'nothing'); }
else throw new Error('say on or off');
