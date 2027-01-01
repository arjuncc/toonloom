// The bucket where a video lies while Instagram fetches it: Cloudflare R2, or any other store that
// speaks S3. The same names in .env as in Cadence; only the bucket and its public address differ.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { problem, ROOT } from './show.mjs';
import { serviceProblem } from './service.mjs';

const NAMES = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BASE_URL'];
/** Read again each time, so that a change in .env works without a restart. Gives the names of what is missing, never a value. */
export function bucket() {
  const test = Boolean(process.env.IG_TEST_HOST); let file = {}; if (!test) try { file = parseEnv(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { /* .env is optional */ }
  const read = n => (file[n] || process.env[n] || '').trim(), v = Object.fromEntries(NAMES.map(n => [n, read(n)])), missing = NAMES.filter(n => !v[n]);
  if (missing.length) return { ready: false, missing, name: v.S3_BUCKET || null };
  const fine = u => { try { const x = new URL(u); return x.protocol === 'https:' || (test && x.hostname === '127.0.0.1'); } catch { return false; } };
  const wrong = [!fine(v.S3_ENDPOINT) && 'S3_ENDPOINT', !fine(v.S3_PUBLIC_BASE_URL) && 'S3_PUBLIC_BASE_URL', !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(v.S3_BUCKET) && 'S3_BUCKET'].filter(Boolean);
  if (wrong.length) return { ready: false, missing: [], wrong, name: v.S3_BUCKET };
  return { ready: true, name: v.S3_BUCKET, endpoint: v.S3_ENDPOINT.replace(/\/+$/, ''), region: read('S3_REGION') || 'auto', id: v.S3_ACCESS_KEY_ID, secret: v.S3_SECRET_ACCESS_KEY, base: v.S3_PUBLIC_BASE_URL.replace(/\/+$/, '') };
}

const sha = d => crypto.createHash('sha256').update(d).digest('hex'), mac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
/** AWS Signature Version 4: proves who asks without sending the secret. */
export function sign({ method, url, headers, hash, id, secret, region, now = new Date() }) {
  const u = new URL(url), time = now.toISOString().replace(/[-:]|\.\d{3}/g, ''), day = time.slice(0, 8), all = { ...headers, host: u.host, 'x-amz-content-sha256': hash, 'x-amz-date': time };
  const low = Object.entries(all).map(([k, v]) => [k.toLowerCase(), String(v).trim()]).sort((a, b) => a[0] < b[0] ? -1 : 1), names = low.map(([k]) => k).join(';'), scope = `${day}/${region}/s3/aws4_request`;
  const asked = [method, u.pathname, u.search.slice(1), ...low.map(([k, v]) => `${k}:${v}`), '', names, hash].join('\n');
  const key = ['s3', 'aws4_request'].reduce(mac, mac(mac('AWS4' + secret, day), region)), signature = crypto.createHmac('sha256', key).update(['AWS4-HMAC-SHA256', time, scope, sha(asked)].join('\n')).digest('hex');
  const { host, ...sent } = all; return { ...sent, authorization: `AWS4-HMAC-SHA256 Credential=${id}/${scope},SignedHeaders=${names},Signature=${signature}` };
}
async function call(b, method, key, body, headers = {}, signal) {
  const url = `${b.endpoint}/${b.name}/${key}`; let r;
  try { r = await fetch(url, { method, body, headers: sign({ method, url, headers, hash: sha(body ?? ''), ...b }), redirect: 'error', signal }); }
  catch (e) { if (signal?.aborted) throw e; throw serviceProblem('bucket', 'offline', 502, 'The bucket could not be reached. Check the internet connection and S3_ENDPOINT in .env.', { steps: [] }); }
  if (r.ok || (method === 'DELETE' && r.status === 404)) return;
  const code = /<Code>(\w+)<\/Code>/.exec(await r.text().catch(() => ''))?.[1] ?? '';
  if (code === 'NoSuchBucket' || (r.status === 404 && !code)) throw serviceProblem('bucket', 'setup', 502, `There is no bucket called “${b.name}” yet. Make it at the store, or correct S3_BUCKET in .env.`, { status: r.status, code, steps: [] });
  if (r.status === 401 || r.status === 403) throw serviceProblem('bucket', 'permission', 502, `The store does not let this key write into “${b.name}”. The key must be allowed for this bucket too.`, { status: r.status, code, steps: [] });
  throw serviceProblem('bucket', r.status >= 500 ? 'busy' : 'other', 502, 'The bucket did not take the video.', { status: r.status, code });
}
export async function upload(b, key, body, type, signal) { await call(b, 'PUT', key, body, { 'content-type': type }, signal); return `${b.base}/${key}`; }
export const takeAway = (b, key) => call(b, 'DELETE', key, undefined, {}, AbortSignal.timeout(30e3));
/** Instagram fetches the video like any stranger, so a stranger must be able to see it. */
export async function isPublic(url, size, signal) {
  for (let i = 0; i < 4; i++) { try { const r = await fetch(url, { method: 'HEAD', signal }); if (r.ok && (!r.headers.get('content-length') || Number(r.headers.get('content-length')) === size)) return true; } catch (e) { if (signal?.aborted) throw e; } await new Promise(d => setTimeout(d, 1500)); }
  return false;
}
