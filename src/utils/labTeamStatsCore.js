import { hasCompleteTeamStatsRow } from "./statValue.js";
import { aggregateTeamSeasonStats } from "./teamSeasonStatsCore.js";

export function hasCompleteComparisonRow(row) {
  return hasCompleteTeamStatsRow(row);
}

// Adaptador LAB: mantiene la identidad numérica de equipos y el criterio
// de finalización administrativa/deportiva propio de la competencia.
export function aggregateLabTeamSeasonStats(teamId, matches = [], getComparison = () => null, isFinished = () => true) {
  return aggregateTeamSeasonStats({
    teamId: Number(teamId),
    matches,
    getTeamId: (match, side) => match[side === "home" ? "homeTeam" : "awayTeam"]?.teamId,
    getMatchId: match => match?.id,
    getComparison: (match, side) => getComparison(match.id)?.[side],
    isFinished,
    skipZeroToZero: true,
  });
}
