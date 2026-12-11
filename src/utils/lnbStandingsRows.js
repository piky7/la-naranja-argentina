// Cálculo único de resultados LNB para Home y Liga.
// El PJ de clasificación se basa en partidos finalizados; los puntos y
// victorias solo se acumulan cuando ambos marcadores son numéricos y válidos.
export function buildLnbStandingsRows(teams = [], matches = [], isFinished = match => match?.status === "finished") {
  const byTeam = new Map(teams.map(team => [team.id, {
    ...team, gamesPlayed: 0, wins: 0, losses: 0,
    pointsFor: 0, pointsAgainst: 0, difference: 0,
  }]));

  for (const match of matches || []) {
    if (!isFinished(match)) continue;
    const home = byTeam.get(match.homeTeam);
    const away = byTeam.get(match.awayTeam);
    if (!home || !away || home === away) continue;
    home.gamesPlayed++;
    away.gamesPlayed++;

    const homeRaw = match.homeScore;
    const awayRaw = match.awayScore;
    if (homeRaw == null || awayRaw == null || homeRaw === "" || awayRaw === "") continue;
    const homeScore = Number(homeRaw);
    const awayScore = Number(awayRaw);
    if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) continue;

    home.pointsFor += homeScore;
    home.pointsAgainst += awayScore;
    away.pointsFor += awayScore;
    away.pointsAgainst += homeScore;
    if (homeScore > awayScore) { home.wins++; away.losses++; }
    else if (awayScore > homeScore) { away.wins++; home.losses++; }
  }

  return [...byTeam.values()].map(team => ({
    ...team, difference: team.pointsFor - team.pointsAgainst,
  }));
}
