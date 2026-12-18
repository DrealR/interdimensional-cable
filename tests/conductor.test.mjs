import test from 'node:test';
import assert from 'node:assert/strict';
import { receive } from '../src/conductor.mjs';

const pkt = (over = {}) => ({ v: 1, id: 1, kind: 'bell', lane: 0, ...over });
const def = (obj, k, desc) => Object.defineProperty(obj, k, desc);

function assertEvent(actual, expected, input) {
  assert.notEqual(actual, null);
  assert.notEqual(actual, input);
  assert.equal(Object.getPrototypeOf(actual), Object.prototype);
  assert.equal(Object.isFrozen(actual), true);
  assert.deepEqual(Reflect.ownKeys(actual).sort(), ['ended', 'quiet', 'sequence', 'voice']);
  assert.deepEqual(actual, expected);
}

test('accepts a musical phrase and advances sequence across valid bounds', () => {
  let seq = 0;
  for (const lane of [0, 1, 2]) {
    const p = pkt({ id: seq + 1, kind: 'bell', lane }), ev = receive(seq, p, true);
    assertEvent(ev, { sequence: seq + 1, voice: lane, ended: false, quiet: false }, p);
    seq = ev.sequence;
  }
  const rest = pkt({ id: seq + 1, kind: 'rest', lane: -1 });
  assertEvent(receive(seq, rest, true), { sequence: seq + 1, voice: -1, ended: false, quiet: true }, rest);
  const fin = pkt({ id: 65535, kind: 'finish', lane: -1 });
  assertEvent(receive(65534, fin, true), { sequence: 65535, voice: -1, ended: true, quiet: false }, fin);
});

test('observation mode blocks bells but accepts rest and finish', () => {
  for (const lane of [0, 1, 2]) assert.equal(receive(0, pkt({ lane }), false), null);
  const rest = pkt({ id: 10, kind: 'rest', lane: -1 });
  assertEvent(receive(9, rest, false), { sequence: 10, voice: -1, ended: false, quiet: true }, rest);
  const fin = pkt({ id: 11, kind: 'finish', lane: -1 });
  assertEvent(receive(10, fin, false), { sequence: 11, voice: -1, ended: true, quiet: false }, fin);
});

test('rejects invalid sequences, duplicates, older ids, gaps, and wraparound', () => {
  for (const s of [-1, 65535, 1.5, NaN, Infinity, -Infinity, '0', 0n, null, undefined, true, false]) assert.equal(receive(s, pkt({ id: 1 }), true), null);
  for (const [s, id] of [[0, 0], [5, 5], [5, 4], [5, 7], [0, 2], [65534, 0], [65534, 65536]]) assert.equal(receive(s, pkt({ id }), true), null);
  for (const id of [1.5, '1', 1n, NaN, Infinity, true, null, undefined]) assert.equal(receive(0, pkt({ id }), true), null);
});

test('enforces exact version, boolean canPlay, kind, and lane ranges', () => {
  for (const v of [0, 2, -1, 1.5, '1', true, 1n, NaN, null, undefined]) assert.equal(receive(0, pkt({ v }), true), null);
  for (const play of [1, 0, 'true', 'false', '', null, undefined, {}]) {
    for (const p of [pkt(), pkt({ kind: 'rest', lane: -1 }), pkt({ kind: 'finish', lane: -1 })]) {
      assert.equal(receive(0, p, play), null);
    }
  }
  for (const kind of ['BELL', 'bell ', 'Rest', 'note', '', null, undefined, 0, '__proto__']) assert.equal(receive(0, pkt({ kind, lane: 0 }), true), null);
  for (const lane of [-1, 3, -2, 0.5, 1.5, '0', 0n, NaN, Infinity, null, false, true]) assert.equal(receive(0, pkt({ lane }), true), null);
  for (const kind of ['rest', 'finish']) {
    for (const lane of [0, 1, 2, -2, -1.5, '-1', NaN, null, undefined, false]) {
      assert.equal(receive(0, pkt({ kind, lane }), true), null);
    }
  }
});

test('rejects missing, extra, metadata, symbol, inherited, and nonenumerable keys', () => {
  for (const key of ['v', 'id', 'kind', 'lane']) {
    const missing = pkt();
    delete missing[key];
    assert.equal(receive(0, missing, true), null);
    assert.equal(receive(0, def(pkt(), key, { value: pkt()[key], enumerable: false }), true), null);
  }
  for (const [k, v] of [['extra', 1], ['url', 'https://example.test'], ['note', 'x'], ['markup', '<b/>'], ['identity', 'a']]) {
    assert.equal(receive(0, pkt({ [k]: v }), true), null);
  }
  const sym = Symbol('s');
  assert.equal(receive(0, def(pkt(), '__proto__', { value: {}, enumerable: true }), true), null);
  assert.equal(receive(0, def(pkt(), 'hidden', { value: 1, enumerable: false }), true), null);
  assert.equal(receive(0, { ...pkt(), [sym]: 1 }, true), null);
  assert.equal(receive(0, def(pkt(), sym, { value: 1, enumerable: false }), true), null);
  assert.equal(receive(0, Object.create(pkt()), true), null);
  assert.equal(receive(0, Object.assign(Object.create({ extra: 1 }), pkt()), true), null);
  assert.equal(receive(0, Object.assign(Object.create({ lane: 0 }), { v: 1, id: 1, kind: 'bell' }), true), null);
});

test('rejects getters without invoking them, arrays, primitives, and wrong prototypes', () => {
  for (const [k, val, en] of [['v', 1, true], ['id', 1, true], ['kind', 'bell', true], ['lane', 0, true], ['extra', 1, true], ['h', 1, false]]) {
    let calls = 0;
    const p = def(pkt(), k, { enumerable: en, configurable: true, get() { calls += 1; return val; } });
    assert.equal(receive(0, p, true), null);
    assert.equal(calls, 0);
  }
  class Packet {}
  for (const bad of [null, undefined, 1, 'bell', true, () => {}, [], Object.assign([], pkt()), Object.assign(Object.create({}), pkt()), Object.assign(new Packet(), pkt()), Object.assign(new Date(), pkt()), Object.assign(new Map(), pkt())]) {
    assert.equal(receive(0, bad, true), null);
  }
});

test('is pure and leaves input packets untouched', () => {
  const input = pkt({ id: 4, kind: 'bell', lane: 2 });
  const before = Object.getOwnPropertyDescriptors(input);
  const first = receive(3, input, true);
  const second = receive(3, input, true);
  assert.deepEqual(Object.getOwnPropertyDescriptors(input), before);
  assertEvent(first, { sequence: 4, voice: 2, ended: false, quiet: false }, input);
  assertEvent(second, { sequence: 4, voice: 2, ended: false, quiet: false }, input);
  assert.notEqual(first, second);
});
