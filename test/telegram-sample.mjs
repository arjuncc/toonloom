// A pretended Telegram, for tests and for looking at "Send to Telegram" without a bot. Nothing leaves this computer.
//   node test/telegram-sample.mjs          (listens on http://127.0.0.1:5297)
//   then start Toonloom with TELEGRAM_TEST_HOST=http://127.0.0.1:5297 TELEGRAM_BOT_TOKEN=12345:sample-token-for-the-tests TELEGRAM_CHAT_ID=777
// GET /mode/<ok | key | chat | blocked | wait | slow | cut> changes what it answers.
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export function pretend() {
  const seen = { mode: 'ok', got: [] }, NO = { key: [401, 'Unauthorized'], chat: [400, 'Bad Request: chat not found'], blocked: [403, 'Forbidden: bot was blocked by the user'], wait: [429, 'Too Many Requests: retry after 7', { retry_after: 7 }] };
  const server = http.createServer((req, res) => {
    const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); }, m = /^\/mode\/(\w+)/.exec(req.url); if (m) { seen.mode = m[1]; return send(200, seen.mode); }
    const method = req.url.split('/').at(-1), parts = []; req.on('data', d => parts.push(d)); req.on('error', () => {}); req.on('end', async () => {
      const raw = Buffer.concat(parts), no = NO[seen.mode]; if (no) return send(no[0], { ok: false, error_code: no[0], description: no[1], parameters: no[2] });
      if (method === 'getChat') return send(200, { ok: true, result: { id: 777, first_name: 'Sample', last_name: 'Chat', type: 'private' } });
      if (method === 'getUpdates') return send(200, { ok: true, result: [1, 2].map(n => ({ update_id: n, message: { text: 'hello', chat: { id: 777, first_name: 'Sample' } } })).concat({ update_id: 3, my_chat_member: { chat: { id: -100123456, title: 'Sample group' } } }) });
      if (seen.mode === 'cut') return req.socket.destroy(); if (seen.mode === 'slow') await new Promise(r => setTimeout(r, 4000));
      const f = await new Response(raw, { headers: { 'content-type': req.headers['content-type'] } }).formData(), v = f.get('video'); seen.got.push({ chat: f.get('chat_id'), caption: f.get('caption'), name: v.name, size: v.size, width: f.get('width'), cover: f.get('thumbnail')?.size ?? 0 }); send(200, { ok: true, result: { message_id: 1 } });
    });
  }); return { server, seen };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) pretend().server.listen(5297, '127.0.0.1', () => console.log('http://127.0.0.1:5297'));
