import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aggregatePlayerStats, playerStats } from "../src/data/stats.js";
import { matchPlayerStats } from "../src/data/matchStats.js";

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


test("Home y LiveRosters comparten el agregado oficial de jugadores", () => {
  const home = fs.readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");
  const liveRosters = fs.readFileSync(new URL("../src/components/LiveRosters.jsx", import.meta.url), "utf8");
  assert.match(home, /PLAYER_STATS_BY_ID/);
  assert.match(home, /const getPlayerStats = playerId => PLAYER_STATS_BY_ID\.get\(playerId\)/);
  assert.match(liveRosters, /import \{ playerStats \} from "\.\.\/data\/stats"/);
  assert.match(liveRosters, /PLAYER_STATS_BY_ID\.get\(player\.id\)/);
  assert.doesNotMatch(liveRosters, /matchPlayerStats|current\[field \+ "Games"\]/);
  assert.doesNotMatch(home, /Number\(stat\[field\]\) \|\| 0/);
});


test("PlayerModal deduplica por URL oficial y no filtra boxscores por estado del fixture", () => {
  const modal = fs.readFileSync(new URL("../src/components/PlayerModal.jsx", import.meta.url), "utf8");
  assert.match(modal, /const seenOfficialUrls = new Set\(\)/);
  assert.match(modal, /seenOfficialUrls\.has\(record\.officialUrl\)/);
  assert.match(modal, /seenOfficialUrls\.add\(record\.officialUrl\)/);
  assert.doesNotMatch(modal, /match\.status !== "finished"/);
  assert.match(modal, /const available = games\.map\(game => game\[field\]\)/);
  assert.doesNotMatch(modal, /Number\(entry\.(points|rebounds|assists)\) \|\| 0/);
});

test("Jugadores y rankings LNB conservan los datos ausentes como faltantes", () => {
  const playersPage = fs.readFileSync(new URL("../src/pages/Jugadores.jsx", import.meta.url), "utf8");
  const statsPage = fs.readFileSync(new URL("../src/pages/Estadisticas.jsx", import.meta.url), "utf8");
  const ligaPage = fs.readFileSync(new URL("../src/pages/Liga.jsx", import.meta.url), "utf8");
  assert.match(playersPage, /value == null \|\| !Number\.isFinite\(Number\(value\)\)/);
  assert.match(statsPage, /const aMissing = a\.value == null/);
  assert.match(statsPage, /const bMissing = b\.value == null/);
  assert.match(ligaPage, /if \(\["points", "rebounds", "assists"\]\.includes\(field\)\)/);
  assert.match(ligaPage, /PLAYER_STATS_BY_ID\.get\(player\.id\)/);
});


test("el radar usa el agregado compartido para PTS/REB/AST y muestras válidas para robos", () => {
  const source = fs.readFileSync(new URL("../src/utils/seasonRadar.js", import.meta.url), "utf8");
  assert.match(source, /import \{ playerStats \} from "\.\.\/data\/stats"/);
  assert.match(source, /stat\.pointsGames >= 3/);
  assert.match(source, /stat\.reboundsGames >= 3/);
  assert.match(source, /stat\.assistsGames >= 3/);
  assert.match(source, /isValidStatValue\(player\.steals\)/);
  assert.doesNotMatch(source, /Number\(player\[field\]\) \|\| 0/);
});


test("el agregado publicado LNB conserva el denominador real de cada estadística y Home comparte la misma fuente", () => {
  const official = Object.values(matchPlayerStats).filter(record =>
    record?.source === "Liga Nacional" &&
    record.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/")
  );
  const officialUrls = official.map(record => record.officialUrl);
  assert.equal(new Set(officialUrls).size, officialUrls.length, "no debe haber boxscores oficiales duplicados");
  const totals = aggregatePlayerStats(matchPlayerStats);
  const published = new Map(playerStats.map(player => [player.playerId, player]));
  for (const [playerId, value] of Object.entries(totals)) {
    const row = published.get(playerId);
    assert.ok(row, "falta promedio publicado para " + playerId);
    assert.equal(row.gamesPlayed, value.gamesPlayed);
    for (const field of ["points", "rebounds", "assists"]) {
      assert.equal(row[field + "Games"], value[field + "Games"], field + " muestras publicadas incorrectas para " + playerId);
      const expected = value[field + "Games"] ? value[field] / value[field + "Games"] : null;
      if (expected == null) assert.equal(row[field], null);
      else assert.ok(Math.abs(Number(row[field]) - expected) < 1e-9, field + " no respeta su denominador para " + playerId);
      assert.ok(value[field + "Games"] <= value.gamesPlayed);
    }
  }
  const home = fs.readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");
  assert.match(home, /PLAYER_STATS_BY_ID/);
  assert.match(home, /const getPlayerStats = playerId => PLAYER_STATS_BY_ID\.get\(playerId\)/);
  assert.doesNotMatch(home, /const totalsByPlayer = new Map\(\)/);
});
