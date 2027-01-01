// The screen for a new script (#/scripts/new): title, scenes, and who says what. What one types is kept in this
// browser until it is saved, so nothing is lost when one goes away in between.
import { useEffect, useRef, useState } from 'react';
import { say } from '../store';
import { Icon, IconButton } from './bits';
import { api } from './Instagram';
import { go } from './route';
import { Problem } from './Trouble';
import { Face } from './Work';

interface Line { who: string; text: string }
interface Scene { title: string; visual: string; lines: Line[] }
interface Script { title: string; english: string; story: string; learn: string; home: string; scenes: Scene[] }
const CAST = [['minnu', 'Minnu'], ['mittu', 'Mittu'], ['kunju', 'Kunju'], ['chikku', 'Chikku'], ['malu', 'Malu'], ['july', 'July']] as const, KEEP = 'toonloom.newscript';
const scene = (): Scene => ({ title: '', visual: '', lines: [] }), empty = (): Script => ({ title: '', english: '', story: '', learn: '', home: '', scenes: [scene()] });
const kept = (): Script => { try { const s = JSON.parse(localStorage.getItem(KEEP) ?? ''); return Array.isArray(s?.scenes) && s.scenes.length ? { ...empty(), ...s } : empty(); } catch { return empty(); } };
const blank = (s: Script) => ![s.title, s.english, s.story, s.learn, s.home, ...s.scenes.flatMap(c => [c.title, c.visual, ...c.lines.map(l => l.text)])].some(t => t.trim());

export function NewScript({ fresh }: { fresh: () => void }) {
  const [s, setS] = useState(kept), [error, setError] = useState(''), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), body = useRef<HTMLFormElement>(null), next = useRef<string | null>(null), done = useRef(false);
  useEffect(() => { if (done.current) return; try { if (blank(s)) localStorage.removeItem(KEEP); else localStorage.setItem(KEEP, JSON.stringify(s)); } catch { /* not kept then */ } }, [s]);
  useEffect(() => { if (next.current) { body.current?.querySelector<HTMLElement>(`[data-at="${next.current}"]`)?.focus(); next.current = null; } }, [s]);
  const set = (k: 'title' | 'english' | 'story' | 'learn' | 'home', v: string) => { setError(''); setS({ ...s, [k]: v }); }, scenes = (f: (l: Scene[]) => Scene[]) => { setError(''); setS({ ...s, scenes: f(s.scenes) }); };
  const change = (i: number, c: Partial<Scene>) => scenes(l => l.map((x, n) => n === i ? { ...x, ...c } : x)), line = (i: number, k: number, c: Partial<Line>) => change(i, { lines: s.scenes[i].lines.map((x, n) => n === k ? { ...x, ...c } : x) });
  const add = (i: number, k: number, who: string) => { next.current = `${i}-${k}`; change(i, { lines: [...s.scenes[i].lines.slice(0, k), { who, text: '' }, ...s.scenes[i].lines.slice(k)] }); };
  const move = (i: number, by: number) => scenes(l => { const c = [...l]; [c[i], c[i + by]] = [c[i + by], c[i]]; return c; });
  const count = s.scenes.reduce((n, c) => n + c.lines.filter(l => l.text.trim()).length, 0);
  const save = async () => { setBusy(true); setError(''); try { const r = await api<{ id: string; known: boolean }>('studio/new', 'POST', s); done.current = true; try { localStorage.removeItem(KEEP); } catch { /* fine */ } say(r.known ? 'This script was here already.' : 'Your script is saved.'); fresh(); go('story', r.id); } catch (e) { const m = (e as Error).message; setError(m === 'Not found' ? 'Toonloom was updated. Restart it once, then save again. Your text is kept.' : m); setBusy(false); } };
  return <form ref={body} className="writing" onSubmit={e => { e.preventDefault(); void save(); }}>
    <header className="whead"><div><button type="button" className="link" onClick={() => go('scripts')}><Icon n="left" s={14} /> All scripts</button><h1>New script</h1><p>Write the story yourself, in English or Malayalam. What the friends say is best in Malayalam, as they speak it in the video.</p></div></header>
    <p className="hint">Only have an idea? <button type="button" className="link" onClick={() => go()}>Let the agent write the story</button></p>
    <section className="facts">
      <label className="field" data-stack><span>Title</span><input value={s.title} maxLength={100} placeholder="മിന്നുവിന്റെ പട്ടം" onChange={e => set('title', e.target.value)} /></label>
      <label className="field" data-stack><span>Title in English <small>if you like</small></span><input value={s.english} maxLength={80} placeholder="Minnu's kite" onChange={e => set('english', e.target.value)} /></label>
      <label className="field" data-stack data-wide><span>The story in one or two sentences</span><textarea rows={2} maxLength={600} value={s.story} onChange={e => set('story', e.target.value)} /></label>
      <label className="field" data-stack><span>What children learn <small>if you like</small></span><input value={s.learn} maxLength={300} onChange={e => set('learn', e.target.value)} /></label>
      <label className="field" data-stack><span>To try at home <small>if you like</small></span><input value={s.home} maxLength={400} onChange={e => set('home', e.target.value)} /></label>
    </section>
    <h2>Scenes</h2><ol className="scenes">{s.scenes.map((c, i) => <li key={i}>
      <header><i>{i + 1}</i><input aria-label={`Title of scene ${i + 1}`} data-at={`s${i}`} placeholder="Name of this scene" maxLength={100} value={c.title} onChange={e => change(i, { title: e.target.value })} /><IconButton n="up" label={`Move scene ${i + 1} up`} disabled={!i} onClick={() => move(i, -1)} /><IconButton n="down" label={`Move scene ${i + 1} down`} disabled={i === s.scenes.length - 1} onClick={() => move(i, 1)} /><IconButton n="trash" label={`Remove scene ${i + 1}`} disabled={s.scenes.length === 1} onClick={() => scenes(l => l.filter((_, n) => n !== i))} /></header>
      <label className="field" data-stack><span>What happens</span><textarea rows={3} maxLength={3000} placeholder="Where they are, who is there, and what they do" value={c.visual} onChange={e => change(i, { visual: e.target.value })} /></label>
      {c.lines.length > 0 && <ul>{c.lines.map((l, k) => <li key={k}><Face who={l.who} /><select aria-label={`Who says line ${k + 1}`} value={l.who} onChange={e => line(i, k, { who: e.target.value })}>{CAST.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select><input aria-label={`Line ${k + 1} of scene ${i + 1}`} data-at={`${i}-${k}`} maxLength={300} value={l.text} placeholder="What is said" onChange={e => line(i, k, { text: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (l.text.trim()) add(i, k + 1, l.who); } }} /><IconButton n="close" label={`Remove line ${k + 1}`} onClick={() => change(i, { lines: c.lines.filter((_, n) => n !== k) })} /></li>)}</ul>}
      <div className="speak" role="group" aria-label={`Add a line to scene ${i + 1}`}><span>{c.lines.length ? 'Next line by' : 'Who speaks?'}</span>{CAST.map(([id, n]) => <button type="button" key={id} onClick={() => add(i, c.lines.length, id)}><Face who={id} />{n}</button>)}</div>
    </li>)}</ol>
    <button type="button" className="addscene" onClick={() => { next.current = `s${s.scenes.length}`; scenes(l => [...l, scene()]); }}><Icon n="plus" /> Add a scene</button>
    {error && <Problem text={error} />}
    <footer><button className="primary" disabled={busy || blank(s)}>{busy ? 'Saving…' : 'Save script'}</button>{!blank(s) && (sure ? <><button type="button" className="danger" onClick={() => { setS(empty()); setSure(false); setError(''); }}>Yes, empty it all</button><button type="button" onClick={() => setSure(false)}>Keep it</button></> : <button type="button" onClick={() => setSure(true)}>Start over</button>)}<small>{s.scenes.length} {s.scenes.length === 1 ? 'scene' : 'scenes'}, {count} {count === 1 ? 'line' : 'lines'}. An episode of one minute has about 6 scenes and 18 lines.</small></footer>
  </form>;
}
