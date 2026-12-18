// Concurrent broadcast lineup resolver (MIT License).

const MIN_SHOWS = 1;
const MAX_SHOWS = 24;
const MIN_ID = 1;
const MAX_ID = 999;
const MIN_TIME = 0;
const MAX_TIME = 4e12;
const MIN_LENGTH = 1000;
const MAX_LENGTH = 3600000;

const hasOwn = Object.prototype.hasOwnProperty;

function isIntInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function readDenseArray(value, minLen, maxLen) {
  if (!Array.isArray(value)) return null;
  const lenDesc = Object.getOwnPropertyDescriptor(value, 'length');
  if (!lenDesc || !hasOwn.call(lenDesc, 'value')) return null;
  const len = lenDesc.value;
  if (!isIntInRange(len, minLen, maxLen)) return null;
  if (Reflect.ownKeys(value).length !== len + 1) return null;
  const items = [];
  for (let i = 0; i < len; i++) {
    const desc = Object.getOwnPropertyDescriptor(value, String(i));
    if (!desc || !hasOwn.call(desc, 'value') || !desc.enumerable) return null;
    items.push(desc.value);
  }
  return items;
}

/**
 * Resolve currently broadcasting shows on a shared millisecond clock.
 *
 * @param {Array<[number, number, number]>} schedule Dense array of 1..24 [id, epoch, length] triples.
 * @param {number} now Current clock time in integer milliseconds (0..4e12).
 * @param {number | 'first'} selection Requested show id (1..999) or 'first'.
 * @returns {{ live: number[], channel: number | null, episode: number | null, offset: number | null, next: number | null } | null}
 */
export function onAir(schedule, now, selection) {
  if (!isIntInRange(now, MIN_TIME, MAX_TIME)) return null;
  if (selection !== 'first' && !isIntInRange(selection, MIN_ID, MAX_ID)) return null;

  const entries = readDenseArray(schedule, MIN_SHOWS, MAX_SHOWS);
  if (entries === null) return null;

  const seenIds = new Set();
  const liveShows = [];
  const live = [];
  const time = now === 0 ? 0 : now;

  for (let i = 0; i < entries.length; i++) {
    const triple = readDenseArray(entries[i], 3, 3);
    if (triple === null) return null;

    const [id, epoch, length] = triple;
    if (
      !isIntInRange(id, MIN_ID, MAX_ID) ||
      !isIntInRange(epoch, MIN_TIME, MAX_TIME) ||
      !isIntInRange(length, MIN_LENGTH, MAX_LENGTH) ||
      seenIds.has(id)
    ) {
      return null;
    }

    seenIds.add(id);
    if (epoch <= time) {
      const start = epoch === 0 ? 0 : epoch;
      liveShows.push({ id, epoch: start, length });
      live.push(id);
    }
  }

  if (liveShows.length === 0) {
    return { live: [], channel: null, episode: null, offset: null, next: null };
  }

  let chosenIndex = 0;
  if (selection !== 'first') {
    for (let i = 0; i < liveShows.length; i++) {
      if (liveShows[i].id === selection) {
        chosenIndex = i;
        break;
      }
    }
  }

  const chosen = liveShows[chosenIndex];
  const elapsed = time - chosen.epoch;
  const episode = Math.floor(elapsed / chosen.length) || 0;
  const offset = (elapsed % chosen.length) || 0;
  const next = liveShows[(chosenIndex + 1) % liveShows.length].id;

  return {
    live,
    channel: chosen.id,
    episode,
    offset,
    next,
  };
}
