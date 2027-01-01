// A pretended Google and YouTube, for tests and for looking at the page YouTube without a key. NOTHING IS UPLOADED ANYWHERE.
//   node test/youtube-sample.mjs          (listens on http://127.0.0.1:5296, and says which settings to start Toonloom with)
// GET /mode/<ok | cut | lost | quota | off | expired | nochannel | noscope | denied | forced | slow> changes what it answers.
import crypto from 'node:crypto';
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const SCOPE = 'https://www.googleapis.com/auth/youtube';
export function pretend(port = 0) {
  let n = 0, g = 0; const seen = { mode: 'ok', log: [], videos: [], sessions: new Map(), codes: new Map(), refresh: new Set(), tokens: new Set(), covers: [], cuts: 0 };
  const server = http.createServer(async (req, res) => {
    const parts = []; try { for await (const c of req) parts.push(c); } catch { return; } const body = Buffer.concat(parts), url = new URL(req.url, `http://${req.headers.host}`), q = url.searchParams, way = url.pathname, mode = seen.mode;
    const say = (status, a, head = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...head }); res.end(a == null ? undefined : JSON.stringify(a)); }, bad = (status, reason, message = reason) => say(status, { error: { code: status, message, errors: [{ reason, message }] } });
    if (way.startsWith('/mode/')) { seen.mode = way.slice(6); return say(200, seen.mode); }
    if (way === '/o/oauth2/v2/auth') { // the real one shows a page first
      const back = new URL(q.get('redirect_uri')); back.searchParams.set('state', q.get('state')); if (mode === 'denied') back.searchParams.set('error', 'access_denied'); else { const code = `code${++n}`; seen.codes.set(code, { challenge: q.get('code_challenge'), back: q.get('redirect_uri') }); back.searchParams.set('code', code); }
      res.writeHead(302, { location: back.href }); return res.end();
    }
    if (way === '/token') {
      const f = new URLSearchParams(body.toString()); if (f.get('client_secret') !== 'GOCSPX-sample-secret') return say(401, { error: 'invalid_client', error_description: 'The OAuth client was not found.' });
      const give = more => { const t = `ya29.sample-${++n}`; seen.tokens.add(t); say(200, { access_token: t, expires_in: 3600, token_type: 'Bearer', scope: mode === 'noscope' ? 'openid' : SCOPE, ...more }); };
      if (f.get('grant_type') === 'refresh_token') return mode === 'expired' || !seen.refresh.has(f.get('refresh_token')) ? say(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }) : give();
      const c = seen.codes.get(f.get('code')); seen.codes.delete(f.get('code')); if (!c || c.back !== f.get('redirect_uri') || crypto.createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') !== c.challenge) return say(400, { error: 'invalid_grant' });
      const r = `1//sample-refresh-${++n}`; seen.refresh.add(r); return give({ refresh_token: r });
    }
    if (way === '/revoke') { seen.refresh.delete(new URLSearchParams(body.toString()).get('token')); return say(200, {}); }
    if (!seen.tokens.has((req.headers.authorization ?? '').replace('Bearer ', ''))) return bad(401, 'authError', 'Invalid Credentials');
    if (way.startsWith('/session/')) {
      const u = seen.sessions.get(way.slice(9)), range = req.headers['content-range'] ?? ''; if (!u) return say(404, null); const have = () => say(308, null, u.got ? { range: `bytes=0-${u.got - 1}` } : {});
      if (range.startsWith('bytes */')) { seen.log.push('ask'); return u.video ? say(200, u.video) : have(); }
      const from = Number(/bytes (\d+)-/.exec(range)[1]); if (from !== u.got) return have(); if (mode === 'slow') await new Promise(r => setTimeout(r, 400));
      if (mode === 'cut' && u.got > 0 && seen.cuts-- > 0) return req.socket.destroy(); u.hash.update(body); u.got += body.length; seen.log.push('piece'); if (u.got < u.size) return have();
      u.video = { id: `sampleVid${String(++g).padStart(2, '0')}`, snippet: { ...u.meta.snippet, publishedAt: new Date().toISOString() }, status: { ...u.meta.status, privacyStatus: mode === 'forced' ? 'private' : u.meta.status.privacyStatus, uploadStatus: 'uploaded' } }; u.video.sum = u.hash.digest('hex'); u.video.paid = u.meta.paidProductPlacementDetails;
      seen.videos.unshift({ ...u.video, contentDetails: { duration: 'PT4S' }, statistics: { viewCount: '0', likeCount: '0' }, processingDetails: { processingStatus: 'processing' } }); setTimeout(() => { const v = seen.videos.find(x => x.id === u.video.id); if (v) v.processingDetails.processingStatus = 'succeeded'; }, 60);
      if (mode === 'lost') { seen.sessions.get(way.slice(9)).got = u.size; return req.socket.destroy(); } return say(201, u.video);
    }
    if (mode === 'quota') return bad(403, 'quotaExceeded', 'The request cannot be completed because you have exceeded your quota.'); if (mode === 'off') return bad(403, 'accessNotConfigured', 'YouTube Data API v3 has not been used in project 1 before or it is disabled.');
    const what = way.split('/').at(-1);
    if (what === 'channels') return say(200, { items: mode === 'nochannel' ? undefined : [{ id: 'UCsample', snippet: { title: 'Minnu & Mittu (sample)' }, contentDetails: { relatedPlaylists: { uploads: 'UUsample' } } }] });
    if (what === 'playlistItems') return seen.videos.length ? say(200, { items: seen.videos.map(v => ({ contentDetails: { videoId: v.id } })) }) : bad(404, 'playlistNotFound');
    if (way === '/upload/youtube/v3/videos') { const meta = JSON.parse(body.toString()), id = `s${++n}`; seen.log.push('begin'); seen.sessions.set(id, { meta, size: Number(req.headers['x-upload-content-length']), got: 0, hash: crypto.createHash('sha256') }); return say(200, null, { location: `http://${req.headers.host}/session/${id}` }); }
    if (way.endsWith('/thumbnails/set')) { const v = seen.videos.find(x => x.id === q.get('videoId')); if (v?.processingDetails.processingStatus !== 'succeeded') return bad(400, 'invalidImage'); seen.covers.push({ id: v.id, type: req.headers['content-type'], jpeg: body[0] === 0xff && body[1] === 0xd8 }); return say(200, { items: [{}] }); }
    if (what === 'videos' && req.method === 'GET') { const ids = q.get('id').split(','); return say(200, { items: seen.videos.filter(v => ids.includes(v.id)) }); }
    if (what === 'videos' && req.method === 'PUT') { const b = JSON.parse(body.toString()), v = seen.videos.find(x => x.id === b.id); if (!v) return bad(404, 'videoNotFound'); v.status = { uploadStatus: 'processed', embeddable: false, publicStatsViewable: false, license: 'youtube', selfDeclaredMadeForKids: v.status.selfDeclaredMadeForKids, ...b.status }; return say(200, { id: v.id, status: v.status }); } // what is left out is set back, as YouTube does
    bad(404, 'notFound');
  });
  return new Promise(done => server.listen(port, '127.0.0.1', () => { const host = `http://127.0.0.1:${server.address().port}`; done({ host, seen, close: () => { server.closeAllConnections(); server.close(); }, env: { YT_TEST_HOST: host, YT_CLIENT_ID: 'sample-1.apps.googleusercontent.com', YT_CLIENT_SECRET: 'GOCSPX-sample-secret' } }); }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const p = await pretend(Number(process.env.PORT) || 5296); console.log('Pretended YouTube. Start Toonloom with TOONLOOM_DATA set to a test folder, and:\n' + Object.entries(p.env).map(([k, v]) => `${k}=${v}`).join('\n')); }
