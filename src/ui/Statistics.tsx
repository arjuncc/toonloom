// The page Statistics in Instagram: how the show is doing on Instagram. The server asks Instagram
// (instagram.mjs) and this screen only shows the answer. A number that Instagram did not
// give is shown as a dash, never as 0.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Paged } from './Pager';
import { Icon } from './bits';
import { ServiceError, SILENT, type Trouble as Card } from './Trouble';

type N = number | null;
interface Totals { posts: number; views: N; reach: N; likes: N; comments: N; shares: N; saves: N; score: N }
interface Post { id: string; reel: boolean; title: string; at: string; link: string | null; picture: string | null; views: N; reach: N; likes: N; comments: N; shares: N; saves: N; watched: N; skipped: N; perThousand: N; rank: N }
interface Day { date: string; views: N; reach: N }
interface Part { name: string; share: number }
interface Numbers {
  state: 'on'; sample: boolean; days: number; readAt: number; few: boolean; cut: N;
  account: { username: string; name: string; picture: string | null; followers: N; gained: { came: number; left: number } | null; views: N; reach: N };
  totals: Totals; previous: Totals | null; daily: Day[]; posts: Post[]; audience: { age: Part[]; country: Part[]; city: Part[] } | null; missing: { reason: string; text: string; detail: string | null } | null;
}
interface Trouble { state: 'error'; reason: string; text: string; detail: string | null; trouble?: Card | null }
type Answer = Numbers | Trouble | { state: 'off' };

const DAYS = [7, 30, 90], whole = (v: N) => v == null ? '–' : Math.round(v).toLocaleString('en-IN'), one = (v: N) => v == null ? '–' : v.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dayName = (d: string | Date, year = false) => (typeof d === 'string' && d.length === 10 ? new Date(d + 'T00:00:00') : new Date(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
const TROUBLE: Record<string, string> = { token: 'The access token does not work any more', permission: 'A permission is missing', limit: 'Instagram asks for a break', offline: 'No connection to Instagram', busy: 'Instagram has a problem', setup: 'Something in .env is not right' };

export function Statistics() {
  const [days, setDays] = useState(30), [answer, setAnswer] = useState<Answer | null>(null), [busy, setBusy] = useState(true), last = useRef(0);
  const read = async (d: number, fresh = false) => {
    const mine = ++last.current; setBusy(true); let a: Answer; // of several clicks only the last one counts
    try { const r = await fetch(`/api/instagram?days=${d}${fresh ? '&fresh' : ''}`), j = await r.json(); if (!r.ok) throw new Error(j.error); a = j; }
    catch { a = { state: 'error', reason: 'app', text: 'Toonloom itself did not answer. Is the app still running? Restart it, then try again.', detail: null, trouble: { ...SILENT, at: Date.now() } }; }
    if (mine === last.current) { setAnswer(a); setBusy(false); }
  };
  useEffect(() => { void read(30); return () => { last.current++; }; }, []);
  const on = answer?.state === 'on' ? answer : null;
  return <div aria-busy={busy}>
    {!answer && <p className="none" role="status">Asking Instagram… The first time this can take a minute.</p>}
    {answer?.state === 'off' && <Off again={() => void read(days, true)} busy={busy} />}
    {answer?.state === 'error' && answer.trouble ? <ServiceError t={answer.trouble} again={() => void read(days, true)} busy={busy} /> : answer?.state === 'error' && <div className="splain" role="alert"><h3>{TROUBLE[answer.reason] ?? 'The numbers could not be read'}</h3><p>{answer.text}</p>{answer.detail && <p className="none">{answer.reason === 'setup' ? answer.detail : `Instagram says: ${answer.detail}`}</p>}<button className="primary" disabled={busy} onClick={() => void read(days, true)}>{busy ? 'Asking…' : 'Try again'}</button></div>}
    {on && <>
      {on.sample && <p className="missed" role="note"><b>Sample numbers.</b> This is a test: everything here is made up and does not come from Instagram.</p>}
      <div className="shead">{on.account.picture && <Picture src={on.account.picture} className="me" />}<div><b>@{on.account.username}</b><small>Read at {new Date(on.readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div><span className="space" />
        {busy && <small role="status">Asking Instagram…</small>}
        <div className="switch" role="group" aria-label="How many days">{DAYS.map(d => <button key={d} aria-pressed={days === d} onClick={() => { setDays(d); void read(d); }}>{d} days</button>)}</div><button disabled={busy} title="Ask Instagram again" onClick={() => void read(days, true)}><Icon n="redo" />Refresh</button></div>
      <Loaded a={on} busy={busy} />
    </>}
  </div>;
}

const Off = ({ again, busy }: { again: () => void; busy: boolean }) => <div className="splain">
  <h3>Instagram is not connected yet</h3>
  <p>When it is connected, this screen shows how many people follow and watch the show, and which reels they like best. Nothing is posted or changed on Instagram.</p>
  <ol>
    <li>The Instagram account of the show must be a <b>professional account</b> (creator or business). You can change that for free in the settings of the Instagram app.</li>
    <li>On <a href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">developers.facebook.com</a>, open or make an app with Instagram, go to <b>API setup with Unified login</b> (older apps: <b>with Instagram login</b>) and press <b>Generate token</b> beside the account. It needs the permissions <code>instagram_basic</code> and <code>instagram_manage_insights</code> (older apps: <code>instagram_business_basic</code> and <code>instagram_business_manage_insights</code>).</li>
    <li>Open the file <code>.env</code> in the Toonloom folder with Notepad and add this line, with your token after the = sign:<br /><code>IG_ACCESS_TOKEN=</code><br />If the token begins with EAA, add a second line with the number shown under the account name:<br /><code>IG_USER_ID=</code></li>
    <li>Save the file, then press <b>Check again</b>.</li>
  </ol>
  <p className="none">The token is like a password: do not send it to anybody. It works for about 60 days; after that, make a new one and put it in the same place.</p>
  <button className="primary" disabled={busy} onClick={again}>{busy ? 'Checking…' : 'Check again'}</button>
</div>;

function Loaded({ a, busy }: { a: Numbers; busy: boolean }) {
  const { account: me, totals: t, previous: p, days } = a, g = me.gained;
  return <div className="sall" data-busy={busy || undefined}>
    {a.missing && <div className="missed" role="alert"><b>Some numbers are missing.</b> {a.missing.text}{a.missing.detail && <small className="fine">Instagram says: {a.missing.detail}</small>}</div>}
    <section><h3>The account{days <= 30 && `, last ${days} days`}</h3>
      <dl className="tiles">
        <Tile label="Followers" value={whole(me.followers)}>{g ? `${g.came - g.left >= 0 ? '+' : '−'}${whole(Math.abs(g.came - g.left))} in ${days} days (${whole(g.came)} came, ${whole(g.left)} left)` : 'now'}</Tile>
        {days <= 30 ? <><Tile label="Views" value={whole(me.views)}>everything on the account, older posts too</Tile><Tile label="People reached" value={whole(me.reach)}>everybody counted once</Tile></> : <Tile label="Views and people reached" value="–">Instagram adds these up for 30 days at most</Tile>}
      </dl></section>
    <section><h3>The {t.posts === 1 ? 'post' : `${whole(t.posts)} posts`} of the last {days} days{p && <small> compared with {p.posts === 1 ? 'the post' : `the ${whole(p.posts)} posts`} of the {days} days before</small>}</h3>
      {t.posts === 0 ? <p className="none">Nothing was posted in these {days} days.</p> : <dl className="tiles">
        {([['Views', 'views'], ['Likes', 'likes'], ['Comments', 'comments'], ['Shares', 'shares'], ['Saves', 'saves']] as const).map(([label, k]) => <Tile key={k} label={label} value={whole(t[k])}><Change now={t[k]} then={p?.[k] ?? null} /></Tile>)}
        <Tile label="Interaction score" value={one(t.score)} title="(Saves × 3 + shares × 2 + likes) for 100 people reached. The higher, the more people did something and not only watched."><Change now={t.score} then={p?.score ?? null} fallback="saves, shares and likes for 100 people reached" /></Tile>
      </dl>}
      {a.cut && <p className="none">Only the newest {a.cut} posts were read.</p>}</section>
    <Daily daily={a.daily} missing={Boolean(a.missing)} />
    {a.posts.length > 0 && <Posts posts={a.posts} />}
    {a.audience ? <Audience a={a.audience} /> : a.few && <section><h3>Who follows</h3><p className="none">Instagram tells the age and the country of the followers only from 100 followers on.</p></section>}
    <p className="none">Instagram can take up to two days to count, so the newest posts often have no numbers yet. A dash (–) means that Instagram gave no number. Interaction score: saves count 3, shares 2 and likes 1, for every 100 people reached.</p>
  </div>;
}

const Tile = ({ label, value, title, children }: { label: string; value: string; title?: string; children?: ReactNode }) => <div className="tile" title={title}><dt>{label}</dt><dd><b>{value}</b><small>{children}</small></dd></div>;
function Change({ now, then, fallback = '' }: { now: N; then: N; fallback?: string }) {
  if (now == null || !then) return <>{fallback}</>;
  const by = Math.round((now - then) / then * 100);
  return by === 0 ? <>about the same</> : <><i data-up={by > 0}>{by > 0 ? '▲' : '▼'}</i> {Math.abs(by).toLocaleString('en-IN')}% {by > 0 ? 'more' : 'less'}</>;
}
/** Pictures come straight from Instagram; one that does not load leaves its place empty. */
function Picture({ src, className }: { src: string | null; className?: string }) {
  const [bad, setBad] = useState(false);
  return src && !bad ? <img className={className} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} /> : <span className={`nopic ${className ?? ''}`}><Icon n="video" /></span>;
}

// ---------------------------------------------------------------- each day
const steps = (most: number) => { const raw = Math.max(most, 4) / 4, ten = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 2.5, 5, 10].map(m => m * ten).find(s => s >= raw)!); return [0, 1, 2, 3, 4].map(i => i * step).filter((v, i, l) => i === 0 || l[i - 1] < most); };
function Daily({ daily, missing }: { daily: Day[]; missing: boolean }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(800), [at, setAt] = useState<number | null>(null), tip = useId(), H = 200, L = 52, R = 12, T = 10, B = 24;
  const known = daily.some(d => d.views != null || d.reach != null);
  useEffect(() => { if (!box.current) return; const o = new ResizeObserver(e => setW(Math.max(260, e[0].contentRect.width))); o.observe(box.current); return () => o.disconnect(); }, [known]);
  if (!known && missing) return null;
  if (!known) return <section><h3>Each day</h3><p className="none">Instagram has no numbers for single days yet. They come when a day is over.</p></section>;
  const lines = steps(Math.max(...daily.flatMap(d => [d.views ?? 0, d.reach ?? 0]))), top = lines.at(-1)!, x = (i: number) => L + (daily.length < 2 ? 0.5 : i / (daily.length - 1)) * (w - L - R), y = (v: number) => T + (1 - v / top) * (H - T - B);
  /** A day without a number leaves a gap in the line. */
  const line = (k: 'views' | 'reach') => daily.map((d, i) => d[k] == null ? '' : `${i && daily[i - 1][k] != null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[k]!).toFixed(1)}`).join('');
  const every = Math.ceil(daily.length / Math.max(2, Math.floor((w - L) / 80))), d = at == null ? null : daily[at], turn = (by: number) => setAt(Math.min(daily.length - 1, Math.max(0, (at ?? daily.length - (by < 0 ? 0 : 1)) + by)));
  return <section><h3>Views and people reached, each day of the last {daily.length} days</h3>
    <div className="legend"><span data-k="views">Views</span><span data-k="reach">People reached</span></div>
    <div className="chart" ref={box} tabIndex={0} role="group" aria-label="Views and people reached for each day. The left and right arrow keys go through the days." aria-describedby={tip} onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1); } }} onBlur={() => setAt(null)}
      onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(daily.length - 1, Math.max(0, Math.round((e.clientX - r.left - L) / (w - L - R) * (daily.length - 1))))); }} onPointerLeave={() => setAt(null)}>
      <svg width={w} height={H} aria-hidden="true">
        {lines.map(v => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v.toLocaleString('en-IN')}</text></g>)}
        {daily.map((q, i) => (daily.length - 1 - i) % every === 0 && <text key={q.date} x={x(i)} y={H - 6} textAnchor={i === daily.length - 1 ? 'end' : 'middle'}>{dayName(q.date)}</text>)}
        {at != null && <line className="cross" x1={x(at)} x2={x(at)} y1={T} y2={H - B} />}
        {(['views', 'reach'] as const).map(k => <g key={k} data-k={k}><path d={line(k)} />{daily.map((q, i) => q[k] != null && (i === at || (daily[i - 1]?.[k] == null && daily[i + 1]?.[k] == null)) && <circle key={i} cx={x(i)} cy={y(q[k]!)} r={4} />)}</g>)}
      </svg>
      <div id={tip} role="status" className={d ? 'tip' : 'sr'} style={d ? { left: Math.min(Math.max(x(at!), 84), w - 84) } : undefined}>{d && <><b>{dayName(d.date)}</b><span data-k="views">Views <b>{whole(d.views)}</b></span><span data-k="reach">Reached <b>{whole(d.reach)}</b></span></>}</div>
    </div>
    <details><summary>The same in a table</summary><Paged id={'stats-days-' + daily.length} name="the days" list={[...daily].reverse()} size={14}>{part => <div className="stable"><table><thead><tr><th scope="col">Day</th><th scope="col">Views</th><th scope="col">People reached</th></tr></thead><tbody>{part.map(q => <tr key={q.date}><th scope="row">{dayName(q.date)}</th><td>{whole(q.views)}</td><td>{whole(q.reach)}</td></tr>)}</tbody></table></div>}</Paged></details>
  </section>;
}

// ---------------------------------------------------------------- the posts
const COLUMNS: [keyof Post, string, string, (p: Post) => string][] = [
  ['views', 'Views', 'How often it was played', p => whole(p.views)], ['reach', 'Reached', 'How many people saw it', p => whole(p.reach)], ['likes', 'Likes', '', p => whole(p.likes)], ['comments', 'Comments', '', p => whole(p.comments)], ['shares', 'Shares', 'How often it was sent on to others', p => whole(p.shares)], ['saves', 'Saves', 'How often it was kept to watch again', p => whole(p.saves)],
  ['watched', 'Watched', 'How long people watched, on average', p => p.watched == null ? '–' : `${one(p.watched / 1000)} s`], ['skipped', 'Skipped', 'How many went on to the next video in the first 3 seconds', p => p.skipped == null ? '–' : `${Math.round(p.skipped)}%`], ['rank', 'Shares + saves per 1,000', 'Shares and saves for every 1,000 people reached: the best sign that a reel is liked. In this order, a post that very few people saw does not win by chance.', p => one(p.perThousand)],
];
function Posts({ posts }: { posts: Post[] }) {
  const [by, setBy] = useState<keyof Post>('rank'), [up, setUp] = useState(false), num = (p: Post) => by === 'at' ? Date.parse(p.at) : p[by] as N;
  const list = [...posts].sort((a, b) => { const x = num(a), y = num(b); return x == null || y == null ? (x == null ? 1 : 0) - (y == null ? 1 : 0) || Date.parse(b.at) - Date.parse(a.at) : up ? x - y : y - x; }); // without a number: at the end
  const head = (k: keyof Post, name: string, about: string) => <th key={k} scope="col" aria-sort={by === k ? (up ? 'ascending' : 'descending') : undefined}><button className="link" title={about ? `${about}. Click to sort.` : 'Click to sort'} onClick={() => { setUp(by === k && !up); setBy(k); }}>{name}{by === k && <i aria-hidden="true">{up ? ' ▲' : ' ▼'}</i>}</button></th>;
  return <section><h3>Reels and posts <small>the best at the top (one that very few people saw counts a little less); click a heading for another order</small></h3>
    <Paged id={`stats-posts-${by}-${up}`} name="Reels and posts" list={list} size={10}>{part => <div className="stable"><table className="posts"><thead><tr>{head('at', 'Post', 'When it was posted')}{COLUMNS.map(([k, name, about]) => head(k, name, about))}</tr></thead>
      <tbody>{part.map(p => { const name = p.title || (p.reel ? 'Reel without words' : 'Post without words'); return <tr key={p.id}><th scope="row"><div><Picture src={p.picture} /><span>{p.link ? <a href={p.link} target="_blank" rel="noreferrer" title="Open on Instagram">{name}</a> : <b>{name}</b>}<small>{dayName(p.at, true)}{!p.reel && ' · picture'}</small></span></div></th>{COLUMNS.map(([k, , , text]) => <td key={k}>{text(p)}</td>)}</tr>; })}</tbody></table></div>}</Paged>
  </section>;
}

// ---------------------------------------------------------------- the followers
const country = (code: string) => { try { return new Intl.DisplayNames('en', { type: 'region' }).of(code) ?? code; } catch { return code; } };
function Audience({ a }: { a: NonNullable<Numbers['audience']> }) {
  const lists: [string, Part[]][] = [['Age', a.age], ['Country', a.country.map(p => ({ ...p, name: country(p.name) }))], ['City', a.city.map(p => ({ ...p, name: p.name.split(',')[0] }))]];
  if (!lists.some(([, l]) => l.length)) return null;
  return <section><h3>Who follows</h3><div className="who3">{lists.map(([title, l]) => l.length > 0 && <div key={title}><h4>{title}</h4><ul>{l.map(p => <li key={p.name}><span>{p.name}</span><i><b style={{ width: `${p.share}%` }} /></i><em>{p.share < 1 ? '<1' : Math.round(p.share)}%</em></li>)}</ul></div>)}</div></section>;
}
