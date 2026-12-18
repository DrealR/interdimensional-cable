const MAX_TICK = 2147483647;
const DAY_TICKS = 72000;
const HOUR_TICKS = 3000;
const MINUTE_TICKS = 50;
const PART_TICKS = 12000;
const OPEN_TICKS = 7200;
const MAX_SAMPLES = 256;
const PASSAGES = Object.freeze(["Quay", "Counter", "Window", "Ferry", "Workshop", "Home"]);

function isTick(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_TICK;
}

function pad2(value) {
  return value < 10 ? `0${value}` : `${value}`;
}

export function dial(tick) {
  if (!isTick(tick)) return null;
  const t = tick === 0 ? 0 : tick;
  const dayTick = t % DAY_TICKS;
  const hourTick = dayTick % HOUR_TICKS;
  const minuteTick = hourTick % MINUTE_TICKS;
  const hour = (dayTick - hourTick) / HOUR_TICKS;
  const minute = (hourTick - minuteTick) / MINUTE_TICKS;
  const partTick = dayTick % PART_TICKS;
  const part = (dayTick - partTick) / PART_TICKS;
  return Object.freeze({
    tick: t,
    day: (t - dayTick) / DAY_TICKS + 1,
    time: `${pad2(hour)}:${pad2(minute)}`,
    face: t * 3,
    part,
    passage: PASSAGES[part],
    hourAngle: (dayTick * 360) / DAY_TICKS,
    minuteAngle: (hourTick * 360) / HOUR_TICKS,
    secondAngle: (minuteTick * 360) / MINUTE_TICKS,
    beat: Math.floor((t % 120) / 30),
    open: partTick < OPEN_TICKS,
  });
}

export function worldline(start, end, stride) {
  if (!isTick(start) || !isTick(end) || end < start) return null;
  if (!Number.isInteger(stride) || stride < 1 || stride > DAY_TICKS) return null;
  const s = start === 0 ? 0 : start;
  const e = end === 0 ? 0 : end;
  const span = e - s;
  const rem = span % stride;
  const steps = (span - rem) / stride;
  if (steps + 1 + (rem === 0 ? 0 : 1) > MAX_SAMPLES) return null;
  const samples = [];
  for (let i = 0; i <= steps; i += 1) {
    samples.push(dial(s + i * stride));
  }
  if (rem !== 0) {
    samples.push(dial(e));
  }
  return Object.freeze(samples);
}
