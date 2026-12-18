const VERTICES = Array.from({ length: 16 }, (_, i) => [
  i & 1 ? 1 : -1,
  i & 2 ? 1 : -1,
  i & 4 ? 1 : -1,
  i & 8 ? 1 : -1,
]);

const EDGES = [];
for (let i = 0; i < 16; i++) {
  for (let bit = 1; bit < 16; bit <<= 1) {
    if ((i & bit) === 0) EDGES.push([i, i | bit]);
  }
}

const cleanZero = (v) => (v === 0 ? 0 : v);

function strike(u, distance) {
  if (u <= 0 || u >= 180) return 0;
  const seconds = u / 360;
  const env = Math.sin((Math.PI * u) / 180);
  const value =
    (Math.sin(2 * Math.PI * 6 * seconds) * env * env * Math.exp(-2 * seconds)) /
    (1 + distance);
  return cleanZero(value);
}

export function cube(angle) {
  if (typeof angle !== 'number' || !Number.isFinite(angle)) return null;

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const points = new Array(16);

  for (let i = 0; i < 16; i++) {
    const [x, y, z, w] = VERTICES[i];
    const x1 = x * cos - w * sin;
    const w1 = x * sin + w * cos;
    const y1 = y * cos - z * sin;
    const z1 = y * sin + z * cos;
    const depth = 3.5 - w1;
    points[i] = [cleanZero(x1 / depth), cleanZero(y1 / depth), cleanZero(z1 / depth)];
  }

  const edges = EDGES.map(([i, j]) => [i, j]);
  return { points, edges };
}

export function cable(tick, gap, distance) {
  if (
    typeof tick !== 'number' ||
    !Number.isInteger(tick) ||
    tick < 0 ||
    tick > 1_000_000 ||
    typeof gap !== 'number' ||
    !Number.isInteger(gap) ||
    gap < 90 ||
    gap > 540 ||
    typeof distance !== 'number' ||
    !Number.isFinite(distance) ||
    distance < 0 ||
    distance > 1
  ) {
    return null;
  }

  const delay = distance * 108;
  const first = strike(tick - delay, distance);
  const second = strike(tick - gap - delay, distance);
  const height = cleanZero(first + second);

  return { height, first, second };
}
