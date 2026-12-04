import test from "node:test";
import assert from "node:assert/strict";
import { sortLnbStandings } from "../src/utils/lnbStandings.js";

const row = (id, wins, gamesPlayed, pointsFor, difference) => ({
  id, name: id, wins, gamesPlayed, pointsFor, difference
});
const game = (homeTeam, awayTeam, homeScore, awayScore) => ({
  homeTeam, awayTeam, homeScore, awayScore, status: "finished"
});
const ids = rows => rows.map(item => item.id);

test("mantiene el porcentaje de victorias como criterio principal", () => {
  const rows = [row("a", 4, 5, 500, 80), row("b", 3, 4, 450, 90)];
  assert.deepEqual(ids(sortLnbStandings(rows, [])), ["a", "b"]);
});

test("desempata por victorias en la mini-tabla de equipos empatados", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5), row("c", 2, 4, 380, 0)];
  const games = [game("a", "b", 70, 60), game("a", "c", 70, 60), game("b", "c", 70, 60)];
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["a", "b", "c"]);
});

test("usa diferencia de puntos directa después de las victorias directas", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5), row("c", 2, 4, 380, 0)];
  const games = [game("a", "b", 90, 70), game("b", "c", 80, 70), game("c", "a", 80, 75)];
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["a", "c", "b"]);
});

test("usa puntos a favor directos cuando victorias y diferencia directa empatan", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5), row("c", 2, 4, 380, 0)];
  const games = [game("a", "b", 90, 80), game("b", "c", 100, 90), game("c", "a", 110, 100)];
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["c", "a", "b"]);
});

test("usa diferencia general y luego puntos a favor generales", () => {
  const rows = [
    row("a", 2, 4, 400, 10),
    row("b", 2, 4, 390, 5),
    row("c", 2, 4, 410, 5),
  ];
  assert.deepEqual(ids(sortLnbStandings(rows, [])), ["a", "c", "b"]);
});

test("el sorteo final es reproducible entre vistas y recargas", () => {
  const rows = [row("boca", 2, 4, 400, 0), row("ferro", 2, 4, 400, 0)];
  const first = ids(sortLnbStandings(rows, []));
  const second = ids(sortLnbStandings([...rows].reverse(), []));
  assert.deepEqual(first, second);
});
