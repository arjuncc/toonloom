// Turns a written story into a script with Claude. Uses whatever credentials the
// SDK finds: ANTHROPIC_API_KEY in .env, or a sign-in made with `ant auth login`.
import Anthropic from '@anthropic-ai/sdk';
import { ACTIONS, CHARACTERS, FRAMINGS, ANGLES, MOODS, MOVES, SETS, isOn } from './shared/catalog.mjs';

const keys = o => Object.keys(o), only = (o, kind) => Object.fromEntries(Object.entries(o).filter(([k, v]) => v.kind === kind && isOn(k)));
/** Some actions can only be drawn on one of the screens. */
const acts = kind => Object.fromEntries(Object.entries(ACTIONS).filter(([, a]) => !a.kind || a.kind === kind));
const object = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
// Each screen, 2D or 3D, only offers its own characters and sets.
function schema(cast, sets, kind) {
const who = { type: 'string', enum: keys(cast) }, allSpots = [...new Set(Object.values(sets).flatMap(s => keys(s.spots)))];
return object({
  title: { type: 'string' },
  scenes: { type: 'array', items: object({
    set: { type: 'string', enum: keys(sets) },
    starts: { type: 'array', items: object({ who, spot: { type: 'string', enum: allSpots } }, ['who', 'spot']) },
    steps: { type: 'array', items: object({
      who: { type: 'array', items: who }, action: { type: 'string', enum: keys(acts(kind)) },
      to: { type: 'string', enum: allSpots }, face: { type: 'string', enum: [...keys(cast), 'camera', 'left', 'right', 'away'] },
      mood: { type: 'string', enum: keys(MOODS) }, say: { type: 'string' }, together: { type: 'boolean' },
      camera: object({ framing: { type: 'string', enum: keys(FRAMINGS) }, angle: { type: 'string', enum: keys(ANGLES) }, move: { type: 'string', enum: keys(MOVES) } }, ['framing']),
    }, ['who', 'action']) },
  }, ['set', 'starts', 'steps']) },
}, ['title', 'scenes']);
}

const list = o => Object.entries(o).map(([k, v]) => `- ${k}: ${v.name ?? v}${v.about ? ', ' + v.about : ''}`).join('\n');
const system = (cast, sets, kind) => `You direct short ${kind.toUpperCase()} cartoons for young children, in the style of a Malayalam nursery song. You receive a story and return it as a script of scenes and steps that an animation program will perform.

Characters:
${list(cast)}

Sets, each with its own spots:
${Object.entries(sets).map(([k, s]) => `- ${k} (${s.about}): ${Object.entries(s.spots).map(([n, p]) => `${n} = ${p.name}`).join(', ')}`).join('\n')}

Actions:
${Object.entries(acts(kind)).map(([k, a]) => `- ${k}: ${a.name}${a.travels ? ' (needs "to")' : ''}${a.only ? ` (only ${a.only.map(k => CHARACTERS[k].name).join(', ')} can do this)` : ''}`).join('\n')}

How a script works:
- Steps play one after another. Set "together" to true when a step happens at the same time as the one before it.
- "starts" says where each character is when the scene opens. Someone who arrives during the scene starts at offleft or offright, where the set has those spots.
- "to" must be a spot of the scene's own set.${sets.treehouse ? ` In the treehouse, the door is reached with jumps: step1, then step2, then door. The tree branch in the meadow is reached with a jump.
- Characters drink milk with "eat" at bowl, bowlright or bowlback, in the room.` : ''}
- Use only the characters and sets listed above. When the story has others, give their parts to the listed ones.
- "say" is spoken or sung words, shown as a subtitle. Keep each under 60 characters. Use the language the story uses for its speech; if the story gives no words, write short, simple Malayalam lines.
- "face" turns a character towards a friend or the camera. "mood" sets the expression.
- "camera" is optional. Leave it out for a sensible automatic view, and use it for moments that deserve a close-up or a wide view.
- Follow the story's events in order. When the story asks for something no action covers, choose the nearest action. A short story of a few sentences usually makes one to three scenes of four to eight steps each.`;

export { schema, system, only };
export async function writeStory({ story, kind }) {
  if (typeof story !== 'string' || !story.trim()) throw Object.assign(new Error('Write a story first'), { status: 400 });
  if (kind !== '2d') kind = '3d';
  const cast = only(CHARACTERS, kind), sets = only(SETS, kind);
  let r;
  try {
    r = await new Anthropic().beta.messages.create({
      model: 'claude-opus-5-6', max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: schema(cast, sets, kind) } },
      system: system(cast, sets, kind), messages: [{ role: 'user', content: story.slice(0, 20000) }],
    });
  } catch (e) {
    const say = e instanceof Anthropic.AuthenticationError || !(e instanceof Anthropic.APIError) ? 'The AI writer is not set up yet. Add ANTHROPIC_API_KEY to the .env file and restart, or use the free reader.'
      : e instanceof Anthropic.RateLimitError ? 'The AI writer is busy. Wait a minute and try again.'
      : e instanceof Anthropic.APIConnectionError ? 'Could not reach the AI writer. Check the internet connection.' : 'The AI writer could not do this: ' + e.message;
    console.error('story:', e.message); throw Object.assign(new Error(say), { status: 502 });
  }
  if (r.stop_reason !== 'end_turn') throw Object.assign(new Error(r.stop_reason === 'refusal' ? 'The AI writer declined this story. Try changing it.' : r.stop_reason === 'max_tokens' ? 'The story is too long for one go. Try a shorter part.' : 'The AI writer gave an unusable answer. Try again.'), { status: 502 });
  try { return { script: JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join('')) }; }
  catch { throw Object.assign(new Error('The AI writer gave an unusable answer. Try again.'), { status: 502 }); }
}
