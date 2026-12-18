import test from 'node:test';
import assert from 'node:assert/strict';
import { shore } from '../src/tideline.mjs';

const LADDER = [50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74];
const BOUND = 1e12;

test('maps full linear ramp with exact ladder rounding, lanes, and frozen records', () => {
  const input = Array.from({ length: 121 }, (_, k) => k);
  const out = shore(input, 121);
  assert.equal(out.length, 121);
  assert.equal(Object.isFrozen(out), true);
  for (let i = 0; i <= 120; i += 1) {
    const r = out[i];
    assert.equal(Object.isFrozen(r), true);
    assert.deepEqual(Object.keys(r).sort(), ['i', 'lane', 'level', 'note']);
    assert.equal(Reflect.ownKeys(r).length, 4);
    assert.deepEqual(r, { i, level: i, note: LADDER[Math.round(i / 12)], lane: i < 40 ? 0 : i < 80 ? 1 : 2 });
  }
});

test('default width is 48 and boundary widths and sample lengths succeed', () => {
  const def = shore([0, 10]);
  assert.equal(def.length, 48);
  assert.deepEqual(def[0], { i: 0, level: 0, note: 50, lane: 0 });
  assert.deepEqual(def[47], { i: 47, level: 120, note: 74, lane: 2 });
  assert.equal(shore([0, 10], undefined).length, 48);
  const min = shore([0, 10], 2);
  assert.deepEqual(min.map((r) => r.level), [0, 120]);
  const max = shore(Array.from({ length: 4096 }, (_, i) => i), 240);
  assert.equal(max.length, 240);
  assert.equal(max[0].level, 0);
  assert.equal(max[239].level, 120);
});

test('interpolates linearly, normalizes full range, and handles constant series', () => {
  assert.deepEqual(shore([0, 25, 100], 4), [
    { i: 0, level: 0, note: 50, lane: 0 }, { i: 1, level: 20, note: 55, lane: 0 },
    { i: 2, level: 60, note: 62, lane: 1 }, { i: 3, level: 120, note: 74, lane: 2 },
  ]);
  assert.deepEqual(shore([-BOUND, 0, BOUND], 5), [
    { i: 0, level: 0, note: 50, lane: 0 }, { i: 1, level: 30, note: 57, lane: 0 },
    { i: 2, level: 60, note: 62, lane: 1 }, { i: 3, level: 90, note: 69, lane: 2 },
    { i: 4, level: 120, note: 74, lane: 2 },
  ]);
  for (const v of [0, -0, 42.5, -BOUND, BOUND]) {
    assert.deepEqual(shore([v, v, v], 5).map((r) => [r.level, r.note, r.lane]), Array(5).fill([60, 62, 1]));
  }
});

test('rejects invalid samples shapes, lengths, extras, holes, getters, and values', () => {
  class Tide extends Array {}
  const sparse = [0, , 2];
  const deleted = [0, 1, 2];
  delete deleted[1];
  const extra = Object.assign([0, 1], { extra: 1 });
  const hidden = Object.defineProperty([0, 1], 'hidden', { value: 1 });
  const invalid = [
    null, undefined, '01', 12, { 0: 0, 1: 1, length: 2 }, new Float64Array([0, 1]), new Tide(0, 1),
    [], [1], Array(4097).fill(0), sparse, Array(3), deleted, extra, hidden,
    [0, NaN], [0, Infinity], [-Infinity, 0], [0, -BOUND - 1], [0, BOUND + 1],
    [0, '1'], [0, null], [0, undefined], [0, true], [0, 1n], [{ valueOf: () => 1 }, 2],
  ];
  for (const bad of invalid) assert.equal(shore(bad), null);

  let ran = 0;
  const idxGetter = [0, 1];
  Object.defineProperty(idxGetter, 1, { get() { ran += 1; return 1; }, enumerable: true });
  const propGetter = [0, 1];
  Object.defineProperty(propGetter, 'tag', { get() { ran += 1; return 'x'; }, enumerable: true });
  assert.equal(shore(idxGetter), null);
  assert.equal(shore(propGetter), null);
  assert.equal(ran, 0);
});

test('rejects invalid widths', () => {
  const bad = [1, 0, -4, 241, 2.5, NaN, Infinity, -Infinity, '48', null, true, 48n, Number.MAX_SAFE_INTEGER + 1];
  for (const w of bad) assert.equal(shore([0, 10], w), null);
});

test('preserves purity, immutability, determinism, and musical contour invariants', () => {
  const raw = [2, 4, 8];
  const first = shore(raw, 7);
  assert.deepEqual(raw, [2, 4, 8]);
  assert.deepEqual(first, shore(Object.freeze([2, 4, 8]), 7));
  assert.deepEqual(first, shore([102, 104, 108], 7));
  assert.deepEqual(first, shore([20, 40, 80], 7));
  assert.deepEqual(shore([100, 25, 0], 4).map((r) => r.level), shore([0, 25, 100], 4).map((r) => r.level).reverse());
  const snapshot = structuredClone(first);
  raw[1] = 100;
  assert.deepEqual(first, snapshot);
  assert.throws(() => { first.push({}); }, TypeError);
  assert.throws(() => { first[0].level = 1; }, TypeError);

  const climb = shore([-50, -10, 0, 5, 5, 30, 90], 25);
  assert.equal(climb[0].level, 0);
  assert.equal(climb[24].level, 120);
  for (let i = 1; i < climb.length; i += 1) {
    assert.ok(climb[i].level >= climb[i - 1].level && climb[i].note >= climb[i - 1].note && climb[i].lane >= climb[i - 1].lane);
    assert.ok(Number.isInteger(climb[i].level) && climb[i].level >= 0 && climb[i].level <= 120);
    assert.ok(LADDER.includes(climb[i].note));
  }
});
