// What to show when a service outside Toonloom fails: which one, what went wrong, the answer it gave, and what to do.
// The pages draw it as one card (src/ui/Trouble.tsx). Nothing of a key may ever get in here.
import { problem } from './show.mjs';

const SERVICES = {
  elevenlabs: { name: 'ElevenLabs', does: 'Records the voices', link: { label: 'Open ElevenLabs', url: 'https://elevenlabs.io/app/settings/api-keys' }, key: 'ELEVENLABS_API_KEY_2' },
  gemini: { name: 'Google Gemini', does: 'Listens to the recorded voices', link: { label: 'Open Google AI Studio', url: 'https://aistudio.google.com/' }, key: 'GEMINI_API_KEY' },
  claude: { name: 'Claude', does: 'Runs the agent and the reviews', link: { label: 'Open Claude', url: 'https://claude.ai/settings/usage' } },
  instagram: { name: 'Instagram', does: 'Gives the numbers and takes the posts', link: null, key: 'IG_ACCESS_TOKEN' },
  bucket: { name: 'Cloudflare R2', does: 'Holds a video while it is being posted', link: { label: 'Open Cloudflare', url: 'https://dash.cloudflare.com/' }, key: 'S3_ACCESS_KEY_ID' },
  youtube: { name: 'YouTube', does: 'Takes the videos for the channel', link: { label: 'Open YouTube Studio', url: 'https://studio.youtube.com/' }, key: 'YT_CLIENT_SECRET' },
  telegram: { name: 'Telegram', does: 'Takes the videos you send into your chat', link: { label: 'Open BotFather', url: 'https://t.me/BotFather' }, key: 'TELEGRAM_BOT_TOKEN' },
  publisher: { name: 'Publisher', does: 'Posts planned reels from Railway', link: { label: 'Open Railway', url: 'https://railway.com/dashboard' }, key: 'TWIN_API_KEY' },
};
const NAMES = [['elevenlabs', /eleven ?labs/i], ['gemini', /gemini/i], ['instagram', /instagram|\bmeta\b/i], ['bucket', /cloudflare|\bR2\b|\bbucket\b/i], ['telegram', /telegram/i], ['publisher', /railway|\bpublisher\b/i], ['claude', /\bclaude\b|anthropic/i]];
const KINDS = {
  credits: { title: n => `${n} has no credits left`, text: n => `${n} refused the request because the credits or the limit of the key are used up.`, steps: s => [`Look at ${s.name}: are credits left, and has the key a limit of its own?`, `Raise that limit, get more credits, or put another key into the file .env${s.key ? ` as ${s.key}` : ''}.`] },
  usage: { title: n => `${n}’s usage limit is reached`, text: n => `${n} takes no more work from this account for now.`, steps: () => ['Wait until the limit is renewed. The page of your plan says when.'] },
  key: { title: n => `${n} does not accept the key`, text: n => `${n} does not know the key, or it has expired.`, steps: s => s.key ? [`Make a new key at ${s.name}, and put it into the file .env as ${s.key}.`] : ['Open Claude Code once and sign in.'] },
  permission: { title: n => `${n} does not allow this`, text: n => `The key is right, but it may not do what was asked of ${n}.`, steps: s => [`Give the key this permission at ${s.name}, or use a key that has it.`] },
  busy: { title: n => `${n} is too busy`, text: n => `${n} got too many requests at once, or is overloaded.`, steps: () => ['Wait a few minutes.'] },
  offline: { title: n => `${n} does not answer`, text: n => `No answer came from ${n}.`, steps: s => ['Check the internet connection.', `If other pages open, ${s.name} may be down. Wait a little.`] },
  setup: { title: n => `${n} is not set up correctly`, text: n => `A setting for ${n} is missing or wrong.`, steps: () => ['Correct the setting in the file .env.'] },
  other: { title: n => `${n} reported an error`, text: n => `${n} could not do what was asked.`, steps: () => [] },
};
const LIKELY = { elevenlabs: 'What is recorded already is kept and is not paid for again.' };

/** The card. `text` is in our words, `message` in those of the service. */
export function trouble(service, kind, { text, code = null, status = null, message = null, at = Date.now(), steps, title } = {}) {
  const s = SERVICES[service], k = KINDS[kind] ?? KINDS.other;
  return { service, name: s.name, does: s.does, kind, title: title ?? k.title(s.name), text: text ?? [k.text(s.name), LIKELY[service]].filter(Boolean).join(' '), steps: steps ?? k.steps(s), link: s.link, code, status, message: message ? String(message).replace(/\b(sk_|sk-|EAA|IG[A-Z]|GOCSPX-|ya29\.|1\/\/)[\w.-]{8,}|\d{5,}:[\w-]{20,}/g, '…').slice(0, 400) : null, at };
}
export const kindOf = ({ status = 0, code = '', message = '' }) => { const t = `${code} ${message}`;
  return /quota|credit|insufficient|billing|payment/i.test(t) ? 'credits' : /usage limit|limit (?:is |has been )?reached|hit your .*limit/i.test(t) ? 'usage' : /missing_permission|permission|forbidden/i.test(t) || status === 403 ? 'permission' : status === 429 || status === 529 || /too_many|rate.?limit|overloaded|system_busy/i.test(t) ? 'busy' : status === 401 || /invalid.{0,9}key|unauthori[sz]ed|log ?in|authenticat|credential|expired/i.test(t) ? 'key' : status >= 500 || /no_answer|(?:does|did) not answer|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|fetch failed|timed? ?out|connection error|unable to connect/i.test(t) ? 'offline' : 'other'; };
/** An error for the page that carries its card along. */
export const serviceProblem = (service, kind, http, text, more) => Object.assign(problem(http, text), { trouble: trouble(service, kind, { text, ...more }) });

const IG = { token: 'key', permission: 'permission', limit: 'busy', busy: 'busy', offline: 'offline', setup: 'setup' };
/** The card of any error that came from a service, otherwise null. */
export const troubleOf = e => e?.trouble ?? (e?.reason && 'detail' in e ? trouble('instagram', IG[e.reason] ?? 'other', { text: e.message, message: e.detail, code: e.reason, steps: [] }) : null);

// ---------------------------------------------------------------- what the agent ran into
/** The scripts print the refusal of a service as it came: `14 c 401 {"detail":{"code":"quota_exceeded","message":"…`. The last one counts. */
export function refusal(text) {
  const m = [...String(text).matchAll(/^\d+ [a-z] (\d{3}) (\{"detail".*)$/gm)].at(-1); if (!m) return null;
  const part = n => new RegExp(`"${n}":"([^"]*)`).exec(m[2])?.[1] ?? null; return { service: 'elevenlabs', status: Number(m[1]), code: part('code') ?? part('status'), message: part('message') ?? part('detail') };
}
const BROKEN = /\b(run|ran) out|used up|no credits|(?:has|have) no |limit\b.*\breached|reached\b.*\blimit|not (?:accept|work|valid|answer|reachable)|no longer|invalid|expired|refus|unavailable|\bdown\b|out of credits/i;
/** Does the agent's first line say that a service stopped it? `sure`: it used the words SERVICE ERROR. `seen`: the refusal found in its work. */
export function agentTrouble(about, { sure = false, seen = null, at } = {}) {
  const service = NAMES.find(([, r]) => r.test(about))?.[0] ?? (sure ? seen?.service : null); if (!service || !sure && !BROKEN.test(about)) return null;
  const facts = seen?.service === service ? seen : {}, guess = kindOf({ message: about }), kind = facts.status ? kindOf(facts) : guess === 'other' && /\bkey\b/i.test(about) ? 'key' : guess;
  return trouble(service, service === 'claude' && kind === 'credits' ? 'usage' : kind, { ...facts, at });
}
/** The agent itself is Claude: why it ended without an answer. Null when it was not the service. */
export function claudeTrouble(text, at) {
  const status = Number(/API Error:?\s*\(?(\d{3})/i.exec(text)?.[1]) || null, kind = kindOf({ status: status ?? 0, message: text }); if (kind === 'other' && !status) return null;
  return trouble('claude', kind === 'credits' ? 'usage' : kind, { status, message: text, at });
}
