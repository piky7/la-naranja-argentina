import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { getLabStandings, getLabTeamRecordRows } from "../src/utils/labStandingsCore.js";

const teams = [
  { teamId: 1, name: "Alfa", slug: "alfa" },
  { teamId: 2, name: "Beta", slug: "beta" },
  { teamId: 3, name: "Gamma", slug: "gamma" },
];
const matches = [
  { id: "m1", date: "2026-12-01", homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }, homeScore: 80, awayScore: 70 },
  { id: "m2", date: "2026-12-02", homeTeam: { teamId: 2 }, awayTeam: { teamId: 3 }, homeScore: 0, awayScore: 20, resultType: "administrative_forfeit" },
  { id: "m3", date: "2026-12-03", homeTeam: { teamId: 1 }, awayTeam: { teamId: 3 }, homeScore: 0, awayScore: 0 },
  { id: "m4", date: "2026-12-04", homeTeam: { teamId: 3 }, awayTeam: { teamId: 1 }, homeScore: null, awayScore: null },
];
const isFinished = match => match.resultType === "administrative_forfeit" || Number.isFinite(match.homeScore) && Number.isFinite(match.awayScore);
const validFinal = (home, away) => Number.isFinite(Number(home)) && Number.isFinite(Number(away)) && home != null && away != null;

test("Home LAB y Liga LAB pueden compartir la misma clasificación sin duplicar cálculos", () => {
  const { standings, finishedMatches } = getLabStandings({ teams, matches, today: "2026-12-31", isLabMatchFinished: isFinished, hasValidLabFinalScore: validFinal });
  assert.equal(finishedMatches.length, 2);
  assert.deepEqual(standings.map(team => [team.teamId, team.played, team.wins, team.losses, team.pointsFor, team.pointsAgainst, team.diff]), [
    [3, 1, 1, 0, 20, 0, 20],
    [1, 1, 1, 0, 80, 70, 10],
    [2, 2, 0, 2, 70, 100, -30],
  ]);
});

test("el resultado 0-20 administrativo cuenta para la tabla y el 0-0 no genera PJ", () => {
  const { standings } = getLabStandings({ teams, matches, today: "2026-12-31", isLabMatchFinished: isFinished, hasValidLabFinalScore: validFinal });
  const beta = standings.find(team => team.teamId === 2);
  const gamma = standings.find(team => team.teamId === 3);
  assert.equal(beta.played, 2);
  assert.equal(gamma.played, 1);
  assert.equal(beta.pointsAgainst, 100);
});

test("los resultados LIVE finalizados válidos se incorporan sin aceptar scores incompletos", () => {
  const liveById = new Map([["m4", { status: "finished", homeScore: 75, awayScore: 74 }]]);
  const { standings } = getLabStandings({ teams, matches, liveById, today: "2026-12-31", isLabMatchFinished: isFinished, hasValidLabFinalScore: validFinal });
  const gamma = standings.find(team => team.teamId === 3);
  assert.equal(gamma.played, 2);
  assert.equal(gamma.wins, 2);
});

test("el helper LAB proyecta récords general/local/visitante y conserva los forfeit", () => {
  const rows = getLabTeamRecordRows({
    teams, matches, today: "2026-12-31",
    isLabMatchFinished: isFinished,
    hasValidLabFinalScore: validFinal,
  });
  const beta = rows.find(row => row.team.teamId === 2);
  const gamma = rows.find(row => row.team.teamId === 3);
  assert.deepEqual([beta.overall.played, beta.overall.wins, beta.overall.losses], [2, 0, 2]);
  assert.deepEqual([beta.home.played, beta.home.losses], [1, 1]);
  assert.deepEqual([beta.away.played, beta.away.losses], [1, 1]);
  assert.deepEqual([gamma.overall.played, gamma.overall.wins], [1, 1]);
  assert.equal(rows.reduce((sum, row) => sum + row.overall.played, 0), 4);
  assert.equal(beta.matches.length, 2);
});

test("el directorio y la ficha de equipos LAB consumen el helper compartido", () => {
  const page = fs.readFileSync(new URL("../src/pages/LigaArgentinaEquipos.jsx", import.meta.url), "utf8");
  assert.match(page, /getLabTeamRecordRows/);
  assert.match(page, /LAB_TEAM_RECORDS_BY_ID/);
  assert.match(page, /LAB_TEAM_RECORDS\.map/);
});
