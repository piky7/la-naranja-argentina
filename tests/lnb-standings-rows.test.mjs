import test from "node:test";
import assert from "node:assert/strict";
import { buildLnbStandingsRows } from "../src/utils/lnbStandingsRows.js";

const teams = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
const game = (homeTeam, awayTeam, homeScore, awayScore, status = "finished") => ({ homeTeam, awayTeam, homeScore, awayScore, status });
const byId = rows => Object.fromEntries(rows.map(row => [row.id, row]));

test("agrega PJ, victorias, derrotas y puntos desde los mismos resultados", () => {
  const rows = byId(buildLnbStandingsRows(teams, [game("a", "b", 80, 70), game("c", "a", 60, 75)]));
  assert.deepEqual([rows.a.gamesPlayed, rows.a.wins, rows.a.losses, rows.a.pointsFor, rows.a.pointsAgainst, rows.a.difference], [2, 2, 0, 155, 130, 25]);
  assert.deepEqual([rows.b.gamesPlayed, rows.b.wins, rows.b.losses], [1, 0, 1]);
  assert.deepEqual([rows.c.gamesPlayed, rows.c.wins, rows.c.losses], [1, 0, 1]);
});

test("no cuenta partidos programados ni marcadores ausentes como resultados", () => {
  const rows = byId(buildLnbStandingsRows(teams, [game("a", "b", 90, 80, "scheduled"), game("a", "c", null, null)]));
  assert.equal(rows.a.gamesPlayed, 1);
  assert.equal(rows.a.wins, 0);
  assert.equal(rows.a.pointsFor, 0);
  assert.equal(rows.c.gamesPlayed, 1);
});

test("acepta resultados LIVE finalizados mediante el predicado de Home", () => {
  const live = game("a", "b", 88, 81, "live");
  const rows = byId(buildLnbStandingsRows(teams, [live], match => match.status === "finished" || match.status === "live"));
  assert.deepEqual([rows.a.gamesPlayed, rows.a.wins, rows.a.pointsFor], [1, 1, 88]);
});

test("mantiene la clasificación de un 0-0 final como PJ sin inventar ganador", () => {
  const rows = byId(buildLnbStandingsRows(teams, [game("a", "b", 0, 0)]));
  assert.equal(rows.a.gamesPlayed, 1);
  assert.equal(rows.a.wins, 0);
  assert.equal(rows.b.losses, 0);
});

test("las vistas de ficha y ranking obtienen el mismo récord general y separado local/visitante", () => {
  const results = [
    game("a", "b", 82, 70),
    game("c", "a", 65, 71),
    game("b", "c", 90, 88),
  ];
  const overall = byId(buildLnbStandingsRows(teams, results));
  const home = byId(buildLnbStandingsRows(teams, results.filter(match => match.homeTeam === "a")));
  const away = byId(buildLnbStandingsRows(teams, results.filter(match => match.awayTeam === "a")));
  assert.deepEqual([overall.a.gamesPlayed, overall.a.wins, overall.a.losses], [2, 2, 0]);
  assert.deepEqual([home.a.gamesPlayed, home.a.wins, home.a.losses], [1, 1, 0]);
  assert.deepEqual([away.a.gamesPlayed, away.a.wins, away.a.losses], [1, 1, 0]);
  assert.equal(home.a.pointsFor + away.a.pointsFor, overall.a.pointsFor);
  assert.equal(home.a.pointsAgainst + away.a.pointsAgainst, overall.a.pointsAgainst);
});
