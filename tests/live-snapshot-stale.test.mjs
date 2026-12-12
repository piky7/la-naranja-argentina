import test from "node:test";
import assert from "node:assert/strict";
import { buildLiveSnapshotEntry } from "../cloudflare-live-oficial/live-snapshot.js";

test("una copia LAB stale conserva estado y hora de última lectura exitosa", () => {
  const anterior = { status: "live", homeScore: 52, awayScore: 49, lastSuccessfulUpdate: "2026-12-11T20:00:00.000Z" };
  const result = buildLiveSnapshotEntry({ ...anterior, isStale: true }, anterior, Date.parse("2026-12-11T20:02:00.000Z"));
  assert.equal(result.isStale, true);
  assert.equal(result.lastSuccessfulUpdate, anterior.lastSuccessfulUpdate);
  assert.equal(result.homeScore, 52);
});

test("una lectura exitosa actualiza timestamp y limpia stale", () => {
  const result = buildLiveSnapshotEntry({ status: "live", homeScore: 53, awayScore: 49 }, null, Date.parse("2026-12-11T20:02:00.000Z"));
  assert.equal(result.isStale, false);
  assert.equal(result.lastSuccessfulUpdate, "2026-12-11T20:02:00.000Z");
});

test("un resultado final no queda marcado stale", () => {
  const result = buildLiveSnapshotEntry({ status: "finished", isStale: true }, null, Date.parse("2026-12-11T20:02:00.000Z"));
  assert.equal(result.isStale, false);
});
