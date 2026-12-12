const MINUTE = 60 * 1000;
const BASE_DELAYS_MS = {
  // El fixture oficial se actualiza cada 10 minutos: el primer reintento
  // acompaña ese ciclo y luego crece progresivamente si la fuente no responde.
  missing_url: 6 * 60 * 60 * 1000,
  not_final: 10 * MINUTE,
  incomplete: 10 * MINUTE,
  error: 5 * MINUTE
};
const MAX_DELAY_MS = 24 * 60 * 60 * 1000;

function scheduleRetry(state, matchId, outcome, now = new Date()) {
  const previous = state[matchId];
  const attempts = previous?.lastOutcome === outcome ? Number(previous.attempts || 0) + 1 : 1;
  const base = BASE_DELAYS_MS[outcome] || BASE_DELAYS_MS.error;
  const delayMs = Math.min(MAX_DELAY_MS, base * (2 ** Math.min(attempts - 1, 10)));
  const lastAttemptAt = now.toISOString();
  state[matchId] = {
    attempts,
    lastAttemptAt,
    nextRetryAt: new Date(now.getTime() + delayMs).toISOString(),
    lastOutcome: outcome
  };
  return state[matchId];
}

function clearRetry(state, matchId) {
  delete state[matchId];
}

function isRetryDue(state, matchId, now = new Date()) {
  const next = Date.parse(state?.[matchId]?.nextRetryAt || "");
  return !Number.isFinite(next) || next <= now.getTime();
}

module.exports = { BASE_DELAYS_MS, MAX_DELAY_MS, scheduleRetry, clearRetry, isRetryDue };
