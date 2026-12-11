const fs = require("node:fs");
const path = require("node:path");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");

function minutesPlayed(value) {
  const parts = String(value || "").trim().split(":").map(Number);
  if (parts.some(v => !Number.isFinite(v))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(value) || 0;
}

const TEAM_TOTAL_KEYS = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
const SHOOTING_KEYS = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];

function isCompleteComparisonRow(row) {
  if (!row || typeof row !== "object") return false;
  return TEAM_TOTAL_KEYS.every(key => Number.isInteger(row[key]) && row[key] >= 0) &&
    SHOOTING_KEYS.every(key => {
      const shot = row[key];
      if (!shot || !Number.isInteger(shot.made) || !Number.isInteger(shot.attempted) ||
          !Number.isFinite(shot.percentage) || shot.made < 0 || shot.attempted < shot.made ||
          shot.percentage < 0 || shot.percentage > 100) return false;
      if (shot.attempted === 0) return shot.made === 0 && shot.percentage === 0;
      return Math.abs(shot.percentage - 100 * shot.made / shot.attempted) <= 1;
    });
}

function isCompleteTeamComparison(comparison) {
  return Boolean(comparison && isCompleteComparisonRow(comparison.home) &&
    isCompleteComparisonRow(comparison.away));
}

function isUsableBox(box) {
  return box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
    box.homeTeamId != null && box.awayTeamId != null &&
    isCompleteTeamComparison(box.teamComparison);
}
const scoreKey = match => [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId),
  Number(match.awayTeamId ?? match.awayTeam?.teamId), Number(match.homeScore), Number(match.awayScore)].join("|");
const teamsDateKey = match => [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId),
  Number(match.awayTeamId ?? match.awayTeam?.teamId)].join("|");

function selectBestBox(candidates) {
  return [...(candidates || [])].sort((a, b) => {
    const boxA = a[1], boxB = b[1];
    const quality = box => (isUsableBox(box) ? 100000 : 0) +
      (box?.teamComparison?.home && box?.teamComparison?.away ? 10000 : 0) +
      (Array.isArray(box?.players) ? box.players.length : 0);
    const qualityDiff = quality(boxB) - quality(boxA);
    if (qualityDiff) return qualityDiff;
    return String(boxB?.importedAt || "").localeCompare(String(boxA?.importedAt || "")) ||
      String(a[0]).localeCompare(String(b[0]));
  })[0] || null;
}

function buildSummary(sourceFile, outputFile, fixtureFile = path.join(__dirname, "../data/lab/labSchedule.json")) {
  const boxes = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
  const fixture = JSON.parse(fs.readFileSync(fixtureFile, "utf8"));
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
  const byScore = new Map(), byTeamsDate = new Map();
  for (const [id, box] of Object.entries(boxes || {})) {
    if (!box?.date || box.homeTeamId == null || box.awayTeamId == null) continue;
    for (const [map, key] of [[byScore, scoreKey(box)], [byTeamsDate, teamsDateKey(box)]]) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push([id, box]);
    }
  }

  const summary = {};
  const usedBoxIds = new Set();
  let matched = 0;
  let missing = 0;
  for (const match of (fixture.matches || [])) {
    if (!match?.id || !match.homeTeam?.teamId || !match.awayTeam?.teamId || isAdministrativeForfeit(match)) continue;
    if (String(match.season || fixture.season) !== String(fixture.season)) continue;
    const finalByStatus = match.status === "finished" ||
      (match.status === "score_available" && String(match.date || "") < today);
    const validScore = match.homeScore != null && match.awayScore != null &&
      Number.isFinite(Number(match.homeScore)) && Number.isFinite(Number(match.awayScore)) &&
      !(Number(match.homeScore) === 0 && Number(match.awayScore) === 0);
    if (!finalByStatus || !validScore) continue;

    let selected = boxes[match.id] && isUsableBox(boxes[match.id]) &&
      String(boxes[match.id].date || "") === String(match.date || "") &&
      Number(boxes[match.id].homeTeamId) === Number(match.homeTeam.teamId) &&
      Number(boxes[match.id].awayTeamId) === Number(match.awayTeam.teamId) &&
      Number(boxes[match.id].homeScore) === Number(match.homeScore) &&
      Number(boxes[match.id].awayScore) === Number(match.awayScore)
      ? [match.id, boxes[match.id]] : null;
    if (!selected) {
      const exact = byScore.get(scoreKey(match)) || [];
      const candidates = exact.length ? exact :
        (byTeamsDate.get(teamsDateKey(match)) || []).filter(([, box]) =>
          Number(box.homeScore) === Number(match.homeScore) &&
          Number(box.awayScore) === Number(match.awayScore));
      selected = selectBestBox(candidates.filter(([id, box]) => !usedBoxIds.has(id) && isUsableBox(box)));
    }
    if (!selected || !isUsableBox(selected[1]) || usedBoxIds.has(selected[0])) { missing++; continue; }
    const [sourceId, box] = selected;
    if (usedBoxIds.has(sourceId)) { missing++; continue; }
    if (Number(box.homeTeamId) !== Number(match.homeTeam.teamId) ||
        Number(box.awayTeamId) !== Number(match.awayTeam.teamId) ||
        Number(box.homeScore) !== Number(match.homeScore) ||
        Number(box.awayScore) !== Number(match.awayScore)) { missing++; continue; }
    usedBoxIds.add(sourceId);
    matched++;

    const eligible = box.players.filter(player =>
      minutesPlayed(player.minutes) > 0 && player.id != null &&
      Number(player.id) > 0 && Number.isFinite(Number(player.valuation))
    );
    let mvpPlayerIds = [];
    if (eligible.length) {
      const best = Math.max(...eligible.map(player => Number(player.valuation)));
      mvpPlayerIds = [...new Set(eligible
        .filter(player => Number(player.valuation) === best)
        .map(player => Number(player.id)))];
    }
    summary[String(match.id)] = {
      sourceBoxscoreId: String(sourceId),
      teamComparison: box.teamComparison,
      mvpPlayerIds
    };
  }

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(summary) + "\n");
  const bytes = fs.statSync(outputFile).size;
  console.log("RESUMEN COMPACTO LAB", JSON.stringify({
    partidosFixtureFinales: matched + missing,
    partidosConBoxscore: matched,
    partidosSinBoxscore: missing,
    bytes,
    jugadoresMVP: Object.values(summary).reduce((sum, item) => sum + item.mvpPlayerIds.length, 0)
  }));
  return summary;
}

if (require.main === module) {
  buildSummary(
    path.join(__dirname, "../data/lab/labBoxscores.json"),
    path.join(__dirname, "../data/lab/labBoxscoreSummary.json")
  );
}
module.exports = { buildSummary, isUsableBox, isCompleteComparisonRow, isCompleteTeamComparison, selectBestBox };
