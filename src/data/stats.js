import { isValidStatValue } from "../utils/statValue.js";
import { isPlayerAppearance } from "../utils/playerAppearance.js";
import { players } from "./players.js";
import { matchPlayerStats } from "./matchStats.js";

export function aggregatePlayerStats(matchesByKey) {
  const totalsByPlayer = {};
  const seenOfficialMatches = new Set();

  Object.entries(matchesByKey || {}).forEach(([key, match]) => {
    if (!/^2026-(09|10|11|12)-|^2027-(0[1-6])-/.test(key)) return;
    if (match?.source !== "Liga Nacional" ||
        !match.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/")) return;
    if (seenOfficialMatches.has(match.officialUrl)) return;
    seenOfficialMatches.add(match.officialUrl);

    const appearanceEntries = [match.homeTeam, match.awayTeam]
      .flatMap(teamId => Array.isArray(match[teamId]) ? match[teamId] : [])
      .filter(isPlayerAppearance);
    const completeValuations = appearanceEntries.length > 0 &&
      appearanceEntries.every(player => isValidStatValue(player.valuation));
    const topValuation = completeValuations
      ? Math.max(...appearanceEntries.map(player => Number(player.valuation)))
      : null;
    const mvpPlayerIds = completeValuations
      ? new Set(appearanceEntries.filter(player => Number(player.valuation) === topValuation).map(player => player.id))
      : new Set();

    for (const teamId of [match.homeTeam, match.awayTeam]) {
      const entries = match[teamId];
      if (!Array.isArray(entries)) continue;
      for (const player of entries) {
        const playerId = player.id;
        if (!playerId || !isPlayerAppearance(player)) continue;
        const totals = totalsByPlayer[playerId] ||= {
          gamesPlayed: 0,
          points: 0, pointsGames: 0,
          rebounds: 0, reboundsGames: 0,
          assists: 0, assistsGames: 0,
          minutes: 0, minutesGames: 0,
          valuation: 0, valuationGames: 0,
          steals: 0, stealsGames: 0,
          blocks: 0, blocksGames: 0,
          turnovers: 0, turnoversGames: 0,
          threePointersMade: 0, threePointersGames: 0,
          mvpAwards: 0,
        };
        totals.gamesPlayed += 1;
        if (isValidStatValue(player.valuation)) {
          totals.valuation += Number(player.valuation);
          totals.valuationGames += 1;
        }
        for (const stat of ["steals", "blocks", "turnovers"]) {
          if (!isValidStatValue(player[stat])) continue;
          totals[stat] += Number(player[stat]);
          totals[stat + "Games"] += 1;
        }
        const madeThrees = player.threePointers?.made ?? player.threePointers?.Aciertos;
        if (isValidStatValue(madeThrees) && Number(madeThrees) >= 0) {
          totals.threePointersMade += Number(madeThrees);
          totals.threePointersGames += 1;
        }
        if (mvpPlayerIds.has(playerId)) totals.mvpAwards += 1;
        for (const stat of ["points", "rebounds", "assists"]) {
          const raw = player[stat];
          if (!isValidStatValue(raw)) continue;
          const value = Number(raw);
          totals[stat] += value;
          totals[stat + "Games"] += 1;
        }
        const parts = typeof player.minutes === "string"
          ? player.minutes.match(/^(\d+):(\d{2})$/) : null;
        if (parts && Number(parts[2]) < 60) {
          totals.minutes += Number(parts[1]) * 60 + Number(parts[2]);
          totals.minutesGames += 1;
        }
      }
    }
  });
  return totalsByPlayer;
}

const totalsByPlayer = aggregatePlayerStats(matchPlayerStats);

export const playerStats = players.map((player) => {
  const totals = totalsByPlayer[player.id];

  if (!totals || totals.gamesPlayed === 0) {
    return {
      playerId: player.id,
      gamesPlayed: 0,
      points: null,
      pointsGames: 0,
      rebounds: null,
      reboundsGames: 0,
      assists: null,
      assistsGames: 0,
      minutes: null,
      minutesGames: 0,
      valuation: null,
      valuationGames: 0,
      steals: null,
      stealsGames: 0,
      blocks: null,
      blocksGames: 0,
      turnovers: null,
      turnoversGames: 0,
      threePointersMade: 0,
      threePointersGames: 0,
      mvpAwards: 0,
    };
  }

  const gamesPlayed = totals.gamesPlayed;

  return {
    playerId: player.id,
    gamesPlayed,
    pointsGames: totals.pointsGames,
    reboundsGames: totals.reboundsGames,
    assistsGames: totals.assistsGames,
    minutesGames: totals.minutesGames,
    valuationGames: totals.valuationGames,
    stealsGames: totals.stealsGames,
    blocksGames: totals.blocksGames,
    turnoversGames: totals.turnoversGames,
    threePointersGames: totals.threePointersGames,
    threePointersMade: totals.threePointersMade,
    mvpAwards: totals.mvpAwards,

    points: totals.pointsGames ? totals.points / totals.pointsGames : null,
    rebounds: totals.reboundsGames ? totals.rebounds / totals.reboundsGames : null,
    assists: totals.assistsGames ? totals.assists / totals.assistsGames : null,
    minutes: totals.minutesGames ? totals.minutes / totals.minutesGames / 60 : null,
    valuation: totals.valuationGames ? totals.valuation / totals.valuationGames : null,
    steals: totals.stealsGames ? totals.steals / totals.stealsGames : null,
    blocks: totals.blocksGames ? totals.blocks / totals.blocksGames : null,
    turnovers: totals.turnoversGames ? totals.turnovers / totals.turnoversGames : null,
  };
});
