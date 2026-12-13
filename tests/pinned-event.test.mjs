import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPinnedEvent, parsePinnedEvent, parsePinnedEvents } from '../pinned-event.mjs';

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
  assert.deepEqual(await from(true), [parsePinnedEvent(valid)]);
  assert.deepEqual(await from(false), []);
  assert.deepEqual(await loadPinnedEvent(async () => { throw Error('offline'); }), []);
  assert.deepEqual(await loadPinnedEvent(async () => ({ ok: true, json: async () => { throw Error('bad JSON'); } })), []);
});

test('the real banner starts hidden, uses text nodes, and its data is excluded from service-worker caching', () => {
  const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  assert.match(read('index.html'), /id="pinnedEvent" hidden/);
  assert.match(read('pinned-event.mjs'), /textContent = text/);
  assert.match(read('service-worker.js'), /if \(isTeachingData \|\| isPinnedEventData\) return;/);
  assert.doesNotMatch(read('service-worker.js').split('self.addEventListener')[0], /pinned-event\.json/);
});

test('two listings appear independently, without inventing a venue or clock time', () => {
  const other = {...valid, title: 'לימוד נוסף', schedule: 'אחרי ערבית', note: ''};
  assert.deepEqual(parsePinnedEvents({ events: [valid, other] }), [parsePinnedEvent(valid), parsePinnedEvent(other)]);
  assert.deepEqual(parsePinnedEvents({ events: [{...valid, enabled:false}, other] }), [parsePinnedEvent(other)]);
});

test('a dated exception takes effect only inside its window and the regular time returns automatically', () => {
  const shifted = { ...valid, override: { from: '2026-12-18', through: '2026-12-20', schedule: 'יום ראשון בערב', note: '' } };
  assert.deepEqual(parsePinnedEvent(shifted, '2026-12-17'), parsePinnedEvent(valid));
  assert.deepEqual(parsePinnedEvent(shifted, '2026-12-20'), { title: valid.title, schedule: 'יום ראשון בערב', note: '' });
  assert.deepEqual(parsePinnedEvent(shifted, '2026-12-21'), parsePinnedEvent(valid));
});
