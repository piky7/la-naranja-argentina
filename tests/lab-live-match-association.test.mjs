import test from "node:test";
import assert from "node:assert/strict";
import { buildLabLiveById, findLabLiveMatch } from "../src/utils/labLiveMatch.js";

const fixture = [{
  id: "fixture-123",
  date: "2026-12-11",
  homeTeam: { teamId: 31 },
  awayTeam: { teamId: 42 },
}];

const live = {
  competition: "LAB",
  matchId: "official-987",
  homeTeamId: 31,
  awayTeamId: 42,
  timestamp: Math.floor(Date.parse("2026-12-12T00:00:00Z") / 1000),
  status: "live",
  homeScore: 18,
  awayScore: 16,
};

test("asocia LIVE LAB por equipos y fecha cuando cambia el ID", () => {
  assert.equal(findLabLiveMatch(fixture[0], [live]), live);
  assert.equal(buildLabLiveById(fixture, [live]).get("fixture-123"), live);
});

test("prioriza coincidencia exacta de ID", () => {
  const exact = { ...live, matchId: "fixture-123", homeScore: 20 };
  assert.equal(findLabLiveMatch(fixture[0], [live, exact]), exact);
});

test("no asocia un partido de otra fecha", () => {
  const otherDate = { ...live, timestamp: Math.floor(Date.parse("2026-12-12T03:00:00Z") / 1000) };
  assert.equal(findLabLiveMatch(fixture[0], [otherDate]), null);
});

test("no elige coincidencias ambiguas", () => {
  const second = { ...live, matchId: "official-988" };
  assert.equal(findLabLiveMatch(fixture[0], [live, second]), null);
});
