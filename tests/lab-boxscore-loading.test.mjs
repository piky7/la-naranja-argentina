import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const loader = await readFile(new URL("../src/utils/labData.js", import.meta.url), "utf8");
const home = await readFile(new URL("../src/pages/HomeLigaArgentina.jsx", import.meta.url), "utf8");
const league = await readFile(new URL("../src/pages/LigaArgentina.jsx", import.meta.url), "utf8");
const teams = await readFile(new URL("../src/pages/LigaArgentinaEquipos.jsx", import.meta.url), "utf8");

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
  assert.match(home, /useLabBoxscores\(Boolean\(selectedTeam\), teamMatchIds\)/);
  assert.match(league, /useLabBoxscores\(Boolean\(selectedTeam\),selectedTeamMatchIds\)/);
  assert.match(teams, /useLabBoxscores\(true,teamMatchIds\)/);
  assert.doesNotMatch(home + league + teams, /useLabBoxscores\(\s*\)/);
});
