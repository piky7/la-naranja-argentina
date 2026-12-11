const TEAM_TOTAL_KEYS = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
const SHOOTING_KEYS = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];

export function hasCompleteComparisonRow(row) {
  if (!row || typeof row !== "object") return false;
  const totalsComplete = TEAM_TOTAL_KEYS.every(key =>
    row[key] != null && Number.isFinite(Number(row[key]))
  );
  const shootingComplete = SHOOTING_KEYS.every(key =>
    row[key]?.made != null && row[key]?.attempted != null && row[key]?.percentage != null &&
    Number.isFinite(Number(row[key].made)) &&
    Number.isFinite(Number(row[key].attempted)) &&
    Number.isFinite(Number(row[key].percentage))
  );
  return totalsComplete && shootingComplete;
}

export function aggregateLabTeamSeasonStats(teamId, matches = [], getComparison = () => null, isFinished = () => true) {
  const id = Number(teamId);
  const totals = Object.fromEntries(TEAM_TOTAL_KEYS.map(key => [key, 0]));
  const shots = Object.fromEntries(SHOOTING_KEYS.map(key => [key, { made: 0, attempted: 0 }]));
  let games = 0, points = 0, pointsAgainst = 0;
  let homeGames = 0, awayGames = 0;
  const seen = new Set();

  for (const match of matches || []) {
    if (!match || !match.id || !isFinished(match)) continue;
    const homeId = Number(match.homeTeam?.teamId);
    const awayId = Number(match.awayTeam?.teamId);
    const side = homeId === id ? "home" : awayId === id ? "away" : null;
    if (!side || seen.has(String(match.id))) continue;

    const homeScore = match.homeScore, awayScore = match.awayScore;
    if (homeScore == null || awayScore == null ||
        !Number.isFinite(Number(homeScore)) || !Number.isFinite(Number(awayScore)) ||
        (Number(homeScore) === 0 && Number(awayScore) === 0)) continue;

    const row = getComparison(match.id)?.[side];
    if (!hasCompleteComparisonRow(row)) continue;
    seen.add(String(match.id));

    games++;
    if (side === "home") homeGames++; else awayGames++;
    points += Number(side === "home" ? homeScore : awayScore);
    pointsAgainst += Number(side === "home" ? awayScore : homeScore);
    for (const key of TEAM_TOTAL_KEYS) totals[key] += Number(row[key]);
    for (const key of SHOOTING_KEYS) {
      shots[key].made += Number(row[key].made);
      shots[key].attempted += Number(row[key].attempted);
    }
  }

  const values = {
    points: games ? points / games : null,
    pointsAgainst: games ? pointsAgainst / games : null,
  };
  for (const key of TEAM_TOTAL_KEYS) values[key] = games ? totals[key] / games : null;
  for (const key of SHOOTING_KEYS) {
    values[key] = shots[key].attempted ? 100 * shots[key].made / shots[key].attempted : null;
  }
  return { games, homeGames, awayGames, values, totals, shots };
}
