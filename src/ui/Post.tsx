// The page Post: puts a finished video on Instagram as a Reel. The server does it (posting.mjs);
// closing this screen does not stop it. Nothing is posted without the last, second press. With a time it
// goes to the publisher on the server instead, which posts it then (page Planned).
import { useEffect, useRef, useState } from 'react';
import { Icon, Tick } from './bits';
import { api, Copy, Failed, when, type Go } from './Instagram';
import { local, SOON } from './Planned';
import { Problem, ServiceError, type Trouble } from './Trouble';

interface Video { file: string; size: number; modified: number; seconds: number; width: number; height: number; number: number | null }
interface Job { file: string; state: 'working' | 'done' | 'failed' | 'stopped'; step: 'check' | 'upload' | 'prepare' | 'publish' | 'hand'; at: string | null; since: number; size: number; text: string | null; link: string | null; trouble?: Trouble | null }
interface Entry { file: string; state: string; link: string | null; at: string | null }
interface State { instagram: 'on' | 'off' | 'error'; why: string | null; sample: boolean; bucket: { ready: boolean; name: string | null; missing: string[]; wrong: string[] }; twin: boolean; job: Job | null; posted: Entry[] }
interface Words { title: string | null; caption: string; ideas: { text: string; english: string }[]; comment: string | null }
const STEPS: [Job['step'], string][] = [['check', 'Checking'], ['upload', 'Into the bucket'], ['prepare', 'Instagram fetches and prepares it'], ['publish', 'Going public']], LATER: [Job['step'], string][] = [['check', 'Checking'], ['upload', 'Into the bucket'], ['hand', 'Giving it to the publisher']], MOST = 2200;
/** Tomorrow at ten, when nothing better is known. */
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return local(d); };
const FULL = /-title-at-end\.mp4$/i, nice = (v: Video) => v.file.replace(/\.mp4$/i, ''), minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function Post({ go, first, words, time, working }: { go: Go; first?: string; words?: string; time?: string; working: (on: boolean) => void }) {
  const [state, setState] = useState<State | null>(null), [videos, setVideos] = useState<Video[] | null>(null), [file, setFile] = useState(first ?? ''), [w, setW] = useState<Words | null>(null), [caption, setCaption] = useState(words ?? ''), [cover, setCover] = useState(0), [feed, setFeed] = useState(true), [ai, setAi] = useState(false), [sure, setSure] = useState(false), [later, setLater] = useState(Boolean(time)), [at, setAt] = useState(time && Date.parse(time) > Date.now() + SOON ? local(time) : tomorrow()), [error, setError] = useState(''), [hidden, setHidden] = useState(false), given = useRef(words), film = useRef<HTMLVideoElement>(null);
  const read = () => api<State>('post').then(s => { setState(s); working(s.job?.state === 'working'); return s; });
  const load = () => { setError(''); Promise.all([read(), api<Video[]>('videos')]).then(([s, l]) => { if (!s.twin) setLater(false); setVideos(l); setFile(f => f || s.job?.state === 'working' && s.job.file || l.filter(v => FULL.test(v.file) && !taken(s, v)).sort((a, b) => (a.number ?? 0) - (b.number ?? 0))[0]?.file || l[0]?.file || ''); }).catch(e => setError(e.message)); };
  useEffect(load, []);
  const job = state?.job, running = job?.state === 'working';
  useEffect(() => { if (!running) return; const t = setInterval(() => { read().catch(() => {}); }, 1500); return () => clearInterval(t); }, [running]);
  useEffect(() => { if (!file) return; let on = true; setW(null); setCover(0); setSure(false); api<Words>('videos/' + encodeURIComponent(file)).then(x => { if (!on) return; setW(x); if (given.current == null) setCaption(x.caption); given.current = undefined; }).catch(() => {}); return () => { on = false; }; }, [file]);
  if (!state || !videos) return error ? <Failed text={error} again={load} /> : <p className="none" role="status">Looking for your videos… The first time this can take a moment.</p>;
  if (state.instagram !== 'on') return <div className="splain"><h3>Instagram is not connected yet</h3><p>{state.why ?? 'It needs an access token. The page Statistics says how to get one.'}</p><button className="primary" onClick={() => go({ page: 'stats' })}>Open Statistics</button></div>;
  if (!videos.length) return <p className="none">There are no videos yet. Export one first.</p>;

  if (job && !hidden && (running || job.file === file)) return <Progress job={job} comment={job.file === file ? w?.comment ?? null : null} go={go} stop={() => void api<State>('post/cancel', 'POST').then(setState, e => setError(e.message))} error={error} next={() => { setHidden(true); setSure(false); setError(''); void read(); if (job.state === 'done') { const l = videos.filter(v => FULL.test(v.file) && !taken(state, v)).sort((a, b) => (a.number ?? 0) - (b.number ?? 0)); if (l[0]) setFile(l[0].file); } }} />;

  const v = videos.find(x => x.file === file), was = v && isPosted(state, v), waits = v && state.posted.find(p => p.state === 'planned' && alike(p.file, v)), away = v && state.posted.find(p => p.state === 'elsewhere' && alike(p.file, v)), open = v && state.posted.find(p => p.state === 'sending' && alike(p.file, v)), tags = (caption.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).length, left = MOST - caption.length, line = caption.split('\n')[0];
  const wrong = !v ? 'Choose a video.' : was ? 'This story is on Instagram already.' : waits ? 'This story is planned already.' : away ? 'This story is planned in the Instagram app.' : v.seconds < 3 || v.seconds > 900 ? 'A Reel must be between 3 seconds and 15 minutes long.' : left < 0 ? 'The caption is too long.' : tags > 30 ? 'Instagram takes 30 hashtags at most.' : !later ? null : !at || new Date(at).getTime() < Date.now() + SOON ? 'Choose a time at least 10 minutes from now.' : caption.replace(/\s+/g, '').length < 10 ? 'A planned reel needs a caption.' : open ? 'First find out how the last try ended.' : null;
  const note = async (path: string, body: unknown) => { setError(''); setSure(false); setHidden(true); try { await api(path, 'PUT', body); await read(); } catch (e) { setError((e as Error).message === 'Not found' ? 'Toonloom was updated. Restart it once, then this works.' : (e as Error).message); } };
  const send = async () => { setError(''); setSure(false); setHidden(false); try { const s = await api<State>('post', 'POST', { file, caption, cover, feed, ai, ...(later ? { at: new Date(at).toISOString() } : {}) }); setState(s); working(true); } catch (e) { setHidden(true); setError((e as Error).message); } };
  const groups: [string, Video[]][] = [['Episodes, not posted yet', videos.filter(x => FULL.test(x.file) && !taken(state, x)).sort((a, b) => (a.number ?? 0) - (b.number ?? 0))], ['Planned', videos.filter(x => FULL.test(x.file) && !isPosted(state, x) && taken(state, x))], ['On Instagram already', videos.filter(x => FULL.test(x.file) && isPosted(state, x))], ['Other tall videos', videos.filter(x => !FULL.test(x.file) && x.height > x.width)], ['Wide videos (Instagram shows them small)', videos.filter(x => !FULL.test(x.file) && x.height <= x.width)]];
  return <div className="sall flat">
    {state.sample && <p className="missed" role="note"><b>This is a test.</b> Nothing goes to the real Instagram.</p>}
    {!state.bucket.ready && <Bucket b={state.bucket} again={() => void read()} />}
    <div className="desk2">
      <div className="film">{v && <video key={file} ref={film} src={'/api/exports/' + file + '#t=0.1'} controls playsInline preload="metadata" />}
        <button disabled={!v} onClick={() => setCover(Math.round((film.current?.currentTime ?? 0) * 10) / 10)}><Icon n="camera" /> Use this moment as cover</button><small>Cover: {minutes(cover)}{cover === 0 ? ', the first picture. Stop the video at a better one and press the button.' : `.${Math.round(cover * 10) % 10}`}</small></div>
      <div className="paper">
        <label className="pickone"><span>Video</span><select value={file} onChange={e => { given.current = undefined; setFile(e.target.value); }}>{groups.map(([name, l]) => l.length > 0 && <optgroup key={name} label={name}>{l.map(x => <option key={x.file} value={x.file}>{nice(x)} ({minutes(x.seconds)})</option>)}</optgroup>)}</select></label>
        {was && <p className="missed">This story is on Instagram already{was.at && `, since ${when(was.at)}`}.{was.link && <> <a href={was.link} target="_blank" rel="noreferrer">Open it</a></>} If that is wrong, take away the tick on the page Strategy.</p>}
        {waits && <p className="missed">This story is planned{waits.at && ` for ${when(waits.at)}`}. <button onClick={() => go({ page: 'planned' })}>Open Planned</button></p>}
        {away && <p className="missed">You planned this story in the Instagram app, so it is not planned here again: it would appear twice. <button onClick={() => void note('posted', { file: away.file, on: false })}>That is not so any more</button></p>}
        {v && !was && !waits && !away && !open && <p className="none">Planned in the Instagram app already? Toonloom cannot see that. <button onClick={() => void note('elsewhere', { file })}>Yes, it is planned there</button></p>}
        {open && <p className="missed" role="alert">The last try ended without a clear answer. Look on Instagram first. When you post it again, Toonloom checks before it does anything.</p>}
        <label htmlFor="caption">Caption</label><textarea id="caption" rows={10} value={caption} onChange={e => setCaption(e.target.value)} placeholder="What should stand below the video?" />
        <small data-bad={left < 0 || undefined}>{left < 0 ? `${-left} characters too many` : `${caption.length} of ${MOST} characters`}, {tags} {tags === 1 ? 'hashtag' : 'hashtags'}.{line.length > 100 && ' The first line is long: people see only about 100 characters before “more”.'}</small>
        {w && w.ideas.length > 0 && <div className="chips">{w.ideas.map((c, i) => <button key={i} title={c.english} onClick={() => setCaption(c.text)}>Caption {i + 1} from the assessment</button>)}</div>}
        <Tick on={feed} set={setFeed}>Show it in the feed too, not only under Reels</Tick>
        <Tick on={ai} set={setAi}>Add Instagram’s label “AI info” <small className="fine">Instagram asks for it when pictures or voices sound real but were made with AI. The voices of the show come from ElevenLabs. You decide.</small></Tick>
        <div className="whenrow"><span id="whenlabel">When</span><div className="switch" role="group" aria-labelledby="whenlabel"><button type="button" aria-pressed={!later} onClick={() => { setLater(false); setSure(false); }}>Now</button><button type="button" aria-pressed={later} onClick={() => { setLater(true); setSure(false); }}>Later</button></div>
          {later && state.twin && <input type="datetime-local" aria-label="Day and time" value={at} min={local(Date.now() + SOON)} onChange={e => { setAt(e.target.value); setSure(false); }} />}</div>
        {later && (state.twin ? <small>The publisher on the server posts it then, also while this computer is off. It begins at this time; a few minutes later the reel is public.</small> : <p className="missed">For this the publisher on the server is needed, and it is not set up yet. <button onClick={() => go({ page: 'planned' })}>How to set it up</button></p>)}
        {error && <Problem text={error} />}
        {sure && later ? <div className="missed" role="alertdialog" aria-label="Plan it?"><b>Plan it for {when(at)}?</b> “{w?.title ?? file}” then becomes public on Instagram by itself. Until then you can change it or take it away on the page Planned. Have you planned the same video somewhere else, for example in the Instagram app? Then it would appear twice.<div className="dfoot"><button onClick={() => setSure(false)}>Not yet</button><button className="primary" autoFocus onClick={() => void send()}>Yes, plan it</button></div></div>
          : sure ? <div className="missed" role="alertdialog" aria-label="Post it now?"><b>Post it now?</b> “{w?.title ?? file}” becomes public on Instagram at once. {!caption.trim() && 'There is no caption. '}Have you planned the same video somewhere else, for example in the Instagram app? Then it would appear twice.<div className="dfoot"><button onClick={() => setSure(false)}>Not yet</button><button className="primary" autoFocus onClick={() => void send()}>Yes, post it now</button></div></div>
          : <div className="dfoot">{wrong && !was && <small>{wrong}</small>}<button className="primary" disabled={Boolean(wrong) || !state.bucket.ready || (later && !state.twin)} onClick={() => setSure(true)}><Icon n="upload" /> {later ? 'Plan it…' : 'Post on Instagram…'}</button></div>}
      </div>
    </div>
  </div>;
}
const number = (f: string) => Number(/^minnu-(?:episode|short)-0*(\d+)-/i.exec(f)?.[1] ?? 0) || null, alike = (f: string, v: Video) => f === v.file || (v.number != null && number(f) === v.number);
const isPosted = (s: State, v: Video) => s.posted.find(p => p.state === 'posted' && alike(p.file, v));

/** On Instagram, or planned: not one of those that still wait for a decision. */
const taken = (s: State, v: Video) => s.posted.some(p => (p.state === 'posted' || p.state === 'planned' || p.state === 'elsewhere') && alike(p.file, v));

function Progress({ job, go, stop, next, comment, error }: { job: Job; go: Go; stop: () => void; next: () => void; comment: string | null; error: string }) {
  const steps = job.at ? LATER : STEPS, at = steps.findIndex(([k]) => k === job.step);
  if (job.state === 'done' && job.at) return <div className="splain" role="status"><h3>It is planned for {when(job.at)}</h3><p><code>{job.file}</code></p><p>The publisher has the video and posts it then. This computer may be off.</p><div className="dfoot"><button className="primary" onClick={() => go({ page: 'planned' })}>See what is planned</button><button onClick={next}>Plan another video</button></div></div>;
  if (job.state === 'done') return <div className="splain" role="status"><h3>It is on Instagram</h3><p><code>{job.file}</code></p>{comment && <><p>Now write the first comment and pin it:</p><blockquote>{comment}</blockquote><Copy text={comment} /></>}<p className="none">Answer the first comments today. The numbers come in one or two days, on the page Statistics.</p><div className="dfoot">{job.link && <a className="button primary" href={job.link} target="_blank" rel="noreferrer">Open on Instagram</a>}<button onClick={next}>Post another video</button></div></div>;
  if (job.state === 'failed' && job.trouble) return <ServiceError t={job.trouble} again={next} label="Back to the post" />;
  if (job.state !== 'working') return <div className="splain" role="alert"><h3>{job.state === 'stopped' ? 'Stopped' : 'It did not work'}</h3><p>{job.text}</p><button className="primary" onClick={next}>Back</button></div>;
  return <div className="splain"><h3>{job.at ? 'Planning…' : 'Posting…'}</h3><p><code>{job.file}</code> ({Math.round(job.size / 1e6)} MB)</p><ol className="way">{steps.map(([k, name], i) => <li key={k} data-state={i < at ? 'done' : i === at ? 'now' : undefined} aria-current={i === at ? 'step' : undefined}>{name}</li>)}</ol><progress /><p className="none">This takes a few minutes. You may close this screen and go on working, but keep Toonloom running.</p>{error && <Problem text={error} />}<button disabled={job.step === 'publish' || job.step === 'hand'} onClick={stop}>Stop</button></div>;
}

const Bucket = ({ b, again }: { b: State['bucket']; again: () => void }) => <section className="splain missed">
  <h3>One thing is missing: the bucket</h3>
  <p>Instagram does not take a video from your computer. It fetches it from the internet. So Toonloom first puts it into a bucket at Cloudflare R2, as Cadence does, and deletes it there after posting.</p>
  <ol>
    <li>At Cloudflare, open <b>R2</b> and make a new bucket{b.name ? <>, called <code>{b.name}</code> as in your <code>.env</code></> : <>, for example <code>minnu-mittu</code></>}.</li>
    <li>In its settings, switch on the <b>Public development URL</b>, or connect a domain of your own.</li>
    <li>Your key of R2 must be allowed for this bucket too. If it was made for the bucket of Cadence only, make a new one that may read and write objects in this bucket.</li>
    <li>Put the settings into the file <code>.env</code> of Toonloom. They have the same names as in Cadence; only <code>S3_BUCKET</code> and <code>S3_PUBLIC_BASE_URL</code> are different.</li>
  </ol>
  <p>{b.wrong.length > 0 ? <>Not right yet: <code>{b.wrong.join(', ')}</code></> : <>Still empty: <code>{b.missing.join(', ')}</code></>}</p>
  <button onClick={again}>Check again</button>
</section>;
