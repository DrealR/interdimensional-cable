const WINDOW_TICKS = 1200;
const MAX_TICK = 71999;
const MAX_VOTES = 1024;
const SEAT_COUNT = 32;
const LANE_COUNT = 3;

function isIntInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function readOrdinaryArray(value, minLen, maxLen) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    return null;
  }
  const len = value.length;
  if (len < minLen || len > maxLen || Reflect.ownKeys(value).length !== len + 1) {
    return null;
  }
  const items = new Array(len);
  for (let i = 0; i < len; i++) {
    const desc = Object.getOwnPropertyDescriptor(value, i);
    if (desc === undefined || !Object.hasOwn(desc, 'value')) {
      return null;
    }
    items[i] = desc.value;
  }
  return items;
}

function tallyLeader(counts) {
  let leader = -1;
  let best = 0;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const c = counts[lane];
    if (c > best) {
      best = c;
      leader = lane;
    } else if (c === best && best > 0) {
      leader = -1;
    }
  }
  return leader;
}

export function count(tick, votes) {
  if (!isIntInRange(tick, 0, MAX_TICK)) {
    return null;
  }
  const entries = readOrdinaryArray(votes, 0, MAX_VOTES);
  if (entries === null) {
    return null;
  }

  const window = Math.floor(tick / WINDOW_TICKS) * WINDOW_TICKS || 0;
  const seats = new Int8Array(SEAT_COUNT).fill(-1);
  let prevTime = -1;

  for (let i = 0; i < entries.length; i++) {
    const triple = readOrdinaryArray(entries[i], 3, 3);
    if (triple === null) {
      return null;
    }
    const time = triple[0];
    const seat = triple[1];
    const lane = triple[2];
    if (
      !isIntInRange(time, 0, MAX_TICK) ||
      time < prevTime ||
      !isIntInRange(seat, 0, SEAT_COUNT - 1) ||
      !isIntInRange(lane, -1, LANE_COUNT - 1)
    ) {
      return null;
    }
    prevTime = time;
    if (time >= window && time <= tick) {
      seats[seat] = lane;
    }
  }

  const counts = [0, 0, 0];
  for (let s = 0; s < SEAT_COUNT; s++) {
    const lane = seats[s];
    if (lane >= 0) {
      counts[lane]++;
    }
  }

  const total = counts[0] + counts[1] + counts[2];
  return Object.freeze({
    window,
    counts: Object.freeze(counts),
    leader: tallyLeader(counts),
    total,
  });
}
