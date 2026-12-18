const { freeze, getOwnPropertyDescriptor, getPrototypeOf, is } = Object;
const hasOwn = Function.prototype.call.bind(Object.prototype.hasOwnProperty);
const { ownKeys } = Reflect;
const { isInteger } = Number;
const OBJECT_PROTO = Object.prototype;

const MIN_SEQUENCE = 0;
const MAX_SEQUENCE = 65534;
const PROTOCOL_VERSION = 1;
const EXPECTED_KEY_COUNT = 4;

const INVALID = Symbol('invalid');

function readDataField(obj, key) {
  const desc = getOwnPropertyDescriptor(obj, key);
  if (!desc || desc.enumerable !== true || !hasOwn(desc, 'value')) {
    return INVALID;
  }
  return desc.value;
}

function isValidSequence(sequence) {
  return (
    isInteger(sequence) &&
    !is(sequence, -0) &&
    sequence >= MIN_SEQUENCE &&
    sequence <= MAX_SEQUENCE
  );
}

function isBellLane(lane) {
  return lane === 1 || lane === 2 || is(lane, 0);
}

/**
 * Classify the first parsed packet received on an already validated port.
 *
 * @param {number} sequence Last accepted sequence number (0..65534).
 * @param {unknown} packet Candidate plain data packet.
 * @param {boolean} canPlay Whether the guest is permitted to play notes.
 * @returns {Readonly<{sequence: number, voice: number, ended: boolean, quiet: boolean}> | null}
 */
export function receive(sequence, packet, canPlay) {
  if (!isValidSequence(sequence) || typeof canPlay !== 'boolean') {
    return null;
  }
  if (packet === null || typeof packet !== 'object' || getPrototypeOf(packet) !== OBJECT_PROTO) {
    return null;
  }
  if (ownKeys(packet).length !== EXPECTED_KEY_COUNT) {
    return null;
  }

  const v = readDataField(packet, 'v');
  const id = readDataField(packet, 'id');
  const kind = readDataField(packet, 'kind');
  const lane = readDataField(packet, 'lane');

  if (v !== PROTOCOL_VERSION || id !== sequence + 1) {
    return null;
  }

  if (kind === 'bell') {
    if (!canPlay || !isBellLane(lane)) {
      return null;
    }
  } else if (kind === 'rest' || kind === 'finish') {
    if (lane !== -1) {
      return null;
    }
  } else {
    return null;
  }

  return freeze({
    sequence: id,
    voice: lane,
    ended: kind === 'finish',
    quiet: kind === 'rest',
  });
}
