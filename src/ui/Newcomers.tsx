// Friends the app cannot draw yet: their name, what they look like, and the YouTube Shorts that
// show how they move. They are kept with the animation, for the day that friend is drawn.
import { useState } from 'react';
import { CHARACTERS } from '../../shared/catalog.mjs';
import { videosIn } from '../engine/storyboard';
import { uid, type Newcomer, type Project } from '../engine/types';
import { edit, useStore } from '../store';
import { Icon, IconButton, Screen } from './bits';
import { go } from './route';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Those who have been drawn since are ordinary friends now. */
export const waiting = (p: Project) => (p.newcomers ?? []).filter(n => !Object.values(CHARACTERS).some((c: any) => same(c.name, n.name)));
/** Adds a friend, or what is new about one who is there already. */
export function welcome(p: Project, n: Omit<Newcomer, 'id'>) {
  const old = p.newcomers?.find(q => same(q.name, n.name)); if (!old) { p.newcomers = [...(p.newcomers ?? []), { id: uid(), ...n }]; return; }
  old.note ||= n.note; old.links.push(...n.links.filter(l => !old.links.some(q => q.url === l.url)));
}
const short = (url: string) => url.replace(/^https:\/\/www\./, '');

/** A list of videos, and a field that takes one link or several at once. */
export function Videos({ links, set, who }: { links: Newcomer['links']; set: (l: Newcomer['links']) => void; who: string }) {
  const [text, setText] = useState(''), [bad, setBad] = useState('');
  const add = (t: string) => { if (!t.trim()) return; const found = videosIn(t); if (!found.length) return setBad('This is not a link to a YouTube video. Use Share, then Copy link, on the Short.'); set([...links, ...found.filter(u => !links.some(l => l.url === u)).map(url => ({ url }))]); setText(''); setBad(''); };
  return <div className="videos">
    {links.length > 0 && <ul>{links.map((l, i) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" title="Watch it on YouTube"><Icon n="video" /><span>{short(l.url)}</span></a><input value={l.shows ?? ''} aria-label={`What video ${i + 1} shows`} placeholder="What it shows: walking, eating…" onChange={e => set(links.map(q => (q === l ? { ...q, shows: e.target.value || undefined } : q)))} /><IconButton n="close" label="Take this video out" onClick={() => set(links.filter(q => q !== l))} /></li>)}</ul>}
    <div className="add"><input type="text" inputMode="url" value={text} aria-label={`YouTube Shorts link for ${who}`} aria-invalid={Boolean(bad)} placeholder="Paste a YouTube Shorts link" onChange={e => { setText(e.target.value); setBad(''); }} onPaste={e => { const t = e.clipboardData.getData('text'); if (!text && videosIn(t).length) { e.preventDefault(); add(t); } }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(text); } }} /><button type="button" disabled={!text.trim()} onClick={() => add(text)}>Add</button></div>
    {bad && <p className="error" role="alert">{bad}</p>}
  </div>;
}

/** id: the friend to change; without it a new one is written down. */
export function NewCharacter({ id, close }: { id?: string; close: () => void }) {
  const old = useStore(s => s.project.newcomers?.find(n => n.id === id)), taken = useStore(s => s.project.newcomers), [name, setName] = useState(old?.name ?? ''), [note, setNote] = useState(old?.note ?? ''), [links, setLinks] = useState<Newcomer['links']>(old?.links ?? []);
  const drawn = Object.values(CHARACTERS).some((c: any) => same(c.name, name)), twice = taken?.some(n => n.id !== id && same(n.name, name)), wrong = drawn ? `${name.trim()} is in the app already.` : twice ? `${name.trim()} is on the list already.` : '';
  const save = () => { const n = { name: name.trim(), note: note.trim() || undefined, links }; edit(p => { const q = p.newcomers?.find(o => o.id === id); if (q) Object.assign(q, n); else welcome(p, n); }); close(); };
  return <Screen title={old ? old.name : 'New character'} close={close} className="newcomer">
    <p className="hint">The app cannot draw this friend yet. What you write here stays with this animation, as the guide for drawing them.</p>
    <label className="field" data-stack><span>Name</span><input autoFocus={!old} value={name} onChange={e => setName(e.target.value)} />{wrong && <small className="error">{wrong}</small>}</label>
    <label className="field" data-stack><span>What they look like</span><textarea rows={3} value={note} placeholder="Colours, size beside Minnu, clothes, how they behave" onChange={e => setNote(e.target.value)} /></label>
    <div><h3>How they move</h3><p className="hint">YouTube Shorts of a real animal that moves the way this friend should.</p><Videos links={links} set={setLinks} who={name.trim() || 'this character'} /></div>
    <div className="dfoot">{old && <><button className="danger" onClick={() => { edit(p => { p.newcomers = p.newcomers!.filter(n => n.id !== id); if (!p.newcomers.length) delete p.newcomers; }); close(); }}><Icon n="trash" />Take off the list</button><span className="space" /></>}<button onClick={close}>Cancel</button><button className="primary" disabled={!name.trim() || Boolean(wrong)} onClick={save}>Save</button></div>
  </Screen>;
}

/** The end of the Characters tab. */
export function NewcomerShelf() {
  const p = useStore(s => s.project), list = waiting(p);
  return <>
    <h3 className="shelf">New characters</h3>
    {!list.length && <p className="hint">Is somebody new in your story? Write them down here, with YouTube Shorts that show how they should move.</p>}
    <ul className="list">{list.map(n => <li key={n.id}><button title={`Open ${n.name}`} onClick={() => go('editor', 'character', n.id)}><i className="badge"><Icon n="friend" /></i><span><b>{n.name}</b><small>Not drawn yet · {n.links.length ? `${n.links.length} video${n.links.length > 1 ? 's' : ''}` : 'no videos yet'}</small></span></button></li>)}</ul>
    <button className="wide" onClick={() => go('editor', 'character')}><Icon n="plus" />New character</button>
  </>;
}
