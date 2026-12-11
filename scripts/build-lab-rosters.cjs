const fs = require("node:fs");
const path = require("node:path");
const { isUsableBox, isBoxscoreForMatch } = require("./lab-roster-validation.cjs");
const { parseOfficialStatValue } = require("./official-stat-value.cjs");
const fixture = require("../data/lab/labSchedule.json");
const boxPath = path.join(__dirname, "../data/lab/labBoxscores.json");
const outPath = path.join(__dirname, "../data/lab/labRosters.json");
const boxes = fs.existsSync(boxPath) && fs.readFileSync(boxPath, "utf8").trim()
  ? JSON.parse(fs.readFileSync(boxPath, "utf8")) : {};
const teamInfo = new Map(fixture.teams.map(t => [Number(t.teamId), t]));
const teams = new Map();
const toSeconds = value => {
  const text = value == null ? "" : String(value).trim();
  if (!text) return null;
  const parts = text.split(":").map(Number);
  if (parts.some(part => !Number.isFinite(part) || part < 0)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  const numeric = Number(text);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
};
const fmt = seconds => {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h ? `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` : `${m}:${String(s).padStart(2,"0")}`;
};
const fields = ["points","rebounds","offensiveRebounds","defensiveRebounds","assists","steals","turnovers","blocks","blocksReceived","fouls","foulsReceived","valuation","plusMinus"];

const scoreKey = match => [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId),
  Number(match.awayTeamId ?? match.awayTeam?.teamId), Number(match.homeScore), Number(match.awayScore)].join("|");
const teamsDateKey = match => [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId),
  Number(match.awayTeamId ?? match.awayTeam?.teamId)].join("|");
const boxesByScore = new Map(), boxesByTeamsDate = new Map();
for (const [id, box] of Object.entries(boxes)) {
  if (!box?.date || box.homeTeamId == null || box.awayTeamId == null) continue;
  for (const [map, key] of [[boxesByScore, scoreKey(box)], [boxesByTeamsDate, teamsDateKey(box)]]) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push([id, box]);
  }
}
// El proveedor puede conservar varias capturas oficiales del mismo partido con
// IDs distintos. No descartarlas por ambigüedad: elegir la planilla más completa
// y, ante igualdad, la importación más reciente.
function selectBestBox(candidates) {
  return [...(candidates || [])].sort((a, b) => {
    const boxA = a[1], boxB = b[1];
    const score = box => (isUsableBox(box) ? 100000 : 0) +
      (box?.teamComparison?.home && box?.teamComparison?.away ? 10000 : 0) +
      (Array.isArray(box?.players) ? box.players.length : 0);
    const quality = score(boxB) - score(boxA);
    if (quality) return quality;
    const imported = String(boxB?.importedAt || "").localeCompare(String(boxA?.importedAt || ""));
    return imported || String(a[0]).localeCompare(String(b[0]));
  })[0] || null;
}

const argentinaToday = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());
const countedMatches = new Set();
const usedBoxIds = new Set();

for (const match of fixture.matches) {
  const finalByStatus = match.status === "finished" ||
    (match.status === "score_available" && String(match.date || "") < argentinaToday);
  const hasValidScore = match.homeScore != null && match.awayScore != null &&
    Number.isFinite(Number(match.homeScore)) && Number.isFinite(Number(match.awayScore)) &&
    !(Number(match.homeScore) === 0 && Number(match.awayScore) === 0);
  if (!finalByStatus || !hasValidScore || countedMatches.has(String(match.id))) continue;

  let selected = boxes[match.id] ? [match.id, boxes[match.id]] : null;
  if (!selected || !isBoxscoreForMatch(match, selected[1]) || usedBoxIds.has(selected[0])) {
    const exact = boxesByScore.get(scoreKey(match)) || [];
    const candidates = exact.length
      ? exact
      : (boxesByTeamsDate.get(teamsDateKey(match)) || []).filter(([, candidate]) =>
          Number(candidate.homeScore) === Number(match.homeScore) &&
          Number(candidate.awayScore) === Number(match.awayScore)
        );
    selected = selectBestBox(candidates.filter(([sourceId, candidate]) =>
      !usedBoxIds.has(sourceId) && isBoxscoreForMatch(match, candidate)
    ));
  }
  if (!selected || usedBoxIds.has(selected[0]) || !isBoxscoreForMatch(match, selected[1])) continue;
  const [sourceBoxId, box] = selected;
  usedBoxIds.add(sourceBoxId);

  countedMatches.add(String(match.id));
  const seenPlayers = new Set();
  for (const p of box.players) {
    const teamId = Number(p.teamId), playerId = Number(p.id);
    if (!teamInfo.has(teamId) || !playerId) continue;
    const appearanceKey = `${teamId}:${playerId}`;
    if (seenPlayers.has(appearanceKey)) continue;
    seenPlayers.add(appearanceKey);
    if (!teams.has(teamId)) teams.set(teamId, new Map());
    const roster = teams.get(teamId);
    if (!roster.has(playerId)) roster.set(playerId, {
      id: playerId, teamId, name: p.name, number: p.number, appearances: 0, gamesPlayed: 0,
      totalSeconds: 0, lastSeen: box.date, games: [],
      totals: Object.fromEntries(fields.map(k=>[k,0])),
      statSamples: Object.fromEntries(fields.map(k=>[k,0])),
      twoPointers:{made:0,attempted:0,samples:0},threePointers:{made:0,attempted:0,samples:0},freeThrows:{made:0,attempted:0,samples:0}
    });
    const player = roster.get(playerId);
    player.appearances++;
    const seconds = toSeconds(p.minutes);
    player.totalSeconds += seconds ?? 0;
    if (seconds != null && seconds > 0) player.gamesPlayed++;
    if (box.date >= player.lastSeen) { player.lastSeen = box.date; player.name = p.name; player.number = p.number; }
    player.games.push({matchId:String(match.id),sourceMatchId:box.matchId || null,date:box.date,minutes:p.minutes,points:p.points});
    for (const key of fields) {
      const value = p[key];
      // Los promedios individuales deben usar solo partidos realmente disputados.
      // Las filas con 00:00 son jugadores convocados que no ingresaron (DNP).
      const statValue = parseOfficialStatValue(value);
      if (seconds != null && seconds > 0 && statValue != null) {
        player.totals[key] += statValue;
        player.statSamples[key]++;
      }
    }
    for (const key of ["twoPointers","threePointers","freeThrows"]) {
      const made = p[key]?.made, attempted = p[key]?.attempted;
      const madeValue = parseOfficialStatValue(made), attemptedValue = parseOfficialStatValue(attempted);
      if (seconds != null && seconds > 0 && madeValue != null && attemptedValue != null) {
        player[key].made += madeValue;
        player[key].attempted += attemptedValue;
        player[key].samples++;
      }
    }
  }
}
const result = {
  source: "Planillas oficiales de partidos importadas en LNA",
  generatedAt: new Date().toISOString(),
  boxscoresCount: Object.keys(boxes).length,
  matchedFixtureMatches: countedMatches.size,
  teams: Object.fromEntries([...teamInfo.entries()].map(([id, info]) => {
    const players = [...(teams.get(id)?.values() || [])].map(p => {
      const avg = Object.fromEntries(fields.map(k => [k, p.statSamples[k] ? +(p.totals[k]/p.statSamples[k]).toFixed(1) : null]));
      return {...p, minutesTotal:fmt(p.totalSeconds), minutesAverage:fmt(p.gamesPlayed ? p.totalSeconds/p.gamesPlayed : 0), averages:avg,
        threePointersMade:p.threePointers.made,
        twoPointersPct:p.twoPointers.samples && p.twoPointers.attempted?+(100*p.twoPointers.made/p.twoPointers.attempted).toFixed(1):null,
        threePointersPct:p.threePointers.samples && p.threePointers.attempted?+(100*p.threePointers.made/p.threePointers.attempted).toFixed(1):null,
        freeThrowsPct:p.freeThrows.samples && p.freeThrows.attempted?+(100*p.freeThrows.made/p.freeThrows.attempted).toFixed(1):null
      };
    }).sort((a,b)=>b.gamesPlayed-a.gamesPlayed || b.totals.points-a.totals.points || a.name.localeCompare(b.name,"es"));
    return [id,{teamId:id,name:info.name,clubId:info.clubId,crestUrl:info.crestUrl,url:info.url,playersCount:players.length,players}];
  }))
};
fs.writeFileSync(outPath, JSON.stringify(result,null,2)+"\n");
console.log("PLANTELES GENERADOS", JSON.stringify({boxscores:result.boxscoresCount,partidosVinculados:result.matchedFixtureMatches,equipos:Object.keys(result.teams).length,jugadoresDetectados:Object.values(result.teams).reduce((n,t)=>n+t.playersCount,0)}));
