import { buildLnbStandingsRows } from "./lnbStandingsRows.js";

// Construye la misma base de récords que consume el ranking, sin acoplar el cálculo a React.
const isSeasonMatch = match => /^2026-(09|10|11|12)-|^2027-(0[1-6])-/.test(match?.date || "");
const gameKey = game => `${game.date}-${game.homeTeam}-${game.awayTeam}`;

export function buildLnbTeamRankingRecords({
  teams = [], matches = [], matchResults = {},
  isValidStatValue = value => value != null && value !== "" && Number.isFinite(Number(value)),
  getTeamSeasonStats = () => ({ games: 0, totals: {} }),
} = {}) {
  const seasonResults = [];
  const seen = new Set();

  for (const match of matches) {
    const key = gameKey(match);
    if (seen.has(key)) continue;
    seen.add(key);
    const result = matchResults[key] ?? matchResults[match.id];
    if (result?.status !== "finished" ||
        !isValidStatValue(result.homeScore) || !isValidStatValue(result.awayScore) ||
        !isSeasonMatch(match)) continue;
    seasonResults.push({
      ...match, status: "finished",
      homeScore: result.homeScore, awayScore: result.awayScore,
    });
  }

  const rowsById = rows => new Map(rows.map(row => [row.id, row]));
  const buildScope = scopedMatches => {
    const rows = rowsById(buildLnbStandingsRows(teams, scopedMatches));
    return rows;
  };
  const overallRows = buildScope(seasonResults);
  return teams.map(team => {
    const overall = overallRows.get(team.id);
    const home = buildScope(seasonResults.filter(match => match.homeTeam === team.id)).get(team.id);
    const away = buildScope(seasonResults.filter(match => match.awayTeam === team.id)).get(team.id);
    const record = {
      team,
      overall: {
        games: overall.gamesPlayed, wins: overall.wins,
        points: overall.pointsFor, pointsAgainst: overall.pointsAgainst,
        rebounds: 0, assists: 0, collectiveGames: 0,
      },
      home: {
        games: home.gamesPlayed, wins: home.wins,
        points: home.pointsFor, pointsAgainst: home.pointsAgainst,
        rebounds: 0, assists: 0, collectiveGames: 0,
      },
      away: {
        games: away.gamesPlayed, wins: away.wins,
        points: away.pointsFor, pointsAgainst: away.pointsAgainst,
        rebounds: 0, assists: 0, collectiveGames: 0,
      },
    };

    // Las estadísticas colectivas tienen un denominador propio: solo planillas completas.
    for (const [scope, scopedMatches] of Object.entries({
      overall: seasonResults,
      home: seasonResults.filter(match => match.homeTeam === team.id),
      away: seasonResults.filter(match => match.awayTeam === team.id),
    })) {
      const collective = getTeamSeasonStats(team.id, scopedMatches);
      record[scope].collectiveGames = collective.games;
      record[scope].rebounds = collective.totals.rebounds;
      record[scope].assists = collective.totals.assists;
    }
    return record;
  });
}
