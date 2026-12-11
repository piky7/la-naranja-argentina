const BASE_DELAYS_MS = {
  not_final: 60 * 60 * 1000,
  incomplete: 2 * 60 * 60 * 1000,
  error: 30 * 60 * 1000
};
const MAX_DELAY_MS = 24 * 60 * 60 * 1000;

function retryKey(value) {
  const raw = String(value || "").trim();
  try {
    const slug = new URL(raw).pathname.split("/").filter(Boolean).at(-1);
    return slug ? slug.toLowerCase() : raw;
  } catch {
    return raw;
  }
}

function scheduleRetry(state, matchId, outcome, now = new Date()) {
  const previous = state[matchId];
  const attempts = previous?.lastOutcome === outcome ? Number(previous.attempts || 0) + 1 : 1;
  const base = BASE_DELAYS_MS[outcome] || BASE_DELAYS_MS.error;
  const delayMs = Math.min(MAX_DELAY_MS, base * (2 ** Math.min(attempts - 1, 10)));
  state[matchId] = {
    attempts,
    lastAttemptAt: now.toISOString(),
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

module.exports = { BASE_DELAYS_MS, MAX_DELAY_MS, retryKey, scheduleRetry, clearRetry, isRetryDue };
