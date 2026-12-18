import test from 'node:test';
import assert from 'node:assert/strict';
import { listen } from '../src/duet.mjs';

const RESULT_KEYS = ['extra', 'matches', 'median', 'missed', 'perfect'];
const isDense = (a) => Array.isArray(a) && Array.from({ length: a.length }, (_, i) => Object.hasOwn(a, i)).every(Boolean);

function assertInvariants(beat, taps, res) {
  assert.ok(res && typeof res === 'object' && !Array.isArray(res));
  assert.deepEqual(Object.keys(res).sort(), RESULT_KEYS);
  assert.ok(isDense(res.matches) && isDense(res.missed) && isDense(res.extra));
  const usedB = [], usedT = [];
  let prevB = -1, prevT = -1;
  for (const m of res.matches) {
    assert.ok(isDense(m) && m.length === 3);
    const [bi, ti, delta] = m;
    assert.ok(bi > prevB && ti > prevT && delta === taps[ti] - beat[bi] && Math.abs(delta) <= 140);
    prevB = bi; prevT = ti;
    usedB.push(bi); usedT.push(ti);
  }
  assert.deepEqual([...usedB, ...res.missed].sort((a, b) => a - b), beat.map((_, i) => i));
  assert.deepEqual([...usedT, ...res.extra].sort((a, b) => a - b), taps.map((_, i) => i));
  assert.ok(res.missed.every((v, i, a) => i === 0 || v > a[i - 1]));
  assert.ok(res.extra.every((v, i, a) => i === 0 || v > a[i - 1]));
  const abs = res.matches.map(([, , d]) => Math.abs(d)).sort((a, b) => a - b);
  assert.equal(res.perfect, abs.filter((d) => d <= 42).length);
  const mid = abs.length >> 1;
  assert.equal(res.median, abs.length === 0 ? null : abs.length % 2 ? abs[mid] : (abs[mid - 1] + abs[mid]) / 2);
}

test('six-note wooden drum and brass bell measure', () => {
  const beat = Object.freeze([500, 1000, 1500, 2000, 2500, 3000]);
  const taps = Object.freeze([480, 1000, 1000, 1542, 2043, 3050, 3400]);
  const res = listen(beat, taps);
  assertInvariants(beat, taps, res);
  assert.deepEqual(res, {
    matches: [[0, 0, -20], [1, 1, 0], [2, 3, 42], [3, 4, 43], [5, 5, 50]],
    missed: [4], extra: [2, 6], perfect: 3, median: 42,
  });
  assert.deepEqual(listen(beat, taps), res);
});

test('window, perfect, median, and empty-match boundaries', () => {
  const empty = listen([100, 300], []);
  assertInvariants([100, 300], [], empty);
  assert.deepEqual(empty, { matches: [], missed: [0, 1], extra: [], perfect: 0, median: null });

  const outside = listen([1000], [859, 1141]);
  assertInvariants([1000], [859, 1141], outside);
  assert.deepEqual(outside, { matches: [], missed: [0], extra: [0, 1], perfect: 0, median: null });

  const edges = listen([1000, 2000, 3000, 4000], [860, 2140, 2958, 4042]);
  assertInvariants([1000, 2000, 3000, 4000], [860, 2140, 2958, 4042], edges);
  assert.deepEqual(edges, {
    matches: [[0, 0, -140], [1, 1, 140], [2, 2, -42], [3, 3, 42]],
    missed: [], extra: [], perfect: 2, median: 91,
  });
  assert.deepEqual(listen([1000, 2000], [957, 2043]), {
    matches: [[0, 0, -43], [1, 1, 43]], missed: [], extra: [], perfect: 0, median: 43,
  });
  assert.deepEqual(listen([100, 300], [110, 311]), {
    matches: [[0, 0, 10], [1, 1, 11]], missed: [], extra: [], perfect: 2, median: 10.5,
  });
});

test('optimal pairing priority and lexicographical tie-breaking', () => {
  const cases = [
    [[100, 150], [10, 100], { matches: [[0, 0, -90], [1, 1, -50]], missed: [], extra: [], perfect: 0, median: 70 }],
    [[100, 200], [180], { matches: [[1, 0, -20]], missed: [0], extra: [], perfect: 1, median: 20 }],
    [[100], [80, 120], { matches: [[0, 0, -20]], missed: [], extra: [1], perfect: 1, median: 20 }],
    [[100, 200], [150], { matches: [[0, 0, 50]], missed: [1], extra: [], perfect: 0, median: 50 }],
    [[100, 200, 300], [150, 250], { matches: [[0, 0, 50], [1, 1, 50]], missed: [2], extra: [], perfect: 0, median: 50 }],
    [[100, 200], [100, 100, 100], { matches: [[0, 0, 0], [1, 1, -100]], missed: [], extra: [2], perfect: 1, median: 50 }],
  ];
  for (const [beat, taps, expected] of cases) {
    const res = listen(beat, taps);
    assertInvariants(beat, taps, res);
    assert.deepEqual(res, expected);
  }
});

test('input bounds, max valid sizes, and no getter calls', () => {
  assert.deepEqual(listen([0], [0]), { matches: [[0, 0, 0]], missed: [], extra: [], perfect: 1, median: 0 });
  assert.deepEqual(listen([179950, 180000], [180000]), { matches: [[1, 0, 0]], missed: [0], extra: [], perfect: 1, median: 0 });
  const beat32 = Object.freeze(Array.from({ length: 32 }, (_, i) => i * 50));
  const taps64 = Object.freeze(Array.from({ length: 64 }, (_, i) => Math.floor(i / 2) * 50));
  const full = listen(beat32, taps64);
  assertInvariants(beat32, taps64, full);
  assert.deepEqual(full.matches, beat32.map((_, i) => [i, i * 2, 0]));
  assert.deepEqual(full.extra, beat32.map((_, i) => i * 2 + 1));

  const badBeats = [null, undefined, '0', { 0: 0, length: 1 }, new Int32Array([0]), [], new Array(1),
    Array.from({ length: 33 }, (_, i) => i * 50), [0, , 100], Object.assign([0], { note: 1 }),
    [-1], [180001], [100.5], [NaN], [Infinity], ['100'], [100n], [null], [100, 149], [100, 100], [150, 100]];
  for (const b of badBeats) assert.equal(listen(b, [0]), null);
  const badTaps = [null, undefined, { 0: 0, length: 1 }, new Int32Array([0]), Array(65).fill(0), [0, , 100],
    Object.assign([0], { tag: 1 }), [-1], [180001], [0.5], [NaN], [Infinity], ['0'], [0n], [null], [100, 99]];
  for (const t of badTaps) assert.equal(listen([0], t), null);

  for (const [side, key] of [['beat', 0], ['taps', 0], ['beat', 'extra'], ['taps', 'extra']]) {
    let calls = 0;
    const g = [0];
    Object.defineProperty(g, key, { enumerable: true, get() { calls++; return 0; } });
    assert.equal(side === 'beat' ? listen(g, [0]) : listen([0], g), null);
    assert.equal(calls, 0);
  }
});
