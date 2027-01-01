// npm test. What is shown when a service fails; asks no service.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agentTrouble, claudeTrouble, kindOf, refusal, serviceProblem, trouble, troubleOf } from '../service.mjs';

const SAID = 'about 20 credits\n14 b 401 {"detail":{"code":"invalid_api_key","message":"Invalid API key"}}\n14 c 401 {"detail":{"type":"invalid_request","code":"quota_exceeded","message":"This request exceeds your quota. You have 16 credits remaining, whi';
test('the answer of the service is found in what the script printed, also when it was cut', () => { assert.deepEqual(refusal(SAID), { service: 'elevenlabs', status: 401, code: 'quota_exceeded', message: 'This request exceeds your quota. You have 16 credits remaining, whi' }); assert.equal(refusal('{"detail":1} 401'), null); });
test('a service that stopped the agent is an error, with the facts', () => {
  const t = agentTrouble('the ElevenLabs credits have run out', { seen: refusal(SAID) }); assert.equal(t.kind, 'credits'); assert.equal(t.code, 'quota_exceeded'); assert.match(t.title, /no credits left/); assert.match(t.message, /16 credits/);
  assert.equal(agentTrouble('ElevenLabs: the key is refused', { sure: true }).kind, 'key'); assert.equal(agentTrouble('Gemini does not answer').kind, 'offline'); assert.equal(agentTrouble('the recording stopped', { sure: true, seen: refusal(SAID) }).service, 'elevenlabs');
});
test('a real question stays a question, also after a service had failed once', () => { for (const q of ['voices cost more', 'ElevenLabs voices will cost 800 credits more than I said', 'new character needed: a crab', 'the third check still finds faults', '']) assert.equal(agentTrouble(q, { seen: refusal(SAID) }), null, q); });
test('Claude itself', () => {
  assert.equal(claudeTrouble('Claude usage limit reached|1798').kind, 'usage'); assert.equal(claudeTrouble('API Error: 529 {"type":"overloaded_error"}').kind, 'busy'); assert.equal(claudeTrouble('Invalid API key · Please run /login').kind, 'key'); assert.equal(claudeTrouble('API Error: Connection error.').kind, 'offline');
  assert.equal(claudeTrouble('It was broken off, perhaps because the computer was switched off.'), null); assert.equal(claudeTrouble('Claude ended without an answer.'), null);
});
test('kinds, and no key ever gets into the card', () => {
  assert.equal(kindOf({ status: 401, code: 'missing_permissions' }), 'permission'); assert.equal(kindOf({ status: 503 }), 'offline'); assert.equal(kindOf({ status: 429 }), 'busy'); assert.equal(kindOf({ status: 400 }), 'other');
  assert.doesNotMatch(JSON.stringify(trouble('elevenlabs', 'key', { message: 'bad sk_0123456789abcdef and EAAabcdefghijk123' })), /0123456789|EAAabc/);
  const e = serviceProblem('bucket', 'offline', 502, 'No way'); assert.equal(e.status, 502); assert.equal(troubleOf(e).text, 'No way'); assert.equal(troubleOf(new Error('x')), null); assert.equal(troubleOf(Object.assign(new Error('Old token'), { reason: 'token', detail: 'Session has expired' })).kind, 'key');
});
