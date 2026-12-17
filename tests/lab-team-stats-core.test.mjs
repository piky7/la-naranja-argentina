import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aggregateLabTeamSeasonStats, hasCompleteComparisonRow } from "../src/utils/labTeamStatsCore.js";

const totals = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
const shots = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];
const completeRow = () => ({
  rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
  fieldGoals: { made: 30, attempted: 60, percentage: 50 },
  twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
  threePointers: { made: 10, attempted: 25, percentage: 40 },
  freeThrows: { made: 15, attempted: 20, percentage: 75 }
});
const match = (id, homeScore, awayScore) => ({
  id, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }, homeScore, awayScore, status: "finished"
});

test("LAB requiere comparativa colectiva completa y no transforma campos faltantes en cero", () => {
  const row = completeRow();
  assert.equal(hasCompleteComparisonRow(row), true);
  for (const key of totals) {
    const partial = { ...row };
    delete partial[key];
    assert.equal(hasCompleteComparisonRow(partial), false, "debe rechazar " + key);
  }
  for (const key of shots) {
    const partial = { ...row, [key]: { ...row[key] } };
    delete partial[key].attempted;
    assert.equal(hasCompleteComparisonRow(partial), false, "debe rechazar " + key);
  }
  const noPercentage = { ...row, threePointers: { made: 10, attempted: 25 } };
  assert.equal(hasCompleteComparisonRow(noPercentage), false);
});

test("LAB promedia solo partidos con todos los datos colectivos y marcadores válidos", () => {
  const full = completeRow();
  const partial = { ...full };
  delete partial.assists;
  const notFinal = match("not-final", 88, 82);
  notFinal.status = "scheduled";
  const matches = [
    match("full-1", 90, 80),
    match("partial-1", 70, 65),
    match("missing-score", null, 75),
    notFinal
  ];
  const comparisons = {
    "full-1": { home: full, away: full },
    "partial-1": { home: partial, away: full },
    "missing-score": { home: full, away: full },
    "not-final": { home: full, away: full }
  };
  const stats = aggregateLabTeamSeasonStats(
    1,
    matches,
    id => comparisons[id],
    item => item.status === "finished"
  );
  assert.equal(stats.games, 1);
  assert.equal(stats.homeGames, 1);
  assert.equal(stats.awayGames, 0);
  assert.equal(stats.values.points, 90);
  assert.equal(stats.values.pointsAgainst, 80);
  assert.equal(stats.values.rebounds, 30);
  assert.equal(stats.values.assists, 18);
  assert.equal(stats.values.fieldGoals, 50);
});

test("Inicio, ficha de equipo y rankings LAB consumen el mismo agregador colectivo", () => {
  for (const path of [
    "../src/pages/HomeLigaArgentina.jsx",
    "../src/pages/LigaArgentinaEquipos.jsx",
    "../src/pages/LigaArgentinaEstadisticas.jsx"
  ]) {
    const source = fs.readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /getLabTeamSeasonStats/);
    assert.match(source, /\.\.\/utils\/labTeamStats/);
  }
});


test("LAB separa PJ oficiales del fixture y PJ estadísticos con boxscore", () => {
  const statsPage = fs.readFileSync(new URL("../src/pages/LigaArgentinaEstadisticas.jsx", import.meta.url), "utf8");
  const rosterBuilder = fs.readFileSync(new URL("../scripts/build-lab-rosters.cjs", import.meta.url), "utf8");
  assert.match(statsPage, /getLabTeamRecordRows/);
  assert.match(statsPage, /games:overall\.played/);
  assert.match(statsPage, /scoringGames:overallStats\.games/);
  assert.match(statsPage, /teamGamesForMetric[\s\S]*row\.scoringGames/);
  assert.match(rosterBuilder, /player\.appearances\+\+/);
  assert.match(rosterBuilder, /if \(seconds != null && seconds > 0\) player\.gamesPlayed\+\+/);
  assert.match(rosterBuilder, /usedBoxIds\.add\(sourceBoxId\)/);
});


test("Las pantallas LAB muestran como sin datos los promedios ausentes y no los clasifican como cero", () => {
  const home = fs.readFileSync(new URL("../src/pages/HomeLigaArgentina.jsx", import.meta.url), "utf8");
  const teams = fs.readFileSync(new URL("../src/pages/LigaArgentinaEquipos.jsx", import.meta.url), "utf8");
  assert.match(home, /p\.averages\?\.\[key\]!=null/);
  assert.match(home, /player\.averages\?\.rebounds!=null/);
  assert.match(home, /player\.averages\?\.assists!=null/);
  assert.match(teams, /value == null \|\| value === "" \? "—"/);
});


test("La vista legacy /liga usa el agregador colectivo validado y no convierte campos faltantes en cero", () => {
  const legacy = fs.readFileSync(new URL("../src/pages/LigaArgentina.jsx", import.meta.url), "utf8");
  assert.match(legacy, /getLabTeamSeasonStats\(Number\(selectedTeam\.teamId\),games\)/);
  assert.match(legacy, /stats\.values\[k\]==null\?"—"/);
  assert.doesNotMatch(legacy, /boxscores\?\.\[g\.id\]\?\.teamComparison/);
  assert.doesNotMatch(legacy, /totals\[k\]\+=Number\(cmp\[k\]\)\|\|0/);
});

test("la comparativa histórica del popup LAB consume el resumen compacto oficial", () => {
  const home = fs.readFileSync(new URL("../src/pages/HomeLigaArgentina.jsx", import.meta.url), "utf8");
  assert.match(home, /getLabTeamComparison\(match\.id\)/);
  assert.doesNotMatch(home, /const teamComparison = box\?\.teamComparison/);
});

test("los promedios LAB guardados coinciden con sus totales y muestras oficiales", () => {
  const data = JSON.parse(fs.readFileSync(new URL("../data/lab/labRosters.json", import.meta.url), "utf8"));
  const fields = ["points","rebounds","assists","steals","turnovers","blocks","offensiveRebounds","defensiveRebounds","blocksReceived","fouls","foulsReceived","valuation","plusMinus"];
  for (const team of Object.values(data.teams || {})) {
    for (const player of team.players || []) {
      for (const field of fields) {
        const samples = Number(player.statSamples?.[field] || 0);
        assert.ok(samples <= Number(player.gamesPlayed || 0), field + " tiene más muestras que PJ para " + player.id);
        const expected = samples ? Number((Number(player.totals?.[field] || 0) / samples).toFixed(1)) : null;
        if (expected == null) assert.equal(player.averages?.[field] ?? null, null);
        else assert.equal(Number(player.averages?.[field]), expected, field + " no coincide con su denominador para " + player.id);
      }
    }
  }
});

test("la pantalla LAB no convierte promedios ausentes en cero ni clasifica nulos como líderes", () => {
  const page = fs.readFileSync(new URL("../src/pages/LigaArgentinaEstadisticas.jsx", import.meta.url), "utf8");
  assert.match(page, /const fmt = value => value == null \|\| value === "" \|\| !Number\.isFinite\(Number\(value\)\) \? "—"/);
  assert.match(page, /filter\(p=>p\.averages\?\.\[key\]!=null&&Number\.isFinite\(Number\(p\.averages\[key\]\)\)\)/);
  assert.match(page, /if\(av==null\)return 1/);
});


test("la pestaña Equipos de estadísticas LAB no depende de una variable de carga inexistente", () => {
  const page = fs.readFileSync(new URL("../src/pages/LigaArgentinaEstadisticas.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /teamBoxscores/);
  assert.ok(page.includes("orderedTeams.map"));
  assert.ok(page.includes("getLabTeamSeasonStats(id,matches)"));
});
