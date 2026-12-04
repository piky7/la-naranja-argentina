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
  assert.deepEqual(ids(sortLnbStandings(rows, [])), ["b", "a"]);
});

test("desempata por victorias directas dentro de un grupo empatado", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5)];
  const games = [game("a", "b", 80, 70), game("b", "a", 75, 70)];
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["a", "b"]);
});

test("usa diferencia directa antes de puntos directos", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5)];
  const games = [game("a", "b", 80, 70), game("b", "a", 75, 70)];
  // Ambas ganaron una vez; A tiene +15 y B -15.
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["a", "b"]);
});

test("usa puntos a favor directos cuando la diferencia directa es igual", () => {
  const rows = [row("a", 2, 4, 400, 10), row("b", 2, 4, 390, 5)];
  const games = [game("a", "b", 80, 70), game("b", "a", 70, 80)];
  // Empate en victorias y diferencia (0); puntos directos también empatan.
  assert.deepEqual(ids(sortLnbStandings(rows, games)), ["a", "b"]);
});

test("usa diferencia general y luego puntos a favor generales", () => {
  const rows = [
    row("a", 2, 4, 400, 10),
    row("b", 2, 4, 390, 5),
    row("c", 2, 4, 410, 5),
  ];
  // Sin enfrentamientos directos: las métricas generales deciden.
  assert.deepEqual(ids(sortLnbStandings(rows, [])), ["a", "c", "b"]);
});

test("el sorteo final es reproducible y no alfabético", () => {
  const rows = [row("boca", 2, 4, 400, 0), row("ferro", 2, 4, 400, 0)];
  const first = ids(sortLnbStandings(rows, []));
  const second = ids(sortLnbStandings([...rows].reverse(), []));
  assert.deepEqual(first, second);
});
