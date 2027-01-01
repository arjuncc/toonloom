// A service outside Toonloom failed (ElevenLabs, Claude, Instagram …): one card that says which, what it answered,
// and what to do. The server puts the card together (service.mjs) and sends it along with the error.
import { Icon } from './bits';
import { Copy, when } from './Instagram';

export interface Trouble { service: string; name: string; does: string; kind: string; title: string; text: string; steps: string[]; link: { label: string; url: string } | null; code: string | null; status: number | null; message: string | null; at: number }

/** Pages keep an error as its words only. So the card that came with these words is kept here, to be found again. */
const known = new Map<string, Trouble>();
export const noted = (text: string, t?: Trouble | null) => { known.delete(text); if (t) known.set(text, t); return text; };
export const SILENT: Trouble = { service: 'toonloom', name: 'Toonloom', does: 'The program on this computer', kind: 'offline', title: 'Toonloom does not answer', text: 'This page is open, but the program behind it gave no answer.', steps: ['Look whether the window in which Toonloom runs is still open.', 'If not, start it again with npm start.'], link: null, code: 'no_answer', status: null, message: null, at: 0 };

/** `again`: what the main button does. `label`: when it is not simply trying again. */
export function ServiceError({ t, again, label = 'Try again', busy }: { t: Trouble; again?: () => void; label?: string; busy?: boolean }) {
  const code = [t.status, t.code].filter(Boolean).join(' '), all = [`${t.title}`, `Service: ${t.name}`, code && `Error: ${code}`, t.message && `Answer: ${t.message}`, `Time: ${new Date(t.at || Date.now()).toISOString()}`].filter(Boolean).join('\n');
  return <section className="trouble" role="alert">
    <header><i><Icon n="warn" s={22} /></i><div><small>Service error</small><h2>{t.title}</h2></div></header>
    <p>{t.text}</p>
    <dl><div><dt>Service</dt><dd>{t.name}<small>{t.does}</small></dd></div>{code && <div><dt>Error</dt><dd><code>{code}</code></dd></div>}{t.at > 0 && <div><dt>Time</dt><dd>{when(t.at)}</dd></div>}</dl>
    {t.message && <blockquote><small>{t.name} says</small>{t.message}</blockquote>}
    {t.steps.length > 0 && <><h3>What you can do</h3><ol>{t.steps.map(s => <li key={s}>{s}</li>)}</ol></>}
    <footer>{again && <button type="button" className="primary" disabled={busy} onClick={again}>{label}</button>}{t.link && <a className="button" href={t.link.url} target="_blank" rel="noreferrer">{t.link.label}</a>}<Copy text={all}>Copy the error</Copy></footer>
  </section>;
}
/** An error inside a page: the card when a service failed, otherwise one line. */
export const Problem = ({ text }: { text: string }) => { const t = known.get(text); return t ? <ServiceError t={t} /> : <p className="error" role="alert">{text}</p>; };
export const Failed = ({ text, again }: { text: string; again?: () => void }) => { const t = known.get(text); return t ? <ServiceError t={t} again={again} /> : <div className="splain" role="alert"><p className="error">{text}</p>{again && <button onClick={again}>Try again</button>}</div>; };
