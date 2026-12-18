import test from 'node:test';
import assert from 'node:assert/strict';
import { hop } from '../src/footfall.mjs';

const KEYS = ['arrive', 'landed', 'lift', 'x', 'y'];
const approx = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps, `${a} !== ${b}`);
const checkSample = (r) => {
  assert.ok(r && typeof r === 'object' && Object.isFrozen(r));
  assert.deepEqual(Reflect.ownKeys(r).sort(), KEYS);
  assert.deepEqual(Object.keys(r).sort(), KEYS);
  for (const k of ['x', 'y', 'lift']) {
    assert.ok(typeof r[k] === 'number' && Number.isFinite(r[k]) && !Object.is(r[k], -0), `bad ${k}`);
  }
  assert.equal(typeof r.landed, 'boolean');
  assert.equal(typeof r.arrive, 'boolean');
};

test('rejects invalid boundaries without invoking getters', () => {
  class SubArray extends Array {}
  const holeTail = [0]; holeTail.length = 2;
  const expando = [0, 0]; expando.tag = 1;
  let getterCalls = 0;
  const makeGetter = (i) => Object.defineProperty([0, 0], String(i), {
    enumerable: true, configurable: true, get() { getterCalls += 1; return 0; },
  });
  const badPts = [
    null, undefined, '0,0', { 0: 0, 1: 0, length: 2 }, new Float64Array([0, 0]),
    [], [0], [0, 0, 0], new Array(2), [, 0], holeTail, new SubArray(0, 0), expando,
    [NaN, 0], [0, Infinity], [-Infinity, 0], [-0.001, 0], [0, 1.001],
    ['0', 0], [0, false], [0, null], makeGetter(0), makeGetter(1),
  ];
  for (const bad of badPts) {
    assert.equal(hop(bad, [0, 0], 0, 10), null);
    assert.equal(hop([0, 0], bad, 0, 10), null);
  }
  assert.equal(getterCalls, 0);
  for (const e of [-72001, 72001, 0.5, -0.5, NaN, Infinity, -Infinity, '0', null, undefined, 0n, false]) {
    assert.equal(hop([0, 0], [1, 1], e, 10), null);
  }
  for (const d of [0, -1, 7201, 1.5, NaN, Infinity, -Infinity, '1', null, undefined, 1n, true]) {
    assert.equal(hop([0, 0], [1, 1], 0, d), null);
  }
  for (const q of [0, 1, 'false', null, {}]) {
    assert.equal(hop([0, 0], [1, 1], 0, 10, q), null);
  }
});

test('accepts extreme bounds, frozen points, defaults, and clears -0', () => {
  const zero = hop([-0, -0], [-0, -0], -0, 1, false);
  checkSample(zero);
  assert.deepEqual(zero, { x: 0, y: 0, lift: 0, landed: false, arrive: false });
  assert.ok(Object.is(zero.x, 0) && Object.is(zero.y, 0) && Object.is(zero.lift, 0));
  const a = Object.freeze([0, 1]), b = Object.freeze([1, 0]);
  const early = hop(a, b, -72000, 7200);
  checkSample(early);
  assert.deepEqual(early, { x: 0, y: 1, lift: 0, landed: false, arrive: false });
  const exact = hop(a, b, 7200, 7200, undefined);
  assert.deepEqual(exact, { x: 1, y: 0, lift: 0, landed: true, arrive: true });
  assert.deepEqual(hop(a, b, 72000, 7200), { x: 1, y: 0, lift: 0, landed: true, arrive: false });
  assert.deepEqual(hop(a, b, 3600, 7200), hop(a, b, 3600, 7200, false));
});

test('interpolates arc formula, in-place hop, and lift cap', () => {
  for (const [t, ux, uy, lift, landed, arrive] of [
    [0, 0, 0, 0, false, false], [1, 0.075, 0.1, 0.07875, false, false],
    [2, 0.15, 0.2, 0.105, false, false], [3, 0.225, 0.3, 0.07875, false, false],
    [4, 0.3, 0.4, 0, true, true], [5, 0.3, 0.4, 0, true, false],
  ]) {
    const r = hop([0, 0], [0.3, 0.4], t, 4);
    checkSample(r); approx(r.x, ux); approx(r.y, uy); approx(r.lift, lift);
    assert.equal(r.landed, landed); assert.equal(r.arrive, arrive);
  }
  const inPlace = hop([0.5, 0.5], [0.5, 0.5], 1, 2);
  checkSample(inPlace); approx(inPlace.x, 0.5); approx(inPlace.y, 0.5); approx(inPlace.lift, 0.05);
  const capped = hop([0, 0], [1, 1], 1, 2);
  checkSample(capped); approx(capped.lift, 0.18);
});

test('keeps beats identical in quiet mode and preserves purity', () => {
  const start = [0.2, 0.8], end = [0.9, 0.1], d = 12;
  let arrivals = 0, prevX = -Infinity, prevY = Infinity;
  for (let t = -2; t <= d + 2; t += 1) {
    const live = hop(start, end, t, d, false), quiet = hop(start, end, t, d, true);
    checkSample(live); checkSample(quiet);
    assert.ok(Object.is(quiet.lift, 0));
    assert.equal(quiet.x, live.x); assert.equal(quiet.y, live.y);
    assert.equal(quiet.landed, live.landed); assert.equal(quiet.arrive, live.arrive);
    assert.ok(live.x >= 0 && live.x <= 1 && live.y >= 0 && live.y <= 1);
    assert.ok(live.lift >= 0 && live.lift <= 0.18);
    assert.ok(live.x >= prevX && live.y <= prevY);
    prevX = live.x; prevY = live.y;
    if (live.arrive) arrivals += 1;
    if (t >= 0 && t <= d) {
      const mirror = hop(end, start, d - t, d);
      approx(live.x, mirror.x); approx(live.y, mirror.y);
      approx(live.lift, mirror.lift);
      approx(live.lift, hop(start, end, d - t, d).lift);
    }
  }
  assert.equal(arrivals, 1);
  assert.deepEqual(hop([0, 0], [1, 1], 1, 1), { x: 1, y: 1, lift: 0, landed: true, arrive: true });
  assert.deepEqual(hop([0, 0], [1, 1], 2, 1), { x: 1, y: 1, lift: 0, landed: true, arrive: false });
  assert.deepEqual(start, [0.2, 0.8]); assert.deepEqual(end, [0.9, 0.1]);
});
