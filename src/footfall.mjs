const MIN_ELAPSED = -72000;
const MAX_ELAPSED = 72000;
const MIN_DURATION = 1;
const MAX_DURATION = 7200;
const BASE_LIFT = 0.05;
const LIFT_PER_DIST = 0.11;
const MAX_LIFT = 0.18;

const { isArray } = Array;
const {
  create,
  freeze,
  getOwnPropertyDescriptor,
  getOwnPropertyNames,
  getOwnPropertySymbols,
  getPrototypeOf,
  hasOwn,
} = Object;
const { isFinite, isSafeInteger } = Number;
const { hypot, min } = Math;
const ArrayPrototype = Array.prototype;

const clamp01 = (n) => (n <= 0 ? 0 : n >= 1 ? 1 : n);

const readPoint = (value) => {
  if (!isArray(value) || getPrototypeOf(value) !== ArrayPrototype) {
    return null;
  }
  const names = getOwnPropertyNames(value);
  if (
    names.length !== 3 ||
    names[0] !== '0' ||
    names[1] !== '1' ||
    names[2] !== 'length' ||
    getOwnPropertySymbols(value).length !== 0
  ) {
    return null;
  }
  const lenDesc = getOwnPropertyDescriptor(value, 'length');
  if (!lenDesc || !hasOwn(lenDesc, 'value') || lenDesc.value !== 2) {
    return null;
  }
  const d0 = getOwnPropertyDescriptor(value, '0');
  const d1 = getOwnPropertyDescriptor(value, '1');
  if (
    !d0 || !d1 ||
    !hasOwn(d0, 'value') || !hasOwn(d1, 'value') ||
    !d0.enumerable || !d1.enumerable
  ) {
    return null;
  }
  const x = d0.value;
  const y = d1.value;
  if (
    typeof x !== 'number' || typeof y !== 'number' ||
    !isFinite(x) || !isFinite(y) ||
    x < 0 || x > 1 || y < 0 || y > 1
  ) {
    return null;
  }
  const point = create(null);
  point.x = clamp01(x);
  point.y = clamp01(y);
  return point;
};

export function hop(start, end, elapsed, duration, quiet = false) {
  if (
    !isSafeInteger(elapsed) ||
    elapsed < MIN_ELAPSED ||
    elapsed > MAX_ELAPSED ||
    !isSafeInteger(duration) ||
    duration < MIN_DURATION ||
    duration > MAX_DURATION ||
    typeof quiet !== 'boolean'
  ) {
    return null;
  }
  const from = readPoint(start);
  const to = readPoint(end);
  if (from === null || to === null) {
    return null;
  }
  const sx = from.x;
  const sy = from.y;
  const ex = to.x;
  const ey = to.y;
  const dx = ex - sx;
  const dy = ey - sy;
  const landed = elapsed >= duration;
  const arrive = elapsed === duration;
  const u = elapsed <= 0 ? 0 : landed ? 1 : elapsed / duration;
  const x = u === 0 ? sx : u === 1 ? ex : clamp01(sx + dx * u);
  const y = u === 0 ? sy : u === 1 ? ey : clamp01(sy + dy * u);
  const lift = quiet
    ? 0
    : clamp01(4 * u * (1 - u) * min(MAX_LIFT, BASE_LIFT + LIFT_PER_DIST * hypot(dx, dy)));
  return freeze({ x, y, lift, landed, arrive });
}
