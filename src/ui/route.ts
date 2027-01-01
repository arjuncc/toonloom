// Which screen is open. It stands in the address (#/episodes, #/editor/export …), so the Back button
// of the browser works and a reload stays where one was.
//   (nothing)  the studio        #/work/<id>  #/story/<id>  #/making        an episode, a storyboard, Claude Code's episode
//   #/characters[/<id> | new]    #/scripts[/<id> | new]
//   #/assets[/<places | backgrounds | sheets>/<picture>]
//   #/episodes[/<file>[/telegram]]          #/instagram[/<page>[/<file or story>]]
//   #/youtube[/<upload | videos>[/<file>]]  #/calendar[/<day, as 2027-01-15>]
//   #/editor[/open | export | write | keys | character[/<id>]]
import { useEffect, useSyncExternalStore } from 'react';
import { say } from '../store';

const read = () => location.hash.replace(/^#\/?/, '');
let now = read(), held = ''; const listeners = new Set<() => void>();
addEventListener('hashchange', () => {
  if (held && read() !== now) { history.replaceState(null, '', '#/' + now); say(held, true); return; }
  now = read(); listeners.forEach(f => f());
});
const part = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
export const go = (...parts: (string | undefined)[]) => { location.hash = '/' + parts.filter(p => p != null && p !== '').map(p => encodeURIComponent(p!)).join('/'); };
export const here = () => now.split('/').map(part);
export function useRoute() { const at = useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => now); return at.split('/').map(part); }
/** While something is being saved nobody leaves the screen by accident; `why` says what to do first. */
/** Leaving is wanted: saved, or given up on purpose. */
export const letGo = () => { held = ''; };
export function useHold(on: boolean, why: string) { useEffect(() => { if (!on) return; held = why; return () => { held = ''; }; }, [on, why]); }
