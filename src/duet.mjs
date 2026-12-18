const MAX_MS = 180000, MAX_BEATS = 32, MAX_TAPS = 64, MIN_BEAT_GAP = 50;
const MAX_DELTA = 140, PERFECT_DELTA = 42;
const hasOwn = Object.prototype.hasOwnProperty;

function readList(list, minLen, maxLen, minGap) {
  if (!Array.isArray(list) || Object.getPrototypeOf(list) !== Array.prototype) {
    return null;
  }
  const lenDesc = Object.getOwnPropertyDescriptor(list, 'length');
  if (!lenDesc || !hasOwn.call(lenDesc, 'value')) return null;
  const len = lenDesc.value;
  if (!Number.isSafeInteger(len) || len < minLen || len > maxLen) return null;
  if (Object.getOwnPropertySymbols(list).length !== 0) return null;
  if (Object.getOwnPropertyNames(list).length !== len + 1) return null;

  const out = new Array(len);
  let prev = -Infinity;
  for (let i = 0; i < len; i++) {
    const desc = Object.getOwnPropertyDescriptor(list, String(i));
    if (!desc || !hasOwn.call(desc, 'value') || !desc.enumerable) return null;
    const raw = desc.value;
    if (!Number.isSafeInteger(raw) || raw < 0 || raw > MAX_MS) return null;
    if (i > 0 && raw - prev < minGap) return null;
    const val = raw === 0 ? 0 : raw;
    out[i] = val;
    prev = val;
  }
  return out;
}

function isBetter(cnt, cst, fb, ft, bCnt, bCst, bFb, bFt) {
  if (cnt !== bCnt) return cnt > bCnt;
  if (cst !== bCst) return cst < bCst;
  if (fb !== bFb) return fb < bFb;
  return ft < bFt;
}

export function listen(beat, taps) {
  const beats = readList(beat, 1, MAX_BEATS, MIN_BEAT_GAP);
  if (!beats) return null;
  const received = readList(taps, 0, MAX_TAPS, 0);
  if (!received) return null;

  const n = beats.length;
  const m = received.length;
  const stride = m + 1;
  const total = (n + 1) * stride;
  const count = new Uint8Array(total);
  const cost = new Uint16Array(total);
  const firstB = new Uint8Array(total).fill(n);
  const firstT = new Uint8Array(total).fill(m);

  for (let i = n - 1; i >= 0; i--) {
    const row = i * stride;
    const nextRow = row + stride;
    const beatMs = beats[i];
    for (let j = m - 1; j >= 0; j--) {
      const cur = row + j;
      const down = nextRow + j;
      const right = cur + 1;
      let bCnt = count[down];
      let bCst = cost[down];
      let bFb = firstB[down];
      let bFt = firstT[down];

      if (isBetter(count[right], cost[right], firstB[right], firstT[right], bCnt, bCst, bFb, bFt)) {
        bCnt = count[right];
        bCst = cost[right];
        bFb = firstB[right];
        bFt = firstT[right];
      }

      const diff = Math.abs(received[j] - beatMs);
      if (diff <= MAX_DELTA) {
        const diag = nextRow + j + 1;
        if (isBetter(count[diag] + 1, cost[diag] + diff, i, j, bCnt, bCst, bFb, bFt)) {
          bCnt = count[diag] + 1;
          bCst = cost[diag] + diff;
          bFb = i;
          bFt = j;
        }
      }

      count[cur] = bCnt;
      cost[cur] = bCst;
      firstB[cur] = bFb;
      firstT[cur] = bFt;
    }
  }

  const matches = [], missed = [], extra = [], absDeltas = [];
  let perfect = 0, bi = 0, ti = 0, state = 0;

  while (count[state] > 0) {
    const b = firstB[state], t = firstT[state];
    const delta = received[t] - beats[b];
    const absDelta = Math.abs(delta);
    matches.push([b, t, delta]);
    while (bi < b) missed.push(bi++);
    bi = b + 1;
    while (ti < t) extra.push(ti++);
    ti = t + 1;
    if (absDelta <= PERFECT_DELTA) perfect++;
    absDeltas.push(absDelta);
    state = (b + 1) * stride + (t + 1);
  }
  while (bi < n) missed.push(bi++);
  while (ti < m) extra.push(ti++);

  let median = null;
  if (absDeltas.length > 0) {
    absDeltas.sort((a, b) => a - b);
    const mid = absDeltas.length >> 1;
    median = absDeltas.length & 1 ? absDeltas[mid] : (absDeltas[mid - 1] + absDeltas[mid]) / 2;
  }

  return { matches, missed, extra, perfect, median };
}
