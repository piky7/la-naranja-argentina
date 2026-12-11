import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { isValidStatValue } from "../src/utils/statValue.js";

test("el validador común acepta cero real y rechaza valores ausentes", () => {
  assert.equal(isValidStatValue(0), true);
  assert.equal(isValidStatValue("0"), true);
  assert.equal(isValidStatValue(12.5), true);
  assert.equal(isValidStatValue(null), false);
  assert.equal(isValidStatValue(undefined), false);
  assert.equal(isValidStatValue(""), false);
  assert.equal(isValidStatValue("  "), false);
  assert.equal(isValidStatValue("no disponible"), false);
});

test("LNB y LAB utilizan el mismo criterio de valores estadísticos", () => {
  const home = fs.readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");
  const team = fs.readFileSync(new URL("../src/pages/Equipo.jsx", import.meta.url), "utf8");
  const rankings = fs.readFileSync(new URL("../src/components/TeamRankings.jsx", import.meta.url), "utf8");
  const lab = fs.readFileSync(new URL("../src/utils/labTeamStatsCore.js", import.meta.url), "utf8");
  assert.match(home, /isValidStatValue\(collective\[key\]\)/);
  assert.match(team, /isValidStatValue\(collective\[key\]\)/);
  assert.match(rankings, /isValidStatValue\(collective\.rebounds\)/);
  assert.match(lab, /isValidStatValue\(row\[key\]\)/);
});
