import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPinnedEvent, parsePinnedEvent } from '../pinned-event.mjs';

const valid = { enabled: true, title: 'שיעור שבועי', schedule: 'שעת דוגמה', note: 'הערת דוגמה' };

test('a pinned event requires an explicit switch plus a complete title and schedule', () => {
  assert.deepEqual(parsePinnedEvent({ ...valid, title: '  שיעור שבועי  ' }), { title: valid.title, schedule: valid.schedule, note: valid.note });
  assert.equal(parsePinnedEvent({ ...valid, note: undefined }).note, '');
  for (const value of [undefined, {}, { ...valid, enabled: 'true' }, { ...valid, enabled: false }, { ...valid, title: '   ' }, { ...valid, schedule: '' }, { ...valid, title: 'x'.repeat(101) }]) {
    assert.equal(parsePinnedEvent(value), null);
  }
});

test('each visit requests the current schedule and missing or failed data stays hidden', async () => {
  const from = async status => await loadPinnedEvent(async (url, opts) => {
    assert.ok(url.pathname.endsWith('/data/pinned-event.json'));
    assert.deepEqual(opts, { cache: 'no-store' });
    return { ok: status, json: async () => valid };
  });
  assert.deepEqual(await from(true), parsePinnedEvent(valid));
  assert.equal(await from(false), null);
  assert.equal(await loadPinnedEvent(async () => { throw Error('offline'); }), null);
  assert.equal(await loadPinnedEvent(async () => ({ ok: true, json: async () => { throw Error('bad JSON'); } })), null);
});

test('the real banner starts hidden, uses text nodes, and its data is excluded from service-worker caching', () => {
  const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('index.html'), /id="pinnedEvent" hidden/);
  assert.match(read('pinned-event.mjs'), /textContent = event\.title/);
  assert.match(read('service-worker.js'), /if \(isTeachingData \|\| isPinnedEventData\) return;/);
  assert.doesNotMatch(read('service-worker.js').split('self.addEventListener')[0], /pinned-event\.json/);
});
