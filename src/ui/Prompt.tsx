import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACTIONS, CHARACTERS, isOn, KINDS, SETS } from '../../shared/catalog.mjs';
import { CHIKKU_STORY, FRIENDS_STORY, MUMS_STORY, MINNU_STORY, KUNJU_STORY, MITTU_STORY } from '../engine/sample';
import { buildScenes, fitScript, readStory, type Script } from '../engine/script';
import { totalDuration, type CharKey, type Kind, type Project } from '../engine/types';
import { castOf, edit, get, say, set, useStore } from '../store';
import { Dialog, Icon } from './bits';

const C = CHARACTERS as any;
const EXAMPLES: Record<Kind, [string, string][]> = {
  '3d': [
    ['Kathu and friends', 'Kathu runs to the flowers. Kathu waves to Kittu and says "ഹായ് കിട്ടു!" Kittu laughs. They dance.\n\nInside the house, Kathu drinks milk. Appu jumps. Everyone sings "ലാ ലാ ലാ!"'],
    ['മലയാളം', 'കാത്തു ഓടി വന്നു. കാത്തു പറഞ്ഞു "ഹായ് കൂട്ടുകാരേ!" കിട്ടു ചിരിച്ചു. എല്ലാവരും നൃത്തം ചെയ്തു. കാത്തു പാടി "ലാ ലാ ലാ!"'],
  ],
  '2d': [
    ['Minnu', MINNU_STORY],
    ['Minnu and Mittu', MITTU_STORY],
    ['Kunju and friends', KUNJU_STORY],
    ['Chikku and friends', CHIKKU_STORY],
    ['Malu and July', MUMS_STORY],
    ...(isOn('kathu2d') ? [['Four friends', FRIENDS_STORY]] as [string, string][] : []),
    ...(isOn('kathu2d') ? [] : [['മലയാളം', 'മിന്നു ഓടി വന്നു. മിന്നു പറഞ്ഞു "ഹായ് കൂട്ടുകാരേ!" കുഞ്ഞു തത്തിത്തത്തി വന്നു. കുഞ്ഞു നിലത്ത് കൊത്തി. മിട്ടു ഓടി വന്നു. മിട്ടു ചിരിച്ചു. കുഞ്ഞു ചിറകടിച്ചു. ചിക്കു ഓടി വന്നു. ചിക്കു കുഴിച്ചു. മിന്നു പൂമ്പാറ്റയുടെ കൂടെ കളിച്ചു. എല്ലാവരും പാടി "ലാ ലാ ലാ!"']] as [string, string][]),
    ...(isOn('kathu2d') ? [['മലയാളം', 'മിന്നു ഓടി വന്നു. മിന്നു പറഞ്ഞു "ഹായ് കൂട്ടുകാരേ!" കാത്തു മുഖം കഴുകി. കിട്ടു ഉരുണ്ടു. അപ്പു ചിരിച്ചു. മിന്നു പൂമ്പാറ്റയുടെ കൂടെ കളിച്ചു. എല്ലാവരും പാടി "ലാ ലാ ലാ!"']] as [string, string][] : []),
  ],
};
const HEADING = /^[ \t]*(?:scene|രംഗം|സീൻ)[ \t]*\d+[ \t]*[:.\-–—]?/gim;
/** Reads the text without AI. A line that starts with "Scene 2" begins a new scene. */
function read(text: string, kind: Kind) {
  const parts = text.split(HEADING).filter(t => t.trim()).map(t => readStory(t, kind));
  return { script: { title: parts[0]?.script.title ?? '', scenes: parts.flatMap(p => p.script.scenes) } as Script, missed: parts.flatMap(p => p.missed), others: [...new Set(parts.flatMap(p => p.others))] };
}
const and = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
/** Nothing made yet, so there is nothing to keep. */
const isBlank = (p: Project) => !p.cues.length && !p.audio.length && p.scenes.every(s => s.actors.every(a => !a.clips.length));
const drafts: Record<Kind, string> = { '2d': '', '3d': '' }; // what was typed is still there when the window opens again

export function Prompt({ kind, close }: { kind: Kind; close: () => void }) {
  const [text, setText_] = useState(drafts[kind]), [busy, setBusy] = useState(false), [error, setError] = useState(''), box = useRef<HTMLTextAreaElement>(null), stop = useRef<AbortController | null>(null);
  const blank = useStore(s => isBlank(s.project)), cast = useStore(s => s.project), [where, setWhere] = useState<'add' | 'replace'>('add'), examples = EXAMPLES[kind];
  const setText = (t: string) => { drafts[kind] = t; setText_(t); setError(''); };
  const plan = useMemo(() => read(text, kind), [text, kind]), steps = plan.script.scenes.reduce((n, s) => n + s.steps.length, 0), off = plan.others.map(k => C[k].name);
  const away = off.length ? `${and(off)} ${off.length > 1 ? 'are' : 'is'} ${plan.others.some(k => !isOn(k)) ? 'switched off for now' : `on the ${KINDS[kind === '2d' ? '3d' : '2d'].name} screen`}` : '';
  /** Puts the scenes into the animation. One undo takes them out again. */
  const apply = (script: Script) => {
    const b = buildScenes(script); if (!b.scenes.length) return false; const add = where === 'add' && !blank, from = add ? totalDuration(get().project) : 0;
    edit(p => { if (add) { b.scenes[0].fade = true; for (const c of b.cues) { c.start += from; c.end += from; } p.scenes.push(...b.scenes); p.cues.push(...b.cues); } else { p.scenes = b.scenes; p.cues = b.cues; if (script.title) p.name = script.title; } });
    set({ sel: null, time: add ? from + 0.01 : 0 }); return true;
  };
  const make = () => { if (!steps || busy) return; if (apply(plan.script)) { say(plan.missed.length ? `Ready, but ${plan.missed.length === 1 ? '1 sentence was' : plan.missed.length + ' sentences were'} left out.` : 'Your scene is ready. Press play.'); close(); } };
  const ai = async () => {
    setBusy(true); setError(''); const was = get().project.id, c = (stop.current = new AbortController());
    try { const r = await fetch('/api/story', { method: 'POST', body: JSON.stringify({ story: text, kind }), signal: c.signal }), d = await r.json(); if (!r.ok) throw new Error(d.error); if (get().project.id !== was) return; if (!apply(fitScript(d.script, kind))) throw new Error('The AI writer found nothing to animate'); say('Your scene is ready. Press play.'); close(); }
    catch (e) { if ((e as Error).name !== 'AbortError') setError((e as Error).message); } setBusy(false);
  };
  /** Puts a name where the cursor is, with the spaces it needs. */
  const insert = (name: string) => { const t = box.current!, a = t.selectionStart, z = t.selectionEnd, head = text.slice(0, a), word = (head && !/\s$/.test(head) ? ' ' : '') + name + ' '; flushSync(() => setText(head + word + text.slice(z))); t.focus(); t.setSelectionRange(a + word.length, a + word.length); };
  return <Dialog title="Write a scene" close={close} locked={busy} className="prompt">
    <div className="desk">
      <div className="paper">
        <label htmlFor="scene-text">What happens? One short sentence at a time, with spoken words in "quotes".</label>
        <textarea id="scene-text" ref={box} autoFocus disabled={busy} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); make(); } }} placeholder={examples[0][1]} />
        <div className="chips" role="group" aria-label="Add a name to the text">{castOf(cast).filter(k => C[k].kind === kind).map(k => <button key={k} disabled={busy} title={`Add ${C[k].name} to the text`} onClick={() => insert(C[k].name)}><img src={`/thumbs/who-${k}.jpg`} alt="" />{C[k].name}</button>)}</div>
        <div className="examples"><span>Try an example:</span>{examples.map(([n, t]) => <button key={n} className="link" disabled={busy} onClick={() => setText(t)}>{n}</button>)}</div>
      </div>
      <div className="steps" aria-live="polite"><h3>What will happen</h3>
        {!text.trim() ? <p className="none">Each sentence you write shows up here as a step, so you can see what was understood. Start a line with “Scene 2” to begin another scene.</p> : <>
          {away && <p className="missed">{away}.</p>}
          {plan.missed.length > 0 && <div className="missed"><b>These will be left out</b><ul>{plan.missed.map((m, i) => <li key={i}>{m}</li>)}</ul></div>}
          {plan.script.scenes.map((s, i) => <section key={i}>{(plan.script.scenes.length > 1 || Object.values(SETS).filter((q: any) => q.kind === kind).length > 1) && <h4>Scene {i + 1}: {(SETS as any)[s.set].name}</h4>}
            <ol>{s.steps.map((t, n) => <li key={n}><span className="heads">{t.who.map((k: CharKey) => <img key={k} src={`/thumbs/who-${k}.jpg`} alt="" />)}</span><span><b>{and(t.who.map(k => C[k].name))}:</b> {(ACTIONS as any)[t.action].name}{t.face && C[t.face] ? `, with ${C[t.face].name}` : ''}{t.to ? <em>, {(SETS as any)[s.set].spots[t.to].name.toLowerCase()}</em> : ''}{t.say && <q>{t.say}</q>}</span></li>)}</ol></section>)}
          {!steps && !away && <p className="none">No actions found yet. Try a sentence like “{C[KINDS[kind].lead].name} walks to the tree.”</p>}</>}
      </div>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="dfoot">
      {!blank && <div className="switch" role="group" aria-label="Where the new scene goes"><button aria-pressed={where === 'add'} disabled={busy} onClick={() => setWhere('add')}>Add at the end</button><button aria-pressed={where === 'replace'} disabled={busy} onClick={() => setWhere('replace')}>Replace all scenes</button></div>}
      <span className="space" />
      {busy ? <><span className="working" role="status">Writing with AI…</span><button onClick={() => stop.current?.abort()}>Stop</button></> : <button disabled={!text.trim()} onClick={ai} title="Understands any story. Needs an API key">Make with AI</button>}
      <button className="primary" disabled={!steps || busy} onClick={make} title="Ctrl+Enter"><Icon n="scene" /> Make animation</button>
    </div>
    <small className="fine">Make animation is free and stays on this computer. Make with AI understands any story, but sends the text to Anthropic and costs a little each time.</small>
  </Dialog>;
}
