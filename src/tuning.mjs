// SPDX-License-Identifier: MIT
// Guest seats on one signal: 'sky', 'guide', and 'clock' share one camera.
// Watching is valid participation; any seat may rest and return at no cost.
// Votes steer the next cut while listening; sparks track warmth independently
// of votes and seat availability. Pure replay with no side effects.

const { isArray } = Array;
const { create, freeze, getOwnPropertyDescriptor, getPrototypeOf, prototype } = Object;
const { hasOwnProperty } = prototype;
const { ownKeys } = Reflect;
const { isInteger } = Number;

const SEATS = freeze(['sky', 'guide', 'clock']);
const MAX_LOG = 256;
const MAX_VOTES = 3;
const MAX_SPARKS = 3;

const initial = () => ({
  camera: SEATS[0],
  seats: SEATS.slice(),
  votes: [],
  listening: true,
  turn: 0,
  sparks: 0,
});

// Plurality winner; ties go to the earliest received ballot among tied leaders.
const pickWinner = (votes, fallback) => {
  if (votes.length === 0) return fallback;
  const counts = create(null);
  let max = 0;
  for (const s of votes) {
    const n = (counts[s] || 0) + 1;
    counts[s] = n;
    if (n > max) max = n;
  }
  return votes.find((s) => counts[s] === max);
};

const seal = (s) =>
  freeze({
    camera: s.camera,
    seats: freeze(s.seats),
    votes: freeze(s.votes),
    listening: s.listening,
    turn: s.turn,
    sparks: s.sparks,
  });

// Declarative transition table; returning null marks an illegal action.
const ACTIONS = create(null);
for (const seat of SEATS) {
  ACTIONS[`see ${seat}`] = (s) =>
    s.seats.includes(seat) ? { ...s, camera: seat, votes: [] } : null;
  ACTIONS[`vote ${seat}`] = (s) =>
    s.listening && s.seats.includes(seat) && s.votes.length < MAX_VOTES
      ? { ...s, votes: [...s.votes, seat] }
      : null;
  ACTIONS[`rest ${seat}`] = (s) => {
    if (!s.seats.includes(seat)) return null;
    const seats = s.seats.filter((x) => x !== seat);
    const votes = s.votes.filter((x) => x !== seat);
    const camera = s.camera === seat ? (seats.length > 0 ? seats[0] : null) : s.camera;
    return { ...s, camera, seats, votes };
  };
  ACTIONS[`return ${seat}`] = (s) => {
    if (s.seats.includes(seat)) return null;
    const seats = SEATS.filter((x) => x === seat || s.seats.includes(x));
    return { ...s, camera: s.camera === null ? seat : s.camera, seats };
  };
}

ACTIONS.cut = (s) => ({ ...s, camera: pickWinner(s.votes, s.camera), votes: [], turn: s.turn + 1 });
ACTIONS.quiet = (s) => ({ ...s, listening: false, votes: [] });
ACTIONS.listen = (s) => ({ ...s, listening: true });
ACTIONS.glow = (s) => ({ ...s, sparks: Math.min(MAX_SPARKS, s.sparks + 1) });
ACTIONS.clear = (s) => ({ ...s, sparks: 0 });
ACTIONS.reset = () => initial();

// Accept only a dense plain Array (0..256) of exact strings; never call getters.
const readLog = (log) => {
  if (!isArray(log) || getPrototypeOf(log) !== Array.prototype) return null;
  const lenDesc = getOwnPropertyDescriptor(log, 'length');
  if (!lenDesc || !hasOwnProperty.call(lenDesc, 'value')) return null;
  const len = lenDesc.value;
  if (!isInteger(len) || len < 0 || len > MAX_LOG || ownKeys(log).length !== len + 1) return null;
  const actions = [];
  for (let i = 0; i < len; i += 1) {
    const desc = getOwnPropertyDescriptor(log, String(i));
    if (!desc || !hasOwnProperty.call(desc, 'value') || typeof desc.value !== 'string') return null;
    actions.push(desc.value);
  }
  // Reject proxy wrappers where native structured cloning is available.
  // All own data properties have already been checked without invoking accessors.
  if (typeof structuredClone === "function") structuredClone(log);
  return actions;
};

export function tune(log) {
  try {
    const actions = readLog(log);
    if (!actions) return null;
    let state = initial();
    for (const action of actions) {
      const step = ACTIONS[action];
      if (!step || !(state = step(state))) return null;
    }
    return seal(state);
  } catch {
    return null;
  }
}
