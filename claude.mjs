// Asks Claude through Claude Code, with the sign-in of this computer, as Cadence does. No tools,
// no files: it only gets the words it is sent and gives back an answer in a fixed form.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { problem } from './show.mjs';
import { kindOf, serviceProblem } from './service.mjs';

/** CLAUDE_BIN, then `claude` on the PATH, then the newest one that came with the desktop app. */
export function program() {
  if (process.env.CLAUDE_BIN && fs.existsSync(process.env.CLAUDE_BIN)) return process.env.CLAUDE_BIN;
  const win = process.platform === 'win32';
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) { const p = path.join(dir, win ? 'claude.exe' : 'claude'); if (dir && fs.existsSync(p)) return p; }
  const found = [], look = (dir, deep) => { let names = []; try { names = fs.readdirSync(dir); } catch { return; } for (const n of names) { const p = path.join(dir, n); if (n === 'claude.exe') found.push(p); else if (deep) look(p, deep - 1); } };
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Claude-Data'); if (win) try { for (const d of fs.readdirSync(base)) look(path.join(base, d, 'claude-code'), 2); } catch { /* no desktop app */ }
  const version = p => (/claude-code[\\/](\d+)\.(\d+)\.(\d+)/.exec(p) ?? [0, 0, 0, 0]).slice(1).reduce((n, v) => n * 10000 + Number(v), 0);
  return found.sort((a, b) => version(b) - version(a))[0] ?? null;
}

export async function askClaude({ system, prompt, schema, minutes = 6 }) {
  const bin = program(); if (!bin) throw problem(503, 'Claude Code was not found on this computer. Install it and sign in once, then try again.');
  // What belongs to a Claude session that may have started this app must not reach the new one.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_AGENT_SDK|CLAUDE_PID|CLAUDE_EFFORT|CLAUDE$|CLAUDE_PREVIEW|IG_|S3_|TWIN_|ELEVENLABS_)/.test(k) && k !== 'ANTHROPIC_BASE_URL'));
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-claude-')); let r;
  try {
    r = await new Promise((done, no) => {
      const p = spawn(bin, ['-p', '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--tools', '', '--strict-mcp-config', '--settings', '{"advisorModel":""}', '--no-session-persistence', '--model', process.env.CLAUDE_MODEL || 'opus', '--system-prompt', system], { cwd, env, windowsHide: true });
      let out = '', err = ''; const late = setTimeout(() => { p.kill(); no(serviceProblem('claude', 'offline', 504, `Claude did not answer within ${minutes} minutes. Try again.`)); }, minutes * 60e3);
      p.stdout.setEncoding('utf8').on('data', d => { out += d; }); p.stderr.setEncoding('utf8').on('data', d => { err += d; }); p.stdin.on('error', () => {});
      p.on('error', () => { clearTimeout(late); no(problem(503, 'Claude Code could not be started.')); }); p.on('close', code => { clearTimeout(late); done({ code, out, err }); }); p.stdin.end(prompt);
    });
  } finally { fs.rm(cwd, { recursive: true, force: true }, () => {}); }
  let a = null; try { a = JSON.parse(r.out); } catch { /* said below */ }
  if (a?.structured_output && !a.is_error) return a.structured_output;
  const why = String(a?.result ?? r.err ?? '').slice(0, 300);
  if (/log ?in|auth|credential/i.test(why)) throw serviceProblem('claude', 'key', 503, 'Claude Code is not signed in on this computer. Open Claude Code once and sign in, then try again.', { message: why, steps: [] });
  if (/limit/i.test(why)) throw serviceProblem('claude', 'usage', 503, 'Claude says that your usage limit is reached. Try again later.', { message: why });
  throw serviceProblem('claude', kindOf({ message: why }), 502, 'Claude did not give a usable answer.', { message: why });
}
