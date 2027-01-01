// The asset library: a rail with four tabs, and one panel that shows only the chosen one.
import { Icon, IconButton, Splitter } from './bits';
import { arrange, showPanel, START, useArrangement, useLayout, type Tab } from './layout';
import { Actions } from './tabs/Actions';
import { Audio } from './tabs/Audio';
import { Characters } from './tabs/Characters';
import { Scenes } from './tabs/Scenes';

const TABS: { k: Tab; name: string; icon: string; about: string }[] = [
  { k: 'scenes', name: 'Scenes', icon: 'scene', about: 'Scenes, places and things' },
  { k: 'characters', name: 'Characters', icon: 'friend', about: 'Who is in the scene' },
  { k: 'actions', name: 'Actions', icon: 'action', about: 'What a character does' },
  { k: 'audio', name: 'Audio', icon: 'sound', about: 'Songs, voices and subtitles' },
];
export function Library({ write }: { write: () => void }) {
  const tab = useLayout(s => s.tab), { lib, full, phone, narrow } = useArrangement(), fixed = phone || (full && !narrow);
  const now = TABS.find(t => t.k === tab)!;
  const turn = (e: React.KeyboardEvent) => { const by = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!by) return; e.preventDefault(); e.stopPropagation(); const k = TABS[(TABS.indexOf(now) + by + TABS.length) % TABS.length].k; arrange({ tab: k }); document.getElementById('tab-' + k)?.focus(); };
  return <>
    <nav className="rail" role="tablist" aria-label="Library" aria-orientation="vertical" onKeyDown={turn}>
      {TABS.map(t => <button key={t.k} id={'tab-' + t.k} role="tab" aria-selected={lib && tab === t.k} aria-controls="library" tabIndex={tab === t.k ? 0 : -1} title={t.about}
        onClick={() => { if (lib && tab === t.k && !fixed) showPanel('lib', false); else { arrange({ tab: t.k }); showPanel('lib', true); } }}><Icon n={t.icon} s={18} /><span>{t.name}</span></button>)}
    </nav>
    {lib && <aside className="library" id="library" role="tabpanel" aria-labelledby={'tab-' + tab}>
      <div className="phead"><h2>{now.name}</h2><button className="write" onClick={write} title="Type or paste a story, in English or Malayalam, and it becomes a scene"><Icon n="write" s={14} />Write a scene</button>{!fixed && <IconButton n="closeleft" label="Close the library" onClick={() => showPanel('lib', false)} />}</div>
      {tab === 'scenes' ? <Scenes /> : tab === 'characters' ? <Characters /> : tab === 'actions' ? <Actions /> : <Audio />}
      {!full && !narrow && <Splitter side="right" label="Width of the library" min={232} max={() => Math.min(620, innerWidth * 0.36)} set={libW => arrange({ libW })} reset={() => arrange({ libW: START.libW })} />}
    </aside>}
  </>;
}
