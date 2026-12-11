const fs = require("node:fs");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");
const { isCompleteTeamComparison } = require("./build-lab-boxscore-summary.cjs");

function minutesPlayed(value) {
  const parts = String(value || "").trim().split(":").map(Number);
  if (parts.some(value => !Number.isFinite(value))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(value) || 0;
}

function validateLabStatistics({ fixture, summary, rosters, boxes, today }) {
  const finals = (fixture.matches || []).filter(match =>
    match.status === "finished" ||
    (match.status === "score_available" && String(match.date || "") < today)
  );
  const administrativeForfeits = finals.filter(isAdministrativeForfeit);
  const statisticalFinals = finals.filter(match => !isAdministrativeForfeit(match));
  const finalIds = new Set(finals.map(match => String(match.id)));
  const summaryIds = Object.keys(summary || {});
  const extra = summaryIds.filter(id => !finalIds.has(id));
  const missing = statisticalFinals.filter(match => !Object.prototype.hasOwnProperty.call(summary, String(match.id)));
  if (extra.length) throw new Error("El resumen LAB contiene partidos que no pertenecen al fixture final actual: " + extra.slice(0, 5).join(", "));
  if (missing.length) throw new Error("Hay partidos oficiales finalizados sin estadísticas históricas completas: " +
    missing.slice(0, 10).map(match => match.id).join(", "));
  if (summaryIds.length !== Number(rosters.matchedFixtureMatches)) {
    throw new Error("El resumen LAB y los planteles no coinciden: resumen=" + summaryIds.length +
      ", partidos vinculados=" + rosters.matchedFixtureMatches);
  }

  const fixtureById = new Map((fixture.matches || []).map(match => [String(match.id), match]));
  const usedSourceIds = new Set();
  const expectedPlayerStats = new Map();
  const playerStatFields = ["points","rebounds","offensiveRebounds","defensiveRebounds","assists","steals","turnovers","blocks","blocksReceived","fouls","foulsReceived","valuation","plusMinus"];
  const shotFields = ["twoPointers","threePointers","freeThrows"];
  const parseStat = value => {
    if (value == null || value === "" || typeof value === "boolean") return null;
    const parsed = typeof value === "number" ? value : Number(String(value).trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  };
  for (const matchId of summaryIds) {
    const match = fixtureById.get(String(matchId));
    const item = summary[matchId];
    if (!match || isAdministrativeForfeit(match)) throw new Error("Resumen asociado a un partido inexistente o administrativo: " + matchId);
    if (!isCompleteTeamComparison(item.teamComparison) || !Array.isArray(item.mvpPlayerIds)) {
      throw new Error("Resumen estadístico incompleto para el partido " + matchId);
    }
    const sourceId = String(item.sourceBoxscoreId || "");
    if (!sourceId || !Object.prototype.hasOwnProperty.call(boxes || {}, sourceId)) {
      throw new Error("El resumen apunta a un boxscore histórico inexistente: " + matchId + " -> " + sourceId);
    }
    if (usedSourceIds.has(sourceId)) throw new Error("Un mismo boxscore fue asignado a más de un partido: " + sourceId);
    usedSourceIds.add(sourceId);
    const box = boxes[sourceId];
    const homeId = Number(match.homeTeam?.teamId), awayId = Number(match.awayTeam?.teamId);
    if (box?.status !== "finished" || String(box.date || "") !== String(match.date || "") ||
        Number(box.homeTeamId) !== homeId || Number(box.awayTeamId) !== awayId ||
        Number(box.homeScore) !== Number(match.homeScore) || Number(box.awayScore) !== Number(match.awayScore)) {
      throw new Error("El boxscore histórico no corresponde a fecha, equipos y marcador del fixture: " + matchId + " -> " + sourceId);
    }
    if (!Array.isArray(box.players) || !box.players.length ||
        !isCompleteTeamComparison(box.teamComparison) ||
        JSON.stringify(box.teamComparison) !== JSON.stringify(item.teamComparison)) {
      throw new Error("El boxscore y la comparativa colectiva no corresponden al mismo origen: " + matchId);
    }
    const seenPlayers = new Set();
    const points = { home: 0, away: 0 };
    for (const player of box.players) {
      const playerTeamId = Number(player.teamId);
      const side = playerTeamId === homeId ? "home" : playerTeamId === awayId ? "away" : null;
      if (!side) throw new Error("Jugador de un tercer equipo en el boxscore " + matchId + ": " + player.id);
      const playerId = Number(player.id);
      if (!Number.isInteger(playerId) || playerId <= 0 || seenPlayers.has(playerTeamId + ":" + playerId)) {
        throw new Error("Jugador inválido o duplicado en el boxscore " + matchId + ": " + player.id);
      }
      const playerKey = playerTeamId + ":" + playerId;
      seenPlayers.add(playerKey);
      const seconds = minutesPlayed(player.minutes);
      if (seconds > 0) {
        const expected = expectedPlayerStats.get(playerKey) || {
          gamesPlayed: 0,
          totals: Object.fromEntries(playerStatFields.map(field => [field, 0])),
          samples: Object.fromEntries(playerStatFields.map(field => [field, 0])),
          shots: Object.fromEntries(shotFields.map(field => [field, { made: 0, attempted: 0, samples: 0 }]))
        };
        expected.gamesPlayed++;
        for (const field of playerStatFields) {
          const value = parseStat(player[field]);
          if (value == null) continue;
          expected.totals[field] += value;
          expected.samples[field]++;
        }
        for (const field of shotFields) {
          const made = parseStat(player[field]?.made);
          const attempted = parseStat(player[field]?.attempted);
          if (made == null || attempted == null || made < 0 || attempted < made) continue;
          expected.shots[field].made += made;
          expected.shots[field].attempted += attempted;
          expected.shots[field].samples++;
        }
        expectedPlayerStats.set(playerKey, expected);
      }
      if (player.points == null || player.points === "" || !Number.isInteger(Number(player.points)) || Number(player.points) < 0) {
        throw new Error("Puntos individuales inválidos en el boxscore " + matchId + ": " + player.id);
      }
      points[side] += Number(player.points);
    }
    if (points.home !== Number(match.homeScore) || points.away !== Number(match.awayScore)) {
      throw new Error("La suma de puntos individuales no coincide con el marcador del partido " + matchId);
    }
    if (!Array.isArray(item.mvpPlayerIds) || item.mvpPlayerIds.some(id => !Number.isInteger(Number(id)) || Number(id) <= 0)) {
      throw new Error("MVP inválido para el partido " + matchId);
    }
  }

  const administrativeIds = new Set(administrativeForfeits.map(match => String(match.id)));
  for (const team of Object.values(rosters.teams || {})) {
    for (const player of team.players || []) {
      const leaked = (player.games || []).find(game => administrativeIds.has(String(game.matchId)));
      if (leaked) throw new Error("Un partido administrativo contaminó el historial estadístico del jugador " +
        player.id + ": " + leaked.matchId);
    }
  }

  const rosterPlayerIds = new Set(Object.values(rosters.teams || {}).flatMap(team =>
    (team.players || []).map(player => Number(player.id))
  ));
  const mvpIds = new Set(summaryIds.flatMap(id => summary[id].mvpPlayerIds.map(Number)));
  const missingMvpPlayers = [...mvpIds].filter(id => !rosterPlayerIds.has(id));
  if (missingMvpPlayers.length) {
    throw new Error("Hay MVP que no están vinculados a ningún plantel LAB: " + missingMvpPlayers.slice(0, 10).join(", "));
  }
  for (const team of Object.values(rosters.teams || {})) {
    for (const player of team.players || []) {
      const playerGames = Array.isArray(player.games) ? player.games : [];
      const expectedGamesPlayed = playerGames.filter(game => minutesPlayed(game.minutes) > 0).length;
      if (!Number.isFinite(Number(player.gamesPlayed)) ||
          Number(player.gamesPlayed) !== expectedGamesPlayed ||
          Number(player.appearances || 0) !== playerGames.length) {
        throw new Error("PJ/apariciones no coinciden con los minutos históricos para el jugador " +
          player.id + " (" + player.name + "): PJ=" + player.gamesPlayed +
          ", esperados=" + expectedGamesPlayed + ", apariciones=" + playerGames.length);
      }
      const ids = playerGames.map(game => String(game.matchId));
      if (new Set(ids).size !== ids.length) {
        throw new Error("Partidos duplicados en el historial del jugador " + player.id);
      }
    }
  }
  const rosterByKey = new Map();
  for (const [teamId, team] of Object.entries(rosters.teams || {})) {
    for (const player of team.players || []) rosterByKey.set(Number(teamId) + ":" + Number(player.id), player);
  }
  const hasAggregateMetadata = [...rosterByKey.values()].some(player =>
    player.statSamples && player.totals && player.averages
  );
  if (hasAggregateMetadata) {
  for (const [key, expected] of expectedPlayerStats) {
    const player = rosterByKey.get(key);
    if (!player) throw new Error("Jugador con minutos en planilla oficial ausente del roster generado: " + key);
    if (Number(player.gamesPlayed) !== expected.gamesPlayed) throw new Error("PJ del roster no coincide con minutos positivos de planillas: " + key);
    for (const field of playerStatFields) {
      const samples = Number(player.statSamples?.[field] || 0);
      const total = Number(player.totals?.[field] || 0);
      const average = expected.samples[field] ? Number((expected.totals[field] / expected.samples[field]).toFixed(1)) : null;
      if (samples !== expected.samples[field] || total !== expected.totals[field] ||
          (average == null ? player.averages?.[field] != null : Number(player.averages?.[field]) !== average)) {
        throw new Error("Denominador, total o promedio individual desactualizado para " + field + " del jugador " + key);
      }
    }
    for (const field of shotFields) {
      const actual = player[field] || {};
      const wanted = expected.shots[field];
      const percentage = wanted.samples && wanted.attempted ? Number((100 * wanted.made / wanted.attempted).toFixed(1)) : null;
      const actualPercentage = field === "twoPointers" ? player.twoPointersPct : field === "threePointers" ? player.threePointersPct : player.freeThrowsPct;
      if (Number(actual.made || 0) !== wanted.made || Number(actual.attempted || 0) !== wanted.attempted ||
          Number(actual.samples || 0) !== wanted.samples ||
          (percentage == null ? actualPercentage != null : Number(actualPercentage) !== percentage)) {
        throw new Error("Totales, muestras o porcentaje de tiro desactualizados para " + field + " del jugador " + key);
      }
    }
  }
  for (const [key, player] of rosterByKey) {
    if (!expectedPlayerStats.has(key) && Number(player.gamesPlayed || 0) !== 0) {
      throw new Error("El roster registra PJ sin minutos positivos en las planillas oficiales: " + key);
    }
  }
  }
  return {
    finalesFixture: finals.length,
    partidosConEstadísticas: summaryIds.length,
    finalesSinBoxscore: missing.length,
    partidosAdministrativos: administrativeForfeits.length,
    jugadoresEnPlanteles: rosterPlayerIds.size,
    jugadoresConMVP: mvpIds.size,
    premiosMVP: [...mvpIds].reduce((sum, id) =>
      sum + summaryIds.reduce((n, matchId) => n + (summary[matchId].mvpPlayerIds.map(Number).includes(id) ? 1 : 0), 0), 0)
  };
}

if (require.main === module) {
  const fixture = JSON.parse(fs.readFileSync("data/lab/labSchedule.json", "utf8"));
  const summary = JSON.parse(fs.readFileSync("data/lab/labBoxscoreSummary.json", "utf8"));
  const rosters = JSON.parse(fs.readFileSync("data/lab/labRosters.json", "utf8"));
  const boxes = JSON.parse(fs.readFileSync("data/lab/labBoxscores.json", "utf8"));
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
  const result = validateLabStatistics({ fixture, summary, rosters, boxes, today });
  console.log("VALIDACIÓN ESTADÍSTICAS LAB", JSON.stringify(result));
}

module.exports = { validateLabStatistics };
