import { playerStats } from "../data/stats";

// El radar utiliza los mismos promedios y denominadores de la temporada
// que Home, Planteles, Estadísticas y la ficha individual.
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
  steals: maxOrNull(playerStats
    .filter(stat => stat.gamesPlayed >= 3 && stat.stealsGames >= 3)
    .map(stat => stat.steals)),
};

export function radarPercent(field, average) {
  if (average == null || average === "") return null;
  const value = Number(average);
  const leader = leaderAverage[field];
  if (!Number.isFinite(value) || !Number.isFinite(leader) || leader <= 0) return null;
  return Math.max(0, Math.min(100, 100 * value / leader));
}
