// The screen YouTube: sign in once, upload a finished video (only for oneself, now, or at a planned time), and what is on the channel.
// The server does it (youtube.mjs); closing this screen does not stop an upload. Nothing becomes public without a second press.
import { useEffect, useRef, useState } from 'react';
import { Paged } from './Pager';
import { Icon, Tick } from './bits';
import { api, Failed, when } from './Instagram';
import { local, SOON } from './Planned';
import { go as open } from './route';
import { Problem, ServiceError, type Trouble } from './Trouble';

type Show = 'private' | 'public' | 'later'; type Kind = 'short' | 'film';
interface Video { file: string; size: number; modified: number; seconds: number; width: number; height: number; number: number | null }
export interface Tube { id: string; title: string; state: 'public' | 'planned' | 'private' | 'unlisted' | 'failed'; at: string | null; seconds: number; kind: Kind; views: number | null; likes: number | null; comments: number | null; kids: boolean | null; why: string | null; file: string | null; number: number | null; none: boolean; sure: boolean; link: string }
interface Job { file: string; title: string; kind: Kind; state: 'working' | 'done' | 'failed' | 'stopped'; step: 'check' | 'upload' | 'cover'; size: number; sent: number; show: Show; at: string | null; text: string | null; note: string | null; link: string | null; trouble: Trouble | null }
interface State { ready: boolean; missing: string[]; wrong: string[]; sample: boolean; signedIn: boolean; channel: { id: string; title: string } | null; why: string | null; trouble: Trouble | null; job: Job | null; open: string[]; videos: Tube[] | null; more: boolean }
interface Words { file: string; kind: Kind; from: string | null; title: string; description: string; tags: string }

const PAGES = [['upload', 'Upload'], ['videos', 'On the channel']] as const, TITLE = 100, DESCRIPTION = 5000, TAGS = 500, FULL = /-title-at-end\.mp4$/i;
const minutes = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`, nice = (v: Video) => v.file.replace(/\.mp4$/i, ''), long = (t: string) => [...t].length, updated = (m: string) => m === 'Not found' ? 'Toonloom was updated. Restart it once, then this works.' : m;
const kindOf = (v: Video): Kind => v.width <= v.height && v.seconds <= 180 ? 'short' : 'film', studio = (id: string) => `https://studio.youtube.com/video/${id}/edit`;
const there = (s: State, v: Video) => s.videos?.find(x => x.state !== 'failed' && !x.none && (x.file === v.file || (v.number != null && x.number === v.number && x.kind === kindOf(v))));
const weigh = (t: string) => { const l = [...new Set(t.split(/[,\n]/).map(x => x.trim().replace(/^#/, '')).filter(Boolean))]; return l.reduce((n, x) => n + long(x) + (/\s/.test(x) ? 2 : 0), Math.max(0, l.length - 1)); }; // as YouTube counts them
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return local(d); };

let carried: string | undefined; // a time on its way here from the calendar
export const planVideo = (at: string, file?: string) => { carried = at; open('youtube', 'upload', file); };

export function YouTube({ page: wanted, about }: { page?: string; about?: string }) {
  const page = wanted === 'videos' ? 'videos' : 'upload', [s, setS] = useState<State | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [time] = useState(() => { const t = carried; carried = undefined; return t; });
  const call = async (path = '', body?: unknown) => { setBusy(true); try { const x = await api<State>('youtube' + path, body ? 'POST' : 'GET', body); setS(old => x.videos || !old ? x : { ...x, videos: old.videos, more: old.more }); setError(''); return true; } catch (e) { setError(updated((e as Error).message)); return false; } finally { setBusy(false); } };
  useEffect(() => { void call(); }, []);
  const running = s?.job?.state === 'working'; useEffect(() => { if (!running) return; const t = setInterval(() => void api<State>('youtube?brief').then(x => { setS(old => old && { ...old, job: x.job, open: x.open }); if (x.job?.state !== 'working') void call('?fresh'); }, () => {}), 1000); return () => clearInterval(t); }, [running]);
  const signIn = async () => { setBusy(true); try { location.href = (await api<{ url: string }>('youtube/signin', 'POST', {})).url; } catch (e) { setError((e as Error).message); setBusy(false); } };
  const key = s?.trouble?.kind === 'key' || s?.trouble?.kind === 'permission';
  return <div className="stats"><h1>YouTube</h1>
    {s?.signedIn && <div className="shead"><nav className="switch pages" aria-label="Pages of YouTube">{PAGES.map(([k, n]) => <button key={k} aria-pressed={page === k} onClick={() => open('youtube', k)}>{n}{k === 'upload' && running && <i className="dot" title="A video is being uploaded" />}</button>)}</nav><span className="space" /><small>Channel: <b>{s.channel?.title}</b></small><button className="link" disabled={busy || running} onClick={() => void call('/signout', {})}>Sign out</button></div>}
    <div className="ipage">
      {!s ? error ? <Failed text={error} again={() => void call()} /> : <p className="none" role="status">Asking YouTube…</p>
        : !s.ready ? <Setup s={s} again={() => void call()} busy={busy} />
        : !s.signedIn ? <section className="splain"><h3>Connect your channel</h3>{s.trouble ? <ServiceError t={s.trouble} /> : s.why && <p className="missed" role="alert">{s.why}</p>}<p>Sign in with Google, choose the channel of the show, and allow Toonloom to manage your YouTube videos. Your password stays with Google; Toonloom never sees it.</p><p>Google may say that it has not checked this app. It is your own app: press <b>Advanced</b>, then the line that goes on to it. If Google says <code>client_user_mismatch</code>, the project is a “Personal” one; then make a new one of the type External (README, “YouTube”).</p>{error && <Problem text={error} />}<button className="primary" disabled={busy} onClick={() => void signIn()}>Sign in with Google</button></section>
        : <>{s.sample && <p className="missed" role="note"><b>This is a test.</b> Nothing goes to the real YouTube.</p>}
          {s.trouble ? <ServiceError t={s.trouble} busy={busy} again={key ? () => void signIn() : () => void call('?fresh')} label={key ? 'Sign in with Google' : 'Try again'} /> : s.why && <p className="missed" role="alert">{s.why}</p>}
          {page === 'upload' ? <Upload s={s} first={about} time={time} call={call} error={error} busy={busy} /> : <Videos s={s} call={call} error={error} busy={busy} />}</>}
    </div>
  </div>;
}
type Call = (path?: string, body?: unknown) => Promise<boolean>;

function Upload({ s, first, time, call, error, busy }: { s: State; first?: string; time?: string; call: Call; error: string; busy: boolean }) {
  const [videos, setVideos] = useState<Video[] | null>(null), [failed, setFailed] = useState(''), [file, setFile] = useState(first ?? ''), [w, setW] = useState<Words | null>(null), [title, setTitle] = useState(''), [description, setDescription] = useState(''), [tags, setTags] = useState(''), [show, setShow] = useState<Show>(time ? 'later' : s.videos?.length ? 'later' : 'private'), [at, setAt] = useState(time && Date.parse(time) > Date.now() + SOON ? local(time) : tomorrow()), [kids, setKids] = useState(true), [ai, setAi] = useState(false), [cover, setCover] = useState<number | null>(null), [sure, setSure] = useState(false), [hidden, setHidden] = useState(s.job?.state !== 'working'), film = useRef<HTMLVideoElement>(null);
  const load = () => { setFailed(''); api<Video[]>('videos').then(l => { setVideos(l); setFile(f => f || s.job?.state === 'working' && s.job.file || next(s, l) || l[0]?.file || ''); }, e => setFailed(e.message)); }; useEffect(load, []);
  useEffect(() => { if (!file) return; let on = true; setW(null); setCover(null); setSure(false); api<Words>('youtube/words/' + encodeURIComponent(file)).then(x => { if (!on) return; setW(x); setTitle(x.title); setDescription(x.description); setTags(x.tags); }, e => { if (on) setFailed(e.message); }); return () => { on = false; }; }, [file]);
  const job = s.job; if (job && !hidden) return <Progress job={job} stop={() => void call('/stop', {})} next={() => { setHidden(true); setSure(false); if (job.state === 'done' && videos) setFile(next(s, videos, job.file) || file); }} />;
  if (!videos) return failed ? <Failed text={failed} again={load} /> : <p className="none" role="status">Looking for your videos… The first time this can take a moment.</p>; if (!videos.length) return <p className="none">There are no videos yet. Export one first.</p>;
  const v = videos.find(x => x.file === file), here = v && there(s, v), broken = s.open.includes(file), heavy = weigh(tags), early = show === 'later' && (!at || new Date(at).getTime() < Date.now() + SOON);
  const wrong = !v ? 'Choose a video.' : here ? 'This story is on your channel already.' : !title.trim() ? 'The video needs a title.' : long(title.trim()) > TITLE ? 'The title is too long.' : long(description.trim()) > DESCRIPTION ? 'The description is too long.' : /[<>]/.test(title + description) ? 'YouTube does not take the signs < and >.' : heavy > TAGS ? 'The tags are too long.' : early ? 'Choose a time at least 10 minutes from now.' : null;
  const send = async () => { setSure(false); if (await call('/upload', { file, title, description, tags, show, kids, ai, cover, ...(show === 'later' ? { at: new Date(at).toISOString() } : {}) })) setHidden(false); };
  const free = (x: Video) => !there(s, x), by = (a: Video, b: Video) => (a.number ?? 0) - (b.number ?? 0), groups: [string, Video[]][] = [['Episodes, not on YouTube yet', videos.filter(x => FULL.test(x.file) && free(x)).sort(by)], ['On the channel already', videos.filter(x => FULL.test(x.file) && !free(x)).sort(by)], ['Other wide videos', videos.filter(x => !FULL.test(x.file) && x.width > x.height)], ['Other tall videos', videos.filter(x => !FULL.test(x.file) && x.width <= x.height)]];
  return <div className="sall flat"><div className="desk2">
    <div className="film">{v && <video key={file} ref={film} src={'/api/exports/' + file + '#t=0.1'} controls playsInline preload="metadata" />}
      <button disabled={!v} onClick={() => setCover(Math.round((film.current?.currentTime ?? 0) * 10) / 10)}><Icon n="camera" /> Use this moment as cover</button><small>{cover == null ? 'Cover: YouTube chooses one. Stop the video at a good moment and press the button to choose it yourself.' : <>Cover: {minutes(Math.floor(cover))}.{Math.round(cover * 10) % 10} <button className="link" onClick={() => setCover(null)}>Let YouTube choose</button></>}</small></div>
    <div className="paper">
      <label className="pickone"><span>Video</span><select value={file} onChange={e => setFile(e.target.value)}>{groups.map(([name, l]) => l.length > 0 && <optgroup key={name} label={name}>{l.map(x => <option key={x.file} value={x.file}>{nice(x)} ({minutes(x.seconds)})</option>)}</optgroup>)}</select></label>
      {v && <small>{kindOf(v) === 'short' ? 'YouTube will show it as a Short, because it is upright and not longer than 3 minutes.' : v.width <= v.height ? 'It is upright but longer than 3 minutes, so YouTube will show it as a normal video.' : 'YouTube will show it as a normal video.'}</small>}
      {here && <p className="missed">This story is on your channel already: “{here.title}”. <a href={here.link} target="_blank" rel="noreferrer">Open it</a> If that is another video, say so on the page <button className="link" onClick={() => open('youtube', 'videos')}>On the channel</button>.</p>}
      {broken && <p className="missed" role="alert">The last upload of this video was not finished. With the same texts it goes on where it stopped. Toonloom looks first, so it never appears twice.</p>}
      <label htmlFor="yttitle">Title</label><input id="yttitle" type="text" value={title} onChange={e => setTitle(e.target.value)} /><small data-bad={long(title) > TITLE || undefined}>{long(title)} of {TITLE} characters</small>
      <label htmlFor="ytabout">Description</label><textarea id="ytabout" rows={9} value={description} onChange={e => setDescription(e.target.value)} /><small data-bad={long(description) > DESCRIPTION || undefined}>{long(description)} of {DESCRIPTION} characters.{w && (w.from ? <> The texts come from <code>{w.from}</code>.</> : ' There are no texts for this video in the folder posts yet.')}</small>
      <label htmlFor="yttags">Tags, with commas between them</label><textarea id="yttags" rows={3} value={tags} onChange={e => setTags(e.target.value)} /><small data-bad={heavy > TAGS || undefined}>{heavy} of {TAGS} characters</small>
      <Tick on={kids} set={setKids}>Made for kids <small className="fine">The show is for children up to 5, so this should stay on. YouTube then switches off comments and some other functions for the video.</small></Tick>
      <Tick on={ai} set={setAi}>Say that it has altered or synthetic content <small className="fine">YouTube asks for it when something looks or sounds real but is not. You decide.</small></Tick>
      <div className="whenrow"><span id="ytwhen">Who sees it</span><div className="switch" role="group" aria-labelledby="ytwhen">{([['private', 'Only me'], ['public', 'Everybody, now'], ['later', 'Everybody, later']] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => { setShow(k); setSure(false); }}>{n}</button>)}</div>
        {show === 'later' && <input type="datetime-local" aria-label="Day and time" value={at} min={local(Date.now() + SOON)} onChange={e => { setAt(e.target.value); setSure(false); }} />}</div>
      <small>{show === 'private' ? 'It lies on your channel, and only you can see it. Later you can make it public on the page “On the channel”.' : show === 'later' ? 'It is uploaded now and stays private until then. YouTube itself makes it public, also while this computer is off.' : 'It becomes public as soon as YouTube has prepared it.'}</small>
      {error && <Problem text={error} />}{failed && <Problem text={failed} />}
      {sure ? <div className="missed" role="alertdialog" aria-label="Upload it?"><b>{show === 'later' ? `Plan it for ${when(at)}?` : 'Make it public now?'}</b> “{title.trim()}” {show === 'later' ? 'then becomes public on YouTube by itself. Until then you can change the time.' : 'can be seen by everybody on YouTube.'}<div className="dfoot"><button onClick={() => setSure(false)}>Not yet</button><button className="primary" autoFocus disabled={busy} onClick={() => void send()}>{show === 'later' ? 'Yes, plan it' : 'Yes, make it public'}</button></div></div>
        : <div className="dfoot">{wrong && !here && <small>{wrong}</small>}<button className="primary" disabled={Boolean(wrong) || busy || !w} onClick={() => show === 'private' ? void send() : setSure(true)}><Icon n="upload" /> {show === 'private' ? 'Upload, only for me' : show === 'later' ? 'Plan it…' : 'Upload to YouTube…'}</button></div>}
    </div></div></div>;
}
/** The oldest episode that is not on the channel yet. */
const next = (s: State, l: Video[], but?: string) => l.filter(v => FULL.test(v.file) && v.file !== but && !there(s, v)).sort((a, b) => (a.number ?? 0) - (b.number ?? 0))[0]?.file;

function Progress({ job, stop, next }: { job: Job; stop: () => void; next: () => void }) {
  if (job.state === 'done') return <div className="splain" role="status"><h3>{job.show === 'public' ? 'It is on YouTube' : job.show === 'later' && job.at ? `It is planned for ${when(job.at)}` : 'It is on YouTube, and only you can see it'}</h3><p>{job.title}</p>{job.note && <p className="missed">{job.note}</p>}<p className="none">YouTube may need a few minutes until the video plays in full quality.</p><div className="dfoot">{job.link && <a className="button primary" href={job.link} target="_blank" rel="noreferrer">Open on YouTube</a>}<button onClick={() => open('youtube', 'videos')}>On the channel</button><button onClick={next}>Upload another video</button></div></div>;
  if (job.state === 'failed' && job.trouble) return <ServiceError t={job.trouble} again={next} label="Back to the video" />;
  if (job.state !== 'working') return <div className="splain" role="alert"><h3>{job.state === 'stopped' ? 'Stopped' : 'It did not work'}</h3><p>{job.text}</p><button className="primary" onClick={next}>Back</button></div>;
  const part = job.size ? Math.min(100, Math.floor(job.sent / job.size * 100)) : 0;
  return <div className="splain"><h3>{job.step === 'check' ? 'Looking at your channel…' : job.step === 'cover' ? 'Setting the cover…' : `Uploading, ${part} %`}</h3><p>{job.title}</p>{job.step === 'upload' ? <progress max={100} value={part} aria-label="Uploaded" /> : <progress aria-label="Working" />}<p className="none">{job.step === 'cover' ? 'The video is there already. For a Short, YouTube takes the cover only when it has prepared the video; this can take some minutes.' : `${Math.round(job.size / 1e6)} MB. You may go to another page, but keep Toonloom running.`}</p><button onClick={stop}>{job.step === 'cover' ? 'Leave the cover to YouTube' : 'Stop'}</button></div>;
}

const NAMES: Record<Tube['state'], string> = { public: 'Public', planned: 'Planned', private: 'Only you', unlisted: 'With the link', failed: 'Not taken' };
function Videos({ s, call, error, busy }: { s: State; call: Call; error: string; busy: boolean }) {
  const [mine, setMine] = useState<{ id: string; what: 'time' | 'now' | 'match' } | null>(null), [films, setFilms] = useState<Video[]>([]); useEffect(() => { api<Video[]>('videos').then(setFilms, () => {}); }, []);
  const act = async (path: string, body: unknown) => { if (await call(path, body)) setMine(null); }, l = s.videos; if (!l) return error ? <Problem text={error} /> : null;
  const ahead = l.filter(v => v.state === 'planned').sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!)), rest = l.filter(v => v.state !== 'planned');
  const row = (v: Tube) => { const what = mine?.id === v.id ? mine.what : null, set = (k: 'time' | 'now' | 'match') => setMine(what === k ? null : { id: v.id, what: k }), waits = v.state !== 'public' && v.state !== 'failed'; return <li key={v.id}>
    <time dateTime={v.at ?? undefined}>{v.at ? when(v.at) : ''}</time>
    <div><b>{v.title}<i className="tag" data-state={v.state === 'public' ? 'posted' : v.state}>{NAMES[v.state]}</i></b><small>{v.kind === 'short' ? 'Short' : 'Video'}{v.seconds > 0 && `, ${minutes(v.seconds)}`}{v.number ? `, Episode ${v.number}` : ''}{v.state === 'public' && v.views != null && `. ${v.views.toLocaleString('en-IN')} views${v.likes != null ? `, ${v.likes.toLocaleString('en-IN')} likes` : ''}`}{v.kids === false && <span className="warnline">. Not marked as made for kids</span>}</small>{v.why && <small className="warnline">{v.why}</small>}</div>
    <div className="acts">{waits && <><button disabled={busy} aria-expanded={what === 'time'} onClick={() => set('time')}>{v.state === 'planned' ? 'Change the time…' : 'Plan it…'}</button><button disabled={busy} aria-expanded={what === 'now'} onClick={() => set('now')}>Make public…</button></>}{!(v.sure && v.file) && <button disabled={busy} aria-expanded={what === 'match'} onClick={() => set('match')}>Which video is it?</button>}<a className="button" href={v.link} target="_blank" rel="noreferrer">Open</a><a className="button" href={studio(v.id)} target="_blank" rel="noreferrer" title="Change the texts, or delete the video, in YouTube Studio">Studio</a></div>
    {what === 'time' && <When first={v.state === 'planned' ? v.at! : tomorrow()} planned={v.state === 'planned'} busy={busy} close={() => setMine(null)} save={at => void act('/change', { id: v.id, show: 'later', at })} off={() => void act('/change', { id: v.id, show: 'private' })} />}
    {what === 'now' && <div className="missed more" role="alertdialog" aria-label="Make it public?"><b>Make it public now?</b> “{v.title}” can then be seen by everybody on YouTube.<div className="dfoot"><button onClick={() => setMine(null)}>Not yet</button><button className="primary" autoFocus disabled={busy} onClick={() => void act('/change', { id: v.id, show: 'public' })}>Yes, make it public</button></div></div>}
    {what === 'match' && <div className="paper more"><label className="pickone"><span>This is</span><select autoFocus defaultValue="" disabled={busy} onChange={e => e.target.value && void act('/match', { id: v.id, file: e.target.value === '-' ? null : e.target.value })}><option value="" disabled>Choose the video…</option><option value="-">None of my episodes</option>{films.filter(f => FULL.test(f.file) || f.width > f.height).sort((a, b) => (a.number ?? 999) - (b.number ?? 999)).map(f => <option key={f.file} value={f.file}>{nice(f)} ({minutes(f.seconds)})</option>)}</select></label></div>}
  </li>; };
  return <div className="sall flat" aria-busy={busy}>{error && <Problem text={error} />}
    <section><div className="shead"><h3>What is planned</h3><span className="space" /><button onClick={() => open('calendar')}>Open the calendar</button><button onClick={() => open('youtube', 'upload')}><Icon n="upload" /> Upload a video…</button></div>{ahead.length ? <><p className="none">YouTube makes these public on time, also while this computer is off.</p><Paged id="youtube-ahead" name="What is planned" list={ahead} size={10}>{part => <ol className="days plans">{part.map(row)}</ol>}</Paged></> : <p className="none">Nothing is planned.</p>}</section>
    <section><div className="shead"><h3>On the channel</h3><span className="space" /><button disabled={busy} onClick={() => void call('?fresh')}>Refresh</button></div>{rest.length ? <Paged id="youtube-channel" name="On the channel" list={rest} size={10}>{part => <ul className="days plans">{part.map(row)}</ul>}</Paged> : <p className="none">There is nothing on the channel yet.</p>}{s.more && <p className="none">Only the newest 200 videos are shown.</p>}</section>
  </div>;
}
/** Another day and time for a planned video. Also used by the calendar. */
export function When({ first, planned = true, save, off, close, busy }: { first: string; planned?: boolean; save: (at: string) => void; off?: () => void; close: () => void; busy: boolean }) {
  const [at, setAt] = useState(local(first)), early = !at || new Date(at).getTime() < Date.now() + SOON, same = planned && at === local(first);
  return <div className="paper more"><label className="pickone"><span>Day and time</span><input type="datetime-local" autoFocus value={at} min={local(Date.now() + SOON)} onChange={e => setAt(e.target.value)} /></label><div className="dfoot">{early && !same && <small>Choose a time at least 10 minutes from now.</small>}{planned && off && <button disabled={busy} onClick={off}>Take the time away, keep it private</button>}<button onClick={close}>Leave it</button><button className="primary" disabled={busy || early || same} onClick={() => save(new Date(at).toISOString())}>{planned ? 'Save the new time' : 'Plan it'}</button></div></div>;
}

const Setup = ({ s, again, busy }: { s: State; again: () => void; busy: boolean }) => <section className="splain">
  <h3>YouTube is not set up yet</h3>
  <p>Google wants to know which app uploads the videos. So you make a key of your own once. It costs nothing.</p>
  <ol>
    <li>Make <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer">a new project</a> in the Google Cloud console, for example <code>toonloom</code>.</li>
    <li>In this project, open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer">YouTube Data API v3</a> and press <b>Enable</b>.</li>
    <li>Open <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noreferrer">Google Auth Platform</a> and press <b>Get started</b>. As audience choose <b>External</b>, not Personal: a personal project lets in only the account that made it, and a channel often has an account of its own.</li>
    <li>Under <a href="https://console.cloud.google.com/auth/audience" target="_blank" rel="noreferrer">Audience</a>, press <b>Publish app</b>, so that it is “In production”. In “Testing” the sign-in runs out after 7 days.</li>
    <li>Under <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noreferrer">Clients</a>, make a client of the type <b>Desktop app</b>. Put its two values into the file <code>.env</code> of Toonloom, after <code>YT_CLIENT_ID=</code> and <code>YT_CLIENT_SECRET=</code>. Keep them to yourself.</li>
  </ol>
  <p>{s.wrong.length > 0 ? <>Not right yet: <code>{s.wrong.join(', ')}</code></> : <>Still empty: <code>{s.missing.join(', ')}</code></>}</p>
  <button disabled={busy} onClick={again}>Check again</button>
</section>;
