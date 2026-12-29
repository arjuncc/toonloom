// Receives pictures from the check page and saves them. node pictures.mjs <folder>   (port 5199, only this computer; run it in the background, stop it when done)
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.resolve(process.argv[2] ?? '.'); fs.mkdirSync(dir, { recursive: true });
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*'); if (q.method !== 'POST') return r.end('ok'); let b = ''; q.on('data', d => (b += d));
  q.on('end', () => { const n = (new URL(q.url, 'http://x').searchParams.get('n') ?? 'picture').replace(/[^\w-]/g, ''); fs.writeFileSync(path.join(dir, n + '.jpg'), Buffer.from(b.split(',')[1] ?? '', 'base64')); r.end(n); });
}).listen(5199, '127.0.0.1', () => console.log('pictures go to', dir));
