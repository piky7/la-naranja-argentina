import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aggregatePlayerStats } from "../src/data/stats.js";

test("LNB promedia cada estadística solo cuando la fuente entrega un valor", () => {
  const match = {
    source: "Liga Nacional",
    officialUrl: "https://www.laliganacional.com.ar/laliga/partido/test/match",
    homeTeam: 1,
    awayTeam: 2,
    1: [{ id: 9001, minutes: "10:00", points: 12, rebounds: null, assists: 3 }],
    2: []
  };
  const totals = aggregatePlayerStats({ "2026-12-01-1-2": match });
  assert.equal(totals[9001].gamesPlayed, 1);
  assert.equal(totals[9001].pointsGames, 1);
  assert.equal(totals[9001].points, 12);
  assert.equal(totals[9001].reboundsGames, 0);
  assert.equal(totals[9001].rebounds, 0);
  assert.equal(totals[9001].assistsGames, 1);
  assert.equal(totals[9001].assists, 3);
});

test("el promedio de una estadística sin datos permanece null y el popup no lo muestra como cero", () => {
  const source = fs.readFileSync(new URL("../src/data/stats.js", import.meta.url), "utf8");
  const modal = fs.readFileSync(new URL("../src/components/FinishedMatchModal.jsx", import.meta.url), "utf8");
  const preview = fs.readFileSync(new URL("../sync-official-stats-preview.cjs", import.meta.url), "utf8");
  assert.match(source, /rebounds: totals\.reboundsGames \? totals\.rebounds \/ totals\.reboundsGames : null/);
  assert.match(source, /assists: totals\.assistsGames \? totals\.assists \/ totals\.assistsGames : null/);
  assert.match(modal, /const formatStat = \(value\) => value == null \? "—" : value/);
  assert.match(preview, /rebounds: statValue\(player\.rebounds\)/);
});


test("Home y LiveRosters calculan promedios por estadística con datos presentes", () => {
  const home = fs.readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");
  const liveRosters = fs.readFileSync(new URL("../src/components/LiveRosters.jsx", import.meta.url), "utf8");
  assert.match(home, /samples\.rebounds \? totals\.rebounds \/ samples\.rebounds : null/);
  assert.match(home, /totals\.pointsGames \? totals\.points \/ totals\.pointsGames : null/);
  assert.doesNotMatch(home, /Number\(stat\[field\]\) \|\| 0/);
  assert.match(liveRosters, /current\[field \+ "Games"\]\+\+/);
  assert.doesNotMatch(liveRosters, /Number\(stat\.(points|rebounds|assists)\) \|\| 0/);
});


test("PlayerModal no convierte valores ausentes en cero ni los incluye en el denominador", () => {
  const modal = fs.readFileSync(new URL("../src/components/PlayerModal.jsx", import.meta.url), "utf8");
  assert.match(modal, /entry\.rebounds == null/);
  assert.match(modal, /const available = games\.map\(game => game\[field\]\)/);
  assert.doesNotMatch(modal, /Number\(entry\.(points|rebounds|assists)\) \|\| 0/);
  assert.match(modal, /match\.rebounds \?\? "—"/);
});
