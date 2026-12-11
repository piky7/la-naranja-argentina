import test from "node:test";
import assert from "node:assert/strict";
import { buildLnbTeamRankingRecords } from "../src/utils/lnbTeamRankingRecords.js";

const teams = [{ id: "a", name: "Alfa" }, { id: "b", name: "Beta" }, { id: "c", name: "Gamma" }];
const matches = [
  { id: "m1", date: "2026-12-01", homeTeam: "a", awayTeam: "b" },
  { id: "m2", date: "2026-12-02", homeTeam: "c", awayTeam: "a" },
  { id: "m3", date: "2026-12-03", homeTeam: "a", awayTeam: "b" },
  { id: "m4", date: "2027-07-01", homeTeam: "a", awayTeam: "c" },
  { id: "m5", date: "2026-12-04", homeTeam: "b", awayTeam: "c" },
];
const matchResults = {
  m1: { status: "finished", homeScore: 82, awayScore: 70 },
  m2: { status: "finished", homeScore: 65, awayScore: 71 },
  m3: { status: "finished", homeScore: 82, awayScore: 70 },
  m4: { status: "finished", homeScore: 90, awayScore: 80 },
  m5: { status: "scheduled", homeScore: null, awayScore: null },
};
const valid = value => value != null && value !== "" && Number.isFinite(Number(value));

function build(statsFor) {
  return buildLnbTeamRankingRecords({
    teams, matches, matchResults, isValidStatValue: valid,
    getTeamSeasonStats: (_teamId, scoped) => statsFor(scoped),
  });
}

test("el ranking comparte récord y puntos con la clasificación general/local/visitante", () => {
  const records = build(() => ({ games: 0, totals: { rebounds: 0, assists: 0 } }));
  const alfa = records.find(row => row.team.id === "a");
  assert.deepEqual([alfa.overall.games, alfa.overall.wins, alfa.overall.points, alfa.overall.pointsAgainst], [3, 3, 247, 205]);
  assert.deepEqual([alfa.home.games, alfa.home.wins, alfa.home.points, alfa.home.pointsAgainst], [2, 2, 164, 140]);
  assert.deepEqual([alfa.away.games, alfa.away.wins, alfa.away.points, alfa.away.pointsAgainst], [1, 1, 71, 65]);
  assert.equal(alfa.home.games + alfa.away.games, alfa.overall.games);
  assert.equal(alfa.home.points + alfa.away.points, alfa.overall.points);
  assert.equal(alfa.home.pointsAgainst + alfa.away.pointsAgainst, alfa.overall.pointsAgainst);
});

test("el ranking deduplica fixtures, ignora fechas fuera de temporada y no cuenta programados", () => {
  const records = build(() => ({ games: 0, totals: { rebounds: 0, assists: 0 } }));
  const beta = records.find(row => row.team.id === "b");
  assert.deepEqual([beta.overall.games, beta.overall.wins, beta.overall.points], [1, 0, 70]);
});

test("PJ de clasificación y PJ colectivos permanecen separados en cada ámbito", () => {
  const records = build(scoped => ({
    games: scoped.some(match => match.id === "m1") ? 1 : 0,
    totals: { rebounds: 10, assists: 5 },
  }));
  const alfa = records.find(row => row.team.id === "a");
  assert.deepEqual([alfa.overall.games, alfa.overall.collectiveGames, alfa.overall.rebounds], [3, 1, 10]);
  assert.deepEqual([alfa.home.games, alfa.home.collectiveGames], [2, 1]);
  assert.deepEqual([alfa.away.games, alfa.away.collectiveGames], [1, 0]);
});
