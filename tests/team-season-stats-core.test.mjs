import test from "node:test";
import assert from "node:assert/strict";
import { aggregateTeamSeasonStats } from "../src/utils/teamSeasonStatsCore.js";
import { aggregateLabTeamSeasonStats } from "../src/utils/labTeamStatsCore.js";

const row = () => ({
  rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
  fieldGoals: { made: 30, attempted: 60, percentage: 50 },
  twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
  threePointers: { made: 10, attempted: 25, percentage: 40 },
  freeThrows: { made: 15, attempted: 20, percentage: 75 },
});
const lnbMatch = (id, homeScore, awayScore) => ({
  id, homeTeam: "team-a", awayTeam: "team-b", homeScore, awayScore, status: "finished",
});

test("el motor común calcula promedios, localía y porcentajes sobre intentos acumulados", () => {
  const complete = row();
  const matches = [lnbMatch("one", 90, 80), lnbMatch("two", 70, 75)];
  const stats = aggregateTeamSeasonStats({
    teamId: "team-a",
    matches,
    getComparison: () => complete,
  });
  assert.equal(stats.games, 2);
  assert.equal(stats.homeGames, 2);
  assert.equal(stats.awayGames, 0);
  assert.equal(stats.values.points, 80);
  assert.equal(stats.values.pointsAgainst, 77.5);
  assert.equal(stats.values.rebounds, 30);
  assert.equal(stats.values.fieldGoals, 50);
  assert.equal(stats.totals.rebounds, 60);
});

test("el motor común excluye planillas incompletas, marcadores ausentes y duplicados", () => {
  const complete = row();
  const partial = { ...complete };
  delete partial.assists;
  const matches = [
    lnbMatch("valid", 90, 80),
    lnbMatch("valid", 90, 80),
    lnbMatch("partial", 70, 60),
    lnbMatch("missing", null, 60),
  ];
  const stats = aggregateTeamSeasonStats({
    teamId: "team-a",
    matches,
    getComparison: match => match.id === "partial" ? partial : complete,
  });
  assert.equal(stats.games, 1);
  assert.equal(stats.values.points, 90);
});

test("el adaptador LAB conserva IDs numéricos y excluye 0-0 administrativo", () => {
  const complete = row();
  const matches = [
    { id: "sports", homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }, homeScore: 88, awayScore: 80, status: "finished" },
    { id: "forfeit", homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }, homeScore: 0, awayScore: 0, status: "finished" },
  ];
  const stats = aggregateLabTeamSeasonStats(
    1,
    matches,
    id => id === "sports" ? { home: complete } : { home: complete },
    match => match.status === "finished",
  );
  assert.equal(stats.games, 1);
  assert.equal(stats.values.points, 88);
  assert.equal(stats.homeGames, 1);
});
