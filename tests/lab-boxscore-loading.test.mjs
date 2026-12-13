import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const loader = await readFile(new URL("../src/utils/labData.js", import.meta.url), "utf8");
const home = await readFile(new URL("../src/pages/HomeLigaArgentina.jsx", import.meta.url), "utf8");
const league = await readFile(new URL("../src/pages/LigaArgentina.jsx", import.meta.url), "utf8");
const teams = await readFile(new URL("../src/pages/LigaArgentinaEquipos.jsx", import.meta.url), "utf8");
const teamStats = await readFile(new URL("../src/utils/labTeamStats.js", import.meta.url), "utf8");

test("LAB boxscores use small bounded batches, fresh requests and isolated retries", () => {
  assert.match(loader, /const BOXSCORE_BATCH_SIZE = 4/);
  assert.match(loader, /start \+= BOXSCORE_BATCH_SIZE/);
  assert.match(loader, /fetch\(\x60\$\{BASE_URL\}lab-boxscores\/index\.json\x60, \{ cache: "no-store" \}\)/);
  assert.match(loader, /fetch\(\x60\$\{BASE_URL\}lab-boxscores\/\$\{filename\}\$\{versionQuery\}\x60, \{ cache: "no-store" \}\)/);
  assert.match(loader, /for \(let attempt = 0; attempt < 3; attempt\+\+\)/);
  assert.match(loader, /catch \(error\) \{\s*console\.error\("No se pudo cargar la planilla LAB /);
  assert.match(loader, /if \(!box && sourceId !== requestedId\) \{\s*box = await loadOne\(requestedId, index\.shardVersions\[requestedId\] \|\| ""\);/);
});

test("el índice LAB se revalida en red cada 30 segundos para detectar estadísticas recién publicadas", () => {
  assert.match(loader, /const PUBLISHED_INDEX_TTL_MS = 30_000/);
  assert.match(loader, /Date\.now\(\) - publishedMatchIndexAt < PUBLISHED_INDEX_TTL_MS/);
  assert.match(loader, /cache: "no-store"/);
  assert.match(loader, /publishedMatchIndexAt = Date\.now\(\)/);
});

test("LAB screens request only the matches needed for each view", () => {
  assert.match(home, /rosterPlayer\.averages\?\.\[key\]/);
  assert.match(home, /rosterPlayer\.games\|\|\[\]\)\.slice\(-5\)/);
  assert.match(home, /useLabBoxscores\(tab === "season", recentMatchIds\)/);
  assert.doesNotMatch(home, /useLabBoxscores\(true, relevantMatchIds\)/);
  assert.match(home, /useLabBoxscores\(tab === "comparativa", \[match\?\.id\]\.filter\(Boolean\)\)/);
  assert.match(home, /getLabTeamSeasonStats\(teamId,completed\)/);
  assert.match(league, /getLabTeamSeasonStats\(Number\(selectedTeam\.teamId\),games\)/);
  assert.doesNotMatch(league, /useLabBoxscores\(Boolean\(selectedTeam\),selectedTeamMatchIds\)/);
  assert.match(teams, /getLabTeamSeasonStats\(team\.teamId,games\)/);
  assert.doesNotMatch(home + league + teams, /useLabBoxscores\(\s*\)/);
});


test("LAB collective team stats use the build-generated official summary in both views", () => {
  assert.match(teamStats, /labBoxscoreSummary\.json/);
  assert.match(teamStats, /summary\?\.\[String\(matchId\)\]\?\.teamComparison/);
  assert.match(home, /getLabTeamSeasonStats\(selectedTeamId,games\)/);
  assert.match(teams, /getLabTeamSeasonStats\(team\.teamId,games\)/);
  assert.doesNotMatch(home, /const box=boxscores\?\.\[String\(g\.id\)\]/);
  assert.doesNotMatch(teams, /const box=boxes\?\.\[match\.id\]/);
});

test("LAB official summary has collective data for both teams and excludes the administrative 20-0", async () => {
  const summary = JSON.parse(await readFile(new URL("../data/lab/labBoxscoreSummary.json", import.meta.url), "utf8"));
  const fixture = JSON.parse(await readFile(new URL("../data/lab/labSchedule.json", import.meta.url), "utf8"));
  const targetIds = new Set(["112548", "114446"]);
  const teamMatches = fixture.matches.filter(match =>
    targetIds.has(String(match.homeTeam?.teamId)) || targetIds.has(String(match.awayTeam?.teamId))
  );
  const administrative = teamMatches.find(match => match.date === "2026-11-20");
  assert.ok(administrative, "Debe existir el partido administrativo Comunicaciones–San Isidro");
  assert.equal(summary[administrative.id], undefined, "El 20-0 no debe generar estadísticas");
  for (const teamId of targetIds) {
    const matches = teamMatches.filter(match =>
      match.date !== "2026-11-20" &&
      (String(match.homeTeam?.teamId) === teamId || String(match.awayTeam?.teamId) === teamId) &&
      Boolean(summary[match.id]?.teamComparison)
    );
    assert.ok(matches.length > 0, "Debe haber partidos con estadísticas para el equipo " + teamId);
    for (const match of matches) {
      assert.ok(summary[match.id]?.teamComparison?.home, "Falta comparativa local para " + match.id);
      assert.ok(summary[match.id]?.teamComparison?.away, "Falta comparativa visitante para " + match.id);
    }
  }
});

test("Los partidos administrativos LAB se preservan en el fixture y nunca disparan backfill ni importación de boxscore", async () => {
  const fixture = JSON.parse(await readFile(new URL("../data/lab/labSchedule.json", import.meta.url), "utf8"));
  const poll = await readFile(new URL("../scripts/lab-poll-window.cjs", import.meta.url), "utf8");
  const importer = await readFile(new URL("../scripts/sync-lab-boxscores.cjs", import.meta.url), "utf8");
  const validator = await readFile(new URL("../scripts/validate-lab-statistics.cjs", import.meta.url), "utf8");
  const syncFixture = await readFile(new URL("../scripts/sync-lab-fixture.cjs", import.meta.url), "utf8");
  const admin = fixture.matches.find(match => match.resultType === "administrative_forfeit");
  assert.equal(admin?.resultType, "administrative_forfeit");
  assert.equal(admin?.homeScore, 0);
  assert.equal(admin?.awayScore, 20);
  assert.match(poll, /!isAdministrativeForfeit\(match\)/);
  assert.match(importer, /if \(isAdministrativeForfeit\(match\)\) return false/);
  assert.match(validator, /finals\.filter\(isAdministrativeForfeit\)/);
  assert.match(syncFixture, /preserveAdministrativeClassification\(match, previousMatches\)/);
});

test("LAB team season aggregates are centralized across home, team detail and rankings", async () => {
  const engine = await readFile(new URL("../src/utils/labTeamStats.js", import.meta.url), "utf8");
  const core = await readFile(new URL("../src/utils/labTeamStatsCore.js", import.meta.url), "utf8");
  const statsPage = await readFile(new URL("../src/pages/LigaArgentinaEstadisticas.jsx", import.meta.url), "utf8");
  assert.match(engine, /export function getLabTeamSeasonStats/);
  assert.match(engine, /aggregateLabTeamSeasonStats/);
  assert.match(engine, /getLabTeamComparison,/);
  assert.match(core, /hasCompleteComparisonRow/);
  assert.match(core, /hasCompleteTeamStatsRow\(row\)/);
  assert.doesNotMatch(core, /Number\(row\[key\]\) \|\| 0/);
  assert.match(home, /getLabTeamSeasonStats\(teamId,completed\)/);
  assert.match(home, /getLabTeamSeasonStats\(selectedTeamId,games\)/);
  assert.match(teams, /getLabTeamSeasonStats\(team\.teamId,games\)/);
  assert.match(statsPage, /getLabTeamSeasonStats\(id,matches\)/);
  assert.doesNotMatch(statsPage, /useLabBoxscores/);
});
