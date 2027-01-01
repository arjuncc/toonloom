// npm test. Stops nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busyWith, listener } from '../stop.mjs';

test('finds who listens on exactly this port', () => {
  const t = '\r\n  Proto  Local Address  Foreign Address  State  PID\r\n  TCP    127.0.0.1:51800   0.0.0.0:0   LISTENING   7\r\n  TCP    127.0.0.1:5180    127.0.0.1:60001   ESTABLISHED   8\r\n  TCP    127.0.0.1:60001   127.0.0.1:5180   ESTABLISHED   9\r\n  TCP    127.0.0.1:5180   0.0.0.0:0   ABHÖREN   42\r\n';
  assert.equal(listener(t, 5180), 42); assert.equal(listener(t, 5181), null);
});
test('knows what would be lost', () => {
  assert.deepEqual(busyWith([{ id: 1, command: 'ffmpeg -y -i a.png small.jpg' }, { id: 2, command: 'claude -p --agent minnu-mittu' }], { job: null }), []); assert.equal(busyWith([{ id: 1, command: 'ffmpeg -y -f image2pipe -i pipe:0' }], null).length, 1);
  assert.match(busyWith([], { job: { state: 'working', at: null } })[0], /posted/); assert.match(busyWith([], { job: { state: 'working', at: '2027' } })[0], /publisher/); assert.deepEqual(busyWith([], { job: { state: 'done' } }), []);
});
