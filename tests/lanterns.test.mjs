import test from 'node:test';
import assert from 'node:assert/strict';
import { village } from '../src/lanterns.mjs';

const KEYS = ['calls', 'complete', 'echo', 'hint', 'lit', 'resting', 'step', 'windows'];
const ALPHA = 'DEG';
const callsFor = (seed) => [0, 1, 2].map((i) =>
  ALPHA[(seed + i) % 3] +
  ALPHA[(Math.floor(seed / 3) + 2 * i + 1) % 3] +
  ALPHA[(Math.floor(seed / 9) + i + 2) % 3]
);
const checkInvariants = (state) => {
  assert.deepEqual(Object.keys(state).sort(), KEYS);
  assert.equal(state.calls.length, 3);
  for (const c of state.calls) assert.match(c, /^[DEG]{3}$/);
  assert.equal(new Set(state.calls.map((c) => c[0])).size, 3);
  assert.equal(state.windows.length, 3);
  assert.ok(Number.isInteger(state.lit) && state.lit >= 0 && state.lit <= 3);
  assert.deepEqual(state.windows, [0, 1, 2].map((i) => i < state.lit));
  assert.ok(Number.isInteger(state.step) && state.step >= 0 && state.step <= 2);
  assert.equal(state.complete, state.lit === 3);
  assert.equal(typeof state.resting, 'boolean');
  assert.ok(state.hint === null || state.hint === state.calls[state.lit]?.[state.step]);
  assert.ok(state.echo === '' || state.echo === state.calls[state.lit]);
};

test('initial state, key shape, determinism, and seed call formula', () => {
  for (const seed of [0, 1, 2, 17, 65535]) {
    const s = village(seed);
    assert.deepEqual(s, village(seed, []));
    checkInvariants(s);
    assert.deepEqual(s, {
      calls: callsFor(seed),
      windows: [false, false, false],
      step: 0,
      lit: 0,
      complete: false,
      hint: null,
      resting: false,
      echo: '',
    });
  }
  assert.deepEqual(village(0).calls, ['DEG', 'EDD', 'GGE']);
  assert.deepEqual(village(65535).calls, ['DDG', 'EGD', 'GEE']);
});

test('rejects invalid seeds and non-array, oversized, or lower-case histories', () => {
  for (const bad of [-1, 65536, 1.5, NaN, Infinity, -Infinity, '0', true, null, undefined, {}]) {
    assert.equal(village(bad), null);
  }
  for (const bad of ['D', null, {}, 0, ['d'], ['e'], ['g'], ['Listen'], ['Hint'], ['Rest'], ['Back'], ['C'], [''], [null], [1]]) {
    assert.equal(village(0, bad), null);
  }
  assert.equal(village(0, Array(129).fill('back')), null);
  assert.ok(village(0, Array(128).fill('back')) !== null);
});

test('rejects sparse arrays, unexpected keys, getters without invocation, and post-win junk', () => {
  const sparse = [, 'D'];
  assert.equal(village(0, sparse), null);
  assert.equal(village(0, Array(1)), null);
  assert.equal(village(0, Object.assign(['D'], { extra: 1 })), null);

  let called = false;
  const withGetter = [];
  Object.defineProperty(withGetter, 0, { enumerable: true, get() { called = true; return 'D'; } });
  assert.equal(village(0, withGetter), null);
  assert.equal(called, false);

  const win = [...'DEGEDDGGE'];
  assert.equal(village(0, [...win, 'd']), null);
  assert.equal(village(0, [...win, , 'back']), null);
  const winGetter = [...win];
  let postCalled = false;
  Object.defineProperty(winGetter, 9, { enumerable: true, get() { postCalled = true; return 'back'; } });
  assert.equal(village(0, winGetter), null);
  assert.equal(postCalled, false);
});

test('cooperative listen, hint, rest, back, and full completion flow', () => {
  let s = village(0, ['back', 'listen', 'hint']);
  checkInvariants(s);
  assert.deepEqual([s.echo, s.hint, s.step, s.resting], ['DEG', 'D', 0, false]);

  s = village(0, ['D', 'hint', 'listen']);
  assert.deepEqual([s.step, s.hint, s.echo], [1, 'E', 'DEG']);

  s = village(0, ['D', 'hint', 'listen', 'D']);
  assert.deepEqual([s.step, s.hint, s.echo], [1, null, '']);

  s = village(0, ['rest', 'listen', 'hint', 'D']);
  assert.deepEqual([s.resting, s.step, s.hint, s.echo], [true, 0, null, '']);
  s = village(0, ['D', 'hint', 'listen', 'rest', 'G', 'back']);
  assert.deepEqual([s.resting, s.step, s.hint, s.echo], [false, 1, 'E', 'DEG']);

  const first = village(0, [...'DEG']);
  assert.deepEqual([first.lit, first.step, first.windows, first.complete], [1, 0, [true, false, false], false]);
  const done = village(0, [...'DEGEDDGGE']);
  assert.deepEqual(done, { calls: ['DEG', 'EDD', 'GGE'], windows: [true, true, true], step: 0, lit: 3, complete: true, hint: null, resting: false, echo: '' });
  assert.deepEqual(village(0, [...'DEGEDDGGE', 'listen', 'hint', 'rest', 'back', 'D', 'E', 'G']), done);
});

test('mismatch keeps longest prefix-suffix overlap and never mutates input or leaks state', () => {
  assert.equal(village(0, ['D', 'E', 'D']).step, 1);
  assert.equal(village(0, ['D', 'E', 'E']).step, 0);
  assert.equal(village(0, [...'DEG', 'E', 'D', 'E']).step, 1);
  assert.equal(village(0, [...'DEGEDD', 'G', 'G', 'G']).step, 2);

  const hist = ['D', 'listen'];
  const s = village(0, hist);
  assert.deepEqual(hist, ['D', 'listen']);
  if (!Object.isFrozen(s.windows)) { s.windows[0] = true; assert.deepEqual(village(0, hist).windows, [false, false, false]); }
  if (!Object.isFrozen(s.calls)) { s.calls[0] = 'XXX'; assert.deepEqual(village(0, hist).calls, ['DEG', 'EDD', 'GGE']); }
});
