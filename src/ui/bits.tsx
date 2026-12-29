import { useEffect, useRef, type ReactNode } from 'react';
import type { Shape } from '../engine/types';
/** Line icons on a 24 grid; the player's own buttons are solid. */
const P: Record<string, string> = {
  plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h3', left: 'M14.500 6l-6 6 6 6', right: 'M9.500 6l6 6-6 6',
  trash: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5', target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', file: 'M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6', folder: 'M3 6h6l2 2.500h10V19H3z', save: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14',
  write: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500', search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20', scene: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.700h4M4 14.300h4M16 9.700h4M16 14.300h4', camera: 'M3 7h12v10H3zM15 11l6-3.500v9L15 13', subtitle: 'M3 5h18v14H3zM7 14.500h4M14 14.500h3M7 11h2M12 11h5', sound: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
};
const SOLID: Record<string, string> = { play: 'M8 5v14l11-7z', pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', start: 'M6 5.500h2v13H6zM18.500 5.500v13L9 12z' };
export const Icon = ({ n, s = 16 }: { n: string; s?: number }) => SOLID[n]
  ? <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true"><path d={SOLID[n]} /></svg>
  : <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
export function Dialog({ title, close, children, locked, className }: { title: string; close: () => void; children: ReactNode; locked?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { ref.current!.showModal(); }, []);
  return <dialog ref={ref} className={className} aria-label={title} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); if (!locked) close(); } }} onCancel={e => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (!locked) close(); }} onClose={e => { if (e.target !== e.currentTarget) return; if (locked) ref.current?.showModal(); else close(); }}><div className="dhead"><h2>{title}</h2>{!locked && <button className="icon" onClick={close} title="Close" aria-label="Close"><Icon n="close" /></button>}</div>{children}</dialog>;
}
export const SHAPE_NAMES: Record<Shape, { name: string; about: string }> = { wide: { name: 'YouTube', about: 'Wide picture, 16:9' }, tall: { name: 'Reel / Short', about: 'Tall picture for Instagram Reels and YouTube Shorts, 9:16' } };
export const ShapeIcon = ({ shape }: { shape: Shape }) => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">{shape === 'wide' ? <rect x="2.5" y="6.500" width="19" height="11" rx="2" /> : <rect x="6.500" y="2.500" width="11" height="19" rx="2" />}</svg>;
export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string | false }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<string, string>; onChange: (v: T) => void }) {
  return <Field label={label}><select value={value} onChange={e => onChange(e.target.value as T)}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>;
}
export function Seconds({ label, value, onChange, min = 0, hint }: { label: string; value: number; onChange: (v: number) => void; min?: number; hint?: string }) {
  return <Field label={label} hint={hint}><input key={value} type="number" step={0.1} min={min} defaultValue={Number(value.toFixed(2))} onBlur={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= min && Math.abs(v - value) > 0.004) onChange(v); else e.target.value = String(Number(value.toFixed(2))); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></Field>;
}
export const clock = (t: number) => `${Math.floor(t / 60)}:${(Math.floor(t * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`;
