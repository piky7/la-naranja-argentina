import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildSummary, isCompleteTeamComparison } = require("../scripts/build-lab-boxscore-summary.cjs");
const { shouldImportBoxscore } = require("../scripts/sync-lab-boxscores.cjs");

const comparison = () => {
  const row = {
    rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
    fieldGoals: { made: 30, attempted: 60, percentage: 50 },
    twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
    threePointers: { made: 10, attempted: 25, percentage: 40 },
    freeThrows: { made: 15, attempted: 20, percentage: 75 }
  };
  return { home: { ...row }, away: { ...row } };
};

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
      teamComparison: comparison()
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
    teamComparison: comparison()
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
    teamComparison: comparison()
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
    teamComparison: comparison()
  };
  assert.equal(shouldImportBoxscore(complete), false);
  assert.equal(shouldImportBoxscore({ status: "finished", players: [], teamComparison: {} }), true);
  assert.equal(shouldImportBoxscore(null), true);
});


test("el resumen rechaza comparativas colectivas parciales para no convertir faltantes en cero", () => {
  const complete = comparison();
  assert.equal(isCompleteTeamComparison(complete), true);
  const inconsistent = comparison();
  inconsistent.home.threePointers.percentage = 0;
  assert.equal(isCompleteTeamComparison(inconsistent), false, "un porcentaje cero no puede contradecir aciertos/intentos");
  const partial = { home: { ...complete.home }, away: { ...complete.away } };
  delete partial.home.assists;
  assert.equal(isCompleteTeamComparison(partial), false);
  const missingShooting = { home: { ...complete.home }, away: { ...complete.away } };
  delete missingShooting.away.threePointers.percentage;
  assert.equal(isCompleteTeamComparison(missingShooting), false);
});


test("el resumen no publica estadísticas cuando una comparativa oficial está incompleta", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-summary-partial-"));
  try {
    const source = path.join(root, "labBoxscores.json");
    const fixturePath = path.join(root, "labSchedule.json");
    const output = path.join(root, "labBoxscoreSummary.json");
    const partial = comparison();
    delete partial.home.assists;
    fs.writeFileSync(source, JSON.stringify({
      "MATCH-PARTIAL": {
        status: "finished", date: "2026-12-01", homeTeamId: 11, awayTeamId: 22,
        homeScore: 80, awayScore: 70, players: [{ id: 10, teamId: 11, minutes: "20:00", valuation: 10 }],
        teamComparison: partial
      }
    }));
    fs.writeFileSync(fixturePath, JSON.stringify({
      season: "2026-2027",
      matches: [{
        id: "MATCH-PARTIAL", season: "2026-2027", date: "2026-12-01", status: "finished",
        homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }, homeScore: 80, awayScore: 70
      }]
    }));
    const summary = buildSummary(source, output, fixturePath);
    assert.deepEqual(summary, {});
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});


test("la auditoría vincula marcador, jugadores y comparativa al mismo boxscore histórico", () => {
  const { validateLabStatistics } = require("../scripts/validate-lab-statistics.cjs");
  const match = {
    id: "FIXTURE-1", date: "2026-12-01", status: "finished", homeScore: 80, awayScore: 70,
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }
  };
  const box = {
    status: "finished", date: "2026-12-01", homeTeamId: 11, awayTeamId: 22,
    homeScore: 80, awayScore: 70,
    players: [
      { id: 101, teamId: 11, points: 40, minutes: "20:00" },
      { id: 102, teamId: 11, points: 40, minutes: "20:00" },
      { id: 201, teamId: 22, points: 35, minutes: "20:00" },
      { id: 202, teamId: 22, points: 35, minutes: "20:00" }
    ],
    teamComparison: comparison()
  };
  const fixture = { matches: [match] };
  const summary = { "FIXTURE-1": { sourceBoxscoreId: "SOURCE-1", teamComparison: comparison(), mvpPlayerIds: [101] } };
  const rosters = { matchedFixtureMatches: 1, teams: { 11: { players: [{ id: 101, gamesPlayed: 1, appearances: 1, games: [{ matchId: "FIXTURE-1", minutes: "20:00" }] }] } } };
  const boxes = { "SOURCE-1": box };
  const input = { fixture, summary, rosters, boxes, today: "2026-12-11" };
  assert.equal(validateLabStatistics(input).partidosConEstadísticas, 1);

  assert.throws(() => validateLabStatistics({ ...input, boxes: {} }), /boxscore histórico inexistente/);
  assert.throws(() => validateLabStatistics({ ...input, boxes: { "SOURCE-1": { ...box, date: "2026-12-02" } } }), /fecha, equipos y marcador/);
  assert.throws(() => validateLabStatistics({ ...input, boxes: { "SOURCE-1": { ...box, awayScore: 71 } } }), /fecha, equipos y marcador/);
  assert.throws(() => validateLabStatistics({ ...input, boxes: { "SOURCE-1": { ...box, players: [...box.players, { id: 303, teamId: 33, points: 1 }] } } }), /tercer equipo/);
  assert.throws(() => validateLabStatistics({ ...input, boxes: { "SOURCE-1": { ...box, players: [{ id: 101, teamId: 11, points: 39 }, ...box.players.slice(1)] } } }), /suma de puntos individuales/);
  assert.throws(() => validateLabStatistics({ ...input, summary: { "FIXTURE-1": { ...summary["FIXTURE-1"], teamComparison: { ...comparison(), home: { ...comparison().home, assists: 99 } } } } }), /comparativa colectiva no corresponden/);
});

test("la auditoría final incluye score_available histórico, excluye suspendidos y acepta prórrogas", () => {
  const { validateLabStatistics } = require("../scripts/validate-lab-statistics.cjs");
  const overtime = {
    id: "OT-1", date: "2026-12-01", status: "finished", homeScore: 102, awayScore: 100,
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }
  };
  const admin = {
    id: "ADMIN-1", date: "2026-11-20", status: "score_available", resultType: "administrative_forfeit",
    homeScore: 0, awayScore: 20, homeTeam: { teamId: 33 }, awayTeam: { teamId: 44 }
  };
  const suspended = {
    id: "SUSP-1", date: "2026-11-21", status: "suspended", homeScore: 35, awayScore: 32,
    homeTeam: { teamId: 55 }, awayTeam: { teamId: 66 }
  };
  const players = [
    ...[22, 20, 20, 20, 20].map((points, i) => ({ id: 101 + i, teamId: 11, points, minutes: "45:00" })),
    ...[20, 20, 20, 20, 20].map((points, i) => ({ id: 201 + i, teamId: 22, points, minutes: "45:00" }))
  ];
  const box = {
    status: "finished", date: overtime.date, homeTeamId: 11, awayTeamId: 22,
    homeScore: 102, awayScore: 100, players, teamComparison: comparison()
  };
  const fixture = { matches: [overtime, admin, suspended] };
  const summary = { "OT-1": { sourceBoxscoreId: "BOX-OT", teamComparison: comparison(), mvpPlayerIds: [101] } };
  const rosters = {
    matchedFixtureMatches: 1,
    teams: { 11: { players: [{ id: 101, gamesPlayed: 1, appearances: 1, games: [{ matchId: "OT-1", minutes: "45:00" }] }] } }
  };
  const input = { fixture, summary, rosters, boxes: { "BOX-OT": box }, today: "2026-12-11" };
  const result = validateLabStatistics(input);
  assert.equal(result.finalesFixture, 2);
  assert.equal(result.partidosConEstadísticas, 1);
  assert.equal(result.finalesSinBoxscore, 0);
  assert.equal(result.partidosAdministrativos, 1);
});

test("la auditoría falla si falta un boxscore final o si el forfeit contamina planteles", () => {
  const { validateLabStatistics } = require("../scripts/validate-lab-statistics.cjs");
  const match = {
    id: "FINAL-1", date: "2026-12-01", status: "finished", homeScore: 80, awayScore: 70,
    homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 }
  };
  const admin = {
    id: "ADMIN-1", date: "2026-11-20", status: "score_available", resultType: "administrative_forfeit",
    homeScore: 0, awayScore: 20, homeTeam: { teamId: 33 }, awayTeam: { teamId: 44 }
  };
  const rowPlayers = [
    ...[40, 40].map((points, i) => ({ id: 101 + i, teamId: 11, points, minutes: "20:00" })),
    ...[35, 35].map((points, i) => ({ id: 201 + i, teamId: 22, points, minutes: "20:00" }))
  ];
  const box = { status: "finished", date: match.date, homeTeamId: 11, awayTeamId: 22,
    homeScore: 80, awayScore: 70, players: rowPlayers, teamComparison: comparison() };
  const summary = { "FINAL-1": { sourceBoxscoreId: "BOX-1", teamComparison: comparison(), mvpPlayerIds: [101] } };
  const rosters = { matchedFixtureMatches: 1, teams: { 11: { players: [
    { id: 101, gamesPlayed: 1, appearances: 1, games: [{ matchId: "FINAL-1", minutes: "20:00" }] }
  ] } } };
  const input = { fixture: { matches: [match, admin] }, summary, rosters, boxes: { "BOX-1": box }, today: "2026-12-11" };
  assert.throws(() => validateLabStatistics({ ...input, summary: {}, rosters: { ...rosters, matchedFixtureMatches: 0 } }), /finalizados sin estadísticas/);
  assert.throws(() => validateLabStatistics({
    ...input,
    rosters: { ...rosters, teams: { 11: { players: [{
      id: 101, gamesPlayed: 2, appearances: 2,
      games: [{ matchId: "FINAL-1", minutes: "20:00" }, { matchId: "ADMIN-1", minutes: "20:00" }]
    }] } } }
  }), /partido administrativo contaminó/);
});
