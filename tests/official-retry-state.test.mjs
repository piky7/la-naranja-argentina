import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { BASE_DELAYS_MS, MAX_DELAY_MS, retryKey, scheduleRetry, clearRetry, isRetryDue } =
  require("../scripts/official-retry-state.cjs");
const { mergeRetryState } = require("../scripts/merge-official-retry-state.cjs");
const { pollDecision } = require("../scripts/official-poll-window.cjs");

test("LNB backoff espera más cuando la fuente sigue sin finalizar y limita a 24 horas", () => {
  const state = {};
  const start = new Date("2026-12-11T12:00:00.000Z");
  const first = scheduleRetry(state, "official-game", "not_final", start);
  assert.equal(Date.parse(first.nextRetryAt) - start.getTime(), BASE_DELAYS_MS.not_final);
  const second = scheduleRetry(state, "official-game", "not_final", new Date(start.getTime() + 1000));
  assert.equal(Date.parse(second.nextRetryAt) - (start.getTime() + 1000), 2 * BASE_DELAYS_MS.not_final);
  for (let i = 0; i < 8; i++) scheduleRetry(state, "official-game", "not_final", new Date(start.getTime() + (i + 2) * 1000));
  const last = state["official-game"];
  assert.ok(Date.parse(last.nextRetryAt) - Date.parse(last.lastAttemptAt) <= MAX_DELAY_MS);
});

test("cambiar el motivo reinicia el backoff y un partido publicado limpia el estado", () => {
  const state = {};
  const now = new Date("2026-12-11T12:00:00.000Z");
  scheduleRetry(state, "game", "not_final", now);
  scheduleRetry(state, "game", "not_final", new Date(now.getTime() + 1000));
  const changed = scheduleRetry(state, "game", "error", new Date(now.getTime() + 2000));
  assert.equal(changed.attempts, 1);
  assert.equal(Date.parse(changed.nextRetryAt) - Date.parse(changed.lastAttemptAt), BASE_DELAYS_MS.error);
  clearRetry(state, "game");
  assert.equal(Object.hasOwn(state, "game"), false);
});

test("el polling frecuente respeta la próxima fecha de reintento LNB", () => {
  const now = new Date("2026-10-22T03:15:00.000Z");
  const fixture = {
    source: "Liga Nacional",
    matches: [{ date: "2026-10-21", time: "22:00", officialUrl: "official-game" }]
  };
  const history = { source: "Liga Nacional", matches: [] };
  const retryState = {
    "official-game": { nextRetryAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString() }
  };
  assert.equal(pollDecision(fixture, history, "schedule", "*/10 * * * *", now, "", {}, retryState).run, false);
  assert.equal(pollDecision(fixture, history, "schedule", "*/10 * * * *", new Date(now.getTime() + 31 * 60 * 1000), "", {}, retryState).run, true);
});

test("la fusión del backoff conserva el intento más reciente de main", () => {
  const existing = {
    a: { attempts: 3, lastAttemptAt: "2026-12-11T12:10:00.000Z", nextRetryAt: "2026-12-11T14:10:00.000Z" },
    b: { attempts: 1, lastAttemptAt: "2026-12-11T12:00:00.000Z", nextRetryAt: "2026-12-11T13:00:00.000Z" }
  };
  const incoming = {
    a: { attempts: 1, lastAttemptAt: "2026-12-11T12:05:00.000Z", nextRetryAt: "2026-12-11T13:05:00.000Z" },
    b: { attempts: 2, lastAttemptAt: "2026-12-11T12:15:00.000Z", nextRetryAt: "2026-12-11T14:15:00.000Z" },
    c: { attempts: 1, lastAttemptAt: "2026-12-11T12:20:00.000Z", nextRetryAt: "2026-12-11T13:20:00.000Z" }
  };
  const merged = mergeRetryState(existing, incoming);
  assert.equal(merged.a.attempts, 3);
  assert.equal(merged.b.attempts, 2);
  assert.equal(merged.c.attempts, 1);
});

test("el backoff usa el slug del partido y sobrevive a una URL oficial renovada", () => {
  const first = "https://www.laliganacional.com.ar/laliga/partido/old-id/ferro-vs-platense";
  const renewed = "https://www.laliganacional.com.ar/laliga/partido/new-id/ferro-vs-platense";
  assert.equal(retryKey(first), "ferro-vs-platense");
  assert.equal(retryKey(renewed), "ferro-vs-platense");
  const now = new Date("2026-12-11T12:00:00.000Z");
  const state = { [retryKey(first)]: { nextRetryAt: new Date(now.getTime() + 60000).toISOString() } };
  const fixture = { source: "Liga Nacional", matches: [{ date: "2026-10-21", time: "22:00", officialUrl: renewed }] };
  assert.equal(pollDecision(fixture, { source: "Liga Nacional", matches: [] }, "schedule", "*/10 * * * *", now, "", {}, state).run, false);
});

test("el respaldo automático de seis horas respeta cooldown y el full manual puede ignorarlo", () => {
  const now = new Date("2026-10-22T03:15:00.000Z");
  const fixture = {
    source: "Liga Nacional",
    matches: [
      { date: "2026-10-21", time: "22:00", officialUrl: "official-game" },
      { date: "2026-10-20", time: "21:00", officialUrl: "older-game" }
    ]
  };
  const history = { source: "Liga Nacional", matches: [] };
  const retryState = {
    "official-game": { nextRetryAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString() },
    "older-game": { nextRetryAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString() }
  };
  assert.deepEqual(
    pollDecision(fixture, history, "workflow_dispatch", "", now, "scheduled-full", {}, retryState),
    { run: false, mode: "scheduled-full" }
  );
  assert.deepEqual(
    pollDecision(fixture, history, "workflow_dispatch", "", now, "full", {}, retryState),
    { run: true, mode: "full" }
  );
});
