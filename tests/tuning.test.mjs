// MIT License
// Independent contract tests for ./tuning.mjs (pure ES2020 guest-seat signal).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tune } from '../src/tuning.mjs';

const EXPECTED_KEYS = ['camera', 'listening', 'seats', 'sparks', 'turn', 'votes'];
const DEFAULT_STATE = {
  camera: 'sky',
  seats: ['sky', 'guide', 'clock'],
  votes: [],
  listening: true,
  turn: 0,
  sparks: 0,
};

function assertValidShape(state) {
  assert.notEqual(state, null);
  assert.equal(typeof state, 'object');
  assert.equal(Object.getPrototypeOf(state), Object.prototype);
  assert.equal(Object.isFrozen(state), true);
  assert.equal(Object.getOwnPropertySymbols(state).length, 0);
  assert.deepEqual(Object.getOwnPropertyNames(state).sort(), EXPECTED_KEYS);

  assert.equal(Array.isArray(state.seats), true);
  assert.equal(Object.getPrototypeOf(state.seats), Array.prototype);
  assert.equal(Object.isFrozen(state.seats), true);

  assert.equal(Array.isArray(state.votes), true);
  assert.equal(Object.getPrototypeOf(state.votes), Array.prototype);
  assert.equal(Object.isFrozen(state.votes), true);
}

function assertState(log, expected) {
  const actual = tune(log);
  assertValidShape(actual);
  assert.deepEqual(actual, expected);
  return actual;
}

function withArrayPrototypeIndexZero(descriptor, fn) {
  const hadOwn = Object.prototype.hasOwnProperty.call(Array.prototype, 0);
  const previous = hadOwn
    ? Object.getOwnPropertyDescriptor(Array.prototype, 0)
    : undefined;

  Object.defineProperty(Array.prototype, 0, descriptor);
  try {
    return fn();
  } finally {
    if (hadOwn && previous) {
      Object.defineProperty(Array.prototype, 0, previous);
    } else {
      delete Array.prototype[0];
    }
  }
}

describe('module contract and return invariants', () => {
  it('exports only the tune function', async () => {
    const mod = await import('../src/tuning.mjs');
    assert.deepEqual(Object.keys(mod), ['tune']);
    assert.equal(typeof tune, 'function');
    assert.equal(mod.tune, tune);
  });

  it('returns the default frozen plain state for an empty log', () => {
    assertState([], DEFAULT_STATE);
  });

  it('returns fresh independent objects and arrays on repeated calls with the same log', () => {
    const log = ['vote guide', 'glow'];
    const first = assertState(log, {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['guide'],
      listening: true,
      turn: 0,
      sparks: 1,
    });
    const second = assertState(log, {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['guide'],
      listening: true,
      turn: 0,
      sparks: 1,
    });

    assert.notEqual(first, second);
    assert.notEqual(first.seats, second.seats);
    assert.notEqual(first.votes, second.votes);

    assert.throws(() => { first.turn = 99; }, TypeError);
    assert.throws(() => { first.seats.push('extra'); }, TypeError);
    assert.throws(() => { first.votes.push('extra'); }, TypeError);
  });

  it('replays purely without mutating the input log', () => {
    const frozenLog = Object.freeze(['vote guide', 'cut', 'glow']);
    const sealedLog = Object.seal(['listen', 'glow']);
    const nonExtensibleLog = Object.preventExtensions(['clear']);

    assertState(frozenLog, {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 1,
    });
    assert.deepEqual(frozenLog, ['vote guide', 'cut', 'glow']);

    assertState(sealedLog, { ...DEFAULT_STATE, sparks: 1 });
    assertState(nonExtensibleLog, DEFAULT_STATE);
  });

  it('accepts length 256 and rejects length 257 even if reset appears earlier', () => {
    const atLimit = new Array(256).fill('cut');
    assertState(atLimit, { ...DEFAULT_STATE, turn: 256 });

    const overLimit = new Array(257).fill('cut');
    overLimit[10] = 'reset';
    assert.equal(tune(overLimit), null);
  });
});

describe('short readable trace', () => {
  it('walks through a complete round on one signal', () => {
    const trace = [
      'vote guide',   // queue a vote for guide
      'vote clock',   // tie: guide arrived before clock
      'cut',          // turn 1 -> guide wins the tie; votes clear
      'glow',         // sparks 1 (independent of camera and votes)
      'rest guide',   // active seat rests -> falls back to first available (sky)
      'return guide', // guide returns in its canonical middle slot; camera stays sky
      'see clock',    // manual switch to clock; listening stays true
      'vote sky',     // queue a vote that quiet will clear
      'quiet',        // stop listening and clear votes
      'listen',       // resume listening
      'clear',        // sparks 0
    ];

    assertState(trace, {
      camera: 'clock',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });
  });
});

describe('manual selection (see)', () => {
  it('selects any available seat immediately and discards pending votes', () => {
    assertState(['vote sky', 'vote clock', 'see guide'], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    // Selecting the already-active seat is valid and still discards votes.
    assertState(['vote guide', 'see sky'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });
  });

  it('does not change listening, turn, or sparks', () => {
    assertState(['glow', 'glow', 'quiet', 'see clock'], {
      camera: 'clock',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: false,
      turn: 0,
      sparks: 2,
    });
  });

  it('rejects selecting a resting seat or selecting when no seats remain', () => {
    assert.equal(tune(['rest guide', 'see guide']), null);
    assert.equal(tune(['rest sky', 'rest guide', 'rest clock', 'see sky']), null);
  });
});

describe('voting (vote) and cutting (cut)', () => {
  it('records up to three votes in received order, allowing duplicates', () => {
    assertState(['vote clock', 'vote sky', 'vote clock'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['clock', 'sky', 'clock'],
      listening: true,
      turn: 0,
      sparks: 0,
    });
  });

  it('rejects a fourth vote in the same turn, then accepts three more after cut', () => {
    assert.equal(tune(['vote sky', 'vote guide', 'vote clock', 'vote sky']), null);

    assertState([
      'vote sky', 'vote sky', 'vote sky',
      'cut',
      'vote guide', 'vote guide', 'vote clock',
    ], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['guide', 'guide', 'clock'],
      listening: true,
      turn: 1,
      sparks: 0,
    });
  });

  it('applies plurality over an earlier minority vote', () => {
    assertState(['vote sky', 'vote clock', 'vote clock', 'cut'], {
      camera: 'clock',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });

    assertState(['vote guide', 'vote clock', 'vote guide', 'cut'], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });
  });

  it('breaks ties by earliest received vote rather than seat order or incumbent', () => {
    // 2-way tie: clock beats sky even though sky is first in seat order and incumbent.
    assertState(['vote clock', 'vote sky', 'cut'], {
      camera: 'clock',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });

    // 3-way tie: clock beats guide and sky.
    assertState(['vote clock', 'vote guide', 'vote sky', 'cut'], {
      camera: 'clock',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });

    // 2-way tie after manual switch to clock: guide beats clock (incumbent).
    assertState(['see clock', 'vote guide', 'vote clock', 'cut'], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });
  });

  it('advances turn and keeps current camera on cut with no votes or while quiet', () => {
    assertState(['see guide', 'cut'], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });

    assertState(['vote clock', 'quiet', 'cut'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: false,
      turn: 1,
      sparks: 0,
    });
  });

  it('rejects voting while quiet, for a resting seat, or when all seats rest', () => {
    assert.equal(tune(['quiet', 'vote sky']), null);
    assert.equal(tune(['rest clock', 'vote clock']), null);
    assert.equal(tune(['rest sky', 'rest guide', 'rest clock', 'vote sky']), null);
  });
});

describe('resting (rest) and returning (return)', () => {
  it('switches away from a resting active seat to the first remaining seat in order', () => {
    assertState(['rest sky'], {
      camera: 'guide',
      seats: ['guide', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    assertState(['see guide', 'rest guide'], {
      camera: 'sky',
      seats: ['sky', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    assertState(['see clock', 'rest sky', 'rest clock'], {
      camera: 'guide',
      seats: ['guide'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });
  });

  it('keeps the active camera when resting a different seat', () => {
    assertState(['see clock', 'rest guide'], {
      camera: 'clock',
      seats: ['sky', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 0,
    });
  });

  it('removes only votes for the resting seat and preserves order for tie-breaking', () => {
    assertState(['vote guide', 'vote clock', 'vote sky', 'rest guide'], {
      camera: 'sky',
      seats: ['sky', 'clock'],
      votes: ['clock', 'sky'],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    // After guide rests, clock is the earliest remaining tied vote.
    assertState(['vote guide', 'vote clock', 'vote sky', 'rest guide', 'cut'], {
      camera: 'clock',
      seats: ['sky', 'clock'],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 0,
    });
  });

  it('enters waiting on shore when all seats rest, and allows cut/glow/clear/quiet/listen', () => {
    assertState([
      'rest clock',
      'rest sky',
      'rest guide',
      'cut',
      'glow',
      'quiet',
      'listen',
    ], {
      camera: null,
      seats: [],
      votes: [],
      listening: true,
      turn: 1,
      sparks: 1,
    });
  });

  it('restores seats in canonical order with no cost and switches camera only from null', () => {
    // Return while camera is already active: restores slot without switching.
    assertState([
      'vote guide',
      'rest sky',
      'rest clock',
      'return clock',
      'return sky',
    ], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: ['guide'],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    // Return from shore (camera null): first restored becomes active; second keeps it.
    assertState([
      'rest sky',
      'rest guide',
      'rest clock',
      'quiet',
      'return clock',
      'return sky',
    ], {
      camera: 'clock',
      seats: ['sky', 'clock'],
      votes: [],
      listening: false,
      turn: 0,
      sparks: 0,
    });
  });

  it('preserves sparks when resting and returning', () => {
    assertState(['glow', 'glow', 'glow', 'rest sky', 'return sky'], {
      camera: 'guide',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: true,
      turn: 0,
      sparks: 3,
    });
  });

  it('rejects resting a resting seat or returning an available seat', () => {
    assert.equal(tune(['rest sky', 'rest sky']), null);
    assert.equal(tune(['return sky']), null);
    assert.equal(tune(['rest sky', 'return sky', 'return sky']), null);
  });
});

describe('listening (quiet and listen)', () => {
  it('makes quiet and listen idempotent and clears votes only on quiet', () => {
    assertState(['listen', 'vote guide', 'listen'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['guide'],
      listening: true,
      turn: 0,
      sparks: 0,
    });

    assertState(['vote guide', 'vote clock', 'quiet', 'quiet'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: false,
      turn: 0,
      sparks: 0,
    });
  });
});

describe('sparks (glow and clear)', () => {
  it('caps glow at 3 without failing and makes clear idempotent', () => {
    assertState(['glow', 'glow', 'glow', 'glow', 'glow'], {
      ...DEFAULT_STATE,
      sparks: 3,
    });

    assertState(['clear', 'clear', 'glow', 'clear'], DEFAULT_STATE);
  });

  it('keeps sparks completely independent from seats, votes, listening, and turn', () => {
    assertState(['vote guide', 'glow', 'quiet', 'glow', 'clear', 'glow'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: [],
      listening: false,
      turn: 0,
      sparks: 1,
    });
  });
});

describe('reset', () => {
  it('resets from default, mutated, or shore states and continues cleanly', () => {
    assertState(['reset', 'reset'], DEFAULT_STATE);

    assertState([
      'see clock',
      'vote guide',
      'cut',
      'glow',
      'glow',
      'rest sky',
      'rest guide',
      'rest clock',
      'quiet',
      'reset',
    ], DEFAULT_STATE);

    assertState(['rest sky', 'rest guide', 'rest clock', 'reset', 'vote sky', 'glow'], {
      camera: 'sky',
      seats: ['sky', 'guide', 'clock'],
      votes: ['sky'],
      listening: true,
      turn: 0,
      sparks: 1,
    });
  });

  it('still rejects illegal actions occurring before or after reset', () => {
    assert.equal(tune(['invalid', 'reset']), null);
    assert.equal(tune(['return sky', 'reset']), null);
    assert.equal(tune(['reset', 'rest sky', 'vote sky']), null);
  });
});

describe('malformed inputs, exact strings, and rare corner cases', () => {
  it('rejects non-arrays, subclasses, array-likes, and mutated array prototypes', () => {
    class SubArray extends Array {}
    const sub = new SubArray('cut');
    const customProto = Object.setPrototypeOf(['cut'], Object.create(Array.prototype));
    const nullProto = Object.setPrototypeOf([], null);
    const objProto = Object.setPrototypeOf([], Object.prototype);
    const fakeArray = Object.create(Array.prototype);
    const args = (function () { return arguments; }('cut'));

    const invalidInputs = [
      undefined,
      null,
      true,
      false,
      0,
      NaN,
      42,
      0n,
      '',
      'cut',
      Symbol('log'),
      {},
      { length: 0 },
      { 0: 'cut', length: 1 },
      new Set(['cut']),
      new Map(),
      new Uint8Array(0),
      () => [],
      args,
      sub,
      customProto,
      nullProto,
      objProto,
      fakeArray,
      Array.prototype,
    ];

    for (const input of invalidInputs) {
      assert.equal(tune(input), null);
    }
  });

  it('rejects sparse arrays and inherited indices without invoking prototype getters', () => {
    const holeyLength = new Array(1);
    const midHole = ['cut', , 'cut']; // eslint-disable-line no-sparse-arrays
    const deleted = ['cut', 'cut'];
    delete deleted[0];
    const extended = ['cut'];
    extended.length = 2;

    assert.equal(tune(holeyLength), null);
    assert.equal(tune(midHole), null);
    assert.equal(tune(deleted), null);
    assert.equal(tune(extended), null);

    // Inherited data property on Array.prototype.
    const inheritedDataResult = withArrayPrototypeIndexZero(
      { value: 'cut', configurable: true, enumerable: true, writable: true },
      () => tune(new Array(1)),
    );
    assert.equal(inheritedDataResult, null);

    // Inherited getter on Array.prototype must never run.
    let protoGetterCalls = 0;
    const inheritedGetterResult = withArrayPrototypeIndexZero(
      {
        configurable: true,
        enumerable: true,
        get() {
          protoGetterCalls += 1;
          return 'cut';
        },
      },
      () => tune(new Array(1)),
    );
    assert.equal(inheritedGetterResult, null);
    assert.equal(protoGetterCalls, 0);
  });

  it('rejects own element getters without invoking them', () => {
    let enumGetterCalls = 0;
    const withEnumGetter = [];
    Object.defineProperty(withEnumGetter, 0, {
      enumerable: true,
      configurable: true,
      get() {
        enumGetterCalls += 1;
        return 'cut';
      },
    });
    assert.equal(tune(withEnumGetter), null);
    assert.equal(enumGetterCalls, 0);

    let throwingGetterCalls = 0;
    const withThrowingGetter = [];
    Object.defineProperty(withThrowingGetter, 0, {
      enumerable: false,
      configurable: true,
      get() {
        throwingGetterCalls += 1;
        throw new Error('getter must never be called');
      },
    });
    assert.equal(tune(withThrowingGetter), null);
    assert.equal(throwingGetterCalls, 0);
  });

  it('rejects extra own string keys and symbol keys on arrays', () => {
    const withExtra = ['cut'];
    withExtra.extra = 1;
    assert.equal(tune(withExtra), null);

    const withHidden = ['cut'];
    Object.defineProperty(withHidden, 'hidden', { value: 1, enumerable: false });
    assert.equal(tune(withHidden), null);

    for (const key of ['00', '-1', '1.5', '4294967295', '__proto__']) {
      const arr = ['cut'];
      Object.defineProperty(arr, key, { value: 'cut', enumerable: true });
      assert.equal(tune(arr), null);
    }

    const withSymbol = ['cut'];
    withSymbol[Symbol('meta')] = true;
    assert.equal(tune(withSymbol), null);

    const withIterator = [];
    withIterator[Symbol.iterator] = function* () { yield 'reset'; };
    assert.equal(tune(withIterator), null);

    const withTag = [];
    withTag[Symbol.toStringTag] = 'Array';
    assert.equal(tune(withTag), null);
  });

  it('rejects boxed primitives, coercible objects, and non-string elements', () => {
    const badElements = [
      new String('cut'),
      new Number(0),
      new Boolean(true),
      Object(Symbol('cut')),
      { toString() { return 'cut'; } },
      { valueOf() { return 'cut'; } },
      { [Symbol.toPrimitive]() { return 'cut'; } },
      null,
      undefined,
      0,
      true,
      ['cut'],
      {},
      Symbol('cut'),
    ];

    for (const elem of badElements) {
      assert.equal(tune([elem]), null);
    }
  });

  it('requires exact action strings and rejects prototype names and unknown actions', () => {
    const badActions = [
      '',
      ' cut',
      'cut ',
      'CUT',
      'Cut',
      'see  sky',
      'see\tsky',
      'vote\nsky',
      'see sky\0',
      'see',
      'see ',
      'see moon',
      'vote',
      'vote moon',
      'rest',
      'rest moon',
      'return',
      'return moon',
      'cut sky',
      'listen sky',
      'quiet sky',
      'glow 1',
      'clear sparks',
      'reset all',
      '__proto__',
      'constructor',
      'toString',
      'valueOf',
      'hasOwnProperty',
    ];

    for (const action of badActions) {
      assert.equal(tune([action]), null);
    }
  });

  it('returns null instead of throwing when given hostile throwing proxies', () => {
    const traps = ['getPrototypeOf', 'getOwnPropertyDescriptor', 'ownKeys', 'get'];
    for (const trap of traps) {
      const hostile = new Proxy(['cut'], {
        [trap]() {
          throw new Error(`boom on ${trap}`);
        },
      });
      assert.equal(tune(hostile), null);
    }
  });
});
