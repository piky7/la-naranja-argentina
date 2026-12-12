import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { BASE_DELAYS_MS, MAX_DELAY_MS, scheduleRetry, clearRetry, isRetryDue } =
  require("../scripts/lab-boxscore-retry.cjs");

const MINUTE = 60 * 1000;

test("LAB reintenta planillas no finalizadas e incompletas desde los 10 minutos", () => {
  assert.equal(BASE_DELAYS_MS.not_final, 10 * MINUTE);
  assert.equal(BASE_DELAYS_MS.incomplete, 10 * MINUTE);
  assert.equal(BASE_DELAYS_MS.error, 5 * MINUTE);
  assert.equal(BASE_DELAYS_MS.missing_url, 6 * 60 * MINUTE);
});

test("LAB aumenta progresivamente el backoff sin superar 24 horas", () => {
  const state = {};
  const start = new Date("2026-12-11T12:00:00.000Z");
  const first = scheduleRetry(state, "match", "incomplete", start);
  assert.equal(Date.parse(first.nextRetryAt) - start.getTime(), 10 * MINUTE);

  const secondAt = new Date(start.getTime() + 10 * MINUTE);
  const second = scheduleRetry(state, "match", "incomplete", secondAt);
  assert.equal(Date.parse(second.nextRetryAt) - secondAt.getTime(), 20 * MINUTE);

  const thirdAt = new Date(secondAt.getTime() + 20 * MINUTE);
  const third = scheduleRetry(state, "match", "incomplete", thirdAt);
  assert.equal(Date.parse(third.nextRetryAt) - thirdAt.getTime(), 40 * MINUTE);

  for (let i = 0; i < 12; i++) {
    scheduleRetry(state, "match", "incomplete", new Date(thirdAt.getTime() + (i + 1) * MINUTE));
  }
  const last = state.match;
  assert.ok(Date.parse(last.nextRetryAt) - Date.parse(last.lastAttemptAt) <= MAX_DELAY_MS);
});

test("LAB vuelve a intentar al vencer el plazo y limpia el estado al publicar", () => {
  const state = {};
  const start = new Date("2026-12-11T12:00:00.000Z");
  const retry = scheduleRetry(state, "match", "not_final", start);
  assert.equal(isRetryDue(state, "match", new Date(start.getTime() + 9 * MINUTE)), false);
  assert.equal(isRetryDue(state, "match", new Date(retry.nextRetryAt)), true);
  clearRetry(state, "match");
  assert.equal(Object.hasOwn(state, "match"), false);
  assert.equal(isRetryDue(state, "match", start), true);
});
