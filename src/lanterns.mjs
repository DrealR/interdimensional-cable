const ALPHABET = 'DEG';
const MAX_HISTORY = 128;
const ACTIONS = new Set(['D', 'E', 'G', 'listen', 'hint', 'rest', 'back']);
const PITCHES = new Set(['D', 'E', 'G']);

function buildCalls(seed) {
  const stepOne = Math.floor(seed / 3);
  const stepTwo = Math.floor(seed / 9);
  const calls = [];
  for (let i = 0; i < 3; i += 1) {
    calls.push(
      ALPHABET[(seed + i) % 3] +
        ALPHABET[(stepOne + 2 * i + 1) % 3] +
        ALPHABET[(stepTwo + i + 2) % 3]
    );
  }
  return calls;
}

function readActions(history) {
  if (!Array.isArray(history)) return null;
  const lenDesc = Object.getOwnPropertyDescriptor(history, 'length');
  if (!lenDesc || !Object.hasOwn(lenDesc, 'value')) return null;
  const len = lenDesc.value;
  if (typeof len !== 'number' || !Number.isInteger(len) || len < 0 || len > MAX_HISTORY) {
    return null;
  }
  if (Reflect.ownKeys(history).length !== len + 1) return null;

  const actions = [];
  for (let i = 0; i < len; i += 1) {
    const desc = Object.getOwnPropertyDescriptor(history, i);
    if (!desc || !Object.hasOwn(desc, 'value')) return null;
    const action = desc.value;
    if (typeof action !== 'string' || !ACTIONS.has(action)) return null;
    actions.push(action);
  }
  return actions;
}

function longestPrefixOverlap(target, recent, maxLen) {
  for (let k = maxLen; k >= 0; k -= 1) {
    if (target.startsWith(recent.slice(recent.length - k))) return k;
  }
  return 0;
}

export function village(seed, history = []) {
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 65535) {
    return null;
  }
  const actions = readActions(history);
  if (actions === null) return null;

  const calls = buildCalls(seed === 0 ? 0 : seed);
  const windows = [false, false, false];
  let step = 0;
  let lit = 0;
  let hint = null;
  let resting = false;
  let echo = '';

  for (const action of actions) {
    if (lit === 3) continue;
    if (resting) {
      if (action === 'back') resting = false;
      continue;
    }
    if (action === 'rest') {
      resting = true;
    } else if (action === 'listen') {
      echo = calls[lit];
    } else if (action === 'hint') {
      hint = calls[lit][step];
    } else if (PITCHES.has(action)) {
      hint = null;
      echo = '';
      const target = calls[lit];
      if (action === target[step]) {
        step += 1;
        if (step === 3) {
          windows[lit] = true;
          lit += 1;
          step = 0;
        }
      } else {
        step = longestPrefixOverlap(target, target.slice(0, step) + action, step);
      }
    }
  }

  return Object.freeze({
    calls: Object.freeze(calls),
    windows: Object.freeze(windows),
    step,
    lit,
    complete: lit === 3,
    hint,
    resting,
    echo,
  });
}
