// npm test. Asks a pretended Instagram (instagram-sample.mjs), never the real one.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { statistics, totals } from '../instagram.mjs';
import { pretend } from './instagram-sample.mjs';

let ig, n = 0;
const token = () => `IGAA-sample-token-for-tests-${++n}`; // a new token begins a new round, so nothing is left from the test before
const look = async (mode, days = 30) => { ig.set(mode); process.env.IG_ACCESS_TOKEN = token(); ig.asked.length = 0; return statistics(days); };
before(async () => { ig = await pretend(); process.env.IG_TEST_HOST = ig.host; delete process.env.IG_USER_ID; delete process.env.IG_GRAPH_VERSION; });
after(() => ig.close());

test('without a token it is off, and nobody is asked', async () => { ig.asked.length = 0; process.env.IG_ACCESS_TOKEN = ''; assert.deepEqual(await statistics(), { state: 'off' }); assert.equal(ig.asked.length, 0); });

test('numbers of the account and of the posts', async () => {
  const a = await look('normal');
  assert.equal(a.state, 'on'); assert.equal(a.sample, true); assert.equal(a.missing, null); assert.equal(a.account.followers, 1840); assert.deepEqual(a.account.gained, { came: 96, left: 21 });
  assert.equal(a.account.views, 43500); assert.equal(a.posts.length, 20); assert.equal(a.previous.posts, 20); assert.equal(a.daily.length, 30);
  assert.equal(a.totals.views, a.posts.reduce((s, p) => s + (p.views ?? 0), 0)); assert.ok(a.audience.country[0].name === 'IN');
  assert.ok(!JSON.stringify(a).includes('IGAA'));
});
test('a number that Instagram does not give stays empty and is not 0', async () => {
  const { posts } = await look('normal'), newest = posts[0], early = posts[7], half = posts[3];
  assert.equal(newest.views, null); assert.equal(newest.perThousand, null); assert.notEqual(newest.likes, null); // the likes come with the post itself
  assert.equal(early.views, null); assert.equal(half.skipped, null); assert.ok(half.watched > 0 && half.views > 0);
});
test('90 days: more than one page of posts, no request over more than 30 days', async () => { const a = await look('normal', 90); assert.equal(a.state, 'on'); assert.equal(a.posts.length, 60); assert.equal(a.previous, null); assert.equal(a.account.views, null); assert.equal(a.daily.length, 30); assert.equal(a.missing, null); });
test('the same question is not asked twice', async () => { await look('normal'); const many = ig.asked.length; assert.equal(new Set(ig.asked).size, many); await statistics(30); await statistics(30, true); assert.equal(ig.asked.length, many); });
test('an expired token, and the token is never in the message', async () => { const a = await look('expired'); assert.equal(a.state, 'error'); assert.equal(a.reason, 'token'); assert.match(a.detail, /\(token\)/); assert.ok(!JSON.stringify(a).includes('IGAA')); });
test('without the permission, followers and likes are still there', async () => { const a = await look('nopermission'); assert.equal(a.state, 'on'); assert.equal(a.missing.reason, 'permission'); assert.equal(a.totals.views, null); assert.ok(a.totals.likes > 0); assert.ok(ig.asked.length < 40); });
test('too many questions: shows what it has and stops asking', async () => { const a = await look('limited'); assert.equal(a.missing.reason, 'limit'); assert.ok(a.posts[1].views > 0); assert.ok(ig.asked.length < 40); });
test('few followers, no posts, no captions, a server that is down', async () => {
  const few = await look('small'); assert.equal(few.few, true); assert.equal(few.audience, null); assert.equal(few.account.gained, null);
  const none = await look('empty'); assert.equal(none.posts.length, 0); assert.equal(none.totals.views, null);
  const bare = await look('captionless'); assert.equal(bare.posts.length, 20); assert.equal(bare.posts[1].title, '');
  assert.equal((await look('broken')).reason, 'busy');
});
test('mistakes in .env are explained', async () => {
  process.env.IG_ACCESS_TOKEN = 'hello'; assert.equal((await statistics()).reason, 'setup');
  process.env.IG_ACCESS_TOKEN = 'EAAsampletokenfortestsonly0'; assert.match((await statistics()).detail, /IG_USER_ID/);
});
test('no internet', async () => { const old = process.env.IG_TEST_HOST; process.env.IG_TEST_HOST = 'http://127.0.0.1:9'; process.env.IG_ACCESS_TOKEN = token(); assert.equal((await statistics()).reason, 'offline'); process.env.IG_TEST_HOST = old; });
test('the score: saves count 3, shares 2, likes 1, for 100 people reached', () => assert.equal(totals([{ reach: 200, saves: 2, shares: 1, likes: 4 }, { reach: null, saves: null, shares: null, likes: 9 }]).score, 6));
