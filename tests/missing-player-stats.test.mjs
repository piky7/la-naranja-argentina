import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aggregatePlayerStats, playerStats } from "../src/data/stats.js";
import { matchPlayerStats } from "../src/data/matchStats.js";
import { isPlayerAppearance } from "../src/utils/playerAppearance.js";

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
  assert.match(source, /stat\.stealsGames >= 3/);
  assert.doesNotMatch(source, /matchPlayerStats|isPlayerAppearance|isValidStatValue/);
});


test("valoración y MVP LNB usan un agregado único con muestras válidas y planillas completas", () => {
  const match = (url, home, away) => ({
    source: "Liga Nacional", officialUrl: url, homeTeam: 1, awayTeam: 2,
    1: home, 2: away
  });
  const complete = match(
    "https://www.laliganacional.com.ar/laliga/partido/test/complete",
    [{ id: 9101, minutes: "10:00", points: 8, rebounds: 2, assists: 1, valuation: 12 },
     { id: 9102, minutes: "10:00", points: 6, rebounds: 1, assists: 2, valuation: 12 }],
    [{ id: 9103, minutes: "10:00", points: 4, rebounds: 3, assists: 0, valuation: -2 }]
  );
  const incomplete = match(
    "https://www.laliganacional.com.ar/laliga/partido/test/incomplete",
    [{ id: 9101, minutes: "10:00", points: 5, rebounds: 2, assists: 1, valuation: null }],
    [{ id: 9103, minutes: "10:00", points: 7, rebounds: 2, assists: 0, valuation: 9 }]
  );
  const totals = aggregatePlayerStats({
    "2026-12-01-1-2": complete,
    "2026-12-02-1-2": incomplete
  });
  assert.equal(totals[9101].valuationGames, 1);
  assert.equal(totals[9101].valuation, 12);
  assert.equal(totals[9101].mvpAwards, 1);
  assert.equal(totals[9102].mvpAwards, 1);
  assert.equal(totals[9103].valuationGames, 2);
  assert.equal(totals[9103].valuation, 7);
  assert.equal(totals[9103].mvpAwards, 0);
});

test("Estadísticas, Liga, PlayerModal y ranking MVP consumen valoración y premios compartidos", () => {
  const statsPage = fs.readFileSync(new URL("../src/pages/Estadisticas.jsx", import.meta.url), "utf8");
  const leaguePage = fs.readFileSync(new URL("../src/pages/Liga.jsx", import.meta.url), "utf8");
  const playerModal = fs.readFileSync(new URL("../src/components/PlayerModal.jsx", import.meta.url), "utf8");
  const mvpRanking = fs.readFileSync(new URL("../src/components/MvpRankings.jsx", import.meta.url), "utf8");
  assert.match(statsPage, /PLAYER_STATS_BY_ID\.get\(playerId\) \|\| null/);
  assert.doesNotMatch(statsPage, /valuationAverages|Object\.entries\(matchPlayerStats\)/);
  const teamPage = fs.readFileSync(new URL("../src/pages/Equipo.jsx", import.meta.url), "utf8");
  assert.match(leaguePage, /player\.stats\?\.valuationGames > 0/);
  assert.match(teamPage, /stats\?\.valuation == null/);
  assert.match(teamPage, /player\.stats\?\.\[sampleField\] > 0/);
  assert.doesNotMatch(teamPage, /getOfficialValuation\(match, player\.teamId, player\.id\)/);
  assert.match(playerModal, /const valuation = saved\?\.valuation != null/);
  assert.match(mvpRanking, /stat\.mvpAwards/);
  assert.doesNotMatch(mvpRanking, /matchPlayerStats|isPlayerAppearance/);
});

test("radar de robos y ranking de triples consumen el agregado oficial compartido", () => {
  const radar = fs.readFileSync(new URL("../src/utils/seasonRadar.js", import.meta.url), "utf8");
  const triples = fs.readFileSync(new URL("../src/components/TripleRankings.jsx", import.meta.url), "utf8");
  assert.match(radar, /import \{ playerStats \} from "\.\.\/data\/stats"/);
  assert.match(radar, /stat\.stealsGames >= 3/);
  assert.doesNotMatch(radar, /matchPlayerStats/);
  assert.match(triples, /import \{ playerStats \} from "\.\.\/data\/stats"/);
  assert.match(triples, /threePointersMade/);
  assert.doesNotMatch(triples, /matchPlayerStats/);
});

test("el agregado conserva muestras de robos y totales de triples por jugador", () => {
  const match = {
    source: "Liga Nacional",
    officialUrl: "https://www.laliganacional.com.ar/laliga/partido/test/shooting",
    homeTeam: 1, awayTeam: 2,
    1: [
      { id: 9201, minutes: "10:00", points: 8, rebounds: 2, assists: 1, steals: 2, threePointers: { made: 3, attempted: 5 } },
      { id: 9202, minutes: "10:00", points: 4, rebounds: 2, assists: 1, steals: null, threePointers: { made: 1, attempted: 3 } }
    ],
    2: []
  };
  const totals = aggregatePlayerStats({ "2026-12-01-1-2": match });
  assert.equal(totals[9201].stealsGames, 1);
  assert.equal(totals[9201].steals, 2);
  assert.equal(totals[9201].threePointersGames, 1);
  assert.equal(totals[9201].threePointersMade, 3);
  assert.equal(totals[9202].stealsGames, 0);
  assert.equal(totals[9202].threePointersMade, 1);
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
  const expectedValuation = new Map();
  const expectedSteals = new Map();
  const expectedTriples = new Map();
  const expectedMvps = new Map();
  for (const record of official) {
    const appearances = [record.homeTeam, record.awayTeam]
      .flatMap(teamId => Array.isArray(record[teamId]) ? record[teamId] : [])
      .filter(isPlayerAppearance);
    for (const entry of appearances) {
      if (!entry.id || entry.valuation == null || entry.valuation === "" || !Number.isFinite(Number(entry.valuation))) continue;
      const current = expectedValuation.get(entry.id) || { sum: 0, games: 0 };
      current.sum += Number(entry.valuation);
      current.games++;
      expectedValuation.set(entry.id, current);
    }
    for (const entry of appearances) {
      if (!entry.id) continue;
      if (entry.steals != null && entry.steals !== "" && Number.isFinite(Number(entry.steals))) {
        const current = expectedSteals.get(entry.id) || { sum: 0, games: 0 };
        current.sum += Number(entry.steals);
        current.games++;
        expectedSteals.set(entry.id, current);
      }
      const made = entry.threePointers?.made ?? entry.threePointers?.Aciertos;
      if (made != null && made !== "" && Number.isFinite(Number(made)) && Number(made) >= 0) {
        const current = expectedTriples.get(entry.id) || { made: 0, games: 0 };
        current.made += Number(made);
        current.games++;
        expectedTriples.set(entry.id, current);
      }
    }
    if (appearances.length && appearances.every(entry =>
      entry.valuation != null && entry.valuation !== "" && Number.isFinite(Number(entry.valuation))
    )) {
      const top = Math.max(...appearances.map(entry => Number(entry.valuation)));
      for (const entry of appearances.filter(item => Number(item.valuation) === top)) {
        expectedMvps.set(entry.id, (expectedMvps.get(entry.id) || 0) + 1);
      }
    }
  }
  for (const [playerId, value] of Object.entries(totals)) {
    const row = published.get(playerId);
    assert.ok(row, "falta promedio publicado para " + playerId);
    assert.equal(row.gamesPlayed, value.gamesPlayed);
    const valuation = expectedValuation.get(playerId) || { sum: 0, games: 0 };
    assert.equal(row.valuationGames, valuation.games, "muestras de valoración incorrectas para " + playerId);
    assert.equal(row.valuation, valuation.games ? valuation.sum / valuation.games : null, "promedio de valoración incorrecto para " + playerId);
    assert.equal(row.mvpAwards, expectedMvps.get(playerId) || 0, "MVP oficiales incorrectos para " + playerId);
    const steals = expectedSteals.get(playerId) || { sum: 0, games: 0 };
    assert.equal(row.stealsGames, steals.games, "muestras de robos incorrectas para " + playerId);
    assert.equal(row.steals, steals.games ? steals.sum / steals.games : null, "promedio de robos incorrecto para " + playerId);
    const triples = expectedTriples.get(playerId) || { made: 0, games: 0 };
    assert.equal(row.threePointersGames, triples.games, "muestras de triples incorrectas para " + playerId);
    assert.equal(row.threePointersMade, triples.made, "triples convertidos incorrectos para " + playerId);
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


test("el agregado individual publica promedios de tapones y pérdidas con muestras válidas", () => {
  const match = {
    source: "Liga Nacional",
    officialUrl: "https://www.laliganacional.com.ar/laliga/partido/test/blocks-turnovers",
    homeTeam: 1,
    awayTeam: 2,
    1: [
      { id: 9301, minutes: "20:00", points: 8, blocks: 2, turnovers: 3 },
      { id: 9301, minutes: "15:00", points: 6, blocks: 0, turnovers: null },
      { id: 9302, minutes: "12:00", points: 4, blocks: null, turnovers: 1 }
    ],
    2: []
  };
  const totals = aggregatePlayerStats({ "2026-12-03-1-2": match });
  assert.equal(totals[9301].blocksGames, 2);
  assert.equal(totals[9301].blocks, 2);
  assert.equal(totals[9301].turnoversGames, 1);
  assert.equal(totals[9301].turnovers, 3);
  assert.equal(totals[9302].blocksGames, 0);
  assert.equal(totals[9302].blocks, 0);
  assert.equal(totals[9302].turnoversGames, 1);
  assert.equal(totals[9302].turnovers, 1);
});
