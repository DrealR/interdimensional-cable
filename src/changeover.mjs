// Compares two 120 ticks/s gesture performances, allowing costume/body changes.
const MIN_ROWS = 1;
const MAX_ROWS = 12000;
const ROW_LEN = 5;
const MAX_TICK = 71999;
const MAX_ACTOR = 2;
const MAX_NOTE = 127;
const MAX_REACH_ERROR = 0.025;
const NO_NOTE = -1;

const getDesc = Object.getOwnPropertyDescriptor;
const getProto = Object.getPrototypeOf;
const hasOwn = Object.hasOwn;

function isOrdinaryDenseArray(value, min, max) {
  if (!Array.isArray(value) || getProto(value) !== Array.prototype) return false;
  const len = value.length;
  if (len < min || len > max) return false;
  return Reflect.ownKeys(value).length === len + 1;
}

function isDataDesc(desc) {
  return desc !== undefined && hasOwn(desc, 'value');
}

function parseForm(value) {
  if (value === 'knit') return 0;
  if (value === 'brass') return 1;
  if (value === 'moth') return 2;
  return -1;
}

function parsePerformance(input) {
  if (!isOrdinaryDenseArray(input, MIN_ROWS, MAX_ROWS)) return null;
  const len = input.length;
  const ticks = new Int32Array(len);
  const actors = new Uint8Array(len);
  const forms = new Uint8Array(len);
  const notes = new Int16Array(len);
  const reaches = new Float64Array(len);
  let prevTick = -1;

  for (let i = 0; i < len; i++) {
    const rowDesc = getDesc(input, i);
    if (!isDataDesc(rowDesc)) return null;
    const row = rowDesc.value;
    if (!isOrdinaryDenseArray(row, ROW_LEN, ROW_LEN)) return null;

    const tickDesc = getDesc(row, 0);
    const actorDesc = getDesc(row, 1);
    const formDesc = getDesc(row, 2);
    const noteDesc = getDesc(row, 3);
    const reachDesc = getDesc(row, 4);
    if (
      !isDataDesc(tickDesc) ||
      !isDataDesc(actorDesc) ||
      !isDataDesc(formDesc) ||
      !isDataDesc(noteDesc) ||
      !isDataDesc(reachDesc)
    ) {
      return null;
    }

    const tick = tickDesc.value;
    const actor = actorDesc.value;
    const form = parseForm(formDesc.value);
    const note = noteDesc.value;
    const reach = reachDesc.value;

    if (!Number.isInteger(tick) || tick < 0 || tick > MAX_TICK || tick <= prevTick) return null;
    if (!Number.isInteger(actor) || actor < 0 || actor > MAX_ACTOR) return null;
    if (form < 0) return null;
    if (note !== null && (!Number.isInteger(note) || note < 0 || note > MAX_NOTE)) return null;
    if (typeof reach !== 'number' || !Number.isFinite(reach) || reach < 0 || reach > 1) return null;

    ticks[i] = tick;
    actors[i] = actor;
    forms[i] = form;
    notes[i] = note === null ? NO_NOTE : note;
    reaches[i] = reach;
    prevTick = tick;
  }

  return { len, ticks, actors, forms, notes, reaches };
}

export function assess(reference, candidate) {
  const ref = parsePerformance(reference);
  const cand = parsePerformance(candidate);
  if (!ref || !cand) return null;

  let i = 0;
  let j = 0;
  let missing = 0;
  let extra = 0;
  let wrongActor = 0;
  let wrongNote = 0;
  let reachErrors = 0;
  let worst = 0;
  let changes = 0;

  while (i < ref.len && j < cand.len) {
    const rt = ref.ticks[i];
    const ct = cand.ticks[j];
    if (rt < ct) {
      missing++;
      i++;
    } else if (rt > ct) {
      extra++;
      j++;
    } else {
      if (ref.actors[i] !== cand.actors[j]) wrongActor++;
      if (ref.notes[i] !== cand.notes[j]) wrongNote++;
      if (ref.forms[i] !== cand.forms[j]) changes++;
      const diff = Math.abs(ref.reaches[i] - cand.reaches[j]);
      if (diff > MAX_REACH_ERROR) reachErrors++;
      if (diff > worst) worst = diff;
      i++;
      j++;
    }
  }

  missing += ref.len - i;
  extra += cand.len - j;
  const accepted =
    missing === 0 && extra === 0 && wrongActor === 0 && wrongNote === 0 && reachErrors === 0;

  return { accepted, missing, extra, wrongActor, wrongNote, reachErrors, worst, changes };
}
