// A long list in pages. Used on every screen whose list grows with the show; a list that fits on one page looks as before.
import { useEffect, useReducer, useRef, type ReactNode } from 'react';
import { Icon } from './bits';

const KEY = 'toonloom-page:', kept = new Map<string, number>();
const pageOf = (id: string) => { if (!kept.has(id)) { let n = 0; try { n = Number(sessionStorage.getItem(KEY + id)) || 0; } catch { /* then it begins at page 1 */ } kept.set(id, n); } return kept.get(id)!; };
const keep = (id: string, page: number) => { kept.set(id, page); try { sessionStorage.setItem(KEY + id, String(page)); } catch { /* it is only remembered until a reload */ } };
/** Turns the list to the page with this item, so that Back leads to where it stands. */
export const keepPage = (id: string, index: number, size: number) => { if (index >= 0) keep(id, Math.floor(index / size)); };
/** First, last and the pages around this one; null is a gap. */
const numbers = (at: number, last: number) => { const l: (number | null)[] = []; for (let i = 0; i <= last; i++) if (last < 7 || i === 0 || i === last || Math.abs(i - at) < 2) l.push(i); else if (l.at(-1) !== null) l.push(null); return l; };

/** `id`: under this name the page is remembered. Put the search words or the order in it too, then a new search begins at page 1. `name`: what is in the list, for screen readers. */
export function Paged<T>({ id, name, list, size, children }: { id: string; name: string; list: T[]; size: number; children: (part: T[], first: number) => ReactNode }) {
  const [, draw] = useReducer((n: number) => n + 1, 0), nav = useRef<HTMLElement>(null), turned = useRef(false);
  const last = Math.max(0, Math.ceil(list.length / size) - 1), at = Math.min(pageOf(id), last), from = at * size;
  const turn = (page: number) => { keep(id, page); turned.current = true; draw(); };
  useEffect(() => {
    if (!turned.current || !nav.current) return; turned.current = false;
    nav.current.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
    const top = nav.current.previousElementSibling; if (top) { top.scrollTop = 0; if (top.getBoundingClientRect().top < 60) top.scrollIntoView({ block: 'start' }); } // the new page is read from its beginning
  });
  return <>{children(list.slice(from, from + size), from)}{last > 0 && <nav ref={nav} className="pager" aria-label={`Pages of ${name}`}>
    <small role="status">{from + 1} to {Math.min(from + size, list.length)} of {list.length}</small>
    <button type="button" disabled={at === 0} aria-label="Page before" onClick={() => turn(at - 1)}><Icon n="left" /></button>
    {numbers(at, last).map((n, i) => n === null ? <i key={'gap' + i} aria-hidden="true">…</i> : <button type="button" key={n} aria-label={`Page ${n + 1}`} aria-current={n === at ? 'page' : undefined} onClick={() => turn(n)}>{n + 1}</button>)}
    <button type="button" disabled={at === last} aria-label="Next page" onClick={() => turn(at + 1)}><Icon n="right" /></button></nav>}</>;
}
