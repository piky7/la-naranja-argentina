import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const loader = await readFile(new URL("../src/utils/labData.js", import.meta.url), "utf8");
const home = await readFile(new URL("../src/pages/HomeLigaArgentina.jsx", import.meta.url), "utf8");
const league = await readFile(new URL("../src/pages/LigaArgentina.jsx", import.meta.url), "utf8");
const teams = await readFile(new URL("../src/pages/LigaArgentinaEquipos.jsx", import.meta.url), "utf8");

test("LAB boxscores are loaded in bounded batches and use browser HTTP caching", () => {
  assert.match(loader, /const BOXSCORE_BATCH_SIZE = 8/);
  assert.match(loader, /start \+= BOXSCORE_BATCH_SIZE/);
  assert.doesNotMatch(loader, /lab-boxscores\/\$\{filename\}.*,\s*\{\s*cache:\s*"no-store"/);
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
