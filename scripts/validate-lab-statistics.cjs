const fs = require("node:fs");

const fixture = JSON.parse(fs.readFileSync("data/lab/labSchedule.json", "utf8"));
const summary = JSON.parse(fs.readFileSync("data/lab/labBoxscoreSummary.json", "utf8"));
const rosters = JSON.parse(fs.readFileSync("data/lab/labRosters.json", "utf8"));
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());

const finals = (fixture.matches || []).filter(match =>
  match.status === "finished" ||
  (match.status === "score_available" && String(match.date || "") < today)
);
// Partido suspendido y resuelto administrativamente 0-20: no genera boxscore,
// PJ, estadísticas individuales ni MVP. Se controla aparte como resultado administrativo.
const administrativeForfeits = finals.filter(match =>
  String(match.id) === "v2f_bwhOOdRiiHL0uH5zZMJGg9HXOXqbIV4xpNBHaRMJX847knse8n5w==" &&
  Number(match.homeScore) === 0 && Number(match.awayScore) === 20
);
const statisticalFinals = finals.filter(match => !administrativeForfeits.includes(match));
const finalIds = new Set(finals.map(match => String(match.id)));
const summaryIds = Object.keys(summary || {});
const extra = summaryIds.filter(id => !finalIds.has(id));
const missing = statisticalFinals.filter(match => !Object.prototype.hasOwnProperty.call(summary, String(match.id)));
if (extra.length) throw new Error("El resumen LAB contiene partidos que no pertenecen al fixture final actual: " + extra.slice(0, 5).join(", "));
if (summaryIds.length !== Number(rosters.matchedFixtureMatches)) {
  throw new Error("El resumen LAB y los planteles no coinciden: resumen=" + summaryIds.length +
    ", partidos vinculados=" + rosters.matchedFixtureMatches);
}
for (const match of statisticalFinals) {
  const item = summary[String(match.id)];
  if (!item) continue; // Un final sin boxscore se informa en el resumen, no se inventan estadísticas.
  if (!item.teamComparison?.home || !item.teamComparison?.away || !Array.isArray(item.mvpPlayerIds)) {
    throw new Error("Resumen estadístico incompleto para el partido " + match.id);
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
    if (!Number.isFinite(Number(player.gamesPlayed)) || Number(player.gamesPlayed) < 0 ||
        Number(player.gamesPlayed) > Number(player.appearances || 0)) {
      throw new Error("PJ inválidos para el jugador " + player.id + " (" + player.name + ")");
    }
    const ids = (player.games || []).map(game => String(game.matchId));
    if (new Set(ids).size !== ids.length) {
      throw new Error("Partidos duplicados en el historial del jugador " + player.id);
    }
  }
}
console.log("VALIDACIÓN ESTADÍSTICAS LAB", JSON.stringify({
  finalesFixture: finals.length,
  partidosConEstadísticas: summaryIds.length,
  finalesSinBoxscore: missing.length,
  jugadoresEnPlanteles: rosterPlayerIds.size,
  jugadoresConMVP: mvpIds.size,
  premiosMVP: [...mvpIds].reduce((sum, id) => sum +
    summaryIds.reduce((n, matchId) => n + (summary[matchId].mvpPlayerIds.map(Number).includes(id) ? 1 : 0), 0), 0)
}));
