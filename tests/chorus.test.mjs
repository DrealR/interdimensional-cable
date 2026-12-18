import test from 'node:test';
import assert from 'node:assert/strict';
import { count } from '../src/chorus.mjs';

const expectRes = (res, window, counts, leader, total) => {
  assert.ok(res && typeof res === 'object');
  assert.ok(Object.isFrozen(res) && Object.isFrozen(res.counts));
  assert.deepEqual(Object.keys(res).sort(), ['counts', 'leader', 'total', 'window']);
  assert.equal(res.window, window);
  assert.equal(res.counts.length, 3);
  assert.deepEqual(res.counts, counts);
  assert.equal(res.leader, leader);
  assert.equal(res.total, total);
  assert.equal(res.total, res.counts[0] + res.counts[1] + res.counts[2]);
  assert.ok(res.total >= 0 && res.total <= 32);
};

test('tick boundaries and empty windows', () => {
  expectRes(count(0, []), 0, [0, 0, 0], -1, 0);
  expectRes(count(1199, []), 0, [0, 0, 0], -1, 0);
  expectRes(count(1200, []), 1200, [0, 0, 0], -1, 0);
  expectRes(count(71999, [[0, 0, 0], [71999, 31, 2]]), 70800, [0, 0, 1], 2, 1);
  for (const bad of [-1, 72000, 0.5, NaN, Infinity, -Infinity, '0', 0n, null, undefined, true]) {
    assert.equal(count(bad, []), null);
  }
});

test('window inclusivity and past/future isolation', () => {
  const votes = [[1199, 0, 0], [1200, 1, 1], [1500, 2, 1], [2399, 3, 2], [2400, 4, 0]];
  expectRes(count(1199, votes), 0, [1, 0, 0], 0, 1);
  expectRes(count(1200, votes), 1200, [0, 1, 0], 1, 1);
  expectRes(count(1500, votes), 1200, [0, 2, 0], 1, 2);
  expectRes(count(2399, votes), 1200, [0, 2, 1], 1, 3);
  expectRes(count(2400, votes), 2400, [1, 0, 0], 0, 1);
});

test('one voice per seat, arrival-order ties, and withdraw', () => {
  const votes = [[10, 5, 0], [10, 5, 2], [11, 6, -1], [12, 7, 1], [12, 7, -1], [13, 8, -1], [13, 8, 2], [14, 5, 2]];
  expectRes(count(14, votes), 0, [0, 0, 2], 2, 2);
  expectRes(count(10, [[10, 0, 0], [10, 1, 1]]), 0, [1, 1, 0], -1, 2);
  expectRes(count(10, [[10, 0, 0], [10, 1, 1], [10, 2, 2]]), 0, [1, 1, 1], -1, 3);
  expectRes(count(10, [[10, 0, 0], [10, 1, 0], [10, 2, 1], [10, 3, 2]]), 0, [2, 1, 1], 0, 4);
  expectRes(count(10, [[10, 0, 0], [10, 0, -1]]), 0, [0, 0, 0], -1, 0);
});

test('capacity bounds: 32 seats and 1024..1025 votes', () => {
  const fullSeats = Array.from({ length: 32 }, (_, s) => [s, s, s % 3]);
  expectRes(count(31, fullSeats), 0, [11, 11, 10], -1, 32);
  const maxVotes = Array.from({ length: 1024 }, (_, i) => [i, i % 32, i % 3]);
  expectRes(count(1199, maxVotes), 0, [11, 10, 11], -1, 32);
  const over = Array.from({ length: 1025 }, (_, i) => [i, i % 32, 0]);
  assert.equal(count(1199, over), null);
});

test('rejects invalid shapes, ranges, and order even outside window', () => {
  const badVotes = [
    [[-1, 0, 0]], [[72000, 0, 0]], [[1.5, 0, 0]], [[NaN, 0, 0]],
    [[10, 0, 0], [9, 1, 1]], [[1300, 0, 0], [1299, 1, 1]],
    [[0, -1, 0]], [[0, 32, 0]], [[0, 1.2, 0]],
    [[0, 0, -2]], [[0, 0, 3]], [[0, 0, 0.5]],
    [[0, '0', 0]], [[0, 0, '1']], [[0, 0]], [[0, 0, 0, 0]],
    [null], [{ 0: 0, 1: 0, 2: 0, length: 3 }], [new Int32Array([0, 0, 0])],
  ];
  for (const v of badVotes) assert.equal(count(1200, v), null);
  assert.equal(count(1200, [[1199, 0, 3]]), null);
  assert.equal(count(1200, { length: 0 }), null);
  assert.equal(count(0, null), null);
});

test('rejects holes, extra keys, and getters without calling them', () => {
  const outerHole = [];
  outerHole.length = 1;
  assert.equal(count(0, outerHole), null);
  assert.equal(count(0, [[0, , 0]]), null);
  const extraOuter = [];
  extraOuter.tag = 1;
  assert.equal(count(0, extraOuter), null);
  const extraInner = [0, 0, 0];
  Object.defineProperty(extraInner, 'meta', { value: 1 });
  assert.equal(count(0, [extraInner]), null);
  let calls = 0;
  const gOuter = [];
  Object.defineProperty(gOuter, 0, { get() { calls++; return [0, 0, 0]; } });
  const gInner = [2500, 0, 0];
  Object.defineProperty(gInner, 'note', { get() { calls++; return 1; } });
  const gTime = [0, 0, 0];
  Object.defineProperty(gTime, 0, { get() { calls++; return 0; } });
  assert.equal(count(0, gOuter), null);
  assert.equal(count(0, [gInner]), null);
  assert.equal(count(0, [gTime]), null);
  assert.equal(calls, 0);
});

test('purity and 10-second lantern scene experience', () => {
  const votes = [[1200, 0, 0], [1500, 1, 1], [1800, 2, 1], [2100, 0, 1], [2200, 1, -1], [2399, 3, 0]];
  const snap = structuredClone(votes);
  expectRes(count(1200, votes), 1200, [1, 0, 0], 0, 1);
  expectRes(count(1500, votes), 1200, [1, 1, 0], -1, 2);
  expectRes(count(1800, votes), 1200, [1, 2, 0], 1, 3);
  expectRes(count(2100, votes), 1200, [0, 3, 0], 1, 3);
  expectRes(count(2200, votes), 1200, [0, 2, 0], 1, 2);
  expectRes(count(2399, votes), 1200, [1, 2, 0], 1, 3);
  expectRes(count(2400, votes), 2400, [0, 0, 0], -1, 0);
  expectRes(count(0, Object.freeze([Object.freeze([0, 0, 0])])), 0, [1, 0, 0], 0, 1);
  assert.deepEqual(votes, snap);
});
