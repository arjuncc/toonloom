// The Minnu Mittu agent (.claude/agents/minnu-mittu.md) in the background, for the page AI. It is Claude
// Code with the sign-in of this computer, working in this folder. Every job is one conversation in
// data/agent/<id>/: job.json holds what the creator wrote, <n>.jsonl what the agent did after it.
// The agent runs on its own, so it goes on when Toonloom is closed or restarted.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { program } from './claude.mjs';
import { agentTrouble, claudeTrouble, refusal } from './service.mjs';
import { DATA, EPISODES, EXPORTS, finished, kinds, numberOf, problem, readJson, readStory, ROOT, stories, writeJson } from './show.mjs';

const JOBS = path.join(DATA, 'agent'), ID = /^[a-f0-9-]{36}$/, dirOf = id => path.join(JOBS, id), logOf = (id, n) => path.join(dirOf(id), n + '.jsonl');
const FIRST = `You were started from the page AI of Toonloom and work in the background: the creator does not see your messages while you work, only your final answer, which the page shows word for word, and short notes of what you are doing. So stop as your instructions say for "You were started by another agent", with the line WAITING FOR THE CREATOR: …, WAITING, NOTHING TO DECIDE: …, SERVICE ERROR: … or FINISHED as the very first line, and write everything after it for the creator, not for another agent. Use headings, bold, lists and code blocks only, no tables; put each text for posting into a code block of its own.
There is no Browser pane here: use .claude/skills/minnu-episode/scripts/chrome.mjs for looking and saving (step 5 of the skill says how). Start the checking agent in the foreground and wait for it. Give every command a short description in simple English, because the page shows it.
What comes on this page after your answer is the creator's own answer, written after your whole answer was shown to them.

The creator writes:

`;
const NEXT = 'The creator answers on the page AI, after your whole last answer was shown to them there. Their own words:\n\n';
/** One video and one story may be made at the same time. This is what keeps the story away from the video. */
const ONLY = `A note from the app, not from the creator. It holds for this turn only: do the story and nothing else, because the video of another episode may be in the making at the same time. Use only the skill minnu-story. Write only in storyboard/ (with its drafts). No voices, no drawings, nothing in data/, src/, shared/ or posts/, no server, no Chrome, and do not wait for the other episode. If the creator says yes to the story in this turn, move its file to storyboard/ as minnu-story says and stop there with FINISHED: the story then waits in the studio, and the creator starts its video later. The hand-over is then only the title, the link to the file, and that the video is still to be made.

`, FREE = 'A note from the app, not from the creator: the earlier note "the story and nothing else" no longer holds. What the creator writes now decides.\n\n';

// ---------------------------------------------------------------- what the agent did
const NAMED = { Read: 'Reads', Edit: 'Changes', Write: 'Writes', NotebookEdit: 'Changes' }, STAGE = { 'minnu-story': 'story', 'minnu-episode': 'video', 'minnu-post': 'texts' };
const cut = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
function stepOf({ name, input: i = {} }) {
  if (name === 'Skill') return `Begins with the skill ${i.skill}`;
  if (name === 'Agent' || name === 'Task') return `Starts a helper: ${cut(i.description, 80)}`;
  if (NAMED[name]) return `${NAMED[name]} ${path.basename(String(i.file_path ?? i.notebook_path ?? 'a file').replace(/\\/g, '/'))}`;
  if (name === 'Glob' || name === 'Grep') return 'Looks through the files';
  return i.description ? cut(i.description, 120) : /^(Bash|PowerShell)$/.test(name) ? 'Runs a command' : null;
}
export function outcome(text) {
  const m = /^[\s*_#>`]*(WAITING FOR THE CREATOR|WAITING, NOTHING TO DECIDE|SERVICE ERROR|FINISHED)[*_`]*:?[ \t]*(.*)$/m.exec(text ?? ''); if (!m) return { state: 'said', about: '', text: text ?? '' };
  const about = m[2].replace(/[*_`]+$/, '').trim(), rest = (text.slice(0, m.index) + text.slice(m.index + m[0].length)).trim();
  return { state: m[1] === 'FINISHED' ? 'finished' : m[1] === 'SERVICE ERROR' ? 'error' : m[1].endsWith('DECIDE') ? 'later' : /^story\b/i.test(about) ? 'story' : 'question', about, text: rest };
}
const seen = new Map(); // what was read of a log so far: it is only ever added to
async function readLog(file) {
  const s = seen.get(file) ?? { at: 0, rest: Buffer.alloc(0), steps: [], count: 0, stage: null, short: null, begun: false, result: null, trouble: null }; seen.set(file, s);
  if (s.busy) return s.busy; return (s.busy = (async () => {
    const h = await fsp.open(file).catch(() => null); if (!h) return s;
    try {
      for (const part = Buffer.alloc(1 << 20); ;) {
        const { bytesRead } = await h.read(part, 0, part.length, s.at); if (!bytesRead) break; s.at += bytesRead;
        let all = Buffer.concat([s.rest, part.subarray(0, bytesRead)]), end; while ((end = all.indexOf(10)) >= 0) { take(s, all.subarray(0, end).toString('utf8')); all = all.subarray(end + 1); } s.rest = Buffer.from(all);
      }
    } finally { await h.close(); }
    return s;
  })().finally(() => { s.busy = null; }));
}
function take(s, line) {
  if (line.includes('{\\"detail\\"') && /"type":"user"/.test(line)) { try { for (const b of JSON.parse(line).message?.content ?? []) if (b.type === 'tool_result') s.trouble = refusal(typeof b.content === 'string' ? b.content : (b.content ?? []).map(c => c.text ?? '').join('\n')) ?? s.trouble; } catch { /* no whole line */ } return; }
  if (!/^\{"type":"(system|assistant|result)"|"type":"(system|assistant|result)"/.test(line)) return; let e; try { e = JSON.parse(line); } catch { return; }
  const add = (text, kind) => { if (!text || s.steps.at(-1)?.text === text) return; s.count++; s.steps.push({ n: s.count, text, kind, helper: Boolean(e.parent_tool_use_id) }); if (s.steps.length > 200) s.steps.shift(); };
  if (e.type === 'system' && e.subtype === 'init') s.begun = true;
  if (e.type === 'assistant') for (const b of e.message?.content ?? []) {
    if (b.type === 'text') add(cut(b.text, 400), 'says');
    if (b.type === 'tool_use') { const skill = b.name === 'Skill' ? b.input?.skill : /skills[\\/](minnu-\w+)[\\/]SKILL\.md$/.exec(b.input?.file_path ?? '')?.[1]; if (!e.parent_tool_use_id && STAGE[skill]) s.stage = STAGE[skill]; add(stepOf(b), 'does');
      const made = /data[\\/]+episodes[\\/]+([a-z0-9]+)[\\/]/.exec(/^(Write|Edit)$/.test(b.name) ? b.input?.file_path ?? '' : '')?.[1] ?? /say\.mjs (?:cost|make|check) ([a-z0-9]+)/.exec(b.input?.command ?? '')?.[1]; if (made && made !== 'common') s.short = made; }
  }
  if (e.type === 'result') s.result = { ok: !e.is_error && e.subtype === 'success', text: String(e.result ?? (e.errors ?? []).join('\n')), refused: (e.permission_denials ?? []).length };
}

// ---------------------------------------------------------------- the jobs
const running = new Map(); // id -> the process, when this Toonloom started it
/** After a restart of Toonloom only the number of the process is known, and Windows uses numbers again: it must still be Claude. */
async function alive(job) {
  const turn = job.turns.at(-1), p = running.get(job.id); if (!turn?.pid || turn.ended) return false; if (p) return p.exitCode == null && p.signalCode == null;
  try { process.kill(turn.pid, 0); } catch { return false; }
  if (process.platform !== 'win32') return true;
  return new Promise(done => execFile('tasklist', ['/FI', `PID eq ${turn.pid}`, '/FO', 'CSV', '/NH'], { windowsHide: true }, (e, out) => done(!e && new RegExp(`"(claude|node)\\.exe","${turn.pid}"`, 'i').test(out))));
}
const jobFile = id => path.join(dirOf(id), 'job.json');
async function all() { const ids = (await fsp.readdir(JOBS).catch(() => [])).filter(n => ID.test(n)), l = await Promise.all(ids.map(id => readJson(jobFile(id), null).catch(() => null))); return l.filter(Boolean).sort((a, b) => b.turns.at(-1).at - a.turns.at(-1).at); }
// ---------------------------------------------------------------- how far an episode is
const there = f => fs.existsSync(f), EPS = path.join(ROOT, 'data/episodes');
/** Read from the files themselves, so it is right whoever makes the episode: the agent of this page or Claude Code. */
export async function progressOf(short, base = EPS) {
  const dir = path.join(base, short), make = await fsp.readFile(path.join(dir, 'make.mjs'), 'utf8').catch(() => ''), id = /\bid:\s*'([a-z0-9-]+)'/i.exec(make)?.[1] ?? null, name = /\bname:\s*'([^']+)'/.exec(make)?.[1] ?? null, number = Number(/(\d+)$/.exec(id ?? '')?.[1] ?? 0) || null;
  const checks = await Promise.all((await fsp.readdir(path.join(dir, 'checks')).catch(() => [])).filter(f => f.endsWith('.md')).map(async f => ({ f, at: (await fsp.stat(path.join(dir, 'checks', f))).mtimeMs }))), check = checks.sort((a, b) => b.at - a.at)[0];
  const verdict = check ? /^\W*VERDICT:\W*(PASS|FAIL)/im.exec(await fsp.readFile(path.join(dir, 'checks', check.f), 'utf8'))?.[1].toUpperCase() ?? null : null, draft = check && there(path.join(EXPORTS, check.f.replace(/\.md$/, '.mp4'))) ? check.f.replace(/\.md$/, '.mp4') : null;
  const film = number ? (await fsp.readdir(EPISODES).catch(() => [])).find(f => numberOf(f) === number) ?? null : null, texts = number ? (await fsp.readdir(path.join(ROOT, 'posts')).catch(() => [])).some(f => numberOf(f) === number) : false;
  const done = { story: true, voices: there(path.join(dir, 'voices.json')), scenes: there(path.join(dir, 'audio.json')) && Boolean(make), check: verdict === 'PASS', title: Boolean(film), texts };
  return { short, id, name, number, done, verdict, draft, film, editable: Boolean(id && there(path.join(DATA, 'projects', id + '.json'))) };
}
const board = (s, whole) => ({ id: s.id, file: s.file, title: s.title, number: s.number, draft: s.draft, kind: kinds[s.kind].name, learn: s.learn, home: s.home, story: s.story, lines: s.scenes.reduce((n, c) => n + c.lines.length, 0), cast: [...new Set(s.scenes.flatMap(c => c.lines.map(l => l.who.toLowerCase())))], ...(whole ? { scenes: s.scenes } : {}) });
/** The first page: what is finished, and which storyboards still have no video. */
export async function studio(id) {
  const all = await stories(); if (id) { const s = all.find(s => s.id === id); if (!s) throw problem(404, 'This storyboard is not there'); return { ...board(s, true), made: Boolean(s.number) && (await finished()).some(f => f.number === s.number) }; }
  const films = await finished(), made = new Set(films.map(f => f.number).filter(Boolean)); return { films, boards: all.filter(s => !s.draft && !s.special && (!s.number || !s.begun && !made.has(s.number))).map(s => board(s)), kinds: Object.entries(kinds).map(([id, k]) => ({ id, ...k })) };
}
/** A storyboard of the creator's own goes into the folder storyboard/. Nothing there is ever written over. */
export async function upload(name, text, dir = path.join(ROOT, 'storyboard')) {
  const t = String(text ?? '').replace(/^\uFEFF/, ''); if (!t.trim()) throw problem(400, 'This file is empty'); if (/[\ufffd\0]/.test(t)) throw problem(400, 'The letters in this file cannot be read. Save it as UTF-8 and try again');
  const s = readStory(t); if (!s.scenes.length) throw problem(400, 'No scenes were found in this file. Each one needs a heading like “## Scene 1”');
  const same = x => x.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim(), files = (await fsp.readdir(dir).catch(() => [])).filter(f => f.endsWith('.md'));
  for (const f of files) if (same(await fsp.readFile(path.join(dir, f), 'utf8')) === same(t)) return { id: f.slice(0, -3), known: true };
  const base = String(name ?? '').replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'my_storyboard', taken = new Set(files.map(f => f.toLowerCase())); let id = base;
  for (let n = 2; taken.has(id.toLowerCase() + '.md'); n++) id = `${base}_${n}`;
  await fsp.mkdir(dir, { recursive: true }); await fsp.writeFile(path.join(dir, id + '.md'), t, { flag: 'wx' }); return { id, known: false };
}

async function look(job) {
  const logs = []; for (let n = 1; n <= job.turns.length; n++) logs.push(await readLog(logOf(job.id, n)));
  const last = logs.at(-1), on = !last.result && await alive(job), turns = job.turns.map((t, i) => { const r = logs[i].result; return { text: t.text, at: t.at, answer: r?.ok ? outcome(r.text) : null, refused: r?.refused ?? 0, failed: r && !r.ok ? r.text || 'Claude ended without an answer.' : null, stopped: Boolean(t.stopped) }; }), now = turns.at(-1);
  let state = now.answer ? now.answer.state : now.stopped ? 'stopped' : on ? 'working' : 'failed';
  if (state === 'failed' && !now.failed) now.failed = (await fsp.readFile(path.join(dirOf(job.id), job.turns.length + '.err'), 'utf8').catch(() => '')).trim().slice(-400) || 'It was broken off, perhaps because the computer was switched off.';
  const stat = await fsp.stat(logOf(job.id, job.turns.length)).catch(() => null), at = stat?.mtimeMs;
  // A service that failed is not a question: the page shows it as an error, with what the service really answered.
  const trouble = state === 'failed' ? claudeTrouble(now.failed, at) : state === 'question' || state === 'error' ? agentTrouble(now.answer.about, { sure: state === 'error', seen: last.trouble, at }) : null; if (trouble) state = 'error'; else if (state === 'error') state = 'question';
  const told = turns.flatMap(t => t.answer ? [...t.answer.text.matchAll(/([\w-]+)\.md\b/g)].map(m => m[1]) : []), asked = [...job.turns[0].text.matchAll(/([\w-]+)\.md\b/g)].map(m => m[1]), boards = await stories(), tale = [...asked, ...told].reverse().map(n => boards.find(s => s.id === n)).find(Boolean), short = logs.findLast((l, i) => l.short && job.turns[i].only !== 'story')?.short;
  return { board: tale ? board(tale, true) : null, progress: short && there(path.join(EPS, short)) ? await progressOf(short) : null, id: job.id, title: tale?.title ?? job.title, begun: job.turns[0].at, state, stage: logs.findLast((l, i) => l.stage && job.turns[i].only !== 'story')?.stage ?? 'story', only: job.turns.at(-1).only ?? null, trouble, turns, steps: last.steps.slice(-60), count: last.count, sign: stat?.mtimeMs ?? null };
}
/** An episode that is being made somewhere else, for example in Claude Code: two at once get in each other's way. */
async function elsewhere() {
  const base = path.join(ROOT, 'data/episodes'); let best = null;
  for (const d of await fsp.readdir(base, { withFileTypes: true }).catch(() => [])) if (d.isDirectory() && d.name !== 'common') for (const f of await fsp.readdir(path.join(base, d.name)).catch(() => [])) { const s = await fsp.stat(path.join(base, d.name, f)).catch(() => null); if (s && Date.now() - s.mtimeMs < 30 * 60e3 && s.mtimeMs > (best?.at ?? 0)) best = { name: d.name, at: s.mtimeMs }; }
  return best && { ...best, progress: await progressOf(best.name) };
}
export async function agentPage(id) {
  const jobs = await all(), job = id ? jobs.find(j => j.id === id) : jobs[0]; if (id && !job) throw problem(404, 'This work is not there');
  const shown = job ? await look(job) : null; const other = await elsewhere(), states = await Promise.all(jobs.slice(0, 12).map(j => j.id === shown?.id ? shown : look(j)));
  return { job: shown, jobs: states.map(j => ({ id: j.id, title: j.title, state: j.state, trouble: j.trouble?.title ?? null, only: j.only, at: j.begun })), elsewhere: other && states.some(j => j.progress?.short === other.name) ? null : other, ready: Boolean(program()), side: true };
}
/** The newest work, and the few before it: a story and a video can be in the making together. */
export async function brief() { const l = await Promise.all((await all()).slice(0, 4).map(async job => ({ id: job.id, state: (await look(job)).state, turn: job.turns.length }))); return { ...(l[0] ?? { id: null, state: null, turn: 0 }), jobs: l }; }

/** A name until the story has one. */
export const nameFor = t => /think of the idea yourself/.test(t) ? 'New story' : cut(/from this idea: ([^\n]+)/.exec(t)?.[1] ?? t, 70);
let starting = false;
async function run(job, text, only) {
  const bin = program(); if (!bin) throw problem(503, 'Claude Code was not found on this computer. Install it and sign in once, then try again.');
  const logs = await Promise.all(job.turns.map((_, i) => readLog(logOf(job.id, i + 1)))), known = logs.some(l => l.begun), n = job.turns.length + 1, dir = dirOf(job.id); await fsp.mkdir(dir, { recursive: true });
  // What belongs to another Claude session, and the keys of Toonloom itself, stay out; without the API key the work runs on the sign-in of this computer.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_AGENT_SDK|CLAUDE_PID|CLAUDE_EFFORT|CLAUDE$|CLAUDE_PREVIEW|IG_|S3_|TWIN_|ELEVENLABS_|ANTHROPIC_|PORT$)/.test(k)));
  const args = ['-p', '--agent', 'minnu-mittu', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'auto', '--permission-prompts', 'none', '--strict-mcp-config', '--settings', '{"advisorModel":""}', known ? '--resume' : '--session-id', job.id, ...(process.env.CLAUDE_MODEL ? ['--model', process.env.CLAUDE_MODEL] : [])];
  const ask = path.join(dir, n + '.txt'); await fsp.writeFile(ask, (only ? ONLY : job.turns.some(t => t.only) ? FREE : '') + (known ? NEXT : FIRST) + text);
  const io = [fs.openSync(ask, 'r'), fs.openSync(logOf(job.id, n), 'w'), fs.openSync(path.join(dir, n + '.err'), 'w')]; let p;
  try { p = spawn(...(/\.mjs$/.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args]), { cwd: ROOT, env, detached: true, windowsHide: true, stdio: io }); await new Promise((ok, no) => { p.once('spawn', ok); p.once('error', () => no(problem(503, 'Claude Code could not be started.'))); }); } finally { io.forEach(f => fs.closeSync(f)); }
  p.unref(); running.set(job.id, p); p.on('exit', () => running.delete(job.id));
  job.turns.push({ text, at: Date.now(), pid: p.pid, ...(only ? { only } : {}) }); await writeJson(jobFile(job.id), job); return agentPage(job.id);
}
const words = text => { const t = String(text ?? '').trim(); if (!t) throw problem(400, 'Write something first'); if (t.length > 20000) throw problem(400, 'This is too long'); return t; };
/** Without an id a new conversation, otherwise an answer in the old one. `only: 'story'`: no more than the story, so it may run beside a video. */
export async function tell(text, id, wish) {
  const only = wish === 'story' ? 'story' : undefined;
  const t = words(text); if (starting) throw problem(409, 'The agent is being started already'); starting = true;
  try {
    const jobs = await all(); for (const j of jobs) if (!(await readLog(logOf(j.id, j.turns.length))).result && await alive(j)) {
      if (j.id === id) throw problem(409, 'The agent is still working on this. Wait until it is done, or stop it first.');
      if (j.turns.at(-1).only === only) throw problem(409, only ? 'The agent is still working on another story. Wait until it is done, or stop it first.' : 'The agent is still working on another episode. Wait until it is done, or stop it first.');
    }
    if (!id) return await run({ id: crypto.randomUUID(), title: nameFor(t), turns: [] }, t, only);
    const job = jobs.find(j => j.id === id); if (!job) throw problem(404, 'This work is not there'); return await run(job, t, only);
  } finally { starting = false; }
}
export async function stop(id) {
  const job = (await all()).find(j => j.id === id); if (!job) throw problem(404, 'This work is not there'); const turn = job.turns.at(-1);
  if (!(await readLog(logOf(id, job.turns.length))).result && await alive(job)) {
    await new Promise(done => process.platform === 'win32' ? execFile('taskkill', ['/PID', String(turn.pid), '/T', '/F'], { windowsHide: true }, () => done()) : (() => { try { process.kill(-turn.pid); } catch { /* gone already */ } done(); })());
    turn.stopped = true; turn.ended = Date.now(); await writeJson(jobFile(id), job);
  }
  return agentPage(id);
}
