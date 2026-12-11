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
  assert.match(loader, /fetch\(\x60\$\{BASE_URL\}lab-boxscores\/\$\{filename\}\x60, \{ cache: "no-store" \}\)/);
  assert.match(loader, /for \(let attempt = 0; attempt < 3; attempt\+\+\)/);
  assert.match(loader, /catch \(error\) \{\s*console\.error\("No se pudo cargar la planilla LAB /);
  assert.match(loader, /if \(!box && sourceId !== requestedId\) box = await loadOne\(requestedId\)/);
});

test("LAB screens request only the matches needed for each view", () => {
  assert.match(home, /rosterPlayer\.averages\?\.\[key\]/);
  assert.match(home, /rosterPlayer\.games\|\|\[\]\)\.slice\(-5\)/);
  assert.match(home, /useLabBoxscores\(tab === "season", recentMatchIds\)/);
  assert.match(home, /useLabBoxscores\(true, relevantMatchIds\)/);
  assert.match(home, /useLabBoxscores\(tab === "comparativa", \[match\?\.id\]\.filter\(Boolean\)\)/);
  assert.match(home, /getLabTeamComparison\(g\.id\)/);
  assert.match(league, /useLabBoxscores\(Boolean\(selectedTeam\),selectedTeamMatchIds\)/);
  assert.match(teams, /useLabBoxscores\(true,teamMatchIds\)/);
  assert.doesNotMatch(home + league + teams, /useLabBoxscores\(\s*\)/);
});


test("LAB collective team stats use the build-generated official summary in both views", () => {
  assert.match(teamStats, /labBoxscoreSummary\.json/);
  assert.match(teamStats, /summary\?\.\[String\(matchId\)\]\?\.teamComparison/);
  assert.match(home, /getLabTeamComparison\(g\.id\)/);
  assert.match(teams, /getLabTeamComparison\(match\.id\)/);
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
