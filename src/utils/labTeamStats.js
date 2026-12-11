import summary from "../../data/lab/labBoxscoreSummary.json";
import { isLabMatchFinished } from "./labMatchStatus";

// Fuente única para estadísticas colectivas LAB. El resumen solo contiene
// boxscores históricos validados; los resultados administrativos permanecen
// en PJ/ganados-perdidos, pero nunca entran en los promedios.
export const getLabTeamComparison = matchId => summary?.[String(matchId)]?.teamComparison || null;

const TEAM_TOTAL_KEYS = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
const SHOOTING_KEYS = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];

export function getLabTeamSeasonStats(teamId, matches = []) {
  const id = Number(teamId);
  const totals = Object.fromEntries(TEAM_TOTAL_KEYS.map(key => [key, 0]));
  const shots = Object.fromEntries(SHOOTING_KEYS.map(key => [key, { made: 0, attempted: 0 }]));
  let games = 0, points = 0, pointsAgainst = 0;
  let homeGames = 0, awayGames = 0;
  const seen = new Set();

  for (const match of matches || []) {
    if (!match || !match.id || !isLabMatchFinished(match)) continue;
    const matchSeason = String(match.season || "");
    if (matchSeason && String(matchSeason) !== String(matches.season || matchSeason)) continue;
    const homeId = Number(match.homeTeam?.teamId);
    const awayId = Number(match.awayTeam?.teamId);
    const side = homeId === id ? "home" : awayId === id ? "away" : null;
    if (!side || seen.has(String(match.id))) continue;
    seen.add(String(match.id));

    const comparison = getLabTeamComparison(match.id);
    const row = comparison?.[side];
    if (!row) continue;
    const hasCollectiveData = TEAM_TOTAL_KEYS.some(key => Number.isFinite(Number(row[key]))) ||
      SHOOTING_KEYS.some(key => Number.isFinite(Number(row[key]?.made)) &&
        Number.isFinite(Number(row[key]?.attempted)));
    if (!hasCollectiveData) continue;

    games++;
    if (side === "home") homeGames++; else awayGames++;
    const scored = Number(side === "home" ? match.homeScore : match.awayScore);
    const conceded = Number(side === "home" ? match.awayScore : match.homeScore);
    if (Number.isFinite(scored) && Number.isFinite(conceded)) {
      points += scored;
      pointsAgainst += conceded;
    }
    for (const key of TEAM_TOTAL_KEYS) totals[key] += Number(row[key]) || 0;
    for (const key of SHOOTING_KEYS) {
      shots[key].made += Number(row[key]?.made) || 0;
      shots[key].attempted += Number(row[key]?.attempted) || 0;
    }
  }

  const denominator = games || 1;
  const values = {
    points: games ? points / denominator : null,
    pointsAgainst: games ? pointsAgainst / denominator : null,
  };
  for (const key of TEAM_TOTAL_KEYS) values[key] = games ? totals[key] / denominator : null;
  for (const key of SHOOTING_KEYS) {
    values[key] = shots[key].attempted ? 100 * shots[key].made / shots[key].attempted : null;
  }
  return { games, homeGames, awayGames, values, totals, shots };
}
