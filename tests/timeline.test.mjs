import test from 'node:test';
import assert from 'node:assert/strict';
import * as mod from '../src/dial.mjs';

const { dial, worldline } = mod;
const MAX = 2147483647;
const PASSAGES = ['Quay', 'Counter', 'Window', 'Ferry', 'Workshop', 'Home'];
const KEYS = ['beat', 'day', 'face', 'hourAngle', 'minuteAngle', 'open', 'part', 'passage', 'secondAngle', 'tick', 'time'];

// Independent oracle in 1/5 fictional-second units (6 per tick).
function oracle(raw) {
  const tick = raw === 0 ? 0 : raw;
  const s5 = tick * 6;
  const dayS5 = s5 % 432000;
  const min = Math.floor(dayS5 / 300);
  const part = Math.floor(dayS5 / 72000);
  return {
    tick, day: 1 + Math.floor(s5 / 432000),
    time: `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`,
    face: tick * 3, part, passage: PASSAGES[part],
    hourAngle: dayS5 / 1200, minuteAngle: (dayS5 % 18000) / 50,
    secondAngle: ((dayS5 % 300) * 6) / 5,
    beat: Math.floor(tick / 30) % 4, open: dayS5 % 72000 < 43200,
  };
}

function checkDial(t) {
  const got = dial(t);
  assert.equal(Object.isFrozen(got), true);
  assert.deepEqual(Object.keys(got).sort(), KEYS);
  assert.deepEqual(got, oracle(t));
  return got;
}

test('exports, -0 normalization, and fresh frozen records', () => {
  assert.deepEqual(Object.keys(mod).sort(), ['dial', 'worldline']);
  const a = checkDial(-0), b = checkDial(0);
  assert.equal(Object.is(a.tick, 0), true);
  assert.notEqual(a, b);
});

test('50 ticks per fictional minute and 5 ticks per 6 fictional seconds', () => {
  for (let k = 0; k <= 10; k += 1) {
    const r = checkDial(k * 5);
    assert.equal(r.secondAngle, (k * 36) % 360);
    assert.equal(r.time, k < 10 ? '00:00' : '00:01');
  }
  for (const [t, time, ang] of [[49, '00:00', 5.88], [50, '00:01', 6], [2950, '00:59', 354], [2999, '00:59', 359.88], [3000, '01:00', 0]]) {
    const r = checkDial(t);
    assert.equal(r.time, time);
    assert.equal(r.minuteAngle, ang);
  }
});

test('angle wrap and no rounding at fractional and boundary ticks', () => {
  const t1 = checkDial(1);
  assert.equal(t1.secondAngle, 7.2); assert.equal(t1.minuteAngle, 0.12); assert.equal(t1.hourAngle, 0.005);
  assert.equal(checkDial(3).secondAngle, 21.6);
  assert.equal(checkDial(49).secondAngle, 352.8);
  assert.equal(checkDial(71999).hourAngle, 359.995);
  for (const t of [0, 29, 30, 50, 59, 60, 89, 90, 119, 120, 2999, 3000, 18000, 36000, 54000, 71999]) {
    const r = checkDial(t);
    assert.ok(r.hourAngle >= 0 && r.hourAngle < 360 && r.minuteAngle >= 0 && r.minuteAngle < 360 && r.secondAngle >= 0 && r.secondAngle < 360);
  }
});

test('past one full day and 60s shutter across all six passages', () => {
  for (const d of [0, 1]) for (let p = 0; p < 6; p += 1) {
    for (const [off, open] of [[0, true], [7199, true], [7200, false], [11999, false]]) {
      const r = checkDial(d * 72000 + p * 12000 + off);
      assert.equal(r.day, d + 1); assert.equal(r.part, p);
      assert.equal(r.passage, PASSAGES[p]); assert.equal(r.open, open);
    }
  }
  const wrap = checkDial(72000);
  assert.equal(wrap.time, '00:00'); assert.equal(wrap.hourAngle, 0); assert.equal(checkDial(144000).day, 3);
});

test('high tick count keeps exact integer and angle precision', () => {
  for (const t of [MAX - 72000, MAX - 50, MAX - 1, MAX]) checkDial(t);
  const top = checkDial(MAX);
  assert.equal(top.face, 6442450941); assert.equal(top.day, 29827);
  assert.equal(top.time, '03:52'); assert.equal(top.open, false);
});

test('worldline stride, endpoint append, cap, and freezing', () => {
  const exact = worldline(0, 2550, 10);
  assert.equal(Object.isFrozen(exact), true); assert.equal(Object.isFrozen(exact[255]), true);
  assert.equal(exact.length, 256); assert.deepEqual(exact[255], oracle(2550));
  assert.notEqual(exact, worldline(0, 2550, 10));
  const tail = worldline(0, 2541, 10);
  assert.equal(tail.length, 256); assert.deepEqual(tail[255], oracle(2541));
  assert.deepEqual(worldline(0, 72000, 72000), [oracle(0), oracle(72000)]);
  assert.equal(Object.is(worldline(-0, -0, 1)[0].tick, 0), true);
  assert.deepEqual(worldline(MAX - 5, MAX, 2).map((r) => r.tick), [MAX - 5, MAX - 3, MAX - 1, MAX]);
  for (const args of [[0, 256, 1], [0, 2551, 10], [0, MAX, 1], [0, MAX, 72000]]) assert.equal(worldline(...args), null);
});

test('rejection cases for dial and worldline', () => {
  for (const bad of [-1, MAX + 1, 0.5, 1.1, NaN, Infinity, -Infinity, '0', null, undefined, true, false, 0n, {}, []]) {
    assert.equal(dial(bad), null); assert.equal(worldline(bad, 10, 1), null); assert.equal(worldline(0, bad, 1), null);
  }
  assert.equal(worldline(10, 9, 1), null);
  for (const bad of [-0, 0, -1, 72001, 1.5, NaN, Infinity, '1', null, undefined, true, 1n]) assert.equal(worldline(0, 10, bad), null);
});
