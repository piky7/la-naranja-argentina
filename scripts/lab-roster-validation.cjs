const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");
const { isCompleteTeamComparison } = require("./build-lab-boxscore-summary.cjs");

function isUsableBox(box) {
  return Boolean(box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
    box.homeTeamId != null && box.awayTeamId != null &&
    box.teamComparison?.home && box.teamComparison?.away);
}

function isBoxscoreForMatch(match, box) {
  return Boolean(!isAdministrativeForfeit(match) && isUsableBox(box) &&
    String(box.date || "") === String(match?.date || "") &&
    Number(box.homeTeamId) === Number(match.homeTeam?.teamId) &&
    Number(box.awayTeamId) === Number(match.awayTeam?.teamId) &&
    box.homeScore != null && box.awayScore != null &&
    Number.isFinite(Number(box.homeScore)) && Number.isFinite(Number(box.awayScore)) &&
    !(Number(box.homeScore) === 0 && Number(box.awayScore) === 0) &&
    Number(box.homeScore) !== Number(box.awayScore) &&
    Number(box.homeScore) === Number(match.homeScore) &&
    Number(box.awayScore) === Number(match.awayScore));
}

module.exports = { isUsableBox, isBoxscoreForMatch };
