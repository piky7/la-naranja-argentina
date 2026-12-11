// Motor compartido de clasificación LAB para Home y Liga Argentina.
// Mantiene las reglas oficiales de resultados y desempates en un único lugar.
export function getLabStandings({
  teams = [], matches = [], liveById = new Map(), today,
  isLabMatchFinished = () => false,
  hasValidLabFinalScore = () => false,
} = {}) {
  const table = new Map(teams.map(team => [team.teamId, {
    ...team, played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0, diff: 0,
  }]));

  const finishedMatches = matches.map(match => {
    const live = liveById.get(String(match.id));
    const homeScore = live?.homeScore ?? match.homeScore;
    const awayScore = live?.awayScore ?? match.awayScore;
    const liveFinished = live?.status === "finished" && hasValidLabFinalScore(homeScore, awayScore);
    return {
      ...match, homeScore, awayScore,
      status: isLabMatchFinished(match) || liveFinished ? "finished" : "other",
    };
  }).filter(match =>
    match.date <= today && match.status === "finished" &&
    match.homeScore != null && match.awayScore != null &&
    !(Number(match.homeScore) === 0 && Number(match.awayScore) === 0) &&
    Number.isFinite(Number(match.homeScore)) && Number.isFinite(Number(match.awayScore)) &&
    Number(match.homeScore) !== Number(match.awayScore)
  );

  const directMatchesByPair = new Map();
  finishedMatches.forEach(match => {
    const homeId = match.homeTeam.teamId;
    const awayId = match.awayTeam.teamId;
    const home = table.get(homeId);
    const away = table.get(awayId);
    if (!home || !away) return;
    const homeScore = Number(match.homeScore);
    const awayScore = Number(match.awayScore);
    home.played++;
    away.played++;
    home.pointsFor += homeScore;
    home.pointsAgainst += awayScore;
    away.pointsFor += awayScore;
    away.pointsAgainst += homeScore;
    if (homeScore > awayScore) { home.wins++; away.losses++; }
    else { away.wins++; home.losses++; }

    const pair = [homeId, awayId].sort().join("|");
    if (!directMatchesByPair.has(pair)) directMatchesByPair.set(pair, []);
    directMatchesByPair.get(pair).push({ homeId, awayId, homeScore, awayScore });
  });

  const standings = [...table.values()].map(team => ({
    ...team, diff: team.pointsFor - team.pointsAgainst,
  })).sort((a, b) => {
    const percentageA = a.played > 0 ? a.wins / a.played : 0;
    const percentageB = b.played > 0 ? b.wins / b.played : 0;
    if (Math.abs(percentageB - percentageA) > 0.000001) return percentageB - percentageA;

    const direct = directMatchesByPair.get([a.teamId, b.teamId].sort().join("|")) || [];
    let winsA = 0, winsB = 0, pointsA = 0, pointsB = 0;
    direct.forEach(match => {
      const scoreA = match.homeId === a.teamId ? match.homeScore : match.awayScore;
      const scoreB = match.homeId === b.teamId ? match.homeScore : match.awayScore;
      if (scoreA > scoreB) winsA++;
      if (scoreB > scoreA) winsB++;
      pointsA += scoreA;
      pointsB += scoreB;
    });
    if (winsA !== winsB) return winsB - winsA;
    if (direct.length && pointsA !== pointsB) return pointsB - pointsA;
    if (b.played !== a.played) return b.played - a.played;
    if (b.diff !== a.diff) return b.diff - a.diff;
    return a.name.localeCompare(b.name, "es");
  });

  return { standings, finishedMatches };
}

/**
 * Proyecta récords general/local/visitante para todas las pantallas LAB.
 * Los partidos válidos y los resultados administrativos se resuelven en
 * getLabStandings; las planillas colectivas conservan su denominador propio.
 */
export function getLabTeamRecordRows(options = {}) {
  const teams = options.teams || [];
  const matches = options.matches || [];
  const overallResult = getLabStandings(options);
  const overallById = new Map(overallResult.standings.map(row => [String(row.teamId), row]));

  return teams.map(team => {
    const teamId = String(team.teamId);
    const homeMatches = matches.filter(match => String(match.homeTeam?.teamId) === teamId);
    const awayMatches = matches.filter(match => String(match.awayTeam?.teamId) === teamId);
    const homeResult = getLabStandings({ ...options, matches: homeMatches });
    const awayResult = getLabStandings({ ...options, matches: awayMatches });
    const home = homeResult.standings.find(row => String(row.teamId) === teamId);
    const away = awayResult.standings.find(row => String(row.teamId) === teamId);
    const overall = overallById.get(teamId);
    return {
      team,
      overall: overall || { played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0, diff: 0 },
      home: home || { played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0, diff: 0 },
      away: away || { played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0, diff: 0 },
      matches: overallResult.finishedMatches.filter(match =>
        String(match.homeTeam.teamId) === teamId || String(match.awayTeam.teamId) === teamId
      ),
      homeMatches: homeResult.finishedMatches,
      awayMatches: awayResult.finishedMatches,
    };
  });
}
