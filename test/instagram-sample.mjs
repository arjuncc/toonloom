// A pretended Instagram, for tests and for looking at the Statistics window without an account.
// ALL NUMBERS ARE MADE UP. The app never uses this file; the window says "Sample numbers" while it is on.
//
//   node test/instagram-sample.mjs          (listens on http://127.0.0.1:5298)
//   then start Toonloom with IG_TEST_HOST=http://127.0.0.1:5298 and IG_ACCESS_TOKEN=IGAA-sample-token-for-tests
//
// http://127.0.0.1:5298/mode/expired changes what it answers: normal, expired, small, empty, nopermission, limited, captionless, broken.
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const DAY = 86400e3;
const wave = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }; // the same numbers every time
const error = (status, code, message, more = {}) => ({ status, body: { error: { message, type: 'OAuthException', code, fbtrace_id: 'SAMPLE', ...more } } });
const TITLES = ['മാതൃക: മാമ്പഴം', 'മാതൃക: ഒളിച്ചുകളി', 'Sample: bubbles', 'Sample: the red ball', 'മാതൃക: മഴക്കളി', 'Sample: the river', 'Sample: a rather long title to see how two lines of words fit into the table of posts', 'Sample: whose shadow is it?'];
const COUNT = 64; // one post every 1.5 days
const post = (i, now) => ({ id: String(9000 + i), type: i % 9 === 4 ? 'IMAGE' : i % 13 === 6 ? 'CAROUSEL_ALBUM' : 'VIDEO', at: now - (i * 1.5 + 0.4) * DAY });
const numbers = i => { const views = Math.round(300 + 2600 * wave(i) ** 2), reach = Math.round(views * (0.6 + 0.2 * wave(i + 50))); return { views, reach, likes: Math.round(reach * 0.05 * (0.5 + wave(i + 1))), comments: Math.round(4 * wave(i + 2)), shares: Math.round(reach * 0.02 * wave(i + 3)), saved: Math.round(reach * 0.015 * wave(i + 4)), ig_reels_avg_watch_time: Math.round(6000 + 14000 * wave(i + 5)), reels_skip_rate: 20 + 45 * wave(i + 6) }; };

export function answer(mode, url, auth, now = Date.now()) {
  const q = url.searchParams, [version, id, edge] = url.pathname.slice(1).split('/'), small = mode === 'small' || mode === 'empty';
  if (!/^Bearer \S{20,}$/.test(auth ?? '') || q.has('access_token')) return error(400, 100, 'The token must be in the header');
  if (!/^v\d+\.\d$/.test(version)) return error(400, 2635, 'No version');
  if (mode === 'expired') return error(400, 190, `Error validating access token ${auth.slice(7)}: Session has expired`, { error_subcode: 463 });
  if (mode === 'broken') return { status: 502, body: '<html>Bad gateway</html>' };
  if (id === 'me') return { status: 200, body: { user_id: '17840000000000000', username: 'sample_not_a_real_account', name: 'Sample account', followers_count: small ? 42 : 1840 } };
  if (edge === 'media') {
    if (mode === 'captionless' && q.get('fields').includes('caption')) return error(400, 100, '(#100) Tried accessing nonexisting field (caption)');
    const all = mode === 'empty' ? [] : Array.from({ length: COUNT }, (_, i) => post(i, now)), from = Number(q.get('after') ?? 0), part = all.slice(from, from + Number(q.get('limit')));
    return { status: 200, body: { data: part.map((p, k) => ({ id: p.id, media_type: p.type, permalink: `https://www.instagram.com/reel/SAMPLE${p.id}/`, timestamp: new Date(p.at).toISOString().replace(/\.\d+Z/, '+0000'), [p.type === 'VIDEO' ? 'thumbnail_url' : 'media_url']: `${url.origin}/picture/${k % 5 ? k : 'gone'}`, like_count: numbers(from + k).likes, comments_count: numbers(from + k).comments, ...(q.get('fields').includes('caption') && (from + k) % 11 !== 10 ? { caption: TITLES[(from + k) % TITLES.length] + '\n\n#sample' } : {}) })), paging: { cursors: { after: String(from + part.length) }, ...(from + part.length < all.length ? { next: 'https://example.invalid/?access_token=must-not-be-used' } : {}) } } };
  }
  if (edge === 'insights') {
    if (mode === 'nopermission') return error(403, 10, '(#10) Application does not have permission for this action');
    if (mode === 'limited' && Number(id) > 9005) return error(400, 4, '(#4) Application request limit reached');
    const metrics = q.get('metric').split(',');
    if (id === '17840000000000000') {
      const since = Number(q.get('since')) * 1000, until = Number(q.get('until')) * 1000, days = (until - since) / DAY;
      if (until - since > 30 * DAY + 60e3) return error(400, 100, '(#100) There cannot be more than 30 days between since and until');
      if (metrics[0] === 'follows_and_unfollows') return { status: 200, body: { data: [{ name: metrics[0], total_value: { breakdowns: [{ results: [{ dimension_values: ['FOLLOWER'], value: 96 }, { dimension_values: ['NON_FOLLOWER'], value: 21 }] }] } }] } };
      if (metrics[0] === 'follower_demographics') { const l = { age: { '18-24': 310, '25-34': 820, '35-44': 480, '45-54': 130, '55-64': 40 }, country: { IN: 1190, AE: 260, SA: 120, QA: 80, GB: 60, US: 40, OM: 30 }, city: { 'Kochi, Kerala': 240, 'Thrissur, Kerala': 190, 'Dubai, Dubai': 150, 'Kozhikode, Kerala': 120 } }[q.get('breakdown')]; return { status: 200, body: { data: [{ name: metrics[0], total_value: { breakdowns: [{ results: Object.entries(l).map(([k, value]) => ({ dimension_values: [k], value })) }] } }] } }; }
      if (q.get('metric_type') !== 'total_value') return error(400, 100, 'metric_type must be total_value');
      const n = Math.round(since / DAY), views = days > 2 ? Math.round(1500 * days) : Math.round(500 + 2600 * wave(n)); // a day without an answer is left out, not 0
      return { status: 200, body: { data: n % 17 === 3 && days < 2 ? [] : metrics.map(name => ({ name, period: 'day', total_value: { value: name === 'views' ? views : Math.round(views * 0.62) } })) } };
    }
    const i = Number(id) - 9000, all = numbers(i), reel = post(i, now).type === 'VIDEO';
    if (i === 7) return error(400, 100, 'Media posted before business account conversion', { error_subcode: 2108006 });
    if (!reel && metrics.some(m => /reels/.test(m))) return error(400, 100, '(#100) This metric is only for reels');
    if (i === 3 && metrics.includes('reels_skip_rate')) return error(400, 100, '(#100) The media does not support the reels_skip_rate metric');
    return { status: 200, body: { data: i === 0 ? [] : metrics.map(name => ({ name, period: 'lifetime', values: [{ value: all[name] }] })) } }; // the newest post has no numbers yet
  }
  return error(400, 100, 'Unknown request ' + url.pathname);
}

/** Starts it, and gives the address and a way to change what it answers. */
export function pretend(port = 0, mode = 'normal') {
  const asked = [], server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`), drawn = /^\/picture\/(\d+)$/.exec(url.pathname), change = /^\/mode\/(\w+)$/.exec(url.pathname);
    if (change) { mode = change[1]; res.end('Now: ' + mode); return; }
    if (drawn) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 160"><rect width="90" height="160" fill="hsl(${drawn[1] * 47} 45% 45%)"/><text x="45" y="86" font-size="18" text-anchor="middle" fill="#fff">sample</text></svg>`); return; }
    if (/^\/picture/.test(url.pathname)) { res.writeHead(404); res.end(); return; }
    asked.push(url.pathname + url.search); const a = answer(mode, url, req.headers.authorization);
    res.writeHead(a.status, { 'content-type': 'application/json' }); res.end(typeof a.body === 'string' ? a.body : JSON.stringify(a.body));
  });
  return new Promise(done => server.listen(port, '127.0.0.1', () => done({ host: `http://127.0.0.1:${server.address().port}`, asked, set: m => { mode = m; }, close: () => server.close() })));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) console.log('A pretended Instagram with made-up numbers:', (await pretend(Number(process.env.PORT) || 5298, process.argv[2])).host);
