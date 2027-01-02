// The screen Characters of the studio: who is in the show, and for somebody new the details, the reference
// pictures and the motion references. Kept in ref-img/<id>/ (characters.mjs), where the agent reads them.
import { useEffect, useRef, useState } from 'react';
import { say } from '../store';
import { type Newcomer } from '../engine/types';
import { PROFILES } from '../../shared/profiles.mjs';
import { Paged } from './Pager';
import { Icon, IconButton } from './bits';
import { api, Failed } from './Instagram';
import { Videos } from './Newcomers';
import { go, letGo, useHold } from './route';

interface Head { id: string; group: 'main' | 'side' | 'guest' | 'new'; name: string; ml: string; about: string; face: string | null; pictures: number; motion: number; first: string | null }
interface Whole extends Head { words: Record<string, string>; links: Newcomer['links']; files: string[]; videos: string[] }
const url = (id: string, name: string, small?: boolean) => `/api/characters/${id}/${small ? 'thumb' : 'file'}?name=${encodeURIComponent(name)}`, many = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const PICTURE = /\.(png|jpe?g|webp)$/i, VIDEO = /\.(mp4|webm|mov)$/i, MB = 200;
const ASK: [string, string, string, number][] = [['animal', 'Animal', 'Baby elephant', 1], ['size', 'Size', 'Twice as tall as Minnu', 1], ['look', 'What they look like', 'Colours, eyes, ears, tail', 3], ['wears', 'Wears', 'A red cap, or nothing', 1], ['nature', 'What they are like', 'Shy at first, loves water, always hungry', 2], ['voice', 'Voice', 'A small child, slow and soft', 1], ['moves', 'How they move', 'Slow heavy steps, swings the trunk while walking', 2]];
/** The rows of the character document, for those who are drawn. */
const ROWS: [string, string][] = [['animal', 'Animal'], ['look', 'Look'], ['wears', 'Wears'], ['size', 'Size'], ['moves', 'Moves like'], ['write', 'Write in a story']];
const SIDE = Object.entries(PROFILES as Record<string, { side?: boolean }>).filter(([, p]) => p.side).map(([id]) => id);
const baseOf = (id?: string | null): Record<string, string> => (id && (PROFILES as unknown as Record<string, Record<string, string>>)[id]) || {};

export function Characters({ id }: { id?: string }) { return id ? <One key={id} id={id === 'new' ? null : id} /> : <All />; }

function All() {
  const [list, setList] = useState<Head[] | null>(null), [error, setError] = useState(''), load = () => { setError(''); api<Head[]>('characters').then(setList, e => setError(e.message === 'Not found' ? 'Toonloom was updated. Restart it once, then this page works.' : e.message)); }; useEffect(load, []);
  const part = (title: string, l: Head[], about?: string) => <section><h2>{title}</h2>{about && <p className="hint">{about}</p>}<Paged id={'characters-' + title} name={title} list={l} size={12}>{some => <ul className="folk">{some.map(c => <li key={c.id}><button onClick={() => go('characters', c.id)}><Portrait c={c} /><span><b>{c.name}{(c.ml || baseOf(c.id).ml) && <i> {c.ml || baseOf(c.id).ml}</i>}</b><small>{baseOf(c.id).role ?? c.about}</small><small>{many(c.pictures, 'picture')}, {many(c.motion, 'motion reference')}</small></span></button></li>)}</ul>}</Paged></section>;
  const fresh = list?.filter(c => c.group === 'new') ?? [];
  return <div className="start"><header className="whead"><div><h1>Characters</h1><p>Who is in the show, with the pictures and videos they are drawn from.</p></div><button className="primary" onClick={() => go('characters', 'new')}><Icon n="plus" /> New character</button></header>
    {error ? <Failed text={error} again={load} /> : !list ? <p className="none" role="status">Opening the characters…</p> : <>
      {fresh.length ? part('New characters', fresh, 'Not drawn in the app yet.') : <section><h2>New characters</h2><p className="hint">Nobody yet. Add a character with its details, reference pictures and videos of how it should move.</p></section>}
      {part('Main characters', list.filter(c => c.group === 'main' && !SIDE.includes(c.id)))}{part('Grown-ups', list.filter(c => SIDE.includes(c.id)), 'Not main characters. They join when a story needs a grown-up.')}{part('Guests', list.filter(c => c.group === 'guest'), 'They appear only in an episode where you said yes to them.')}</>}
  </div>;
}
const Portrait = ({ c }: { c: Head }) => c.face || c.first ? <img className="portrait" src={c.face ?? (baseOf(c.id).role ? `/characters/${c.id}.jpg` : url(c.id, c.first!, true))} alt="" loading="lazy" /> : <i className="portrait"><Icon n="friend" /></i>;

function One({ id }: { id: string | null }) {
  const [c, setC] = useState<Whole | null>(null), [name, setName] = useState(''), [words, setWords] = useState<Record<string, string>>({}), [links, setLinks] = useState<Newcomer['links']>([]), [wait, setWait] = useState<{ file: File; src: string }[]>([]);
  const [error, setError] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(''), [dirty, setDirty] = useState(false), [sure, setSure] = useState(false), [edit, setEdit] = useState(false), made = useRef(id);
  const show = (w: Whole, all = true) => { setC(w); if (all) { setName(w.name); setWords(w.words); setLinks(w.links); setDirty(false); } }, load = () => { setError(''); if (id) api<Whole>('characters/' + id).then(w => show(w), e => setError(e.message)); }; useEffect(load, [id]);
  useHold(Boolean(busy) || dirty || wait.length > 0, busy ? 'Wait until everything is saved.' : 'This character is not saved yet. Press Save, or Cancel to leave without saving.');
  const held = useRef(wait); held.current = wait; useEffect(() => () => held.current.forEach(w => URL.revokeObjectURL(w.src)), []);
  const word = (k: string, v: string) => { setWords(w => ({ ...w, [k]: v })); setDirty(true); }, old = c && c.group !== 'new', who = name.trim() || 'this character', base = baseOf(c?.id), fact = (k: string) => words[k] || base[k] || '', ml = c?.ml || base.ml;
  /** For somebody who is saved already the files go in at once; for a new one they wait for Save. */
  const take = async (files: File[]) => {
    setBad(''); const good = files.filter(f => (PICTURE.test(f.name) || VIDEO.test(f.name)) && f.size <= MB * 1e6), no = files.filter(f => !good.includes(f));
    if (no.length) setBad(`${no.map(f => f.name).join(', ')}: use PNG, JPG or WebP pictures, or MP4, WebM or MOV videos, up to ${MB} MB each.`); if (!good.length) return;
    if (made.current) await send(made.current, good); else setWait(w => [...w, ...good.map(file => ({ file, src: URL.createObjectURL(file) }))]);
  };
  const send = async (to: string, files: File[]) => {
    const no: string[] = []; for (const [i, f] of files.entries()) { setBusy(`Saving file ${i + 1} of ${files.length}…`); try { const r = await fetch(`/api/characters/${to}/file?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f }), j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.error ?? 'could not be saved'); show(j, false); } catch (e) { no.push(`${f.name}: ${(e as Error).message}`); } }
    setBusy(''); if (no.length) setBad(no.join('. ')); return !no.length;
  };
  const save = async () => {
    setBad(''); setBusy('Saving…'); const own = Object.fromEntries(Object.entries(words).filter(([k, v]) => v.trim() && v.trim() !== base[k])), body = { name: name.trim(), ...own, links };
    try {
      let w = made.current ? await api<Whole>('characters/' + made.current, 'PUT', body) : await api<Whole>('characters', 'POST', body); const fresh = !made.current; made.current = w.id; const lost = ['wears', 'write'].some(k => own[k] && !w.words[k]); show(w, !lost);
      if (wait.length) { const files = wait.map(x => x.file); wait.forEach(x => URL.revokeObjectURL(x.src)); setWait([]); if (!await send(w.id, files)) { setBusy(''); return; } }
      if (lost) { setBusy(''); setBad('Toonloom was updated. Restart it once and press Save again: until then “Wears” and “Write in a story” cannot be saved. Everything else is saved.'); return; }
      setBusy(''); setEdit(false); say(`${w.name} is saved.`); if (fresh) { letGo(); go('characters', w.id); }
    } catch (e) { setBad((e as Error).message); setBusy(''); }
  };
  const out = async (file: string) => { try { show(await api<Whole>(`characters/${made.current}/file?name=${encodeURIComponent(file)}`, 'DELETE'), false); } catch (e) { setBad((e as Error).message); } };
  const gone = async () => { try { await api('characters/' + made.current, 'DELETE'); letGo(); say(`${c!.name} was taken out.`); go('characters'); } catch (e) { setBad((e as Error).message); } };
  const leave = () => { letGo(); go('characters'); };
  if (id && !c) return error ? <Failed text={error} again={load} /> : <p className="none" role="status">Opening…</p>;
  return <form className="onechar" onSubmit={e => { e.preventDefault(); if (!busy && name.trim()) void save(); }}>
    <header className="whead"><div><button type="button" className="link" onClick={() => go('characters')}><Icon n="left" s={14} /> All characters</button><h1>{c ? c.name : 'New character'}{ml && <i> {ml}</i>}</h1><p>{old ? base.role ?? c.about : c ? 'Not drawn in the app yet.' : 'The more you show here, the closer the drawing comes to what you have in mind.'}</p></div></header>
    {old && <section className="profile">{edit ? <><h2>Details</h2><p className="hint">An empty field goes back to what the character document says.</p><div className="two"><Field label={`About ${c.name}`} value={words.nature ?? base.nature} rows={7} ask={base.nature ?? ''} set={v => word('nature', v)} focus />{ROWS.map(([k, l]) => <Field key={k} label={l} value={words[k] ?? base[k]} rows={k === 'look' ? 2 : 1} ask={base[k] ?? ''} set={v => word(k, v)} />)}</div></>
      : <><div className="whois"><img src={`/characters/${c.id}.jpg`} alt={c.name} width="900" height="720" /><div>{fact('nature').split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div></div>
        <dl>{ROWS.filter(([k]) => fact(k)).map(([k, l]) => <div key={k}><dt>{l}</dt><dd>{fact(k)}</dd></div>)}</dl><button type="button" className="tochange" onClick={() => setEdit(true)}>Change details</button></>}</section>}
    <section><h2>{old ? 'Notes' : 'Details'}</h2>{old ? <Field label={`Notes about ${c.name}`} value={words.notes} rows={4} ask="What should be remembered when this character is drawn or moves" set={v => word('notes', v)} />
      : <div className="two">{!c && <Field label="Name, in English letters" value={name} rows={1} ask="Aanakutty" set={v => { setName(v); setDirty(true); }} focus />}<Field label="Name in Malayalam" value={words.ml} rows={1} ask="ആനക്കുട്ടി" set={v => word('ml', v)} />{ASK.map(([k, l, a, r]) => <Field key={k} label={l} value={words[k]} rows={r} ask={a} set={v => word(k, v)} />)}</div>}</section>
    <section><h2>Reference pictures</h2><p className="hint">From the front, the side and three quarters, if you have them. Faces and colours are taken from here.</p>
      <Files kind="picture" who={who} saved={c?.files ?? []} wait={wait.filter(w => PICTURE.test(w.file.name))} id={c?.id} busy={Boolean(busy)} take={take} out={out} drop={s => setWait(w => w.filter(x => x.src !== s))} /></section>
    <section><h2>Motion references</h2><p className="hint">Videos of a real animal that moves the way this character should: walking, running, eating, turning.</p>
      <div className="links"><h3>YouTube links</h3><Videos links={links} set={l => { setLinks(l); setDirty(true); }} who={who} /></div>
      <Files kind="video" who={who} saved={c?.videos ?? []} wait={wait.filter(w => VIDEO.test(w.file.name))} id={c?.id} busy={Boolean(busy)} take={take} out={out} drop={s => setWait(w => w.filter(x => x.src !== s))} /></section>
    {bad && <p className="error" role="alert">{bad}</p>}
    <footer>{busy ? <small role="status">{busy}</small> : (dirty || wait.length > 0) && <small>Not saved yet</small>}<span className="space" />
      {c?.group === 'new' && (sure ? <span className="sure" role="alert"><span>Take {c.name} out?</span><button type="button" className="danger" autoFocus onClick={() => void gone()}>Yes, take out</button><button type="button" onClick={() => setSure(false)}>No</button></span> : <button type="button" className="danger" disabled={Boolean(busy)} onClick={() => setSure(true)}>Take out</button>)}
      <button type="button" disabled={Boolean(busy)} onClick={leave}>Cancel</button><button className="primary" disabled={Boolean(busy) || !name.trim() || Boolean(c && !dirty && !wait.length)}>Save</button></footer>
    <p className="hint">{old ? `What you change here does not redraw ${c.name} by itself. The agent reads it the next time it works on ${c.name}.` : 'Saving does not draw the character yet. Write the name into the idea of an episode: the agent reads this page, asks for your yes, and then draws it.'}</p>
  </form>;
}
function Field({ label, value, set, ask, rows, focus }: { label: string; value?: string; set: (v: string) => void; ask: string; rows: number; focus?: boolean }) {
  return <label className="field" data-stack data-wide={rows > 1 || undefined}><span>{label}</span>{rows > 1 ? <textarea rows={rows} autoFocus={focus} value={value ?? ''} placeholder={ask} onChange={e => set(e.target.value)} /> : <input autoFocus={focus} value={value ?? ''} placeholder={ask} onChange={e => set(e.target.value)} />}</label>;
}
function Files({ kind, who, saved, wait, id, busy, take, out, drop }: { kind: 'picture' | 'video'; who: string; saved: string[]; wait: { file: File; src: string }[]; id?: string; busy: boolean; take: (f: File[]) => void; out: (file: string) => void; drop: (src: string) => void }) {
  const pick = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), [ask, setAsk] = useState<string | null>(null), video = kind === 'video';
  return <div className="refs" data-over={over || undefined} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={e => { e.preventDefault(); setOver(false); if (!busy) take([...e.dataTransfer.files]); }}>
    <ul>{saved.map(f => <li key={f}><a href={url(id!, f)} target="_blank" rel="noreferrer" title={`Open ${f}`}><img src={url(id!, f, true)} alt={`${video ? 'Video' : 'Picture'} of ${who}: ${f}`} loading="lazy" />{video && <i className="play"><Icon n="play" /></i>}</a>{ask === f ? <span className="ask2"><button type="button" className="danger" onClick={() => { setAsk(null); out(f); }}>Take out</button><button type="button" onClick={() => setAsk(null)}>Keep</button></span> : <IconButton n="close" label={`Take ${f} out`} onClick={() => setAsk(f)} />}</li>)}
      {wait.map(w => <li key={w.src}><span>{video ? <video src={w.src} muted preload="metadata" /> : <img src={w.src} alt={w.file.name} />}</span><IconButton n="close" label={`Take ${w.file.name} out`} onClick={() => drop(w.src)} /></li>)}
      <li><button type="button" className="addfile" disabled={busy} onClick={() => pick.current!.click()}><Icon n="upload" /><b>{video ? 'Add videos' : 'Add pictures'}</b><small>{video ? 'MP4, WebM, MOV' : 'PNG, JPG, WebP'}, or drop here</small></button></li></ul>
    <input ref={pick} type="file" multiple hidden accept={video ? '.mp4,.webm,.mov' : '.png,.jpg,.jpeg,.webp'} aria-label={video ? 'Motion videos' : 'Reference pictures'} onChange={e => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) take(l); }} />
  </div>;
}
