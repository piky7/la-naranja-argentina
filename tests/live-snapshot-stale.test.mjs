import test from "node:test";
import assert from "node:assert/strict";
import { buildLiveSnapshotEntry } from "../cloudflare-live-oficial/live-snapshot.js";

const timestamp = "2026-12-11T20:00:00.000Z";
const now = Date.parse("2026-12-11T20:02:00.000Z");

test("una copia LAB stale conserva estado y hora de última lectura exitosa", () => {
  const anterior = { status: "live", homeScore: 52, awayScore: 49, lastSuccessfulUpdate: timestamp };
  const result = buildLiveSnapshotEntry({ ...anterior, isStale: true }, anterior, now);
  assert.equal(result.isStale, true);
  assert.equal(result.lastSuccessfulUpdate, timestamp);
  assert.equal(result.homeScore, 52);
});

test("una lectura exitosa actualiza timestamp y limpia stale", () => {
  const result = buildLiveSnapshotEntry({ status: "live", homeScore: 53, awayScore: 49 }, null, now);
  assert.equal(result.isStale, false);
  assert.equal(result.lastSuccessfulUpdate, "2026-12-11T20:02:00.000Z");
});

test("un resultado final no queda marcado stale", () => {
  const result = buildLiveSnapshotEntry({ status: "finished", isStale: true }, null, now);
  assert.equal(result.isStale, false);
});

test("un marcador LIVE que retrocede se conserva como stale", () => {
  const anterior = { status: "live", homeScore: 52, awayScore: 49, quarter: 3, lastSuccessfulUpdate: timestamp };
  const result = buildLiveSnapshotEntry({ status: "live", homeScore: 50, awayScore: 49, quarter: 3 }, anterior, now);
  assert.equal(result.homeScore, 52);
  assert.equal(result.isStale, true);
  assert.equal(result.lastSuccessfulUpdate, timestamp);
});

test("un cuarto anterior no reemplaza el período ya alcanzado", () => {
  const anterior = { status: "live", homeScore: 52, awayScore: 49, quarter: 4, lastSuccessfulUpdate: timestamp };
  const result = buildLiveSnapshotEntry({ status: "live", homeScore: 52, awayScore: 49, quarter: 3 }, anterior, now);
  assert.equal(result.quarter, 4);
  assert.equal(result.isStale, true);
});

test("un LIVE no vuelve a programado y un final no vuelve a LIVE", () => {
  const anteriorLive = { status: "live", homeScore: 20, awayScore: 18, lastSuccessfulUpdate: timestamp };
  const scheduled = buildLiveSnapshotEntry({ status: "scheduled" }, anteriorLive, now);
  assert.equal(scheduled.status, "live");
  assert.equal(scheduled.isStale, true);
  const anteriorFinal = { status: "finished", homeScore: 80, awayScore: 75, isStale: false };
  const live = buildLiveSnapshotEntry({ status: "live", homeScore: 80, awayScore: 75 }, anteriorFinal, now);
  assert.equal(live.status, "finished");
  assert.equal(live.isStale, false);
});
