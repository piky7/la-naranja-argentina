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
        };
        totals.gamesPlayed += 1;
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

    points: totals.pointsGames ? totals.points / totals.pointsGames : null,
    rebounds: totals.reboundsGames ? totals.rebounds / totals.reboundsGames : null,
    assists: totals.assistsGames ? totals.assists / totals.assistsGames : null,
    minutes: totals.minutesGames ? totals.minutes / totals.minutesGames / 60 : null,
  };
});
