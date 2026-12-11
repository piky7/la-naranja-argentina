import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const [
    { matches: baseMatches },
    { matchResults },
    { matchPlayerStats },
    { teams },
    { getLnbTeamSeasonStats },
    { hasCompleteTeamStatsRow },
  ] = await Promise.all([
    vite.ssrLoadModule("/src/data/matches.js"),
    vite.ssrLoadModule("/src/data/matchResults.js"),
    vite.ssrLoadModule("/src/data/matchStats.js"),
    vite.ssrLoadModule("/src/data/teams.js"),
    vite.ssrLoadModule("/src/utils/lnbTeamStats.js"),
    vite.ssrLoadModule("/src/utils/statValue.js"),
  ]);
  const publishedMatches = baseMatches.map(match => {
    const key = `${match.date}-${match.homeTeam}-${match.awayTeam}`;
    const result = matchResults[key] ?? matchResults[match.id];
    return result ? { ...match, ...result } : match;
  });

  // Oráculo de regresión: conserva el cálculo previo para comparar cada
  // equipo/campo con el motor compartido, sin duplicarlo en producción.
  function legacyCalculate(teamId) {
    const keys = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
    const shooting = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];
    const totals = Object.fromEntries(keys.map(key => [key, 0]));
    const shots = Object.fromEntries(shooting.map(key => [key, { made: 0, attempted: 0 }]));
    const seen = new Set();
    let games = 0, points = 0, pointsAgainst = 0;
    for (const match of publishedMatches) {
      if (match.status !== "finished" || !/^2026-(09|10|11|12)-|^2027-(0[1-6])-/.test(match.date || "")) continue;
      if (match.homeTeam !== teamId && match.awayTeam !== teamId) continue;
      const key = `${match.date}-${match.homeTeam}-${match.awayTeam}`;
      if (seen.has(key)) continue;
      const record = matchPlayerStats[match.id] || matchPlayerStats[key];
      if (record?.source !== "Liga Nacional" || !record.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/")) continue;
      const collective = record.teamStats?.[teamId];
      if (!hasCompleteTeamStatsRow(collective)) continue;
      const score = match.homeTeam === teamId ? match.homeScore : match.awayScore;
      const conceded = match.homeTeam === teamId ? match.awayScore : match.homeScore;
      if (score == null || conceded == null || !Number.isFinite(Number(score)) || !Number.isFinite(Number(conceded))) continue;
      seen.add(key);
      games++;
      points += Number(score);
      pointsAgainst += Number(conceded);
      keys.forEach(key => { totals[key] += Number(collective[key]); });
      shooting.forEach(key => {
        shots[key].made += Number(collective[key].made);
        shots[key].attempted += Number(collective[key].attempted);
      });
    }
    if (!games) return { games: 0, values: {} };
    const values = { points: points / games, pointsAgainst: pointsAgainst / games };
    keys.forEach(key => { values[key] = totals[key] / games; });
    shooting.forEach(key => {
      values[key] = shots[key].attempted
        ? 100 * shots[key].made / shots[key].attempted : null;
    });
    return { games, values };
  }

  const source = fs.readFileSync("src/pages/Liga.jsx", "utf8");
  const start = source.indexOf("function getUpcomingOfficialCollective(teamId) {");
  const end = source.indexOf("const UPCOMING_COLLECTIVE_STATS =", start);
  assert(start >= 0 && end > start, "No se encontró el adaptador colectivo oficial");
  const context = vm.createContext({ publishedMatches, matchPlayerStats, teams, getLnbTeamSeasonStats });
  vm.runInContext(source.slice(start, end) + "\n globalThis.calculate = getUpcomingOfficialCollective;", context, { timeout: 30000 });

  const original = Object.fromEntries(teams.map(team => [team.id, legacyCalculate(team.id)]));
  const adapted = Object.fromEntries(teams.map(team => [team.id, JSON.parse(JSON.stringify(context.calculate(team.id)))]));
  for (const team of teams) {
    assert.deepEqual(adapted[team.id], original[team.id], `Promedios de ${team.id}`);
  }

  const cacheStart = source.indexOf("const UPCOMING_COLLECTIVE_BY_TEAM =");
  assert(cacheStart >= 0, "Falta el cache colectivo que se quiere verificar");
  const cacheEnd = source.indexOf(";", cacheStart);
  assert(cacheEnd > cacheStart, "No se encontró el final del cache");
  vm.runInContext(source.slice(cacheStart, cacheEnd + 1).replace("const UPCOMING_COLLECTIVE_BY_TEAM =", "globalThis.cached ="), context, { timeout: 30000 });
  const cached = JSON.parse(JSON.stringify(context.cached));
  for (const team of teams) assert.deepEqual(cached[team.id], original[team.id], `Cache de ${team.id}`);

  const fields = [
    ["points", false], ["pointsAgainst", true], ["rebounds", false],
    ["assists", false], ["steals", false], ["blocks", false],
    ["turnovers", true], ["fouls", true], ["fieldGoals", false],
    ["twoPointers", false], ["threePointers", false], ["freeThrows", false],
  ];
  const rank = (lookup, key, lowerIsBetter) => {
    const entries = teams.map(team => ({ id: team.id, value: lookup[team.id].values[key] }))
      .filter(item => Number.isFinite(item.value))
      .sort((a, b) => lowerIsBetter ? a.value - b.value : b.value - a.value);
    const ranks = {};
    entries.forEach((item, i) => {
      const previous = entries[i - 1];
      ranks[item.id] = previous && previous.value === item.value ? ranks[previous.id] : i + 1;
    });
    return ranks;
  };
  for (const [field, lower] of fields) {
    assert.deepEqual(rank(cached, field, lower), rank(original, field, lower), `Ranking ${field}`);
  }
  console.log(`OK: ${teams.length} equipos; ${fields.length} rankings; motor compartido equivalente al cálculo previo.`);
} finally {
  await vite.close();
}
