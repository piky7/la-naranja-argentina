import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { isValidStatValue, hasCompleteTeamStatsRow } from "../src/utils/statValue.js";

test("el validador común acepta cero real y rechaza valores ausentes", () => {
  assert.equal(isValidStatValue(0), true);
  assert.equal(isValidStatValue("0"), true);
  assert.equal(isValidStatValue(12.5), true);
  assert.equal(isValidStatValue(null), false);
  assert.equal(isValidStatValue(undefined), false);
  assert.equal(isValidStatValue(""), false);
  assert.equal(isValidStatValue("  "), false);
  assert.equal(isValidStatValue("no disponible"), false);
  assert.equal(isValidStatValue(false), false);
  assert.equal(isValidStatValue({}), false);
});

test("LNB y LAB utilizan el mismo criterio de valores estadísticos", () => {
  const home = fs.readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");
  const team = fs.readFileSync(new URL("../src/pages/Equipo.jsx", import.meta.url), "utf8");
  const rankings = fs.readFileSync(new URL("../src/utils/lnbTeamRankingRecords.js", import.meta.url), "utf8");
  const lab = fs.readFileSync(new URL("../src/utils/labTeamStatsCore.js", import.meta.url), "utf8");
  const lnb = fs.readFileSync(new URL("../src/utils/lnbTeamStats.js", import.meta.url), "utf8");
  const core = fs.readFileSync(new URL("../src/utils/teamSeasonStatsCore.js", import.meta.url), "utf8");
  assert.match(home, /getLnbTeamSeasonStats/);
  assert.match(team, /getLnbTeamSeasonStats/);
  assert.match(lnb, /aggregateTeamSeasonStats/);
  assert.match(core, /hasCompleteTeamStatsRow\(row\)/);
  assert.match(rankings, /getTeamSeasonStats\(team\.id, scopedMatches\)/);
  assert.match(rankings, /collective\.totals\.rebounds/);
  assert.match(lab, /hasCompleteTeamStatsRow\(row\)/);
});


test("LNB y LAB aplican la misma regla de comparativa colectiva completa", () => {
  const row = {
    rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0,
    fieldGoals: { made: 0, attempted: 0, percentage: 0 },
    twoPointers: { made: 0, attempted: 0, percentage: 0 },
    threePointers: { made: 0, attempted: 0, percentage: 0 },
    freeThrows: { made: 0, attempted: 0, percentage: 0 }
  };
  assert.equal(hasCompleteTeamStatsRow(row), true, "los ceros oficiales son valores válidos");
  assert.equal(hasCompleteTeamStatsRow({ ...row, rebounds: null }), false);
  assert.equal(hasCompleteTeamStatsRow({ ...row, fieldGoals: { ...row.fieldGoals, attempted: null } }), false);
  assert.equal(hasCompleteTeamStatsRow({ ...row, threePointers: { made: 4, attempted: 3, percentage: 133.3 } }), false);
  assert.equal(hasCompleteTeamStatsRow({ ...row, threePointers: { made: 3, attempted: 5, percentage: 0 } }), false);
});
