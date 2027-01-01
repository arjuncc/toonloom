// npm stop, stop.bat and restart.bat: ends Toonloom on this computer, wherever it was started.
//   node stop.mjs [--force]      --force: also while a video is being saved or posted
// Ends only the server itself. The Minnu Mittu agent was started by it but goes on working, and a second copy on
// another port is left alone. Exit 0: stopped, or was not running. 1: did not work. 2: something is going on, nothing was stopped.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const PORT = Number(process.env.PORT) || 5180, WINDOWS = process.platform === 'win32';
const run = (file, ...args) => { try { return execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 20e3, maxBuffer: 2e7 }); } catch (e) { return String(e.stdout ?? ''); } };

/** Out of `netstat -ano`: who listens on the port. By the addresses, as the word LISTENING is another one in other languages. */
export const listener = (text, port) => { for (const l of text.split('\n')) { const [kind, at, to, , pid] = l.trim().split(/\s+/); if (kind === 'TCP' && at.endsWith(':' + port) && /:0$/.test(to) && Number(pid)) return Number(pid); } return null; };
const owner = () => WINDOWS ? listener(run('netstat', '-ano', '-p', 'TCP'), PORT) : Number(run('lsof', '-nP', '-t', `-iTCP:${PORT}`, '-sTCP:LISTEN').split('\n')[0]) || null;
/** The process and what it started: [{ id, command }], itself first. */
function family(pid) {
  if (!WINDOWS) return run('ps', '-axo', 'pid=,ppid=,command=').split('\n').map(l => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(m => m && (+m[1] === pid || +m[2] === pid)).map(m => ({ id: +m[1], command: m[3] })).sort((a, b) => (b.id === pid) - (a.id === pid));
  const out = run('powershell', '-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "ProcessId=${pid} or ParentProcessId=${pid}" | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }`);
  return out.split(/\r?\n/).map(l => /^(\d+) (.*)$/.exec(l)).filter(Boolean).map(m => ({ id: +m[1], command: m[2] })).sort((a, b) => (b.id === pid) - (a.id === pid));
}
/** What would be lost. `post`, `telegram`: the answers of /api/post and /api/telegram, or null. */
export function busyWith(children, post, telegram) {
  return [children.some(c => /ffmpeg/i.test(c.command) && /image2pipe/.test(c.command)) && 'A video is being saved.', post?.job?.state === 'working' && (post.job.at ? 'A video is being handed to the publisher.' : 'A video is being posted on Instagram.'), telegram?.job?.state === 'working' && 'A video is being sent to Telegram.', children.some(c => /--json-schema/.test(c.command)) && 'Claude is writing a review.'].filter(Boolean);
}

async function main() {
  const say = (word, n, text) => console.log(`${process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${n}m${word}\x1b[0m` : word}  ${text}`), good = t => say(' INFO', 32, t), bad = t => say('ERROR', 31, t);
  const pid = owner(); if (!pid) { good(`Toonloom is not running (port ${PORT} is free).`); return 0; }
  const [self, ...children] = family(pid);
  if (self?.id !== pid || !/\bserver\.mjs\b/.test(self.command)) { bad(`Port ${PORT} is used by another program (process ${pid}), not by Toonloom. Nothing was stopped.`); return 1; }
  if (!process.argv.includes('--force')) {
    const read = what => fetch(`http://127.0.0.1:${PORT}/api/${what}`, { signal: AbortSignal.timeout(5000) }).then(r => r.json()).catch(() => null), busy = busyWith(children, ...await Promise.all([read('post'), read('telegram')]));
    if (busy.length) { for (const b of busy) say(' WARN', 33, b); bad('Nothing was stopped, so that this is not lost. Try again when it is done, or add --force.'); return 2; }
  }
  try { process.kill(pid); } catch (e) { if (e.code !== 'ESRCH') { bad(`Toonloom could not be stopped (${e.code}).`); return 1; } }
  for (let i = 0; i < 50; i++) { if (owner() !== pid) { good(`Toonloom is stopped (port ${PORT} is free).`); return 0; } await new Promise(r => setTimeout(r, 300)); }
  bad(`Toonloom is still running (process ${pid}).`); return 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
