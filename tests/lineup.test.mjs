import test from 'node:test';
import assert from 'node:assert/strict';
import { onAir } from '../src/lineup.mjs';

const MAX_TIME = 4e12;
const MAX_LEN = 3600000;

test('three stations run on one clock when tuning away and back', () => {
  const schedule = [[30, 1000, 10000], [10, 2500, 4000], [20, 4000, 5000]];
  assert.deepEqual(onAir(schedule, 5000, 30), { live: [30, 10, 20], channel: 30, episode: 0, offset: 4000, next: 10 });
  assert.deepEqual(onAir(schedule, 8500, 10), { live: [30, 10, 20], channel: 10, episode: 1, offset: 2000, next: 20 });
  assert.deepEqual(onAir(schedule, 11000, 20), { live: [30, 10, 20], channel: 20, episode: 1, offset: 2000, next: 30 });
  assert.deepEqual(onAir(schedule, 23500, 30), { live: [30, 10, 20], channel: 30, episode: 2, offset: 2500, next: 10 });
});

test('selection honors first, falls back to first live, and handles none live', () => {
  const schedule = [[7, 5000, 2000], [2, 1000, 3000], [9, 3000, 1500]];
  assert.deepEqual(onAir(schedule, 2999, 'first'), { live: [2], channel: 2, episode: 0, offset: 1999, next: 2 });
  assert.deepEqual(onAir(schedule, 3000, 7), { live: [2, 9], channel: 2, episode: 0, offset: 2000, next: 9 });
  assert.deepEqual(onAir(schedule, 3000, 999), { live: [2, 9], channel: 2, episode: 0, offset: 2000, next: 9 });
  assert.deepEqual(onAir(schedule, 3000, 9), { live: [2, 9], channel: 9, episode: 0, offset: 0, next: 2 });
  for (const sel of ['first', 2, 999]) {
    assert.deepEqual(onAir(schedule, 999, sel), { live: [], channel: null, episode: null, offset: null, next: null });
  }
});

test('accepts domain boundaries, episode rollover, and 1..24 schedule sizes', () => {
  const one = [[1, 0, 1000]];
  assert.deepEqual(onAir(one, 0, 1), { live: [1], channel: 1, episode: 0, offset: 0, next: 1 });
  assert.deepEqual(onAir(one, 999, 1), { live: [1], channel: 1, episode: 0, offset: 999, next: 1 });
  assert.deepEqual(onAir(one, 1000, 1), { live: [1], channel: 1, episode: 1, offset: 0, next: 1 });
  assert.deepEqual(onAir(one, MAX_TIME, 1), { live: [1], channel: 1, episode: 4e9, offset: 0, next: 1 });
  assert.deepEqual(onAir([[999, MAX_TIME, MAX_LEN]], MAX_TIME, 999), {
    live: [999], channel: 999, episode: 0, offset: 0, next: 999,
  });
  const full = Array.from({ length: 24 }, (_, i) => [i + 1, i * 1000, 1000 + i]);
  const res = onAir(full, 23000, 24);
  assert.equal(Object.keys(res).length, 5);
  assert.deepEqual(res.live, full.map(([id]) => id));
  assert.deepEqual([res.channel, res.episode, res.offset, res.next], [24, 0, 0, 1]);
});

test('maintains episode/offset and wrap invariants across ticks', () => {
  const schedule = [[5, 0, 1000], [3, 1500, 1200], [8, 2000, 2500]];
  for (const now of [1000, 1500, 1999, 2000, 9999]) {
    const first = onAir(schedule, now, 'first');
    let cur = first.channel;
    const seen = [];
    for (let i = 0; i < first.live.length; i += 1) {
      const r = onAir(schedule, now, cur);
      const [, epoch, length] = schedule.find(([id]) => id === r.channel);
      assert.equal(r.channel, cur);
      assert.ok(r.episode >= 0 && r.offset >= 0 && r.offset < length);
      assert.equal(r.episode * length + r.offset, now - epoch);
      assert.deepEqual(r.live, first.live);
      seen.push(r.channel);
      cur = r.next;
    }
    assert.deepEqual(seen, first.live);
    assert.equal(cur, first.channel);
  }
});

test('is pure, deterministic, stateless, and does not use Date', () => {
  const schedule = Object.freeze([Object.freeze([1, 1000, 2000]), Object.freeze([2, 2000, 3000])]);
  const OrigDate = globalThis.Date;
  globalThis.Date = new Proxy(OrigDate, {
    construct() { throw new Error('Date used'); },
    apply() { throw new Error('Date used'); },
    get() { throw new Error('Date used'); },
  });
  let late, early, again, other;
  try {
    late = onAir(schedule, 9000, 2);
    early = onAir(schedule, 2500, 2);
    again = onAir(schedule, 2500, 2);
    other = onAir([[4, 0, 1000]], 1000, 2);
  } finally {
    globalThis.Date = OrigDate;
  }
  assert.deepEqual(late, { live: [1, 2], channel: 2, episode: 2, offset: 1000, next: 1 });
  assert.deepEqual(early, { live: [1, 2], channel: 2, episode: 0, offset: 500, next: 1 });
  assert.deepEqual(again, early);
  again.live.push(99);
  assert.deepEqual(onAir(schedule, 2500, 2), early);
  assert.deepEqual(other, { live: [4], channel: 4, episode: 1, offset: 0, next: 4 });
  assert.deepEqual(schedule, [[1, 1000, 2000], [2, 2000, 3000]]);
});

test('rejects invalid values, duplicates, malformed shapes, extra keys, and accessors', () => {
  const ok = [[1, 0, 1000]];
  const sparse = [[1, 0, 1000]]; delete sparse[0];
  const extra = Object.assign([[1, 0, 1000]], { tag: 1 });
  const extraRow = Object.assign([1, 0, 1000], { tag: 1 });
  const badSchedules = [
    null, undefined, {}, 'x', { 0: [1, 0, 1000], length: 1 }, [],
    Array.from({ length: 25 }, (_, i) => [i + 1, 0, 1000]),
    sparse, [[1, , 1000]], extra, [extraRow],
    [null], [{ 0: 1, 1: 0, 2: 1000, length: 3 }], [[1, 0]], [[1, 0, 1000, 0]],
    [[0, 0, 1000]], [[1000, 0, 1000]], [[1.5, 0, 1000]], [['1', 0, 1000]],
    [[1, -1, 1000]], [[1, MAX_TIME + 1, 1000]], [[1, 0.5, 1000]],
    [[1, 0, 999]], [[1, 0, MAX_LEN + 1]], [[1, 0, 1000.5]], [[1, 0, NaN]],
    [[1, 0, Infinity]], [[5, 0, 1000], [5, 5000, 1000]],
  ];
  for (const s of badSchedules) assert.equal(onAir(s, 0, 'first'), null);
  for (const n of [-1, MAX_TIME + 1, 0.5, NaN, Infinity, '0', null, undefined]) assert.equal(onAir(ok, n, 'first'), null);
  for (const sel of [0, 1000, 1.5, NaN, '1', 'FIRST', 'last', '', null, undefined]) assert.equal(onAir(ok, 0, sel), null);
  let hits = 0;
  const gSched = Object.defineProperty([], 0, { enumerable: true, get() { hits += 1; return [1, 0, 1000]; } });
  const gRow = Object.defineProperty([1, 0, 1000], 1, { enumerable: true, get() { hits += 1; return 0; } });
  const gExtra = Object.defineProperty([[1, 0, 1000]], 'x', { enumerable: true, get() { hits += 1; return 1; } });
  for (const s of [gSched, [gRow], gExtra]) assert.equal(onAir(s, 0, 'first'), null);
  assert.equal(hits, 0);
});
