const fs = require("node:fs");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");
const fixturePath = "data/lab/labSchedule.json";
const boxesPath = "data/lab/labBoxscores.json";

function isValidBoxscoreForMatch(match, box) {
  return !isAdministrativeForfeit(match) &&
    String(box?.date || "") === String(match?.date || "") &&
    box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
    box.teamComparison?.home && box.teamComparison?.away &&
    Number(box.homeTeamId) === Number(match.homeTeam?.teamId) &&
    Number(box.awayTeamId) === Number(match.awayTeam?.teamId) &&
    box.homeScore != null && box.awayScore != null &&
    Number.isFinite(Number(box.homeScore)) && Number.isFinite(Number(box.awayScore)) &&
    Number(box.homeScore) !== Number(box.awayScore);
}

function publishResults(fixture, boxes) {
  const beforeMatches = JSON.stringify(fixture.matches);
  let published = 0;
  for (const match of fixture.matches) {
    const box = boxes[match.id];
    if (!isValidBoxscoreForMatch(match, box)) continue;
    if (match.status !== "finished" || Number(match.homeScore) !== Number(box.homeScore) ||
        Number(match.awayScore) !== Number(box.awayScore)) published++;
    match.homeScore = Number(box.homeScore);
    match.awayScore = Number(box.awayScore);
    match.status = "finished";
    match.statusSource = "official-final-and-complete-boxscore";
    match.boxscoreImportedAt = box.importedAt || null;
  }
  fixture.finished = fixture.matches.filter(match => match.status === "finished").length;
  fixture.pending = fixture.matches.length - fixture.finished;
  return { fixture, published, changed: JSON.stringify(fixture.matches) !== beforeMatches };
}

if (require.main === module) {
  const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  const boxes = fs.existsSync(boxesPath) && fs.readFileSync(boxesPath, "utf8").trim()
    ? JSON.parse(fs.readFileSync(boxesPath, "utf8")) : {};
  const result = publishResults(fixture, boxes);
  if (result.published > 0 || result.changed) {
    result.fixture.importedAt = new Date().toISOString();
    fs.writeFileSync(fixturePath, JSON.stringify(result.fixture, null, 2) + "\n");
  }
  console.log("PUBLICACIÓN DE RESULTADOS LAB", JSON.stringify({
    partidos: result.fixture.matches.length,
    finalesVerificados: result.fixture.finished,
    pendientes: result.fixture.pending,
    nuevosOActualizados: result.published
  }));
}

module.exports = { isValidBoxscoreForMatch, publishResults };
