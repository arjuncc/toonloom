// The small parts every panel is built from: icons, fields, sections, windows.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Shape } from '../engine/types';
import { addSound } from './editing';
import { useLayout } from './layout';
import { useHold } from './route';

/** Line icons on a 24 grid; the player's own buttons are solid. */
const P: Record<string, string> = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h3', left: 'M14.500 6l-6 6 6 6', right: 'M9.500 6l6 6-6 6', down: 'M6 9.500l6 6 6-6', up: 'M6 14.500l6-6 6 6',
  trash: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5', target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', file: 'M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6', folder: 'M3 6h6l2 2.500h10V19H3z', upload: 'M12 15V4M7.500 8.500L12 4l4.500 4.500M5 20h14', video: 'M4 5h16v14H4zM10 9l5 3-5 3z', save: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14',
  sync: 'M19.500 9.500A8 8 0 0 0 5.500 7.500L3.500 10M3.500 5v5h5M4.500 14.500a8 8 0 0 0 14 2l2-2.500M20.500 19v-5h-5', send: 'M21 4L3 11l6 2.500L11.500 20zM9 13.500L21 4', warn: 'M12 4L2.800 20h18.400zM12 10v5M12 17.600v.1', moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z', spark: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z', chart: 'M4 20h16M7 16.500v-5M12 16.500V5M17 16.500V9', write: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500', search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20', scene: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.700h4M4 14.300h4M16 9.700h4M16 14.300h4', camera: 'M3 7h12v10H3zM15 11l6-3.500v9L15 13', subtitle: 'M3 5h18v14H3zM7 14.500h4M14 14.500h3M7 11h2M12 11h5', sound: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  friend: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c.6-4 3.700-6 7.500-6s6.900 2 7.500 6', action: 'M13.500 3L5 13.500h6L10 21l8.500-10.500h-6z', expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', keyboard: 'M3 6h18v12H3zM7 10h.01M10.300 10h.01M13.700 10h.01M17 10h.01M8 14h8', closeleft: 'M4 5h16v14H4zM9 5v14M16 9.500L13.500 12l2.500 2.500', closeright: 'M4 5h16v14H4zM15 5v14M8 9.500l2.500 2.500L8 14.500', details: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400', beside: 'M4 5h16v14H4zM14 5v14M4 13h10', below: 'M4 5h16v14H4zM4 14h16', fit: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
};
const SOLID: Record<string, string> = { play: 'M8 5v14l11-7z', pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', start: 'M6 5.500h2v13H6zM18.500 5.500v13L9 12z', end: 'M16 5.500h2v13h-2zM5.500 5.500v13L15 12z', back: 'M15.500 6v12L7 12z', on: 'M8.500 6v12L17 12z' };
export const Icon = ({ n, s = 16 }: { n: string; s?: number }) => SOLID[n]
  ? <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true"><path d={SOLID[n]} /></svg>
  : <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
/** A button with only an icon. The label is its tooltip too, with the key that does the same. */
export function IconButton({ n, label, keys, s, on, ...rest }: { n: string; label: string; keys?: string; s?: number; on?: boolean; disabled?: boolean; className?: string; onClick: () => void }) {
  return <button type="button" {...rest} className={`icon ${rest.className ?? ''}`} title={keys ? `${label} (${keys})` : label} aria-label={label} aria-pressed={on}><Icon n={n} s={s} /></button>;
}

// ---------------------------------------------------------------- screens
/** A screen of the editor: it stands below the toolbar in place of the workspace. `locked`: something is running, so one cannot leave. */
export function Screen({ title, close, children, locked, className }: { title: string; close: () => void; children: ReactNode; locked?: string | false; className?: string }) {
  const ref = useRef<HTMLElement>(null); useHold(Boolean(locked), locked || ''); useEffect(() => { if (!ref.current!.contains(document.activeElement)) ref.current!.focus(); }, []);
  return <main ref={ref} tabIndex={-1} className={`fullpage ${className ?? ''}`} aria-label={title} onKeyDown={e => { if (e.key === 'Escape' && !locked) { e.preventDefault(); close(); } }}><div className="sheet"><header className="shtop"><button disabled={Boolean(locked)} onClick={close}><Icon n="left" /> Back to the timeline</button><h1>{title}</h1></header>{children}</div></main>;
}

// ---------------------------------------------------------------- the two shapes of a picture
export const SHAPE_NAMES: Record<Shape, { name: string; ratio: string; about: string }> = { wide: { name: 'YouTube', ratio: '16:9', about: 'Wide picture, 16:9' }, tall: { name: 'Reel / Short', ratio: '9:16', about: 'Tall picture for Instagram Reels and YouTube Shorts, 9:16' } };
export const ShapeIcon = ({ shape }: { shape: Shape }) => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">{shape === 'wide' ? <rect x="2.5" y="6.500" width="19" height="11" rx="1.500" /> : <rect x="6.500" y="2.500" width="11" height="19" rx="1.500" />}</svg>;

// ---------------------------------------------------------------- fields of the details
/** Label on the left, control on the right. Long labels and tall controls stand below each other. */
export const Field = ({ label, children, hint, stack }: { label: string; children: ReactNode; hint?: string | false; stack?: boolean }) => <label className="field" data-stack={stack || label.length > 18 || undefined}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export function Choice<T extends string>({ label, value, options, onChange, stack }: { label: string; value: T; options: Record<string, string>; onChange: (v: T) => void; stack?: boolean }) {
  return <Field label={label} stack={stack}><select value={value} title={options[value]} onChange={e => onChange(e.target.value as T)}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>;
}
export const Tick = ({ on, set, children }: { on: boolean; set: (on: boolean) => void; children: ReactNode }) => <label className="check"><input type="checkbox" checked={on} onChange={e => set(e.target.checked)} /><span>{children}</span></label>;
/** A number that counts only when you leave the field or press Enter, so half-typed numbers do nothing. */
export function Amount({ value, onChange, min = 0, max = Infinity, step = 0.1, unit, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string; label?: string }) {
  const text = String(Number(value.toFixed(2)));
  return <span className="amount" data-unit={unit}><input key={value} type="number" aria-label={label} step={step} min={min} max={Number.isFinite(max) ? max : undefined} defaultValue={text} onBlur={e => { const v = e.target.value.trim() === '' ? NaN : Number(e.target.value); if (Number.isFinite(v) && v >= min && v <= max && Math.abs(v - value) > 0.004) onChange(v); else e.target.value = text; }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></span>;
}
export const Seconds = ({ label, value, onChange, min = 0, hint }: { label: string; value: number; onChange: (v: number) => void; min?: number; hint?: string }) => <Field label={label} hint={hint}><Amount value={value} min={min} unit="s" onChange={onChange} /></Field>;
export const clock = (t: number) => `${Math.floor(t / 60)}:${(Math.floor(t * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`;
/** 1:04.25, as on the ruler, but with two places. */
const exact = (t: number) => { const c = Math.round(t * 100); return `${Math.floor(c / 6000)}:${((c % 6000) / 100).toFixed(2).padStart(5, '0')}`; };
const readTime = (s: string) => { const m = /^\s*(?:(\d+)\s*:)?\s*(\d*(?:[.,]\d*)?)\s*$/.exec(s); return m && (m[1] || /\d/.test(m[2])) ? Number(m[1] ?? 0) * 60 + (Number(m[2].replace(',', '.')) || 0) : NaN; };
/** A moment of the animation, written like on the ruler. Without onChange it can only be read. */
function Moment({ label, value, onChange }: { label: string; value: number; onChange?: (v: number) => void }) {
  return <label><span>{label}</span>{onChange
    ? <input key={value} type="text" inputMode="decimal" defaultValue={exact(value)} onBlur={e => { const v = readTime(e.target.value); if (Number.isFinite(v) && Math.abs(v - value) > 0.004) onChange(v); e.target.value = exact(value); }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); onChange(Math.max(0, value + (e.key === 'ArrowUp' ? 0.1 : -0.1))); } }} />
    : <output>{exact(value)}</output>}</label>;
}
/** Start, end and length side by side. */
export function Timing({ start, end, setStart, setEnd, setLength, least = 0.3, hint }: { start: number; end: number; setStart?: (v: number) => void; setEnd?: (v: number) => void; setLength?: (v: number) => void; least?: number; hint?: string | false }) {
  return <div className="timing"><Moment label="Start" value={start} onChange={setStart} /><Moment label="End" value={end} onChange={setEnd} /><label><span>Length</span>{setLength ? <Amount value={end - start} min={least} unit="s" onChange={setLength} label="Length in seconds" /> : <output>{Number((end - start).toFixed(2))} s</output>}</label>{hint && <small>{hint}</small>}</div>;
}

// ---------------------------------------------------------------- parts of a panel
/** A part of a panel with a heading that opens and closes it. */
export function Section({ title, children, count, shut = false }: { title: string; children: ReactNode; count?: number; shut?: boolean }) {
  const [open, setOpen] = useState(!shut);
  return <section className="section" aria-label={title}><h3><button aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="down" s={14} />{title}{count != null && <i>{count}</i>}</button></h3>{open && children}</section>;
}
export const Search = ({ value, set, label }: { value: string; set: (v: string) => void; label: string }) => <label className="find"><Icon n="search" /><input type="search" aria-label={label} placeholder={label} value={value} onChange={e => set(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { if (value) set(''); else e.currentTarget.blur(); } }} /></label>;
export function Chips<T extends string>({ value, set, options, label }: { value: T; set: (v: T) => void; options: [T, string][]; label: string }) {
  return <div className="chips" role="group" aria-label={label}>{options.map(([k, n]) => <button key={k} aria-pressed={value === k} onClick={() => set(k)}>{n}</button>)}</div>;
}
/** A picture with its name below: a place, a thing or an action. */
export const Card = ({ pic, name, title, on, ...rest }: { pic: string; name: string; title: string; on?: boolean; disabled?: boolean; draggable?: boolean; onDragStart?: (e: React.DragEvent) => void; onDragEnd?: () => void; onClick: () => void }) => <button {...rest} className="card" title={title} aria-pressed={on}><img src={pic} alt="" loading="lazy" draggable={false} /><span>{name}</span></button>;
export function SoundButton({ className, children }: { className?: string; children: ReactNode }) {
  const file = useRef<HTMLInputElement>(null), busy = useLayout(s => s.adding);
  return <><button className={className} disabled={busy} title="Add an MP3, WAV, M4A, OGG or FLAC file at the playhead" onClick={() => file.current!.click()}><Icon n="sound" />{busy ? 'Adding sound…' : children}</button>
    <input ref={file} type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" hidden onChange={e => { void addSound(e.target.files?.[0]); e.target.value = ''; }} /></>;
}
/** The edge between two panels. Drag it, or use the arrow keys; a double-click puts it back. It resizes the panel it stands in. */
export function Splitter({ side, label, min, max, set, reset }: { side: 'left' | 'right' | 'top'; label: string; min: number; max: () => number; set: (v: number) => void; reset: () => void }) {
  const flat = side === 'top', size = (el: Element) => { const b = el.parentElement!.getBoundingClientRect(); return flat ? b.height : b.width; }, put = (v: number) => set(Math.round(Math.max(min, Math.min(max(), v))));
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button) return; e.preventDefault(); const el = e.currentTarget, at = flat ? e.clientY : e.clientX, was = size(el), sign = side === 'right' ? 1 : -1; el.setPointerCapture(e.pointerId); el.dataset.drag = '';
    const move = (v: PointerEvent) => put(was + sign * ((flat ? v.clientY : v.clientX) - at)), up = () => { delete el.dataset.drag; el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const more = side === 'right' ? 'ArrowRight' : side === 'left' ? 'ArrowLeft' : 'ArrowUp', less = side === 'right' ? 'ArrowLeft' : side === 'left' ? 'ArrowRight' : 'ArrowDown';
    if (e.key === more || e.key === less) { e.preventDefault(); e.stopPropagation(); put(size(e.currentTarget) + (e.key === more ? 16 : -16)); } // not also one frame on
  };
  return <div className={`splitter ${side}`} role="separator" tabIndex={0} aria-orientation={flat ? 'horizontal' : 'vertical'} aria-label={label} title={`${label}. Double-click to reset.`} onPointerDown={down} onDoubleClick={reset} onKeyDown={key} />;
}
