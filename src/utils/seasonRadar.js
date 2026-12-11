import { playerStats } from "../data/stats";
import { matchPlayerStats } from "../data/matchStats";
import { isPlayerAppearance } from "./playerAppearance";
import { isValidStatValue } from "./statValue";

// PTS/REB/AST usan el mismo agregado y las mismas muestras que el resto de
// las pantallas. Solo robos necesita una agregación específica para el radar.
const totalsByPlayer = new Map();
const seenOfficialUrls = new Set();

for (const [key, match] of Object.entries(matchPlayerStats)) {
  if (!/^2026-(09|10|11|12)-|^2027-(0[1-6])-/.test(key) ||
      match?.source !== "Liga Nacional" ||
      !match.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/") ||
      seenOfficialUrls.has(match.officialUrl)) continue;
  seenOfficialUrls.add(match.officialUrl);

  for (const teamId of [match.homeTeam, match.awayTeam]) {
    for (const player of match[teamId] || []) {
      if (!player.id || !isPlayerAppearance(player)) continue;
      let row = totalsByPlayer.get(player.id);
      if (!row) {
        row = { games: 0, steals: 0, stealsGames: 0 };
        totalsByPlayer.set(player.id, row);
      }
      row.games++;
      if (isValidStatValue(player.steals)) {
        row.steals += Number(player.steals);
        row.stealsGames++;
      }
    }
  }
}

const maxOrNull = values => {
  const valid = values.filter(value => Number.isFinite(value) && value > 0);
  return valid.length ? Math.max(...valid) : null;
};
const leaderAverage = {
  points: maxOrNull(playerStats
    .filter(stat => stat.gamesPlayed >= 3 && stat.pointsGames >= 3)
    .map(stat => stat.points)),
  rebounds: maxOrNull(playerStats
    .filter(stat => stat.gamesPlayed >= 3 && stat.reboundsGames >= 3)
    .map(stat => stat.rebounds)),
  assists: maxOrNull(playerStats
    .filter(stat => stat.gamesPlayed >= 3 && stat.assistsGames >= 3)
    .map(stat => stat.assists)),
  steals: maxOrNull([...totalsByPlayer.values()]
    .filter(stat => stat.games >= 3 && stat.stealsGames >= 3)
    .map(stat => stat.steals / stat.stealsGames)),
};

export function radarPercent(field, average) {
  if (average == null || average === "") return null;
  const value = Number(average);
  const leader = leaderAverage[field];
  if (!Number.isFinite(value) || !Number.isFinite(leader) || leader <= 0) return null;
  return Math.max(0, Math.min(100, 100 * value / leader));
}
