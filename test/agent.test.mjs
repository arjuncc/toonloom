// npm test. Starts only a pretended Claude (agent-sample.mjs), never the real one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toonloom-agent-')); process.env.TOONLOOM_DATA = dir; process.env.CLAUDE_BIN = fileURLToPath(new URL('./agent-sample.mjs', import.meta.url)); process.env.IG_ACCESS_TOKEN = 'sample';
const { agentPage, brief, nameFor, outcome, stop, tell, upload } = await import('../agent.mjs');
after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
const until = async (id, want) => { for (let i = 0; i < 300; i++) { const p = await agentPage(id); if (want(p.job)) return p.job; await new Promise(d => setTimeout(d, 30)); } throw new Error('never came'); };

test('the first line of the answer says what the creator has to do', () => {
  assert.deepEqual(outcome('WAITING FOR THE CREATOR: story\n\nA'), { state: 'story', about: 'story', text: 'A' }); assert.equal(outcome('**WAITING FOR THE CREATOR: voices cost more**\nB').state, 'question'); assert.equal(outcome('**WAITING FOR THE CREATOR: voices cost more**\nB').about, 'voices cost more');
  assert.equal(outcome('WAITING, NOTHING TO DECIDE: another episode\nC').state, 'later'); assert.equal(outcome('FINISHED\n\nD').text, 'D'); assert.deepEqual(outcome('Hello'), { state: 'said', about: '', text: 'Hello' });
});
test('a story, the creator\u2019s answer, and the same conversation goes on', async () => {
  assert.equal((await brief()).state, null); const p = await tell('A new story'); let j = await until(p.job.id, x => x.state !== 'working');
  assert.equal(j.state, 'story', JSON.stringify(j)); assert.match(j.turns[0].answer.text, /^## മഴ/); assert.equal(j.stage, 'story'); assert.deepEqual(j.steps.map(s => [s.text, s.helper]), [['I begin.', false], ['Begins with the skill minnu-story', false], ['Counts the pictures', true]]);
  await tell('Yes, make the video', j.id); j = await until(j.id, x => x.turns.length === 2 && x.state !== 'working'); assert.equal(j.state, 'finished'); assert.equal(j.stage, 'video'); assert.equal(j.turns[1].answer.text, 'The video is there. Yes, make the video'); assert.deepEqual(await brief(), { id: j.id, state: 'finished', turn: 2, jobs: [{ id: j.id, state: 'finished', turn: 2 }] });
});
test('only one at a time, and it can be stopped and go on', async () => {
  const { job } = await tell('WAIT FOR EVER'); await until(job.id, x => x.count === 3); await assert.rejects(tell('Another'), /still working/);
  assert.equal((await stop(job.id)).job.state, 'stopped'); await tell('Go on', job.id); assert.equal((await until(job.id, x => x.state !== 'working')).state, 'finished');
});
test('a story can be written beside a video, and keeps away from it', async () => {
  const asked = (id, n) => fs.readFileSync(path.join(dir, 'agent', id, n + '.txt'), 'utf8'), film = (await tell('WAIT FOR EVER')).job; await until(film.id, x => x.count === 3); assert.equal(film.only, null);
  await assert.rejects(tell('Another video'), /another episode/); await assert.rejects(tell('More', film.id, 'story'), /still working on this/);
  const made = (await tell('A new story', undefined, 'story')).job; let j = await until(made.id, x => x.state !== 'working'); assert.equal(j.state, 'story'); assert.equal(j.only, 'story'); assert.match(asked(j.id, 1), /^A note from the app[^]*the story and nothing else[^]*A new story$/);
  await assert.rejects(tell('Yes, make the video', j.id), /another episode/); await tell('Keep it', j.id, 'story'); j = await until(j.id, x => x.turns.length === 2 && x.state !== 'working'); assert.equal(j.state, 'finished'); assert.equal(j.stage, 'story'); assert.equal(j.turns[1].text, 'Keep it');
  const slow = (await tell('WAIT FOR EVER', undefined, 'story')).job; await until(slow.id, x => x.count === 3); await assert.rejects(tell('A third', undefined, 'story'), /another story/);
  assert.deepEqual((await brief()).jobs.filter(x => x.state === 'working').map(x => x.id).sort(), [film.id, slow.id].sort()); assert.equal((await stop(slow.id)).job.state, 'stopped'); assert.equal((await agentPage(film.id)).job.state, 'working'); await stop(film.id);
  await tell('Now the video', j.id); j = await until(j.id, x => x.turns.length === 3 && x.state !== 'working'); assert.equal(j.stage, 'video'); assert.match(asked(j.id, 3), /no longer holds/);
});
test('broken off: says so', async () => { const { job } = await tell('BREAK'); const j = await until(job.id, x => x.state !== 'working'); assert.equal(j.state, 'failed'); assert.match(j.turns[0].failed, /broken off/); });
test('a new story has a short name until it gets its own', () => { assert.equal(nameFor('Make a new episode. Begin with a new story; think of the idea yourself.\nIn it: Kunju.'), 'New story'); assert.equal(nameFor('Make a new episode. Begin with a new story from this idea: a shell\nIn it: Mittu.'), 'a shell'); });
test('wrong input', async () => { await assert.rejects(tell('  '), /Write something/); await assert.rejects(tell('x', 'nobody'), /not there/); await assert.rejects(agentPage('../x'), /not there/); });
test('an own storyboard is kept, and nothing is written over', async () => {
  const to = path.join(dir, 'boards'), md = n => `# മഴ\n\n## Scene 1 --- ${n}\n\n**Minnu:** "ഹായ്!"\n`;
  assert.deepEqual(await upload('../My story (1).md', md('A'), to), { id: 'My_story_1', known: false }); assert.deepEqual(await upload('other.md', md('A').replace(/\n/g, '\r\n'), to), { id: 'My_story_1', known: true });
  assert.equal((await upload('my story 1.txt', md('B'), to)).id, 'my_story_1_2'); assert.equal((await upload('മഴ.md', md('C'), to)).id, 'my_storyboard'); assert.equal(fs.readFileSync(path.join(to, 'My_story_1.md'), 'utf8'), md('A')); assert.equal(fs.readdirSync(to).length, 3);
  const long = await upload('film.md', md('D').replace(/scene (\d)/gi, 'Sequence $1'), to); assert.equal(long.known, false); // the long film calls its scenes sequences
  await assert.rejects(upload('a.md', 'Once upon a time', to), /No scenes/); await assert.rejects(upload('a.md', ' ', to), /empty/); await assert.rejects(upload('a.md', md('\ufffd'), to), /UTF-8/);
});
