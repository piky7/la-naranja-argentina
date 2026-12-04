const WIN_PCT_EPSILON = 0.000001;

function validFinal(match) {
  if (match?.status !== "finished" || match.homeScore == null || match.awayScore == null) return false;
  const home = Number(match.homeScore);
  const away = Number(match.awayScore);
  return Number.isFinite(home) && Number.isFinite(away) && home !== away;
}

function lotteryKey(value) {
  // Desempate tipo sorteo, reproducible entre Home y Liga y entre recargas.
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function sortLnbStandings(rows, matches, seasonKey = "2026-27") {
  const byPercentage = [...rows].sort((a, b) => {
    const pctA = a.gamesPlayed > 0 ? a.wins / a.gamesPlayed : 0;
    const pctB = b.gamesPlayed > 0 ? b.wins / b.gamesPlayed : 0;
    return pctB - pctA;
  });

  const result = [];
  for (let start = 0; start < byPercentage.length;) {
    const first = byPercentage[start];
    const firstPct = first.gamesPlayed > 0 ? first.wins / first.gamesPlayed : 0;
    let end = start + 1;
    while (end < byPercentage.length) {
      const row = byPercentage[end];
      const pct = row.gamesPlayed > 0 ? row.wins / row.gamesPlayed : 0;
      if (Math.abs(pct - firstPct) > WIN_PCT_EPSILON) break;
      end++;
    }

    const group = byPercentage.slice(start, end);
    if (group.length === 1) {
      result.push(first);
      start = end;
      continue;
    }

    const ids = new Set(group.map(row => String(row.id)));
    const direct = new Map(group.map(row => [String(row.id), {
      wins: 0, pointsFor: 0, pointsAgainst: 0
    }]));

    for (const match of matches) {
      if (!validFinal(match)) continue;
      const homeId = String(match.homeTeam);
      const awayId = String(match.awayTeam);
      if (!ids.has(homeId) || !ids.has(awayId)) continue;
      const homeScore = Number(match.homeScore);
      const awayScore = Number(match.awayScore);
      const home = direct.get(homeId);
      const away = direct.get(awayId);
      home.pointsFor += homeScore;
      home.pointsAgainst += awayScore;
      away.pointsFor += awayScore;
      away.pointsAgainst += homeScore;
      if (homeScore > awayScore) home.wins++;
      else away.wins++;
    }

    const groupKey = [...ids].sort().join("|");
    group.sort((a, b) => {
      const statsA = direct.get(String(a.id));
      const statsB = direct.get(String(b.id));
      // 1. Victorias en enfrentamientos directos.
      if (statsA.wins !== statsB.wins) return statsB.wins - statsA.wins;
      // 2. Diferencia de puntos en enfrentamientos directos.
      const directDiffA = statsA.pointsFor - statsA.pointsAgainst;
      const directDiffB = statsB.pointsFor - statsB.pointsAgainst;
      if (directDiffA !== directDiffB) return directDiffB - directDiffA;
      // 3. Puntos a favor en enfrentamientos directos.
      if (statsA.pointsFor !== statsB.pointsFor) return statsB.pointsFor - statsA.pointsFor;
      // 4. Diferencia de puntos general.
      const diffA = Number(a.difference ?? a.diff ?? 0);
      const diffB = Number(b.difference ?? b.diff ?? 0);
      if (diffA !== diffB) return diffB - diffA;
      // 5. Puntos a favor generales.
      const pointsA = Number(a.pointsFor ?? 0);
      const pointsB = Number(b.pointsFor ?? 0);
      if (pointsA !== pointsB) return pointsB - pointsA;
      // 6. Sorteo reproducible como último recurso.
      return lotteryKey(`${seasonKey}|${groupKey}|${a.id}`) -
        lotteryKey(`${seasonKey}|${groupKey}|${b.id}`);
    });

    result.push(...group);
    start = end;
  }
  return result;
}
