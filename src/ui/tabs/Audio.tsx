// Tab "Audio": the songs and voices of this animation, and the words of the subtitles.
import { useState } from 'react';
import { CHARACTERS } from '../../../shared/catalog.mjs';
import { addCue, get, set, showSubtitles, useStore, type Selection } from '../../store';
import { Chips, clock, Icon, Search, SoundButton, Tick } from '../bits';
import { addSound, facePic } from '../editing';
import { seek } from '../playback';

type Shelf = 'sounds' | 'words';
/** Selects it and brings the playhead to it, unless it is there already. */
const go = (sel: NonNullable<Selection>, start: number, end: number) => { const t = get().time; if (t < start || t >= end) seek(start + 0.01); set({ sel, pick: null }); };
export function Audio() {
  const p = useStore(s => s.project), sel = useStore(s => s.sel), [shelf, setShelf] = useState<Shelf>('sounds'), [look, setLook] = useState(''), [over, setOver] = useState(false), q = look.trim().toLowerCase();
  const sounds = [...p.audio].sort((a, b) => a.start - b.start).filter(a => !q || a.name.toLowerCase().includes(q)), words = [...p.cues].sort((a, b) => a.start - b.start).filter(c => !q || c.text.toLowerCase().includes(q));
  const some = shelf === 'sounds' ? p.audio.length : p.cues.length, face = (k: string) => k in CHARACTERS && <img key={k} src={facePic(k)} alt="" />;
  return <>
    <div className="pbar"><Chips<Shelf> label="What to show" value={shelf} set={setShelf} options={[['sounds', `Songs and voices ${p.audio.length || ''}`], ['words', `Subtitles ${p.cues.length || ''}`]]} />
      {(some > 6 || q) && <Search value={look} set={setLook} label={shelf === 'sounds' ? 'Search sounds' : 'Search subtitles'} />}</div>
    <div className="scroll" data-over={over || undefined} onDragOver={e => { if (shelf === 'sounds' && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={e => { setOver(false); if (shelf === 'sounds' && e.dataTransfer.files.length) { e.preventDefault(); void addSound(e.dataTransfer.files[0]); } }}>
      {shelf === 'sounds' ? <ul className="list">{sounds.map(a => <li key={a.id}><button aria-pressed={sel?.id === a.id} title={a.name} onClick={() => go({ kind: 'audio', id: a.id }, a.start, a.start + a.duration)}><Icon n="sound" /><span><b>{a.name}</b><small>{clock(a.start)} · {a.duration.toFixed(1)} s</small></span><i className="heads">{a.mouths.slice(0, 3).map(face)}</i></button></li>)}</ul>
        : <ul className="list">{words.map(c => <li key={c.id}><button aria-pressed={sel?.id === c.id} title={c.text} onClick={() => go({ kind: 'cue', id: c.id }, c.start, c.end)}><Icon n="subtitle" /><span><b className={c.text ? '' : 'none'}>{c.text || 'No words yet'}</b><small>{clock(c.start)} · {(c.end - c.start).toFixed(1)} s</small></span><i className="heads">{c.who && face(c.who)}</i></button></li>)}</ul>}
      {!some && <p className="none">{shelf === 'sounds' ? 'No sound yet. Add a song or a recorded voice, or drop a file here. A character’s mouth can follow it.' : 'No subtitles yet. Add one where the playhead stands, and type Malayalam or English.'}</p>}
      {some > 0 && q && !(shelf === 'sounds' ? sounds : words).length && <p className="none">Nothing matches “{look.trim()}”.</p>}
    </div>
    <div className="pfoot">{shelf === 'sounds' ? <SoundButton className="wide">Add a song or voice</SoundButton> : <><Tick on={!p.hideSubtitles} set={showSubtitles}>Show on the picture</Tick><button className="wide" onClick={addCue}><Icon n="plus" />Add a subtitle at the playhead</button></>}</div>
  </>;
}
