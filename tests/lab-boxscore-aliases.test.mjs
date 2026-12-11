import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildAliases } = require("../scripts/split-lab-boxscores.cjs");

test("LAB vincula una planilla aunque existan capturas duplicadas del mismo partido", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-alias-"));
  try {
    const fixturePath = path.join(root, "labSchedule.json");
    const fixture = { matches: [{
      id: "FIXTURE-ID", date: "2026-10-15", homeTeam: { teamId: 112559 },
      awayTeam: { teamId: 114766 }, homeScore: 78, awayScore: 79
    }] };
    fs.writeFileSync(fixturePath, JSON.stringify(fixture));
    const boxes = {
      "OLD-COPY": { date: "2026-10-15", homeTeamId: 112559, awayTeamId: 114766,
        homeScore: 78, awayScore: 79, status: "finished", players: [{ id: 1 }],
        importedAt: "2026-11-22T00:00:00.000Z" },
      "NEW-COPY": { date: "2026-10-15", homeTeamId: 112559, awayTeamId: 114766,
        homeScore: 78, awayScore: 79, status: "finished", players: [{ id: 1 }, { id: 2 }],
        importedAt: "2026-12-06T00:00:00.000Z" }
    };
    assert.deepEqual(buildAliases(boxes, fixturePath), { "FIXTURE-ID": "NEW-COPY" });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
