import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACTIONS, CHARACTERS, isOn, KINDS, SETS, THINGS } from '../../shared/catalog.mjs';
import { CHIKKU_STORY, FRIENDS_STORY, MUMS_STORY, MINNU_STORY, KUNJU_STORY, MITTU_STORY } from '../engine/sample';
import { buildScenes, fitScript, readStory, type Script } from '../engine/script';
import { fitBoard, isBoard, readBoard, type Board } from '../engine/storyboard';
import { SHAPES, totalDuration, type CharKey, type Kind, type Newcomer, type Project } from '../engine/types';
import { castOf, edit, get, kindOf, say, set, useStore } from '../store';
import { clock, Screen, Icon, SHAPE_NAMES } from './bits';
import { Videos, welcome } from './Newcomers';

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
function read(text: string, kind: Kind): { script: Script; missed: string[]; others: CharKey[]; board?: Board } {
  if (isBoard(text)) { const board = readBoard(text, kind); return { ...board, board }; }
  const parts = text.split(HEADING).filter(t => t.trim()).map(t => readStory(t, kind));
  return { script: { title: parts[0]?.script.title ?? '', scenes: parts.flatMap(p => p.script.scenes) } as Script, missed: parts.flatMap(p => p.missed), others: [...new Set(parts.flatMap(p => p.others))] };
}
const and = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
/** Nothing made yet, so there is nothing to keep. */
const isBlank = (p: Project) => !p.cues.length && !p.audio.length && p.scenes.every(s => s.actors.every(a => !a.clips.length));
const drafts: Record<Kind, string> = { '2d': '', '3d': '' }; // what was typed is still there when the window opens again
let file = ''; // where the text came from
export const draft = (kind: Kind, text: string, name: string) => { drafts[kind] = text; file = name; };
/** Takes a storyboard file as the text of the window. */
async function takeBoard(f: File) {
  if (!/\.(md|markdown|txt)$/i.test(f.name)) throw new Error('Use a storyboard saved as an .md file');
  if (f.size > 1e6) throw new Error('This file is too large to be a storyboard');
  const text = await f.text(); if (!text.trim()) throw new Error('This file is empty'); if (text.includes('\ufffd') || text.includes('\0')) throw new Error('The letters in this file cannot be read. Save it as UTF-8 and try again');
  if (!isBoard(text)) throw new Error('No scenes were found in this file. Each one needs a heading like “## Scene 1”'); draft(kindOf(get().project), text, f.name);
}
export function BoardButton({ className, done, failed, disabled, children }: { className?: string; done: () => void; failed?: (why: string) => void; disabled?: boolean; children: React.ReactNode }) {
  const pick = useRef<HTMLInputElement>(null);
  return <><button className={className} disabled={disabled} title="Choose a storyboard, an .md file with scenes and dialogue" onClick={() => pick.current!.click()}><Icon n="upload" />{children}</button><input ref={pick} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden aria-label="Storyboard file" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { await takeBoard(f); done(); } catch (x) { const why = (x as Error).message; failed ? failed(why) : say(why, true); } }} /></>;
}

/** Those who speak but are drawn as things. */
const props = (b: Board) => ([['grandpafish', THINGS.grandpafish.name], ['paru', THINGS.paru.name], ['minnaminni', THINGS.butterfly.name]] as const).filter(([k]) => b.scenes.some(s => s.lines.some(l => l.voice === k))).map(([, n]) => n);
/** What the file says about the whole film. */
function BoardFacts({ board, where }: { board: Board; where: boolean }) {
  const said = board.scenes.reduce((n, s) => n + s.lines.length, 0), sec = board.scenes.reduce((n, s) => n + (s.seconds ?? 0), 0);
  return <div className="boardfacts"><b>{board.title || 'Storyboard'}</b><small>{board.scenes.length} scene{board.scenes.length === 1 ? '' : 's'} · {said} spoken line{said === 1 ? '' : 's'}, word for word{sec ? ` · ${clock(sec).replace(/\.0$/, '')} planned` : ''}{board.shape ? ` · ${SHAPE_NAMES[board.shape].name}, ${SHAPE_NAMES[board.shape].ratio}${where ? '' : ' (this animation keeps its own shape)'}` : ''}</small><small>A first draft of the scenes. Voices, music and finer movements are added on the timeline.</small></div>;
}
export function Prompt({ kind, close }: { kind: Kind; close: () => void }) {
  const [text, setText_] = useState(drafts[kind]), [busy, setBusy] = useState(false), [error, setError] = useState(''), box = useRef<HTMLTextAreaElement>(null), stop = useRef<AbortController | null>(null);
  const blank = useStore(s => isBlank(s.project)), cast = useStore(s => s.project), [where, setWhere] = useState<'add' | 'replace'>('add'), examples = EXAMPLES[kind];
  const setText = (t: string) => { drafts[kind] = t; if (!t.trim()) file = ''; setText_(t); setError(''); }, uploaded = () => { setText(drafts[kind]); box.current?.scrollTo(0, 0); };
  const [videos, setVideos] = useState<Record<string, Newcomer['links']>>({}), linksOf = (f: Board['fresh'][number]) => videos[f.name] ?? f.links.map(url => ({ url })), [over, setOver] = useState(false);
  const plan = useMemo(() => read(text, kind), [text, kind]), steps = plan.script.scenes.reduce((n, s) => n + s.steps.length, 0), off = plan.others.map(k => C[k].name);
  const away = off.length ? `${and(off)} ${off.length > 1 ? 'are' : 'is'} ${plan.others.some(k => !isOn(k)) ? 'switched off for now' : `on the ${KINDS[kind === '2d' ? '3d' : '2d'].name} screen`}` : '';
  /** Puts the scenes into the animation. One undo takes them out again. */
  const apply = (script: Script) => {
    const { board } = plan, b = board && script === plan.script ? fitBoard(buildScenes(script), board) : buildScenes(script); if (!b.scenes.length) return false; const add = where === 'add' && !blank, from = add ? totalDuration(get().project) : 0;
    edit(p => { if (add) { b.scenes[0].fade = true; for (const c of b.cues) { c.start += from; c.end += from; } p.scenes.push(...b.scenes); p.cues.push(...b.cues); } else { p.scenes = b.scenes; p.cues = b.cues; if (script.title) p.name = script.title; if (board?.shape) Object.assign(p, SHAPES[board.shape]); }
      if (board) { p.storyboard = { name: file || 'Storyboard', text }; for (const f of board.fresh) welcome(p, { name: f.name, note: f.about || undefined, links: linksOf(f) }); } });
    set({ sel: null, time: add ? from + 0.01 : 0 }); return true;
  };
  const make = () => { if (!steps || busy) return; if (apply(plan.script)) { say(plan.board ? 'Your storyboard is ready. Press play.' : plan.missed.length ? `Ready, but ${plan.missed.length === 1 ? '1 sentence was' : plan.missed.length + ' sentences were'} left out.` : 'Your scene is ready. Press play.'); close(); } };
  const ai = async () => {
    setBusy(true); setError(''); const was = get().project.id, c = (stop.current = new AbortController());
    try { const r = await fetch('/api/story', { method: 'POST', body: JSON.stringify({ story: text, kind }), signal: c.signal }), d = await r.json(); if (!r.ok) throw new Error(d.error); if (get().project.id !== was) return; if (!apply(fitScript(d.script, kind))) throw new Error('The AI writer found nothing to animate'); say('Your scene is ready. Press play.'); close(); }
    catch (e) { if ((e as Error).name !== 'AbortError') setError((e as Error).message); } setBusy(false);
  };
  /** Puts a name where the cursor is, with the spaces it needs. */
  const insert = (name: string) => { const t = box.current!, a = t.selectionStart, z = t.selectionEnd, head = text.slice(0, a), word = (head && !/\s$/.test(head) ? ' ' : '') + name + ' '; flushSync(() => setText(head + word + text.slice(z))); t.focus(); t.setSelectionRange(a + word.length, a + word.length); };
  return <Screen title="Write a scene" close={close} locked={busy && 'The AI is still writing. Wait until it is done, or press Stop first.'} className="prompt">
    <div className="desk">
      <div className="paper" data-over={over || undefined} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={async e => { const f = e.dataTransfer.files[0]; setOver(false); if (!f) return; e.preventDefault(); if (!busy) try { await takeBoard(f); uploaded(); } catch (x) { setError((x as Error).message); } }}>
        <div className="ask"><label htmlFor="scene-text">{plan.board ? 'The storyboard. You can change the text here.' : 'What happens? One short sentence at a time, with spoken words in "quotes".'}</label><BoardButton disabled={busy} done={uploaded} failed={setError}>Upload storyboard (.md)</BoardButton></div>
        <textarea id="scene-text" ref={box} autoFocus disabled={busy} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); make(); } }} placeholder={examples[0][1]} />
        <div className="chips" role="group" aria-label="Add a name to the text">{castOf(cast).filter(k => C[k].kind === kind).map(k => <button key={k} disabled={busy} title={`Add ${C[k].name} to the text`} onClick={() => insert(C[k].name)}><img src={`/thumbs/who-${k}.jpg`} alt="" />{C[k].name}</button>)}</div>
        <div className="examples"><span>Try an example:</span>{examples.map(([n, t]) => <button key={n} className="link" disabled={busy} onClick={() => setText(t)}>{n}</button>)}</div>
      </div>
      <div className="steps" aria-live="polite"><h3>What will happen</h3>
        {!text.trim() ? <p className="none">Each sentence you write shows up here as a step, so you can see what was understood. Start a line with “Scene 2” to begin another scene. A storyboard file can be dropped on the text.</p> : <>
          {plan.board && <BoardFacts board={plan.board} where={blank || where === 'replace'} />}
          {away && <p className="missed">{away}.</p>}
          {plan.board && props(plan.board).map(n => <p key={n} className="missed">{n} speaks in this story. Put {n} into those scenes yourself: Scenes, To play with.</p>)}
          {plan.board?.fresh.map(f => <section key={f.name} className="fresh"><h4>New character: {f.name}</h4><p>Not drawn in the app yet, so only the words come in. Add YouTube Shorts that show how {f.name} should move:</p><Videos links={linksOf(f)} set={l => setVideos({ ...videos, [f.name]: l })} who={f.name} /></section>)}
          {!plan.board && plan.missed.length > 0 && <div className="missed"><b>These will be left out</b><ul>{plan.missed.map((m, i) => <li key={i}>{m}</li>)}</ul></div>}
          {plan.script.scenes.map((s, i) => <section key={i}>{(plan.script.scenes.length > 1 || Object.values(SETS).filter((q: any) => q.kind === kind).length > 1) && <h4>Scene {i + 1}: {plan.board ? `${plan.board.scenes[i].title || (SETS as any)[s.set].name}` : (SETS as any)[s.set].name}{plan.board && <small>{(SETS as any)[s.set].name}</small>}</h4>}
            <ol>{s.steps.map((t, n) => <li key={n}><span className="heads">{t.who.map((k: CharKey) => <img key={k} src={`/thumbs/who-${k}.jpg`} alt="" />)}</span><span><b>{(t.say && t.action === 'idle' && plan.board?.scenes[i].lines.find(l => l.text === t.say)?.who) || and(t.who.map(k => C[k].name))}:</b> {t.say && t.action === 'idle' && plan.board ? 'Heard, not seen' : (ACTIONS as any)[t.action].name}{t.face && C[t.face] ? `, with ${C[t.face].name}` : ''}{t.to ? <em>, {(SETS as any)[s.set].spots[t.to].name.toLowerCase()}</em> : ''}{t.say && <q>{t.say}</q>}</span></li>)}</ol>{plan.board && plan.board.scenes[i].missed.length > 0 && <details><summary>{plan.board.scenes[i].missed.length} not understood, add by hand</summary><ul>{plan.board.scenes[i].missed.map((m, n) => <li key={n}>{m}</li>)}</ul></details>}</section>)}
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
  </Screen>;
}
