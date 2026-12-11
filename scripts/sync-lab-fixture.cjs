const fs = require("node:fs");
const path = require("node:path");
const { parseFixtureRows } = require("./parse-fixture-lab.cjs");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");

function argentinaToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function hasValidScore(match) {
  const home = Number(match?.homeScore), away = Number(match?.awayScore);
  return match?.homeScore != null && match?.awayScore != null &&
    Number.isFinite(home) && Number.isFinite(away) && !(home === 0 && away === 0) && home !== away;
}

function sameMatch(a, b) {
  return a?.date === b?.date &&
    Number(a?.homeTeam?.teamId) === Number(b?.homeTeam?.teamId) &&
    Number(a?.awayTeam?.teamId) === Number(b?.awayTeam?.teamId);
}

function findPreviousMatch(match, previousMatches) {
  const exact = previousMatches.find(old => old.id === match.id);
  if (exact) return exact;
  const candidates = previousMatches.filter(old => sameMatch(old, match));
  return candidates.length === 1 ? candidates[0] : null;
}

function preserveAdministrativeClassification(match, previousMatches) {
  const old = findPreviousMatch(match, previousMatches);
  if (old?.resultType !== "administrative_forfeit") return false;
  Object.assign(match, {
    resultType: old.resultType,
    ...(old.resultNote ? { resultNote: old.resultNote } : {}),
    ...(old.status ? { status: old.status } : {}),
    ...(old.homeScore != null ? { homeScore: old.homeScore } : {}),
    ...(old.awayScore != null ? { awayScore: old.awayScore } : {}),
    ...(old.statusSource ? { statusSource: old.statusSource } : {})
  });
  return true;
}

function preserveHistoricalResult(match, previousMatches, today = argentinaToday()) {
  if (hasValidScore(match)) return false;
  const byId = previousMatches.find(old => old.id === match.id && sameMatch(old, match));
  const candidates = byId ? [byId] : previousMatches.filter(old => sameMatch(old, match));
  if (candidates.length !== 1) return false;
  const old = candidates[0];
  const isVerifiedHistorical = old.status === "finished" ||
    (old.status === "score_available" && old.date < today);
  if (!isVerifiedHistorical || !hasValidScore(old)) return false;
  Object.assign(match, {
    homeScore: Number(old.homeScore),
    awayScore: Number(old.awayScore),
    status: old.status,
    statusSource: old.statusSource || "preserved-historical-official-score",
    ...(old.boxscoreImportedAt ? { boxscoreImportedAt: old.boxscoreImportedAt } : {})
  });
  return true;
}

const BASE = "https://www.laliganacional.com.ar";
const START = process.env.LAB_START_DATE || "2026-09-01";
const END = process.env.LAB_END_DATE || "2027-06-30";
const OUTPUT = process.env.LAB_OUTPUT || "data/lab/labSchedule.json";

async function main() {
  const url = new URL("/laligaargentina/fixture", BASE);
  url.searchParams.set("handler", "ProximosPartidos");
  url.searchParams.set("fechaInicio", START);
  url.searchParams.set("fechaFin", END);
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; LaNaranjaArgentina/1.0)",
      Accept: "text/html, */*",
      "X-Requested-With": "XMLHttpRequest",
      Referer: new URL("/laligaargentina/fixture", BASE).href,
    },
  });
  if (!response.ok) throw new Error(`Fixture LAB HTTP ${response.status}`);
  const html = await response.text();
  const matches = parseFixtureRows(html);
  if (!matches.length) throw new Error("La fuente oficial no devolvió partidos parseables.");

  const ids = new Set(matches.map(match => match.id));
  if (ids.size !== matches.length) throw new Error("Hay IDs de partidos duplicados.");
  const invalid = matches.filter(match =>
    !match.id || !match.date || !match.homeTeam?.teamId || !match.awayTeam?.teamId ||
    match.homeTeam.teamId === match.awayTeam.teamId
  );
  if (invalid.length) throw new Error(`Partidos incompletos: ${invalid.length}`);

  // Conservar resultados ya validados por boxscore aunque el fixture oficial vuelva a mostrar 0-0.
  const existingPath = OUTPUT;
  const boxesPath = path.join(__dirname, "../data/lab/labBoxscores.json");
  const boxes = fs.existsSync(boxesPath) && fs.readFileSync(boxesPath, "utf8").trim()
    ? JSON.parse(fs.readFileSync(boxesPath, "utf8")) : {};
  const previous = fs.existsSync(existingPath) && fs.readFileSync(existingPath, "utf8").trim()
    ? JSON.parse(fs.readFileSync(existingPath, "utf8")) : null;
  const previousMatches = previous?.matches || [];
  let preservedHistorical = 0;
  let preservedAdministrative = 0;
  for (const match of matches) {
    const box = boxes[match.id];
    // La fuente puede regenerar el ID de un partido. Para los resultados
    // administrativos, usar ID exacto o una única coincidencia por fecha/equipos.
    if (preserveAdministrativeClassification(match, previousMatches)) preservedAdministrative++;
    const valid = !isAdministrativeForfeit(match) && box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
      box.teamComparison?.home && box.teamComparison?.away &&
      Number(box.homeTeamId) === Number(match.homeTeam.teamId) &&
      Number(box.awayTeamId) === Number(match.awayTeam.teamId) &&
      box.homeScore != null && box.awayScore != null &&
      Number.isFinite(Number(box.homeScore)) && Number.isFinite(Number(box.awayScore)) &&
      !(Number(box.homeScore) === 0 && Number(box.awayScore) === 0) &&
      Number(box.homeScore) !== Number(box.awayScore);
    if (valid) {
      match.homeScore = Number(box.homeScore);
      match.awayScore = Number(box.awayScore);
      match.status = "finished";
      match.statusSource = "official-final-and-complete-boxscore";
      match.boxscoreImportedAt = box.importedAt || null;
    } else if (preserveHistoricalResult(match, previousMatches)) {
      preservedHistorical++;
    }
  }

  const report = {
    competition: "Liga Argentina",
    season: "2026-2027",
    source: "Liga Nacional oficial",
    sourceUrl: url.href,
    importedAt: new Date().toISOString(),
    range: { start: START, end: END },
    total: matches.length,
    teams: [...new Map(matches.flatMap(m => [m.homeTeam, m.awayTeam]).map(t => [t.teamId, t])).values()]
      .sort((a, b) => a.name.localeCompare(b.name, "es")),
    matches,
  };

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({
    output: OUTPUT, total: report.total, teams: report.teams.length,
    withScore: matches.filter(m => m.homeScore !== null && m.awayScore !== null).length,
    upcoming: matches.filter(m => m.homeScore === null && m.awayScore === null).length,
    partial: matches.filter(m => m.status === "needs_review").length,
    preservedHistorical, preservedAdministrative,
  }, null, 2));
}
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { hasValidScore, sameMatch, findPreviousMatch, preserveAdministrativeClassification, preserveHistoricalResult, isAdministrativeForfeit };
