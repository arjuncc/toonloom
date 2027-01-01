// The app in a Chrome without a window, for working without the Browser pane (for example from the page AI). Its own server does not watch the files, so nothing can stop a saving.
// node chrome.mjs on                                    run it in the background; it stays until `off`. After a change in src/ or shared/: off, then on
// node chrome.mjs snap <short> <jpg> <seconds,...> [width] [columns]     moments side by side; the newest make.mjs is read each time
// node chrome.mjs save <project>                        saves the video; waits up to 9 minutes. "still saving": run `wait`
// node chrome.mjs wait  |  node chrome.mjs js "<expression>"  |  node chrome.mjs off
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..'), [mode, ...a] = process.argv.slice(2), APP = 5298, DEV = 9334, sleep = ms => new Promise(r => setTimeout(r, ms)), up = async u => { try { return (await fetch(u)).ok; } catch { return false; } };
const places = [process.env.CHROME_BIN, ...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].map(k => process.env[k] && path.join(process.env[k], 'Google/Chrome/Application/chrome.exe'))];
const pidFile = path.join(os.tmpdir(), 'toonloom-chrome.pid');

if (mode === 'on') {
  if (await up(`http://127.0.0.1:${DEV}/json/version`) || await up(`http://localhost:${APP}/`)) throw new Error('already on: another episode may be using it. `off` ends it');
  const chrome = places.find(p => p && fs.existsSync(p)); if (!chrome) throw new Error('Chrome was not found; set CHROME_BIN');
  const mine = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-chrome-')), kids = [spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(APP), CHOKIDAR_USEPOLLING: '1', CHOKIDAR_INTERVAL: '2000000000' }, stdio: 'inherit', windowsHide: true })];
  const end = () => { for (const k of kids) k.kill(); fs.rmSync(pidFile, { force: true }); setTimeout(() => { try { fs.rmSync(mine, { recursive: true, force: true }); } catch { /* still in use */ } process.exit(); }, 800); }; process.on('SIGINT', end); process.on('SIGTERM', end);
  for (let i = 0; !await up(`http://localhost:${APP}/`); i++) { if (i > 120) { end(); throw new Error('the server did not start'); } await sleep(500); }
  kids.push(spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEV}`, `--user-data-dir=${mine}`, '--no-first-run', '--window-size=1280,900', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `http://localhost:${APP}/`], { stdio: 'ignore', windowsHide: true }));
  for (const k of kids) k.on('exit', end); fs.writeFileSync(pidFile, `${process.pid}\n${mine}`);
  for (let i = 0; !await up(`http://127.0.0.1:${DEV}/json/version`); i++) { if (i > 60) { end(); throw new Error('Chrome did not start'); } await sleep(500); } console.log('ready');
} else if (mode === 'off') {
  if (!fs.existsSync(pidFile)) console.log('was not on'); else { const [pid, mine] = fs.readFileSync(pidFile, 'utf8').split('\n'); if (process.platform === 'win32') spawnSync('taskkill', ['/PID', pid, '/T', '/F']); else process.kill(Number(pid)); await sleep(1500); if (mine && path.basename(mine).startsWith('toonloom-chrome-')) try { fs.rmSync(mine, { recursive: true, force: true }); } catch { /* still in use */ } fs.rmSync(pidFile, { force: true }); console.log('off'); }
} else {
  const tab = (await (await fetch(`http://127.0.0.1:${DEV}/json`).catch(() => { throw new Error('not on: run `chrome.mjs on` in the background first'); })).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
  let n = 0; const open = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); open.get(d.id)?.(d); open.delete(d.id); };
  const run = async e => { const d = await new Promise(r => { open.set(++n, r); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })); }), x = d.error ?? d.result.exceptionDetails; if (x) throw new Error(x.exception?.description ?? JSON.stringify(x).slice(0, 900)); return d.result.result.value; };
  for (let i = 0; await run('document.readyState') !== 'complete' && i < 60; i++) await sleep(500);
  if (!await run('Boolean(window.kit?.own)')) await run(fs.readFileSync(path.join(here, 'page.js'), 'utf8') + ';kit.own=true;1');
  const wait = async () => { const until = Date.now() + 9 * 60e3; for (;;) { const s = JSON.parse(await run('JSON.stringify({prog:window.prog??null,made:window.made??{}})')); if (!s.prog) return console.log('nothing is being saved'); if (s.prog === 'all done' || Object.values(s.made).some(v => String(v).startsWith('failed'))) return console.log(JSON.stringify(s.made)); if (Date.now() > until) return console.log('still saving:', s.prog); await sleep(3000); } };
  if (mode === 'snap') { const [ep, out, list, w = '300', cols = '6'] = a, url = await run(`load(${JSON.stringify(ep)}).then(p=>snap('x',p,[${list.split(',').map(Number)}],${+w},${+cols}))`); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log('ok', out); }
  else if (mode === 'save') { if (await run("Boolean(window.prog&&window.prog!=='all done'&&!Object.values(window.made??{}).some(v=>String(v).startsWith('failed')))")) throw new Error('something is being saved already: run `wait`'); await run(`window.prog='begins';void saveAll([${JSON.stringify(a[0])}]);1`); await wait(); }
  else if (mode === 'wait') await wait(); else if (mode === 'js') console.log(await run(a[0])); else throw new Error('on | snap | save | wait | js | off');
  ws.close();
}
