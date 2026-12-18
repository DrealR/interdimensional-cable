const { isArray, prototype: ARRAY_PROTO } = Array;
const { freeze, getOwnPropertyDescriptor, getPrototypeOf, hasOwn } = Object;
const { ownKeys } = Reflect;

const TICK_STEP = 60;
const INDEX_KEYS = freeze(['0', '1', '2']);
const PHRASE_LENGTH = 3;
const OCTAVE_SHIFT = 12;

function isAllowedPitch(value) {
  return value === 62 || value === 64 || value === 67;
}

function isDataDesc(desc) {
  return desc !== undefined && hasOwn(desc, 'value');
}

function readNotes(notes) {
  if (!isArray(notes) || getPrototypeOf(notes) !== ARRAY_PROTO) {
    return null;
  }

  if (ownKeys(notes).length !== PHRASE_LENGTH + 1) {
    return null;
  }

  const lengthDesc = getOwnPropertyDescriptor(notes, 'length');
  if (!isDataDesc(lengthDesc) || lengthDesc.value !== PHRASE_LENGTH) {
    return null;
  }

  const values = [0, 0, 0];
  for (let i = 0; i < PHRASE_LENGTH; i += 1) {
    const desc = getOwnPropertyDescriptor(notes, INDEX_KEYS[i]);
    if (!isDataDesc(desc) || !desc.enumerable || !isAllowedPitch(desc.value)) {
      return null;
    }
    values[i] = desc.value;
  }

  return values;
}

function buildReply(notes, style) {
  if (style === 'echo') {
    return [
      notes[0] + OCTAVE_SHIFT,
      notes[1] + OCTAVE_SHIFT,
      notes[2] + OCTAVE_SHIFT,
    ];
  }
  if (style === 'turn') {
    return [notes[2], notes[1], notes[0]];
  }
  return [notes[2], 64, 62];
}

function makeEvent(tick, note, part) {
  return freeze({ tick, note, part });
}

export function answer(notes, style) {
  if (style !== 'echo' && style !== 'turn' && style !== 'home') {
    return null;
  }

  const call = readNotes(notes);
  if (call === null) {
    return null;
  }

  const reply = buildReply(call, style);
  return freeze([
    makeEvent(0, call[0], 0),
    makeEvent(TICK_STEP, call[1], 0),
    makeEvent(TICK_STEP * 2, call[2], 0),
    makeEvent(TICK_STEP * 3, reply[0], 1),
    makeEvent(TICK_STEP * 4, reply[1], 1),
    makeEvent(TICK_STEP * 5, reply[2], 1),
  ]);
}
