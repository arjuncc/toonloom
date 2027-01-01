// The look of Toonloom: the logo, the small coloured pictures on its buttons, and the four steps of an episode.
import { useState, type ReactNode } from 'react';

/** Cut from the creator's own logo sheets. `dark`: for the navy of the editor and of the dark studio. */
export const Logo = ({ dark }: { dark?: boolean }) => <><img className="mark" src={`/brand/logo-mark-${dark ? 'dark' : 'light'}.png`} alt="" /><img className="brand" src={`/brand/logo-word-${dark ? 'dark' : 'light'}.png`} alt="Toonloom" /></>;

const LOOK = 'toonloom.look';
/** Light or dark studio, as it was left in this browser. The editor is always dark. */
export function useLook() {
  const [dark, set] = useState(() => { try { return localStorage.getItem(LOOK) === 'dark'; } catch { return false; } });
  return [dark, () => { set(!dark); try { localStorage.setItem(LOOK, dark ? 'light' : 'dark'); } catch { /* light again next time */ } }] as const;
}

const INK = 'var(--ink, #2b2640)', line = { stroke: INK, strokeWidth: 1.7, strokeLinejoin: 'round', strokeLinecap: 'round' } as const, star = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}z`;
/** Small pictures on a 32 grid, in the colours of the logo. They only decorate: the words beside them say what a button does. */
const ART: Record<string, ReactNode> = {
  clapper: <g {...line}><path d="M4 13.500h24V26a2.500 2.500 0 0 1-2.500 2.500h-19A2.500 2.500 0 0 1 4 26z" fill="#4b4568" /><path d="M3.300 9L25.800 3l1.300 4.800-22.500 6z" fill="#fff" /><path d="M8.300 7.700l3.600 4.200M14.300 6.100l3.600 4.200M20.300 4.500l3.600 4.200" stroke="#2b2640" strokeWidth="3" /><path d="M4 13.500h24v4.500H4z" fill="#fff" /><path d="M10 13.700l-3 4M17 13.700l-3 4M24 13.700l-3 4" stroke="#2b2640" strokeWidth="3" /></g>,
  pencil: <g {...line}><path d="M6 20L21.500 4.500a2.100 2.100 0 0 1 3 0l3 3a2.100 2.100 0 0 1 0 3L12 26l-8 2z" fill="#fbbf45" /><path d="M19 7l6 6 2.500-2.500a2.100 2.100 0 0 0 0-3l-3-3a2.100 2.100 0 0 0-3 0z" fill="#f58a8a" /><path d="M6 20l6 6-8 2z" fill="#fde3bf" /></g>,
  dice: <g {...line}><rect x="5" y="5" width="22" height="22" rx="5" fill="#fff" transform="rotate(-9 16 16)" /><g fill={INK} stroke="none"><circle cx="10.800" cy="11.900" r="2" /><circle cx="20.100" cy="10.400" r="2" /><circle cx="16" cy="16" r="2" /><circle cx="11.900" cy="21.600" r="2" /><circle cx="21.200" cy="20.100" r="2" /></g></g>,
  rocket: <g {...line}><path d="M10 15.500l-5.500 2 4-7 5-1zM16.500 22l-2 5.500 7-4 1-5z" fill="#f26d6d" /><path d="M28 4c-8-.5-14.500 4.500-18 12.500l5.500 5.500C23.500 18.500 28.500 12 28 4z" fill="#fff" /><circle cx="20" cy="12" r="2.700" fill="#29bfe6" /><path d="M9 20.500c-3 .5-4 3.500-4.500 6.500 3-.5 6-1.500 6.500-4.500z" fill="#fbbf45" /></g>,
  script: <g {...line}><path d="M7 3.500h13l6 6V28.500H7z" fill="#fff" /><path d="M20 3.500v6h6" fill="#d8f3fc" /><path d="M11 15h10M11 19.500h10M11 24h6" stroke="#8b4bf0" /></g>,
  picture: <g {...line}><rect x="3.500" y="5" width="25" height="22" rx="3" fill="#d8f3fc" /><circle cx="21.500" cy="11.500" r="2.800" fill="#fbbf45" /><path d="M3.500 23l8-9 6.500 7 3.500-3.500 7 6.500v0a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3z" fill="#5cc98b" /></g>,
  popcorn: <g {...line}><path d="M7 13a4 4 0 0 1 2-6.500A4.500 4.500 0 0 1 17 5a4.300 4.300 0 0 1 6.500 2.500A3.700 3.700 0 0 1 25 13z" fill="#ffe9ae" /><path d="M6.500 12.500h19L23 28H9z" fill="#fff" /><path d="M12 12.500h3.700v15.300h-2.400zM19.800 12.500h3L21 27.800h-2z" fill="#f26d6d" stroke="none" /><path d="M6.500 12.500h19L23 28H9z" fill="none" /></g>,
  bulb: <g {...line}><path d="M16 4a8.500 8.500 0 0 0-5 15.300c1 .8 1.500 1.700 1.500 2.700h7c0-1 .5-1.900 1.500-2.700A8.500 8.500 0 0 0 16 4z" fill="#fbd166" /><path d="M12.700 25.500h6.600M14 28.500h4" /></g>,
  sparkles: <g><path d={star(13, 18, 11)} fill="#fbbf45" /><path d={star(25, 8, 6)} fill="#29bfe6" /><path d={star(26, 25, 4.500)} fill="#8b4bf0" /></g>,
  lens: <g {...line}><path d="M20 20l7.500 7.500" strokeWidth="3.600" /><circle cx="13" cy="13" r="8.500" fill="#d8f3fc" /><path d="M8.500 12a4.700 4.700 0 0 1 4-4" stroke="#fff" /></g>,
  ball: <g {...line}><circle cx="16" cy="16" r="11.500" fill="#fff" /><path d="M16 4.500c-6 6-6 17 0 23A11.500 11.500 0 0 1 16 4.500z" fill="#29bfe6" /><path d="M16 4.500c6 6 6 17 0 23A11.500 11.500 0 0 0 16 4.500z" fill="#fbbf45" /></g>,
  heart: <path {...line} d="M16 27.500C8 22 4 17.500 4 12.300A6.300 6.300 0 0 1 16 9.500a6.300 6.300 0 0 1 12 2.800c0 5.200-4 9.700-12 15.200z" fill="#f26d6d" />,
  tube: <g {...line}><rect x="3" y="7" width="26" height="18" rx="5" fill="#f26d6d" /><path d="M13.500 12v8l6.500-4z" fill="#fff" /></g>,
  calendar: <g {...line}><rect x="4" y="6" width="24" height="22" rx="3" fill="#fff" /><path d="M4 12.500V9a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v3.500z" fill="#8b4bf0" /><path d="M10.500 3.500V8M21.500 3.500V8" /><g stroke="none"><circle cx="11" cy="18" r="1.900" fill="#29bfe6" /><circle cx="17" cy="18" r="1.900" fill="#fbbf45" /><circle cx="11" cy="23.500" r="1.900" fill="#5cc98b" /></g></g>,
  camera: <g fill="none" stroke="currentColor" strokeWidth="2.400"><rect x="4.500" y="4.500" width="23" height="23" rx="7" /><circle cx="16" cy="16" r="5.400" /><circle cx="22.600" cy="9.400" r="1.300" fill="currentColor" stroke="none" /></g>,
};
export const Art = ({ n, s = 20 }: { n: string; s?: number }) => <svg className="art" viewBox="0 0 32 32" width={s} height={s} fill="none" aria-hidden="true">{ART[n]}</svg>;

const STEPS = ['Write story', 'Review story', 'Build cartoon', 'Preview and export'];
/** Where an episode is on its way, from 1 to 4. The same bar stands on every page of an episode. */
export const Flow = ({ now }: { now: 1 | 2 | 3 | 4 }) => <ol className="flow" aria-label="Steps of an episode">{STEPS.map((n, i) => <li key={n} data-state={i + 1 < now ? 'done' : i + 1 === now ? 'now' : 'todo'} aria-current={i + 1 === now ? 'step' : undefined}><i>{i + 1 < now ? <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg> : i + 1}</i><span>{n}{i + 1 < now && <span className="sr"> (done)</span>}</span></li>)}</ol>;
