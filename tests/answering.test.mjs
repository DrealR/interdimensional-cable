import test from 'node:test';
import assert from 'node:assert/strict';
import { answer } from '../src/answering.mjs';

const PITCHES = [62, 64, 67];
const STYLES = ['echo', 'turn', 'home'];
const TICKS = [0, 60, 120, 180, 240, 300];
const EVENT_KEYS = ['note', 'part', 'tick'];

const secondMeasure = (notes, style) => {
  if (style === 'echo') return notes.map((n) => n + 12);
  if (style === 'turn') return [notes[2], notes[1], notes[0]];
  return [notes[2], 64, 62];
};

const withProp = (arr, key, desc) => Object.defineProperty(arr, key, desc);

test('returns frozen 2-measure score for all 27 phrases and 3 styles', () => {
  for (const a of PITCHES) {
    for (const b of PITCHES) {
      for (const c of PITCHES) {
        const input = [a, b, c];
        for (const style of STYLES) {
          const out = answer(input, style);
          assert.deepEqual(input, [a, b, c]);
          assert.equal(Array.isArray(out), true);
          assert.equal(Object.isFrozen(out), true);
          assert.equal(out.length, 6);
          const notes = [...input, ...secondMeasure(input, style)];
          out.forEach((ev, i) => {
            assert.equal(Object.isFrozen(ev), true);
            assert.equal(Reflect.ownKeys(ev).length, 3);
            assert.deepEqual(Object.keys(ev).sort(), EVENT_KEYS);
            assert.deepEqual(ev, { tick: TICKS[i], note: notes[i], part: i < 3 ? 0 : 1 });
          });
        }
      }
    }
  }
});

test('preserves call phrase and sister answer experience across barline', () => {
  const phrase = [62, 67, 64];
  const echo = answer(phrase, 'echo');
  const turn = answer(phrase, 'turn');
  const home = answer(phrase, 'home');
  for (let i = 0; i < 5; i += 1) {
    assert.equal(echo[i + 1].tick - echo[i].tick, 60);
  }
  for (const score of [echo, turn, home]) {
    assert.deepEqual(score.slice(0, 3).map((e) => e.note), phrase);
    for (const ev of score) {
      assert.ok(Number.isInteger(ev.note) && ev.note >= 62 && ev.note <= 79);
      assert.ok(Number.isInteger(ev.tick) && ev.tick >= 0 && ev.tick <= 300);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    assert.equal(echo[i + 3].note - echo[i].note, 12);
    assert.equal(turn[i + 3].note, phrase[2 - i]);
  }
  assert.equal(echo[4].note - echo[3].note, phrase[1] - phrase[0]);
  assert.equal(echo[5].note - echo[4].note, phrase[2] - phrase[1]);
  assert.deepEqual(home.slice(3).map((e) => e.note), [phrase[2], 64, 62]);
  assert.deepEqual(answer([62, 64, 67], 'home').slice(3).map((e) => e.note), [67, 64, 62]);
});

test('accepts frozen ordinary array and leaves invalid array untouched', () => {
  const frozen = Object.freeze([64, 62, 67]);
  assert.deepEqual(answer(frozen, 'turn').map((e) => e.note), [64, 62, 67, 67, 62, 64]);
  const bad = [62, 65, 67];
  assert.equal(answer(bad, 'echo'), null);
  assert.deepEqual(bad, [62, 65, 67]);
});

test('rejects wrong shape, holes, extra keys, subclasses and coercion', () => {
  class SubArray extends Array {}
  const sub = new SubArray(62, 64, 67);
  const proto = Object.setPrototypeOf([62, 64, 67], Object.create(Array.prototype));
  const sym = withProp([62, 64, 67], Symbol('s'), { value: 1 });
  const hidden = withProp([62, 64, 67], 'x', { value: 1, enumerable: false });
  const extra = Object.assign([62, 64, 67], { x: 1 });
  const invalid = [
    null, undefined, '626467', { 0: 62, 1: 64, 2: 67, length: 3 },
    new Int32Array([62, 64, 67]), new Set([62, 64, 67]),
    [], [62], [62, 64], [62, 64, 67, 62],
    [60, 64, 67], [61, 64, 67], [62, 63, 67], [62, 65, 67],
    [62, 66, 67], [62, 64, 68], [62, 64, 74], [62.5, 64, 67],
    [NaN, 64, 67], [Infinity, 64, 67], [-Infinity, 64, 67], [-62, 64, 67],
    ['62', 64, 67], [true, 64, 67], [62n, 64, 67], [Object(62), 64, 67],
    [{ valueOf: () => 62 }, 64, 67], [null, 64, 67], [undefined, 64, 67],
    [, 64, 67], [62, , 67], [62, 64, ,], new Array(3),
    sub, proto, sym, hidden, extra,
  ];
  for (const notes of invalid) assert.equal(answer(notes, 'echo'), null);
});

test('rejects getters without invoking them and rejects unknown styles', () => {
  for (const key of [0, 1, 2, 'x']) {
    let called = false;
    const getter = withProp([62, 64, 67], key, {
      enumerable: true,
      get() { called = true; return key === 'x' ? 1 : PITCHES[key]; },
    });
    assert.equal(answer(getter, 'echo'), null);
    assert.equal(called, false);
  }
  const badStyles = [
    'call', '', 'echo ', 'ECHO', 'turn ', 'Home', undefined, null, 0,
    Symbol('echo'), new String('echo'), { toString: () => 'echo' },
  ];
  for (const style of badStyles) assert.equal(answer([62, 64, 67], style), null);
});
