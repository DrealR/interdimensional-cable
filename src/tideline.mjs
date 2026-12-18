const MIN_SAMPLES = 2;
const MAX_SAMPLES = 4096;
const MIN_WIDTH = 2;
const MAX_WIDTH = 240;
const DEFAULT_WIDTH = 48;
const MAX_ABS = 1e12;
const MAX_LEVEL = 120;

const { isArray } = Array;
const ARRAY_PROTO = Array.prototype;
const { isFinite: isFiniteNum, isSafeInteger } = Number;
const { floor, round } = Math;
const { freeze, getOwnPropertyDescriptor, getPrototypeOf } = Object;
const hasOwn = Function.prototype.call.bind(Object.prototype.hasOwnProperty);
const { ownKeys } = Reflect;

const PITCH_LADDER = freeze([50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74]);

function readValidSamples(samples) {
  if (!isArray(samples) || getPrototypeOf(samples) !== ARRAY_PROTO) return null;

  const lenDesc = getOwnPropertyDescriptor(samples, "length");
  if (!lenDesc || !hasOwn(lenDesc, "value")) return null;

  const n = lenDesc.value;
  if (!isSafeInteger(n) || n < MIN_SAMPLES || n > MAX_SAMPLES) return null;

  if (ownKeys(samples).length !== n + 1) return null;

  const values = [];
  for (let k = 0; k < n; k += 1) {
    const desc = getOwnPropertyDescriptor(samples, k);
    if (!desc || !hasOwn(desc, "value") || !desc.enumerable) return null;

    const value = desc.value;
    if (!isFiniteNum(value) || value < -MAX_ABS || value > MAX_ABS) return null;

    values.push(value);
  }

  return values;
}

function laneForLevel(level) {
  if (level < 40) return 0;
  if (level < 80) return 1;
  return 2;
}

export function shore(samples, width = DEFAULT_WIDTH) {
  if (!isSafeInteger(width) || width < MIN_WIDTH || width > MAX_WIDTH) return null;

  const values = readValidSamples(samples);
  if (values === null) return null;

  const n = values.length;
  let min = values[0];
  let max = values[0];
  for (let k = 1; k < n; k += 1) {
    const value = values[k];
    if (value < min) min = value;
    if (value > max) max = value;
  }

  const span = max - min;
  const maxSrcIndex = n - 1;
  const maxOutIndex = width - 1;
  const records = [];

  for (let i = 0; i < width; i += 1) {
    const x = (i * maxSrcIndex) / maxOutIndex;
    const lo = floor(x);
    const hi = lo < maxSrcIndex ? lo + 1 : lo;
    const t = x - lo;
    const height = lo === hi ? values[lo] : values[lo] + (values[hi] - values[lo]) * t;

    const raw = span === 0 ? 0.5 : (height - min) / span;
    const clamped = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
    const level = clamped === 0 ? 0 : round(clamped * MAX_LEVEL);
    const note = PITCH_LADDER[round(level / 12)];
    const lane = laneForLevel(level);

    records.push(freeze({ i, level, note, lane }));
  }

  return freeze(records);
}
