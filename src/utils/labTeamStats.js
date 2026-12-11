import summary from "../../data/lab/labBoxscoreSummary.json";
import { isLabMatchFinished } from "./labMatchStatus";
import { aggregateLabTeamSeasonStats } from "./labTeamStatsCore";

// Fuente única para estadísticas colectivas LAB. El resumen solo contiene
// boxscores históricos validados; los resultados administrativos permanecen
// en PJ/ganados-perdidos, pero nunca entran en los promedios.
export const getLabTeamComparison = matchId => summary?.[String(matchId)]?.teamComparison || null;

export function getLabTeamSeasonStats(teamId, matches = []) {
  return aggregateLabTeamSeasonStats(
    teamId,
    matches,
    getLabTeamComparison,
    isLabMatchFinished
  );
}
