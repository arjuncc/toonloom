// The screen Instagram: its five pages stand side by side, because each one leads to
// the next: what to post (Strategy), is the story good (Assessment), post it (Post), what waits for its time (Planned), how did it go (Statistics).
import { useEffect, useState } from 'react';
import { say } from '../store';
import { Assessment } from './Assessment';
import { Icon } from './bits';
import { noted, SILENT, type Trouble } from './Trouble';
import { Planned } from './Planned';
import { Post } from './Post';
import { go as open } from './route';
import { Statistics } from './Statistics';
import { Strategy } from './Strategy';

export type Page = 'strategy' | 'assess' | 'post' | 'planned' | 'stats';
/** Where to go, and with what: a video, words and a time for Post, a story for Assessment. */
export interface Goal { page: Page; file?: string; story?: string; caption?: string; at?: string }
export type Go = (goal: Goal) => void;
const PAGES: [Page, string][] = [['strategy', 'Strategy'], ['assess', 'Assessment'], ['post', 'Post'], ['planned', 'Planned'], ['stats', 'Statistics']];

let carried: Goal | null = null; // a caption on its way to the page Post; it is too long for the address
/** From the calendar: plan a reel for this time. */
export const planReel = (at: string, file?: string) => { carried = { page: 'post', at, file }; open('instagram', 'post', file); };
export function Instagram({ page: wanted, about }: { page?: string; about?: string }) {
  const page = PAGES.find(([k]) => k === wanted)?.[0] ?? 'strategy', goal: Goal = { page, file: page === 'post' ? about : undefined, story: page === 'assess' ? about : undefined, caption: page === 'post' && carried?.file === about ? carried?.caption : undefined, at: page === 'post' && carried?.file === about ? carried?.at : undefined }, go: Go = g => { carried = g; open('instagram', g.page, g.page === 'post' ? g.file : g.page === 'assess' ? g.story : undefined); }, [busy, setBusy] = useState(false); // busy: a post is on its way; the screen may still be left
  return <div className="stats"><h1>Instagram</h1>
    <nav className="switch pages" aria-label="Pages of Instagram">{PAGES.map(([k, n]) => <button key={k} aria-pressed={goal.page === k} onClick={() => go({ page: k })}>{n}{k === 'post' && busy && <i className="dot" title="A video is being posted" />}</button>)}</nav>
    <div className="ipage" key={goal.page + (about ?? '')}>
      {goal.page === 'strategy' && <Strategy go={go} />}
      {goal.page === 'assess' && <Assessment go={go} first={goal.story} />}
      {goal.page === 'post' && <Post go={go} first={goal.file} words={goal.caption} time={goal.at} working={setBusy} />}
      {goal.page === 'planned' && <Planned go={go} />}
      {goal.page === 'stats' && <Statistics />}
    </div>
  </div>;
}

// ---------------------------------------------------------------- shared by the pages
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch('/api/' + path, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) }); } catch { throw new Error(noted('Toonloom itself did not answer. Is the app still running? Restart it, then try again.', { ...SILENT, at: Date.now() })); }
  const j = await r.json().catch(() => null); if (!r.ok || j == null) throw new Error(noted(j?.error ?? 'Toonloom did not understand this. If it was just updated, restart it.', j?.trouble as Trouble | undefined)); return j;
}
export function Copy({ text, children = 'Copy' }: { text: string; children?: string }) {
  const [done, setDone] = useState<boolean | null>(null); useEffect(() => { if (done == null) return; const t = setTimeout(() => setDone(null), 2000); return () => clearTimeout(t); }, [done]);
  return <button className="copy" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false))}><Icon n="file" s={14} /><span role="status">{done == null ? children : done ? 'Copied' : 'Could not copy'}</span></button>;
}
/** Asks the publisher on the server at once (twin.mjs): what became of the plans comes back, and the newest sign-in of Instagram goes there.
 * `run` gives the words for the note, or null when it did not work; then the page itself says why. */
export function SyncNow({ at, run }: { at: number | null; run: () => Promise<string | null> }) {
  const [busy, setBusy] = useState(false), sync = async () => { setBusy(true); const said = await run(); setBusy(false); if (said) say(said); else say('The sync did not work. The page says why.', true); };
  return <><small role="status">{busy ? 'Syncing…' : at != null && `Synced ${new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}</small><button disabled={busy} title="Looks online at once. Toonloom also asks the publisher by itself every 10 minutes." onClick={() => void sync()}><Icon n="sync" />Sync now</button></>;
}
export { Failed } from './Trouble';
export const when = (d: string | number) => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
