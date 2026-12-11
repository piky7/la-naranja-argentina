import { hasCompleteTeamStatsRow } from "./statValue.js";

export const TEAM_TOTAL_KEYS = Object.freeze([
  "rebounds", "assists", "steals", "blocks", "turnovers", "fouls",
]);
export const TEAM_SHOOTING_KEYS = Object.freeze([
  "fieldGoals", "twoPointers", "threePointers", "freeThrows",
]);

const validScore = value =>
  value !== null && value !== undefined && value !== "" &&
  Number.isFinite(Number(value));

/**
 * Shared season aggregator for LNB and LAB.
 * Competition-specific adapters own match identity, final-state rules and
 * the official comparison source; this function owns validation and math.
 */
export function aggregateTeamSeasonStats({
  teamId,
  matches = [],
  getTeamId = (match, side) => side === "home" ? match.homeTeam : match.awayTeam,
  getMatchId = match => match?.id,
  getComparison = () => null,
  isFinished = match => match?.status === "finished",
  skipZeroToZero = false,
} = {}) {
  const totals = Object.fromEntries(TEAM_TOTAL_KEYS.map(key => [key, 0]));
  const shots = Object.fromEntries(TEAM_SHOOTING_KEYS.map(key => [key, { made: 0, attempted: 0 }]));
  const seen = new Set();
  let games = 0, homeGames = 0, awayGames = 0, points = 0, pointsAgainst = 0;

  for (const match of matches || []) {
    if (!match || !isFinished(match)) continue;
    const rawId = getMatchId(match);
    if (rawId == null || rawId === "") continue;
    const matchId = String(rawId);
    if (seen.has(matchId)) continue;

    const side = String(getTeamId(match, "home")) === String(teamId)
      ? "home"
      : String(getTeamId(match, "away")) === String(teamId) ? "away" : null;
    if (!side) continue;

    const homeScore = match.homeScore;
    const awayScore = match.awayScore;
    if (!validScore(homeScore) || !validScore(awayScore)) continue;
    if (skipZeroToZero && Number(homeScore) === 0 && Number(awayScore) === 0) continue;

    const row = getComparison(match, side, teamId);
    if (!hasCompleteTeamStatsRow(row)) continue;

    seen.add(matchId);
    games++;
    if (side === "home") homeGames++; else awayGames++;
    points += Number(side === "home" ? homeScore : awayScore);
    pointsAgainst += Number(side === "home" ? awayScore : homeScore);

    for (const key of TEAM_TOTAL_KEYS) totals[key] += Number(row[key]);
    for (const key of TEAM_SHOOTING_KEYS) {
      shots[key].made += Number(row[key].made);
      shots[key].attempted += Number(row[key].attempted);
    }
  }

  const values = {
    points: games ? points / games : null,
    pointsAgainst: games ? pointsAgainst / games : null,
  };
  for (const key of TEAM_TOTAL_KEYS) values[key] = games ? totals[key] / games : null;
  for (const key of TEAM_SHOOTING_KEYS) {
    values[key] = shots[key].attempted
      ? 100 * shots[key].made / shots[key].attempted
      : null;
  }

  return { games, homeGames, awayGames, values, totals, shots };
}
