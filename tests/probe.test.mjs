import test from 'node:test';
import assert from 'node:assert/strict';
import { cube, cable } from '../src/cable.mjs';

const HZ = 360, EPS = 1e-12;
const near = (a, b, e = EPS) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const hasKeys = (obj, keys) => assert.deepEqual(Object.keys(obj).sort(), keys);
const cleanJson = (obj) => assert.deepEqual(obj, JSON.parse(JSON.stringify(obj)));
function refCube(a) {
  const c = Math.cos(a), s = Math.sin(a), points = [], edges = [];
  for (let i = 0; i < 16; i++) {
    const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w = i & 8 ? 1 : -1;
    const x1 = x * c - w * s, w1 = x * s + w * c, y1 = y * c - z * s, z1 = y * s + z * c, k = 3.5 - w1;
    points.push([x1 / k, y1 / k, z1 / k]);
  }
  for (let i = 0; i < 16; i++)
    for (let j = i + 1; j < 16; j++)
      if (((i ^ j) & ((i ^ j) - 1)) === 0) edges.push([i, j]);
  return { points, edges };
}
function pulse(u, d) {
  if (u <= 0 || u >= 180) return 0;
  const sec = u / HZ;
  return Math.sin(2 * Math.PI * 6 * sec) * Math.sin(Math.PI * u / 180) ** 2 * Math.exp(-2 * sec) / (1 + d);
}
function refCable(tick, gap, d) {
  const delay = d * 108, first = pulse(tick - delay, d), second = pulse(tick - gap - delay, d);
  return { height: first + second, first, second };
}
function project(p, yaw, camZ = 4) {
  const rx = p[0] * Math.cos(yaw) - p[2] * Math.sin(yaw), rz = p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw);
  return [rx / (camZ - rz), p[1] / (camZ - rz), rz];
}

test('module exports exactly cube and cable', async () => {
  hasKeys(await import('../src/cable.mjs'), ['cable', 'cube']);
});

test('cube analytic 4D projection, edges, periodicity, inversion and non-static depth', () => {
  const refEdges = refCube(0).edges;
  for (const a of [0, -Math.PI / 3, Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI]) {
    const got = cube(a), exp = refCube(a);
    hasKeys(got, ['edges', 'points']);
    assert.equal(got.points.length, 16);
    assert.deepEqual(got.edges, refEdges);
    const per = cube(a + 2 * Math.PI), inv = cube(a + Math.PI);
    for (let i = 0; i < 16; i++) {
      assert.equal(got.points[i].length, 3);
      for (let k = 0; k < 3; k++) {
        assert.ok(Number.isFinite(got.points[i][k]));
        near(got.points[i][k], exp.points[i][k]);
        near(per.points[i][k], got.points[i][k]);
        near(inv.points[i][k], got.points[i ^ 15][k]);
      }
    }
  }
  const c0 = cube(0), cR = cube(0.7);
  assert.ok(Math.abs(Math.abs(c0.points[0][0]) - Math.abs(c0.points[8][0])) > 0.1, 'nested w-shells');
  assert.ok(Math.hypot(cR.points[15][0] - c0.points[15][0], cR.points[15][2] - c0.points[15][2]) > 0.05, 'reject static cube');
  assert.ok(new Set(c0.points.map((p) => p[2].toFixed(6))).size >= 4, 'true depth spread');
  cleanJson(cR);
});

test('two-viewpoint replay and 24/30/60/120Hz presentation stay consistent', () => {
  const c = cube(0.45), vA = c.points.map((p) => project(p, 0)), vB = c.points.map((p) => project(p, Math.PI / 2));
  assert.ok(vA.some((p, i) => Math.abs(p[0] - vB[i][0]) > 0.05), 'distinct viewpoint projections');
  assert.ok(vA.some((p, i) => Math.abs(p[2] - vB[i][2]) > 0.05), 'viewpoint depth parallax');
  const snap = JSON.stringify(c);
  c.points[0][0] = 999;
  assert.equal(JSON.stringify(cube(0.45)), snap, 'pure replay unaffected by caller mutation');

  for (const d of [0, 0.25, 0.5, 1]) {
    const shared = new Map();
    for (const fps of [24, 30, 60, 120]) {
      for (let tick = 0; tick <= 600; tick += HZ / fps) {
        const r = cable(tick, 150, d), e = refCable(tick, 150, d);
        hasKeys(r, ['first', 'height', 'second']);
        near(r.first, e.first); near(r.second, e.second); near(r.height, e.height); near(r.height, r.first + r.second);
        if (tick % 60 === 0) shared.has(tick) ? assert.deepEqual(r, shared.get(tick)) : shared.set(tick, r);
      }
    }
  }
});

test('delay, early/missing pulse rejection, overlap, periodicity and inversion', () => {
  for (const [d, delay] of [[0, 0], [0.5, 54], [1, 108]]) {
    for (const t of [0, Math.floor(delay / 2), delay, delay + 180, delay + 181])
      assert.equal(cable(t, 540, d).first, 0, `no early/late wave at d=${d}, t=${t}`);
    const lead = cable(delay + 1, 540, d);
    assert.ok(Math.abs(lead.first) > 1e-6, 'reject missing first pulse');
    assert.equal(lead.second, 0, 'no future second pulse leak');
    for (const u of [1, 15, 45, 75, 135, 165, 179])
      near(cable(delay + 180 + u, 180, d).second, cable(delay + u, 180, d).first);
  }
  assert.equal(cable(10, 180, 0.1).first, 0, 'reject early fractional delay');
  assert.ok(cable(11, 180, 0.1).first > 0, 'fractional delay arrives at 10.8 ticks');
  assert.equal(cable(45, 180, 0.5).first, 0, 'reject frame-based fake delay at 24Hz');
  near(cable(60, 180, 0.5).first, refCable(60, 180, 0.5).first);
  const p1 = cable(15, 540, 0).first, p2 = cable(45, 540, 0).first, p3 = cable(75, 540, 0).first;
  // The attack rises until mid-window. Compare equal envelope heights either side.
  assert.ok(p1 > 0 && p2 < 0 && p3 > p1, 'signed attack');
  for (const t of [15, 45, 75]) {
    const a = Math.abs(cable(t, 540, 0).first);
    const b = Math.abs(cable(180-t, 540, 0).first);
    assert.ok(a > b && b > 0);
    near(b/a, Math.exp(-2 * (180 - 2*t) / HZ));
  }
  near(cable(108 + 15, 180, 1).first, p1 / 2);
  const ov = cable(105, 90, 0), edge = cable(179, 178, 0), sep = cable(180, 180, 0);
  assert.ok(ov.first < 0 && ov.second > 0 && edge.first !== 0 && edge.second !== 0, 'overlap & missing pulse');
  near(ov.height, ov.first + ov.second);
  assert.equal(sep.first, 0); assert.equal(sep.second, 0);
  assert.equal(cable(105, 90, 0).first, cable(105, 540, 0).first, 'no future gap leak');
  assert.equal(cable(50, 90, 0).height, cable(50, 540, 0).height, 'no future pulse leak');
  const end = cable(1000000, 540, 1);
  cleanJson(end); hasKeys(end, ['first', 'height', 'second']); assert.equal(end.height, 0);
});

test('malformed arguments return null', () => {
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, '0', {}, [], true, false]) {
    assert.equal(cube(bad), null);
    assert.equal(cable(bad, 120, 0.5), null);
    assert.equal(cable(100, bad, 0.5), null);
    assert.equal(cable(100, 120, bad), null);
  }
  for (const [t, g, d] of [[-1, 120, 0.5], [1000001, 120, 0.5], [10.5, 120, 0.5], [10, 89, 0.5], [10, 541, 0.5], [10, 120.5, 0.5], [10, 120, -0.01], [10, 120, 1.01]])
    assert.equal(cable(t, g, d), null);
});
