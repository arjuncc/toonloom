// A pretended Instagram that also takes posts, together with a pretended bucket. NOTHING IS POSTED ANYWHERE.
//
//   node test/posting-sample.mjs       (listens on http://127.0.0.1:5299, and says which settings to start Toonloom with)
//
// http://127.0.0.1:5299/mode/lost changes what it answers: normal, lost (public, but the answer gets lost), unclear, badvideo, private, nobucket, notallowed, full.
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { answer } from './instagram-sample.mjs';

export function pretendPosting(port = 0, slow = 0) {
  let mode = 'normal', n = 0; const files = new Map(), boxes = new Map(), log = [], live = [];
  const server = http.createServer(async (req, res) => {
    const parts = []; for await (const c of req) parts.push(c); const body = Buffer.concat(parts), url = new URL(req.url, `http://${req.headers.host}`), form = new URLSearchParams(req.method === 'POST' ? body.toString() : ''), way = url.pathname.split('/').slice(1);
    const say = (status, a, type = 'application/json') => { res.writeHead(status, { 'content-type': type }); res.end(typeof a === 'string' || Buffer.isBuffer(a) ? a : JSON.stringify(a)); }, bad = (message, code = 100) => say(400, { error: { message, code, type: 'OAuthException' } });
    if (way[0] === 'mode') { mode = way[1]; return say(200, 'Now: ' + mode, 'text/plain'); }
    if (way[0] === 'store') { // the bucket
      if (!/^AWS4-HMAC-SHA256 Credential=\S+\/auto\/s3\/aws4_request,SignedHeaders=\S+,Signature=[0-9a-f]{64}$/.test(req.headers.authorization ?? '')) return say(403, '<Error><Code>AccessDenied</Code></Error>', 'application/xml');
      if (mode === 'nobucket') return say(404, '<Error><Code>NoSuchBucket</Code></Error>', 'application/xml'); if (mode === 'notallowed') return say(403, '<Error><Code>AccessDenied</Code></Error>', 'application/xml');
      const key = way.slice(2).join('/'); log.push(req.method); if (req.method === 'PUT') files.set(key, body); if (req.method === 'DELETE') files.delete(key); return say(200, '');
    }
    if (way[0] === 'open') { const f = files.get(way.slice(1).join('/')); if (!f || mode === 'private') return say(404, ''); res.writeHead(200, { 'content-length': f.length }); return res.end(req.method === 'HEAD' ? undefined : f); }
    const [, id, edge] = way;
    if (edge === 'content_publishing_limit') return say(200, { data: [{ quota_usage: mode === 'full' ? 50 : 2, config: { quota_total: 50, quota_duration: 86400 } }] });
    if (req.method === 'POST' && edge === 'media') {
      const r = await fetch(form.get('video_url')).catch(() => null); if (!r?.ok) return bad('The video could not be fetched'); const box = { id: `box${++n}`, at: Date.now(), size: (await r.arrayBuffer()).byteLength, ...Object.fromEntries(form), public: false }; boxes.set(box.id, box); log.push('container'); return say(200, { id: box.id });
    }
    if (req.method === 'POST' && edge === 'media_publish') {
      const box = boxes.get(form.get('creation_id')); log.push('publish'); if (!box) return bad('No such container'); if (mode === 'unclear') return req.socket.destroy(); if (box.public) return bad('Already public'); if (mode === 'limit') return bad('Too many posts', 4);
      box.public = true; live.unshift({ id: `live${n}`, permalink: `https://www.instagram.com/reel/SAMPLE${n}/`, timestamp: new Date().toISOString(), box }); return mode === 'lost' ? req.socket.destroy() : say(200, { id: live[0].id });
    }
    if (boxes.has(id)) { const box = boxes.get(id); return say(200, mode === 'badvideo' ? { status_code: 'ERROR', status: 'Error: the video has a wrong format' } : { status_code: box.public ? 'PUBLISHED' : Date.now() - box.at < slow ? 'IN_PROGRESS' : 'FINISHED' }); }
    if (/^live/.test(id)) return say(200, { id, permalink: live.find(l => l.id === id)?.permalink });
    if (edge === 'media' && url.searchParams.get('fields') === 'id,permalink,timestamp') return say(200, { data: live.map(({ box, ...l }) => l) });
    if (edge === 'media' && url.searchParams.get('fields') === 'id,permalink,timestamp,caption') return say(200, { data: live.map(({ box, ...l }) => ({ ...l, caption: box.caption })) }); // asked by the twin
    const a = answer('normal', url, req.headers.authorization); say(a.status, a.body);
  });
  return new Promise(done => server.listen(port, '127.0.0.1', () => { const host = `http://127.0.0.1:${server.address().port}`; done({ host, log, live, files, set: m => { mode = m; }, close: () => { server.closeAllConnections(); server.close(); },
    env: { IG_TEST_HOST: host, IG_ACCESS_TOKEN: 'IGAA-sample-token-for-tests', S3_ENDPOINT: host + '/store', S3_BUCKET: 'sample-bucket', S3_REGION: 'auto', S3_ACCESS_KEY_ID: 'sample', S3_SECRET_ACCESS_KEY: 'sample-secret', S3_PUBLIC_BASE_URL: host + '/open' } }); }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const p = await pretendPosting(Number(process.env.PORT) || 5299, 3000); console.log('Pretended Instagram and bucket. Start Toonloom with TOONLOOM_DATA set to a test folder, and:\n' + Object.entries(p.env).map(([k, v]) => `${k}=${v}`).join('\n')); }
