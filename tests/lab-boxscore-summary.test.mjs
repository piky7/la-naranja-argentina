import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildSummary } = require("../scripts/build-lab-boxscore-summary.cjs");
const { shouldImportBoxscore } = require("../scripts/sync-lab-boxscores.cjs");

test("el resumen LAB vincula IDs oficiales distintos al ID del fixture y calcula MVP", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-summary-"));
  const source = path.join(root, "labBoxscores.json");
  const fixturePath = path.join(root, "labSchedule.json");
  const output = path.join(root, "labBoxscoreSummary.json");
  const boxes = {
    "OFFICIAL-BOX-1": {
      status: "finished", date: "2026-12-01", homeTeamId: 11, awayTeamId: 22, homeScore: 80, awayScore: 70,
      players: [
        { id: 10, teamId: 11, minutes: "30:00", valuation: 25, points: 20 },
        { id: 11, teamId: 22, minutes: "28:00", valuation: 25, points: 18 },
        { id: 12, teamId: 11, minutes: "00:00", valuation: 40, points: 0 }
      ],
      teamComparison: { home: { rebounds: 31 }, away: { rebounds: 29 } }
    }
  };
  const fixture = { season: "2026-2027", matches: [{
    id: "FIXTURE-MATCH-1", season: "2026-2027", date: "2026-12-01", status: "finished",
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }, homeScore: 80, awayScore: 70
  }] };
  fs.writeFileSync(source, JSON.stringify(boxes));
  fs.writeFileSync(fixturePath, JSON.stringify(fixture));
  const summary = buildSummary(source, output, fixturePath);
  assert.deepEqual(summary["FIXTURE-MATCH-1"].mvpPlayerIds, [10, 11]);
  assert.deepEqual(summary["FIXTURE-MATCH-1"].teamComparison, boxes["OFFICIAL-BOX-1"].teamComparison);
  assert.equal(summary["FIXTURE-MATCH-1"].sourceBoxscoreId, "OFFICIAL-BOX-1");
  assert.equal(Object.keys(summary).length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(output, "utf8")), summary);
  fs.rmSync(root, { recursive: true, force: true });
});

test("el resumen no asigna el mismo boxscore a dos partidos distintos", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-summary-"));
  const source = path.join(root, "labBoxscores.json");
  const fixturePath = path.join(root, "labSchedule.json");
  const output = path.join(root, "labBoxscoreSummary.json");
  const box = {
    status: "finished", date: "2026-12-01", homeTeamId: 11, awayTeamId: 22, homeScore: 80, awayScore: 70,
    players: [{ id: 10, teamId: 11, minutes: "30:00", valuation: 25 }],
    teamComparison: { home: { rebounds: 31 }, away: { rebounds: 29 } }
  };
  const fixture = { season: "2026-2027", matches: [1, 2].map(n => ({
    id: "FIXTURE-" + n, season: "2026-2027", date: "2026-12-01", status: "finished",
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }, homeScore: 80, awayScore: 70
  })) };
  fs.writeFileSync(source, JSON.stringify({ "OFFICIAL-1": box }));
  fs.writeFileSync(fixturePath, JSON.stringify(fixture));
  const summary = buildSummary(source, output, fixturePath);
  assert.equal(Object.keys(summary).length, 1);
  fs.rmSync(root, { recursive: true, force: true });
});

test("el resumen conserva los MVP empatados y excluye jugadores sin minutos", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-summary-"));
  const source = path.join(root, "labBoxscores.json");
  const fixturePath = path.join(root, "labSchedule.json");
  const output = path.join(root, "labBoxscoreSummary.json");
  const boxes = { "MATCH-1": {
    status: "finished", date: "2026-12-01", homeTeamId: 11, awayTeamId: 22, homeScore: 80, awayScore: 70,
    players: [
      { id: 10, teamId: 11, minutes: "30:00", valuation: 25 },
      { id: 11, teamId: 22, minutes: "28:00", valuation: 25 },
      { id: 12, teamId: 11, minutes: "00:00", valuation: 40 }
    ],
    teamComparison: { home: { rebounds: 31 }, away: { rebounds: 29 } }
  }};
  const fixture = { season: "2026-2027", matches: [{
    id: "MATCH-1", season: "2026-2027", date: "2026-12-01", status: "finished",
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }, homeScore: 80, awayScore: 70
  }] };
  fs.writeFileSync(source, JSON.stringify(boxes));
  fs.writeFileSync(fixturePath, JSON.stringify(fixture));
  const summary = buildSummary(source, output, fixturePath);
  assert.deepEqual(summary["MATCH-1"].mvpPlayerIds, [10, 11]);
  fs.rmSync(root, { recursive: true, force: true });
});

test("un boxscore completo nunca vuelve a importarse, aunque se active refresh", () => {
  const complete = {
    status: "finished", players: [{ id: 1, minutes: "20:00" }],
    teamComparison: { home: {}, away: {} }
  };
  assert.equal(shouldImportBoxscore(complete), false);
  assert.equal(shouldImportBoxscore({ status: "finished", players: [], teamComparison: {} }), true);
  assert.equal(shouldImportBoxscore(null), true);
});
