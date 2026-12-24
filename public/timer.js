// Pure session logic: no DOM, no clock. All times are milliseconds unless noted.
export const MIN = 60_000;
export const COUNTDOWN = 5_000;
const MAX_GAP = 2 * MIN; // hidden tabs may tick only once a minute; anything longer means asleep or closed

export const LIMITS = { focus: [1, 180], rest: [1, 60], rounds: [1, 8] };

export const totalMs = ({ focus, rest, rounds }) => (focus * rounds + rest * (rounds - 1)) * MIN;

// Where a session stands after `elapsed` ms. Only focus time moves `progress` (0 to 1).
export function at(session, elapsed = session.elapsed) {
  const { rounds } = session;
  const focus = session.focus * MIN;
  const cycle = focus + session.rest * MIN;
  if (elapsed < 0) return { phase: 'ready', round: 1, left: -elapsed, progress: 0 };
  if (elapsed >= totalMs(session)) return { phase: 'done', round: rounds, left: 0, progress: 1 };
  const i = Math.floor(elapsed / cycle);
  const into = elapsed - i * cycle;
  return into < focus
    ? { phase: 'focus', round: i + 1, left: focus - into, progress: (i * focus + into) / (rounds * focus) }
    : { phase: 'rest', round: i + 1, left: cycle - into, progress: (i + 1) / rounds };
}

// Moves the session to `now`. A long gap pauses it at the last moment it was seen.
export function advance(session, now) {
  const gap = now - session.seen;
  session.seen = now;
  if (session.paused) return;
  if (gap > MAX_GAP) session.paused = true;
  else session.elapsed += Math.max(0, gap);
}

export const validSettings = (s) =>
  Object.entries(LIMITS).every(([k, [min, max]]) => Number.isInteger(s?.[k]) && s[k] >= min && s[k] <= max);

export const validSession = (s) =>
  validSettings(s) && Number.isFinite(s.elapsed) && Number.isFinite(s.seen) && typeof s.paused === 'boolean';
