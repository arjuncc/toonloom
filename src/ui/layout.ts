// How the workspace is arranged: which tab is open, how wide the panels are, how far the
// timeline is zoomed in. This is about the window and not about the cartoon, so it is
// remembered in the browser and never written into a project.
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { shapeOf } from '../engine/types';
import { useStore } from '../store';

export type Tab = 'scenes' | 'characters' | 'actions' | 'audio';
export type Panel = 'lib' | 'ins';
interface Kept {
  tab: Tab;
  lib: boolean; ins: boolean;         // is the panel open?
  libW: number; insW: number;         // pixels
  lineH: number | null;               // height of the timeline; null: by the height of the window
  zoom: number;                       // timeline: pixels per second
  full: boolean;                      // a tall picture takes the full height, with the timeline beside it
}
interface Layout extends Kept {
  mode: 'edit' | 'preview';           // preview: only the picture and the player
  view: number;                       // size of the picture; 1 fits the window
  drawer: Panel | null;               // in a narrow window only one panel is open at a time
  adding: boolean;                    // a sound file is being read
  dragged: string | null;             // the action that is being dragged to the timeline
}
export const START: Kept = { tab: 'scenes', lib: true, ins: true, libW: 288, insW: 272, lineH: null, zoom: 46, full: true };
const KEY = 'workspace';
function kept(): Kept {
  try { const old = JSON.parse(localStorage.getItem(KEY) ?? '{}'), out = { ...START } as any; for (const k in START) if (k in old && (old[k] === null ? k === 'lineH' : typeof old[k] === (k === 'lineH' ? 'number' : typeof (START as any)[k]))) out[k] = old[k]; if (!['scenes', 'characters', 'actions', 'audio'].includes(out.tab)) out.tab = START.tab; return out; } catch { return START; }
}
export const useLayout = create<Layout>(() => ({ ...kept(), mode: 'edit', view: 1, drawer: 'lib', adding: false, dragged: null }));
export const arrange = useLayout.setState;
let timer = 0;
useLayout.subscribe(s => { clearTimeout(timer); timer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.keys(START).map(k => [k, s[k as keyof Kept]])))); } catch { /* private window: nothing is remembered */ } }, 300); });

// ---------------------------------------------------------------- windows of different sizes
const NARROW = matchMedia('(max-width: 960px)'), PHONE = matchMedia('(max-width: 640px)');
const useMedia = (m: MediaQueryList) => useSyncExternalStore(f => { m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => m.matches);
/** What is open now. On a phone everything is stacked, so nothing needs to be closed. */
export function useArrangement() {
  const narrow = useMedia(NARROW), phone = useMedia(PHONE), tall = useStore(s => shapeOf(s.project) === 'tall'), { lib, ins, full: wish, drawer } = useLayout();
  const full = tall && wish && !phone; // the library then has its own room beside the picture, so closing it would win nothing
  if (phone) return { narrow, phone, tall, full, lib: true, ins: true };
  if (narrow) return { narrow, phone, tall, full, lib: drawer === 'lib' || (full && drawer !== 'ins'), ins: drawer === 'ins' };
  return { narrow, phone, tall, full, lib: lib || full, ins };
}
export function showPanel(p: Panel, on: boolean) { if (NARROW.matches) arrange({ drawer: on ? p : null }); else arrange({ [p]: on }); }
export function openTab(tab: Tab) { arrange({ tab, mode: 'edit' }); showPanel('lib', true); }
