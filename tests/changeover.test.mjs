import test from 'node:test';
import assert from 'node:assert/strict';
import { assess } from '../src/changeover.mjs';

const row = (t = 0, a = 0, f = 'knit', n = 60, r = 0.5) => [t, a, f, n, r];
const ok = {
  accepted: true, missing: 0, extra: 0, wrongActor: 0,
  wrongNote: 0, reachErrors: 0, worst: 0, changes: 0,
};
const freeze = (p) => Object.freeze(p.map((r) => Object.freeze(r)));

test('re-casting the same gesture in different shapes is accepted', () => {
  const ref = [row(0, 0, 'knit', 0, 0), row(10, 1, 'knit', null, 0.5), row(71999, 2, 'brass', 127, 1)];
  const cand = [row(0, 0, 'brass', 0, 0.025), row(10, 1, 'moth', null, 0.5), row(71999, 2, 'brass', 127, 0.984375)];
  const res = assess(ref, cand);
  assert.deepEqual(Object.keys(res).sort(), Object.keys(ok).sort());
  assert.deepEqual(res, { ...ok, worst: 0.025, changes: 2 });
});

test('identical performance returns all zeros and accepted true', () => {
  const perf = [row(0, 0, 'knit', 60, 0.5)];
  assert.deepEqual(assess(perf, perf), ok);
});

test('reach tolerance is strictly greater than 0.025', () => {
  assert.deepEqual(assess([row(0, 0, 'knit', 60, 0)], [row(0, 0, 'knit', 60, 0.025)]), { ...ok, worst: 0.025 });
  assert.deepEqual(assess([row(0, 0, 'knit', 60, 0)], [row(0, 0, 'knit', 60, 0.025000000001)]), { ...ok, accepted: false, reachErrors: 1, worst: 0.025000000001 });
  assert.deepEqual(assess([row(0, 0, 'knit', 60, 1)], [row(0, 0, 'knit', 60, 0)]), { ...ok, accepted: false, reachErrors: 1, worst: 1 });
});

test('aligns by tick with no interpolation; disjoint ticks yield worst 0', () => {
  const ref = [row(0, 0, 'knit', 60, 0), row(20, 0, 'knit', 60, 1)];
  assert.deepEqual(assess(ref, [row(10, 2, 'brass', 12, 0.5)]), { ...ok, accepted: false, missing: 2, extra: 1 });
});

test('counts actor, note including null, reach, form, missing, extra on shared ticks', () => {
  const ref = [row(0, 0, 'knit', 60, 0), row(1, 0, 'knit', null, 0.25), row(2, 1, 'brass', 60, 0.5), row(3, 1, 'brass', null, 0.5), row(4, 2, 'moth', 60, 0)];
  const cand = [row(1, 1, 'moth', null, 0.5), row(2, 1, 'brass', null, 0.5), row(3, 1, 'brass', 60, 0.5), row(4, 2, 'moth', 64, 0.015625), row(5, 0, 'knit', 12, 1)];
  assert.deepEqual(assess(ref, cand), { accepted: false, missing: 1, extra: 1, wrongActor: 1, wrongNote: 3, reachErrors: 1, worst: 0.25, changes: 1 });
});

test('accepted iff missing, extra, wrongActor, wrongNote, reachErrors are all zero', () => {
  const base = [row(10, 0, 'knit', 60, 0.5)];
  const cases = [
    [[row(10, 0, 'knit', 60, 0.5), row(11)], base, { missing: 1 }],
    [base, [row(10, 0, 'knit', 60, 0.5), row(11)], { extra: 1 }],
    [base, [row(10, 1, 'knit', 60, 0.5)], { wrongActor: 1 }],
    [base, [row(10, 0, 'knit', 61, 0.5)], { wrongNote: 1 }],
    [base, [row(10, 0, 'knit', 60, 0.75)], { reachErrors: 1, worst: 0.25 }],
  ];
  for (const [r, c, diff] of cases) assert.deepEqual(assess(r, c), { ...ok, accepted: false, ...diff });
});

test('symmetry swaps missing and extra and never mutates frozen inputs', () => {
  const ref = freeze([row(0, 0, 'knit', 60, 0.25), row(5, 1, 'moth', null, 0.5)]);
  const cand = freeze([row(5, 2, 'brass', 60, 0.5), row(8, 0, 'knit', 10, 0.1), row(9, 0, 'knit', 12, 0.2)]);
  const [snapR, snapC] = [structuredClone(ref), structuredClone(cand)];
  const [ab, ba] = [assess(ref, cand), assess(cand, ref)];
  assert.equal(ab.missing, 1);
  assert.equal(ab.extra, 2);
  assert.deepEqual(ba, { ...ab, missing: ab.extra, extra: ab.missing });
  assert.deepEqual(ref, snapR);
  assert.deepEqual(cand, snapC);
});

test('accepts max length 12000 and rejects length 0 and 12001', () => {
  const ref = Array.from({ length: 12000 }, (_, i) => row(i * 6, i % 3, 'knit', i % 128, 0.5));
  const cand = ref.map((r, i) => (i % 2 === 0 ? [r[0], r[1], 'moth', r[3], r[4]] : r));
  assert.deepEqual(assess(ref, cand), { ...ok, changes: 6000 });
  const tooLong = Array.from({ length: 12001 }, (_, i) => row(i));
  for (const bad of [[], tooLong]) { assert.equal(assess(bad, [row()]), null); assert.equal(assess([row()], bad), null); }
});

test('rejects invalid structures, types, ranges, order, sparse arrays, and extras', () => {
  const valid = [row()];
  const sparseList = [row()]; sparseList.length = 2;
  const sparseRow = row(); delete sparseRow[2];
  const badLists = [
    null, undefined, {}, { 0: row(), length: 1 }, [, row()], sparseList,
    Object.assign([row()], { extra: 1 }), [Object.assign(row(), { extra: 1 })],
    [null], [{ 0: 0, 1: 0, 2: 'knit', 3: 60, 4: 0.5, length: 5 }], [sparseRow],
    [[0, 0, 'knit', 60]], [[0, 0, 'knit', 60, 0.5, 1]], [row(5), row(5)], [row(5), row(4)],
    [row(-1)], [row(72000)], [row(1.5)], [row(NaN)], [row(Infinity)], [row('0')],
    [row(0, -1)], [row(0, 3)], [row(0, 0.5)], [row(0, '0')], [row(0, null)], [row(0, true)],
    [row(0, 0, 'Knit')], [row(0, 0, 'silk')], [row(0, 0, '')], [row(0, 0, null)], [row(0, 0, 0)],
    [row(0, 0, 'knit', -1)], [row(0, 0, 'knit', 128)], [row(0, 0, 'knit', 60.5)],
    [row(0, 0, 'knit', '60')], [[0, 0, 'knit', undefined, 0.5]], [row(0, 0, 'knit', NaN)], [row(0, 0, 'knit', false)],
    [row(0, 0, 'knit', 60, -0.01)], [row(0, 0, 'knit', 60, 1.01)], [row(0, 0, 'knit', 60, NaN)],
    [row(0, 0, 'knit', 60, Infinity)], [row(0, 0, 'knit', 60, -Infinity)], [row(0, 0, 'knit', 60, '0.5')], [row(0, 0, 'knit', 60, null)],
  ];
  for (const bad of badLists) { assert.equal(assess(bad, valid), null); assert.equal(assess(valid, bad), null); }
});

test('rejects accessors on a list or row without invoking them', () => {
  let calls = 0;
  const valid = [row()];
  const listWithGetter = [row()];
  Object.defineProperty(listWithGetter, 0, { enumerable: true, get() { calls++; return row(); } });
  const rowWithGetter = row();
  Object.defineProperty(rowWithGetter, 4, { get() { calls++; return 0.5; } });
  for (const bad of [listWithGetter, [rowWithGetter]]) {
    assert.equal(assess(bad, valid), null);
    assert.equal(assess(valid, bad), null);
  }
  assert.equal(calls, 0);
});
