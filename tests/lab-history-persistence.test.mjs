import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { shouldImportBoxscore } = require("../scripts/sync-lab-boxscores.cjs");
const { mergeHistory } = require("../scripts/merge-lab-boxscore-history.cjs");

test("LAB importer never reimports a complete historical boxscore", () => {
  const complete = {
    status: "finished",
    players: [{ id: 1, points: 10 }],
    teamComparison: { home: { rebounds: 20 }, away: { rebounds: 18 } }
  };
  assert.equal(shouldImportBoxscore(complete), false);
  assert.equal(shouldImportBoxscore({ status: "finished", players: [{ id: 1 }] }), true);
  assert.equal(shouldImportBoxscore(null), true);
});

test("LAB history merge preserves complete boxes and the richer incomplete record", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-history-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const complete = {
      status: "finished", players: [{ id: 1, points: 20 }],
      teamComparison: { home: { rebounds: 22 }, away: { rebounds: 19 } },
      importedAt: "2026-12-01T00:00:00.000Z"
    };
    const richerIncomplete = {
      status: "finished", players: [{ id: 2, points: 15 }, { id: 3, points: 8 }],
      homeTeamId: 10, awayTeamId: 20, homeScore: 23, awayScore: 18
    };
    fs.writeFileSync(existingPath, JSON.stringify({
      immutable: complete,
      incomplete: richerIncomplete,
      legacy: { status: "pending", note: "preservar" }
    }));
    fs.writeFileSync(incomingPath, JSON.stringify({
      immutable: { status: "finished", players: [], teamComparison: null },
      incomplete: { status: "finished", players: [] },
      newMatch: { status: "finished", players: [{ id: 4 }] }
    }));

    const result = mergeHistory(existingPath, incomingPath);
    const merged = JSON.parse(fs.readFileSync(existingPath, "utf8"));
    assert.deepEqual(merged.immutable, complete);
    assert.deepEqual(merged.incomplete, richerIncomplete);
    assert.deepEqual(merged.legacy, { status: "pending", note: "preservar" });
    assert.ok(merged.newMatch);
    assert.equal(result.final, 4);
    assert.equal(result.protectedImmutable, 1);
    assert.equal(result.preservedHigherQuality, 1);
    assert.equal(result.added, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("El resumen estadístico LAB excluye partidos administrativos", async () => {
  const summaryBuilder = fs.readFileSync(new URL("../scripts/build-lab-boxscore-summary.cjs", import.meta.url), "utf8");
  assert.match(summaryBuilder, /isAdministrativeForfeit\(match\)/);
});
