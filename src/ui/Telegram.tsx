// "Send to Telegram" beside a finished episode (#/episodes/<file>/telegram): to whom, with which words, and how far it is.
import { useEffect, useRef, useState } from 'react';
import { Icon } from './bits';
import type { Film } from './Episodes';
import { api, Copy } from './Instagram';
import { Failed, ServiceError, type Trouble } from './Trouble';

interface Job { file: string; state: 'working' | 'done' | 'failed' | 'stopped'; step: 'shrink' | 'send'; size: number; text: string | null; trouble: Trouble | null }
interface State { ready: boolean; missing: string[]; wrong: string[]; chat: string | null; found: { id: string; name: string }[] | null; why: string | null; trouble: Trouble | null; most: number; letters: number; job: Job | null; sent: Record<string, string> }
const mb = (n: number) => `${Math.round(n / 1e6)} MB`;

export function Telegram({ film: f, close }: { film: Film; close: () => void }) {
  const [s, setS] = useState<State | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [text, setText] = useState(`Minnu & Mittu${f.number ? `, Episode ${f.number}` : ''}\n${f.title ?? f.english}`), [again, setAgain] = useState(false), box = useRef<HTMLElement>(null);
  const call = async (path = '', body?: unknown) => { setBusy(true); try { setS(await api<State>('telegram' + path, body ? 'POST' : 'GET', body)); setError(''); } catch (e) { const m = (e as Error).message; setError(m === 'Not found' ? 'Toonloom was updated. Restart it once, then this works.' : m); } setBusy(false); };
  useEffect(() => { void call(); box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'nearest' }); }, []);
  const moving = s?.job?.state === 'working'; useEffect(() => { if (!moving) return; const t = setInterval(() => void call(), 1500); return () => clearInterval(t); }, [moving]);
  const job = s?.job?.file === f.file && !again ? s.job : null, other = moving && s!.job!.file !== f.file, before = s?.sent[f.file], send = () => { setAgain(false); void call('', { file: f.file, text }); };
  return <section ref={box} tabIndex={-1} className="telegram" aria-label="Send to Telegram"><header><h3>Send to Telegram</h3><button type="button" className="link" onClick={close}>Close</button></header>
    {error ? <Failed text={error} again={() => void call()} /> : !s ? <p className="none" role="status">Looking for your chat…</p>
      : job?.state === 'working' ? <><p role="status">{job.step === 'shrink' ? 'Making a smaller copy. This can take a minute or two.' : `Sending ${mb(job.size)} to ${s.chat ?? 'Telegram'}…`}</p><progress aria-label="Sending" /><p className="none">You may go to another page, but keep Toonloom running.</p><div className="dfoot"><button type="button" onClick={() => void call('/stop', {})}>Stop</button></div></>
      : job?.state === 'done' ? <><p role="status"><b>It is in Telegram{s.chat && `, in the chat ${s.chat}`}.</b></p><div className="dfoot"><button type="button" onClick={() => setAgain(true)}>Send again</button></div></>
      : s.trouble ? <ServiceError t={s.trouble} again={() => void call()} busy={busy} />
      : !s.ready ? <Setup s={s} again={() => void call()} busy={busy} />
      : <>{job && (job.trouble ? <ServiceError t={job.trouble} /> : <p className={job.state === 'failed' ? 'error' : 'missed'} role="alert">{job.text}</p>)}
        <p>To: <b>{s.chat}</b></p>{before && <p className="none">Sent before, on {new Date(before).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.</p>}
        <label className="field" data-stack><span>Text under the video</span><textarea rows={4} maxLength={s.letters} value={text} onChange={e => setText(e.target.value)} /></label>
        {f.size > s.most && <p className="none">The video has {mb(f.size)}, and Telegram takes 50 MB from a bot. So a slightly smaller copy is sent. Your own file stays as it is.</p>}
        {other && <p className="missed">Another video is being sent just now. Wait until it is done.</p>}
        <div className="dfoot"><button type="button" className="primary" disabled={busy || other} onClick={send}><Icon n="send" /> Send</button></div></>}
  </section>;
}
function Setup({ s, again, busy }: { s: State; again: () => void; busy: boolean }) {
  const bot = s.missing.includes('TELEGRAM_BOT_TOKEN') || s.wrong.includes('TELEGRAM_BOT_TOKEN');
  return <>{s.wrong.length > 0 && <p className="missed" role="alert">Not right yet in the file <code>.env</code>: <code>{s.wrong.join(', ')}</code></p>}
    {bot ? <><p>A small bot of your own sends the videos. This is needed only once.</p><ol className="todo"><li>Do you use a Telegram bot in Cadence? Then copy the line <code>TELEGRAM_BOT_TOKEN</code> from its <code>.env</code> into the <code>.env</code> of Toonloom.</li><li>Otherwise open <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">BotFather</a>, write <code>/newbot</code>, and put the token into <code>.env</code> as <code>TELEGRAM_BOT_TOKEN=</code></li><li>Come back here. The next step is the chat.</li></ol></>
      : <><p>The bot is there. Now it needs to know your chat.</p><ol className="todo"><li>Open your bot in Telegram, press <b>Start</b> and write “hello”. For a group, add the bot and write there.</li><li>Press <b>Check again</b>. Your chat appears here.</li><li>Put its line into the file <code>.env</code> of Toonloom, and check once more.</li></ol>
        {s.found && (s.found.length ? <ul className="chats">{s.found.map(c => <li key={c.id}><span><b>{c.name}</b><code>TELEGRAM_CHAT_ID={c.id}</code></span><Copy text={`TELEGRAM_CHAT_ID=${c.id}`}>Copy the line</Copy></li>)}</ul> : <p className="none">Nobody has written to the bot in the last 24 hours.</p>)}</>}
    <div className="dfoot"><button type="button" disabled={busy} onClick={again}>Check again</button></div></>;
}
