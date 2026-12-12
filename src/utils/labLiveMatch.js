const argentinaDate = timestamp => {
  if (!Number.isFinite(Number(timestamp))) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(Number(timestamp) * 1000));
};

export function findLabLiveMatch(match, liveMatches = []) {
  if (!match) return null;
  const byId = liveMatches.find(item =>
    item?.competition === "LAB" &&
    String(item.matchId ?? item.eventId ?? "").replace(/^LAB:/, "") === String(match.id)
  );
  if (byId) return byId;

  const homeId = String(match.homeTeam?.teamId ?? "");
  const awayId = String(match.awayTeam?.teamId ?? "");
  if (!homeId || !awayId) return null;

  const candidates = liveMatches.filter(item =>
    item?.competition === "LAB" &&
    String(item.homeTeamId ?? "") === homeId &&
    String(item.awayTeamId ?? "") === awayId &&
    (!argentinaDate(item.timestamp) || argentinaDate(item.timestamp) === match.date)
  );
  return candidates.length === 1 ? candidates[0] : null;
}

export function buildLabLiveById(matches = [], liveMatches = []) {
  const result = new Map();
  for (const match of matches) {
    const live = findLabLiveMatch(match, liveMatches);
    if (live) result.set(String(match.id), live);
  }
  return result;
}
