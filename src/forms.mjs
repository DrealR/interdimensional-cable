const MAX_TICK = 71999;
const MAX_CUES = 128;
const TICKS_PER_BEAT = 120;
const CYCLE_TICKS = 240;
const SWITCH_TICKS = 18;
const NOTES = Object.freeze([62, 64, 67]);
const HEIGHTS = Object.freeze({ __proto__: null, knit: 1, brass: 2.4, moth: 0.36 });

function isIntInRange(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function isBody(value) {
  return value === 'knit' || value === 'brass' || value === 'moth';
}

function isDataDesc(desc) {
  return desc !== undefined && Object.hasOwn(desc, 'value');
}

function readDenseArray(value, maxLength, exactLength) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    return null;
  }
  const lengthDesc = Object.getOwnPropertyDescriptor(value, 'length');
  if (!isDataDesc(lengthDesc)) return null;
  const len = lengthDesc.value;
  if (!isIntInRange(len, 0, maxLength) || (exactLength !== null && len !== exactLength)) {
    return null;
  }
  if (Reflect.ownKeys(value).length !== len + 1) return null;
  const items = new Array(len);
  for (let i = 0; i < len; i += 1) {
    const desc = Object.getOwnPropertyDescriptor(value, String(i));
    if (!isDataDesc(desc) || desc.enumerable !== true) return null;
    items[i] = desc.value;
  }
  return items;
}

export function pose(tick, performer, cues = []) {
  if (!isIntInRange(tick, 0, MAX_TICK) || !isIntInRange(performer, 0, 2)) {
    return null;
  }
  const rawCues = readDenseArray(cues, MAX_CUES, null);
  if (rawCues === null) return null;

  const currentTick = tick + 0;
  const actor = performer + 0;
  let prevTick = -1;
  let body = 'knit';
  let from = 'knit';
  let at = 0;
  let changed = false;
  for (let i = 0; i < rawCues.length; i += 1) {
    const entry = readDenseArray(rawCues[i], 3, 3);
    if (entry === null) return null;
    const [rawTick, rawActor, cueBody] = entry;
    if (
      !isIntInRange(rawTick, 0, MAX_TICK) ||
      !isIntInRange(rawActor, 0, 2) ||
      !isBody(cueBody) ||
      rawTick < prevTick
    ) {
      return null;
    }
    const cueTick = rawTick + 0;
    prevTick = cueTick;
    // Arrival order records distinct changes even on the same clock tick.
    if (rawActor === actor && cueTick <= currentTick && cueBody !== body) {
      from = body;
      body = cueBody;
      at = cueTick;
      changed = true;
    }
  }

  const elapsed = currentTick - at;
  const t = changed && elapsed < SWITCH_TICKS ? elapsed / SWITCH_TICKS : 1;
  const mix = t === 1 ? 1 : t * t * (3 - 2 * t);
  const phase = (currentTick % CYCLE_TICKS) / CYCLE_TICKS;
  const beat = Math.floor(currentTick / TICKS_PER_BEAT);
  const note = NOTES[actor];
  const reach = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI);
  const h0 = HEIGHTS[from];
  const h1 = HEIGHTS[body];
  const height = mix === 1 ? h1 : mix === 0 ? h0 : h0 + (h1 - h0) * mix;

  return Object.freeze({ performer: actor, body, from, at, mix, phase, beat, note, reach, height });
}
