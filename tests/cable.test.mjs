import test from 'node:test';
import assert from 'node:assert/strict';
import * as mod from '../src/cable.mjs';
import { cube, cable } from '../src/cable.mjs';

const approx = (actual, expected, eps = 1e-12, msg) => {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    msg ?? `expected ${actual} to be within ${eps} of ${expected}`
  );
};

// Independent 4x4 double-rotation matrix in (x,w) and (y,z) planes.
function referenceCube(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const R = [
    [c, 0, 0, -s],
    [0, c, -s, 0],
    [0, s, c, 0],
    [s, 0, 0, c],
  ];
  const points = [];
  for (let i = 0; i < 16; i++) {
    const v = [
      i & 1 ? 1 : -1,
      i & 2 ? 1 : -1,
      i & 4 ? 1 : -1,
      i & 8 ? 1 : -1,
    ];
    const r = R.map((row) => row.reduce((acc, m, k) => acc + m * v[k], 0));
    const normSq = r[0] ** 2 + r[1] ** 2 + r[2] ** 2 + r[3] ** 2;
    approx(normSq, 4, 1e-12, '4D rotation must preserve tesseract radius^2 = 4');
    const denom = 3.5 - r[3];
    points.push([r[0] / denom, r[1] / denom, r[2] / denom]);
  }
  return points;
}

// Closed-form integral of [sin(12πt) * sin^2(2πt) * exp(-2t) / (1 + d)]^2 on [0, 0.5].
function analyticPulseEnergy(distance) {
  const terms = [
    [6, 0],
    [-8, 2],
    [2, 4],
    [-1, 8],
    [4, 10],
    [-6, 12],
    [4, 14],
    [-1, 16],
  ];
  const sum = terms.reduce((acc, [c, k]) => acc + c / (4 + (Math.PI * k) ** 2), 0);
  return ((1 - Math.exp(-2)) * sum) / (32 * (1 + distance) ** 2);
}

test('module exports exactly cube and cable and returns pure JSON-shaped data', () => {
  assert.deepEqual(Object.keys(mod).sort(), ['cable', 'cube']);
  assert.equal(typeof cube, 'function');
  assert.equal(typeof cable, 'function');

  const c1 = cube(0.37);
  assert.deepEqual(Object.keys(c1).sort(), ['edges', 'points']);
  assert.deepEqual(JSON.parse(JSON.stringify(c1)), c1);

  // Mutating returned structures must not affect subsequent calls.
  c1.points[0][0] = 999;
  c1.edges[0][0] = 999;
  c1.edges.pop();
  const c2 = cube(0.37);
  assert.equal(c2.edges.length, 32);
  assert.deepEqual(c2.edges[0], [0, 1]);
  assert.notEqual(c2.points[0][0], 999);

  const w1 = cable(45, 120, 0.25);
  assert.deepEqual(Object.keys(w1).sort(), ['first', 'height', 'second']);
  assert.deepEqual(JSON.parse(JSON.stringify(w1)), w1);
});

test('malformed arguments return null and leave inputs unchanged', () => {
  const obj = { a: 1 };
  const arr = [0];

  for (const bad of [
    undefined,
    null,
    NaN,
    Infinity,
    -Infinity,
    '0',
    '',
    true,
    false,
    obj,
    arr,
    1n,
    Symbol('x'),
  ]) {
    assert.equal(cube(bad), null);
    assert.equal(cable(bad, 120, 0.5), null);
    assert.equal(cable(10, bad, 0.5), null);
    assert.equal(cable(10, 120, bad), null);
  }
  assert.equal(cube(), null);
  assert.equal(cable(), null);
  assert.equal(cable(10, 120), null);

  // Out-of-range and non-integer domain rejections for cable.
  assert.equal(cable(-1, 120, 0), null);
  assert.equal(cable(1_000_001, 120, 0), null);
  assert.equal(cable(10.5, 120, 0), null);
  assert.equal(cable(10, 89, 0), null);
  assert.equal(cable(10, 541, 0), null);
  assert.equal(cable(10, 120.5, 0), null);
  assert.equal(cable(10, 120, -1e-9), null);
  assert.equal(cable(10, 120, 1 + 1e-9), null);

  // Inputs untouched.
  assert.deepEqual(obj, { a: 1 });
  assert.deepEqual(arr, [0]);

  // Valid boundary values succeed (including -0).
  assert.notEqual(cube(-0), null);
  assert.notEqual(cable(-0, 90, -0), null);
  assert.notEqual(cable(1_000_000, 540, 1), null);
});

test('cube edges form exact lexicographically sorted 4D hypercube topology', () => {
  const { edges } = cube(0);
  assert.equal(edges.length, 32);

  const degrees = new Array(16).fill(0);
  const seen = new Set();

  for (let k = 0; k < edges.length; k++) {
    const [i, j] = edges[k];
    assert.ok(Number.isInteger(i) && Number.isInteger(j));
    assert.ok(i >= 0 && j < 16 && i < j, `invalid edge [${i},${j}]`);

    // Differ by exactly one bit.
    const diff = i ^ j;
    assert.ok(diff !== 0 && (diff & (diff - 1)) === 0, `[${i},${j}] must differ by 1 bit`);

    // Strictly ascending lexicographic order by integer pair.
    if (k > 0) {
      const [pi, pj] = edges[k - 1];
      assert.ok(pi < i || (pi === i && pj < j), `edges out of order at ${k}`);
    }

    const key = `${i},${j}`;
    assert.ok(!seen.has(key));
    seen.add(key);
    degrees[i]++;
    degrees[j]++;
  }

  assert.deepEqual(degrees, new Array(16).fill(4));
  assert.deepEqual(edges[0], [0, 1]);
  assert.deepEqual(edges[3], [0, 8]);
  assert.deepEqual(edges[31], [14, 15]);
});

test('cube produces genuine 4D tesseract vertex motion and perspective depth', () => {
  // Angle 0: binary index order gives inner cube (±2/9 for w=-1) and outer cube (±0.4 for w=+1).
  const at0 = cube(0);
  assert.equal(at0.points.length, 16);
  for (let i = 0; i < 16; i++) {
    const sx = i & 1 ? 1 : -1;
    const sy = i & 2 ? 1 : -1;
    const sz = i & 4 ? 1 : -1;
    const sw = i & 8 ? 1 : -1;
    const denom = 3.5 - sw;
    const [x, y, z] = at0.points[i];
    approx(x, sx / denom);
    approx(y, sy / denom);
    approx(z, sz / denom);
  }

  // Match independent 4x4 rotation matrix across angles, including negative and large radians.
  for (const angle of [-2.7, -0.5, 0, Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 10.3]) {
    const { points } = cube(angle);
    const ref = referenceCube(angle);
    for (let i = 0; i < 16; i++) {
      for (let axis = 0; axis < 3; axis++) {
        assert.ok(Number.isFinite(points[i][axis]));
        assert.ok(!Object.is(points[i][axis], -0));
        approx(points[i][axis], ref[i][axis], 1e-13);
      }
    }
  }

  // Genuine 4D inside-out turn: at π/2, w' = x, so vertices with x=+1 move to the outer shell.
  const atQuarter = cube(Math.PI / 2);
  const innerRadius0 = Math.hypot(...at0.points[1]); // x=+1, w=-1 -> inner shell at angle 0
  const outerRadius0 = Math.hypot(...at0.points[8]); // x=-1, w=+1 -> outer shell at angle 0
  const radius1AtQuarter = Math.hypot(...atQuarter.points[1]); // x=+1 -> w'=+1 -> outer shell
  const radius8AtQuarter = Math.hypot(...atQuarter.points[8]); // x=-1 -> w'=-1 -> inner shell
  approx(innerRadius0, Math.sqrt(3) / 4.5);
  approx(outerRadius0, Math.sqrt(3) / 2.5);
  approx(radius1AtQuarter, outerRadius0);
  approx(radius8AtQuarter, innerRadius0);

  // At π, all four coordinates negate: vertex i maps to vertex (15 - i) at angle 0.
  const atHalf = cube(Math.PI);
  for (let i = 0; i < 16; i++) {
    for (let axis = 0; axis < 3; axis++) {
      approx(atHalf.points[i][axis], at0.points[15 - i][axis], 1e-13);
    }
  }

  // 2π periodicity.
  const a = cube(0.83);
  const b = cube(0.83 + 2 * Math.PI);
  for (let i = 0; i < 16; i++) {
    for (let axis = 0; axis < 3; axis++) {
      approx(a.points[i][axis], b.points[i][axis], 1e-13);
    }
  }
});

test('cable analytic propagation, boundaries, causality, and interference', () => {
  // Exact closed-form values at distance = 0 (delay = 0) and distance = 0.5 (delay = 54).
  const checkSingle = (u, d) => {
    const tick = Math.round(u + d * 108);
    const res = cable(tick, 360, d);
    const s = u / 360;
    const expected =
      (Math.sin(2 * Math.PI * 6 * s) * Math.sin((Math.PI * u) / 180) ** 2 * Math.exp(-2 * s)) /
      (1 + d);
    approx(res.first, expected, 1e-15);
    assert.equal(res.second, 0);
    assert.equal(res.height, res.first);
  };

  for (const d of [0, 0.25, 0.5, 1]) {
    for (const u of [1, 15, 30, 45, 60, 75, 90, 120, 135, 150, 179]) {
      checkSingle(u, d);
    }
  }

  // Specific closed-form trig identities at u = 45 (sin(3π/2)=-1, sin^2(π/4)=0.5) and u = 90 (sin(3π)=0).
  approx(cable(45, 360, 0).first, -0.5 * Math.exp(-0.25), 1e-15);
  approx(cable(90, 360, 0).first, 0, 1e-15);

  // Non-integer arrival delay: distance = 0.1 -> delay = 10.8 ticks.
  assert.deepEqual(cable(10, 360, 0.1), { height: 0, first: 0, second: 0 });
  assert.ok(cable(11, 360, 0.1).first > 0);
  assert.ok(cable(190, 360, 0.1).first < 0); // u = 179.2 -> in final negative half-cycle (150, 180)
  assert.deepEqual(cable(191, 360, 0.1), { height: 0, first: 0, second: 0 });

  // Causality: before second strike arrives, changing gap must not change output.
  for (const d of [0, 0.3, 0.7, 1]) {
    const tick = Math.floor(90 + d * 108); // at or before earliest possible second arrival
    const baseline = cable(tick, 90, d);
    assert.equal(baseline.second, 0);
    for (const gap of [120, 180, 360, 540]) {
      assert.deepEqual(cable(tick, gap, d), baseline);
    }
  }

  // Exact time-shift invariance between first and second strikes.
  for (const gap of [90, 120, 180, 360, 540]) {
    for (const d of [0, 0.25, 0.5, 1]) {
      for (let t = 0; t <= 220; t += 7) {
        const a = cable(t, gap, d);
        const b = cable(t + gap, gap, d);
        assert.equal(b.second, a.first);
        assert.equal(b.height, b.first + b.second);
        assert.ok(!Object.is(b.height, -0));
      }
    }
  }

  // Interference regimes at left antenna (d = 0):
  // gap = 90 -> 1.5 carrier cycles -> opposite signs (destructive) in overlap (90, 180).
  const dest = cable(105, 90, 0); // u1 = 105 (sin(3.5π) = -1), u2 = 15 (sin(0.5π) = +1)
  assert.ok(dest.first < 0 && dest.second > 0);
  assert.ok(Math.abs(dest.height) < Math.max(Math.abs(dest.first), Math.abs(dest.second)));

  // gap = 120 -> 2.0 carrier cycles -> same sign (constructive) in overlap (120, 180).
  const cons = cable(135, 120, 0); // u1 = 135 (sin(4.5π) = +1), u2 = 15 (sin(0.5π) = +1)
  assert.ok(cons.first > 0 && cons.second > 0);
  approx(cons.height, cons.first + cons.second, 1e-15);
  assert.ok(cons.height > cons.first && cons.height > cons.second);

  // gap >= 180 -> strictly disjoint finite pulses.
  for (const gap of [180, 270, 540]) {
    for (let t = 0; t <= gap + 300; t++) {
      const s = cable(t, gap, 0.5);
      assert.ok(s.first === 0 || s.second === 0, `unexpected overlap at t=${t}, gap=${gap}`);
    }
  }
});

test('independent checks of the finite signal at the two antennae (distance 0 and 1)', () => {
  const gap = 150;
  const totalTicks = 500;
  const left = Array.from({ length: totalTicks }, (_, t) => cable(t, gap, 0));
  const right = Array.from({ length: totalTicks }, (_, t) => cable(t, gap, 1));

  // 1. Exact finite support boundaries at both antennae.
  // Left antenna (d = 0): pulse 1 on [1..179], pulse 2 on [151..329].
  assert.deepEqual(left[0], { height: 0, first: 0, second: 0 });
  assert.ok(left[1].first !== 0);
  assert.ok(left[179].first !== 0);
  assert.equal(left[180].first, 0);
  assert.equal(left[150].second, 0);
  assert.ok(left[151].second !== 0);
  assert.ok(left[329].second !== 0);
  assert.deepEqual(left[330], { height: 0, first: 0, second: 0 });

  // Right antenna (d = 1): delayed by exactly 108 ticks (300 ms at 360 Hz).
  for (let t = 0; t <= 108; t++) {
    assert.deepEqual(right[t], { height: 0, first: 0, second: 0 });
  }
  assert.ok(right[109].first !== 0);
  assert.ok(right[287].first !== 0);
  assert.equal(right[288].first, 0);
  assert.equal(right[258].second, 0);
  assert.ok(right[259].second !== 0);
  assert.ok(right[437].second !== 0);
  for (let t = 438; t < totalTicks; t++) {
    assert.deepEqual(right[t], { height: 0, first: 0, second: 0 });
  }

  // 2. Exact 108-tick propagation delay and exact 1/2 amplitude attenuation across the entire signal.
  for (let t = 0; t + 108 < totalTicks; t++) {
    assert.equal(right[t + 108].first, left[t].first / 2);
    assert.equal(right[t + 108].second, left[t].second / 2);
    assert.equal(right[t + 108].height, left[t].height / 2);
  }

  // 3. Cross-correlation between finite antenna height traces uniquely peaks at lag 108 with r = 1.
  const leftNorm = Math.sqrt(left.reduce((acc, s) => acc + s.height ** 2, 0));
  const rightNorm = Math.sqrt(right.reduce((acc, s) => acc + s.height ** 2, 0));
  let bestLag = -1;
  let bestCorr = -Infinity;
  for (let lag = 0; lag <= 200; lag++) {
    let dot = 0;
    for (let t = 0; t + lag < totalTicks; t++) {
      dot += left[t].height * right[t + lag].height;
    }
    const corr = dot / (leftNorm * rightNorm);
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  assert.equal(bestLag, 108);
  approx(bestCorr, 1, 1e-12);

  // 4. Independent analytic L2 energy check of a single pulse at both antennae.
  const dt = 1 / 360;
  const leftFirstEnergy = left.reduce((acc, s) => acc + s.first ** 2, 0) * dt;
  const rightFirstEnergy = right.reduce((acc, s) => acc + s.first ** 2, 0) * dt;
  const leftSecondEnergy = left.reduce((acc, s) => acc + s.second ** 2, 0) * dt;
  const rightSecondEnergy = right.reduce((acc, s) => acc + s.second ** 2, 0) * dt;

  // Discrete Riemann sum at 360 Hz matches exact closed-form integral (smooth C^1-vanishing endpoints).
  approx(leftFirstEnergy, analyticPulseEnergy(0), 1e-10);
  approx(rightFirstEnergy, analyticPulseEnergy(1), 1e-10);
  approx(leftSecondEnergy, leftFirstEnergy, 1e-15);
  approx(rightSecondEnergy, rightFirstEnergy, 1e-15);
  approx(rightFirstEnergy / leftFirstEnergy, 0.25, 1e-15);

  // 5. Peak amplitude ratio and strict envelope bounds at both antennae.
  const leftPeak = Math.max(...left.map((s) => Math.abs(s.first)));
  const rightPeak = Math.max(...right.map((s) => Math.abs(s.first)));
  assert.ok(leftPeak > 0 && leftPeak < 1);
  approx(rightPeak, leftPeak / 2, 1e-15);

  // Far-future tick (max domain) has returned to silence at both antennae.
  assert.deepEqual(cable(1_000_000, 540, 0), { height: 0, first: 0, second: 0 });
  assert.deepEqual(cable(1_000_000, 540, 1), { height: 0, first: 0, second: 0 });
});
