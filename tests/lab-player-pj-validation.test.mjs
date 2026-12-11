import test from "node:test";
import assert from "node:assert/strict";
import validator from "../scripts/validate-lab-statistics.cjs";

const { validateLabStatistics } = validator;
const comparisonRow = () => ({
  rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0,
  fieldGoals: { made: 0, attempted: 0, percentage: 0 },
  twoPointers: { made: 0, attempted: 0, percentage: 0 },
  threePointers: { made: 0, attempted: 0, percentage: 0 },
  freeThrows: { made: 0, attempted: 0, percentage: 0 }
});
const comparison = { home: comparisonRow(), away: comparisonRow() };

function fixtureData(homeGamesPlayed = 1) {
  const match = {
    id: "fixture-1", date: "2026-12-01", season: "2026/27", status: "finished",
    homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }, homeScore: 80, awayScore: 70
  };
  const player = (id, teamId, gamesPlayed) => ({
    id, teamId, name: "Jugador " + id, gamesPlayed, appearances: 2,
    games: [
      { matchId: "fixture-dnp-" + id, minutes: "00:00" },
      { matchId: "fixture-played-" + id, minutes: "12:34" }
    ]
  });
  const box = {
    status: "finished", date: match.date, homeTeamId: 1, awayTeamId: 2,
    homeScore: 80, awayScore: 70, teamComparison: comparison,
    players: [
      { id: 11, teamId: 1, points: 80, minutes: "12:34" },
      { id: 22, teamId: 2, points: 70, minutes: "12:34" }
    ]
  };
  return {
    fixture: { season: "2026/27", matches: [match] },
    summary: { "fixture-1": { sourceBoxscoreId: "source-1", teamComparison: comparison, mvpPlayerIds: [] } },
    boxes: { "source-1": box },
    rosters: {
      matchedFixtureMatches: 1,
      teams: {
        "1": { players: [player(11, 1, homeGamesPlayed)] },
        "2": { players: [player(22, 2, 1)] }
      }
    },
    today: "2026-12-11"
  };
}

test("el validador acepta PJ igual a los partidos históricos con minutos positivos", () => {
  assert.equal(validateLabStatistics(fixtureData()).jugadoresEnPlanteles, 2);
});

test("el validador rechaza PJ inflados por apariciones con 00:00", () => {
  assert.throws(
    () => validateLabStatistics(fixtureData(2)),
    /PJ\/apariciones no coinciden con los minutos históricos/
  );
});

test("el validador rechaza PJ subcontados cuando existen varias apariciones con minutos", () => {
  const data = fixtureData();
  data.rosters.teams["1"].players[0].games[0].minutes = "02:00";
  assert.throws(
    () => validateLabStatistics(data),
    /PJ\/apariciones no coinciden con los minutos históricos/
  );
});
