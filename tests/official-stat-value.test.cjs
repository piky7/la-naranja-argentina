const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { parseOfficialStatValue } = require("../scripts/official-stat-value.cjs");

test("el parser estadístico conserva ceros oficiales y rechaza valores ausentes", () => {
  assert.equal(parseOfficialStatValue(0), 0);
  assert.equal(parseOfficialStatValue("0"), 0);
  assert.equal(parseOfficialStatValue(" 12 "), 12);
  for (const value of [null, undefined, "", "   ", "no disponible", false, {}, []]) {
    assert.equal(parseOfficialStatValue(value), null);
  }
});

test("los generadores LAB y LNB usan el parser estricto para promedios y estadísticas individuales", () => {
  const lab = fs.readFileSync("scripts/build-lab-rosters.cjs", "utf8");
  const lnb = fs.readFileSync("sync-official-stats-preview.cjs", "utf8");
  assert.match(lab, /parseOfficialStatValue\(value\)/);
  assert.match(lab, /parseOfficialStatValue\(made\)/);
  assert.match(lnb, /parseOfficialStatValue\(value\)/);
});
