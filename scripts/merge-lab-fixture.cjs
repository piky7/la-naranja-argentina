const fs = require("node:fs");
const path = require("node:path");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");

function hasValidScore(match) {
  const home = Number(match?.homeScore), away = Number(match?.awayScore);
  return match?.homeScore != null && match?.awayScore != null &&
    Number.isFinite(home) && Number.isFinite(away) && !(home === 0 && away === 0) && home !== away;
}

function sameMatch(a, b) {
  return String(a?.date || "") === String(b?.date || "") &&
    Number(a?.homeTeam?.teamId ?? a?.homeTeamId) === Number(b?.homeTeam?.teamId ?? b?.homeTeamId) &&
    Number(a?.awayTeam?.teamId ?? a?.awayTeamId) === Number(b?.awayTeam?.teamId ?? b?.awayTeamId);
}

function findExistingMatch(sourceMatch, existingMatches, existingById) {
  const exact = existingById.get(String(sourceMatch.id));
  if (exact) return exact;
  const candidates = existingMatches.filter(old => sameMatch(old, sourceMatch));
  return candidates.length === 1 ? candidates[0] : null;
}

function isVerifiedHistorical(match, today) {
  return hasValidScore(match) && (
    match.status === "finished" ||
    (match.status === "score_available" && String(match.date || "") < today)
  );
}

function isCompleteBox(box) {
  return box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
    box.teamComparison?.home && box.teamComparison?.away &&
    box.homeScore != null && box.awayScore != null &&
    Number.isFinite(Number(box.homeScore)) && Number.isFinite(Number(box.awayScore)) &&
    Number(box.homeScore) !== Number(box.awayScore);
}

function mergeFixture(existing, incoming, boxes = {}, today = new Date().toISOString().slice(0, 10)) {
  if (!existing || !Array.isArray(existing.matches) || !Array.isArray(existing.teams)) {
    throw new Error("Fixture LAB vigente inválido.");
  }
  if (!incoming || !Array.isArray(incoming.matches) || !Array.isArray(incoming.teams)) {
    throw new Error("Fixture LAB entrante inválido.");
  }
  if (!boxes || typeof boxes !== "object" || Array.isArray(boxes)) {
    throw new Error("Histórico de boxscores LAB inválido.");
  }
  const existingById = new Map(existing.matches.map(match => [String(match.id), match]));
  if (existingById.size !== existing.matches.length) throw new Error("El fixture vigente contiene IDs duplicados.");
  const incomingIds = new Set(incoming.matches.map(match => String(match.id)));
  if (incomingIds.size !== incoming.matches.length) throw new Error("El fixture entrante contiene IDs duplicados.");

  let preservedHistorical = 0, preservedAdministrative = 0, appliedBoxscores = 0, restoredMissing = 0;
  const matches = incoming.matches.map(sourceMatch => {
    const id = String(sourceMatch.id);
    const old = findExistingMatch(sourceMatch, existing.matches, existingById);
    const next = { ...(old || {}), ...sourceMatch };
    if (old?.resultType === "administrative_forfeit") {
      next.resultType = old.resultType;
      if (old.resultNote) next.resultNote = old.resultNote;
      if (old.status) next.status = old.status;
      if (old.homeScore != null) next.homeScore = old.homeScore;
      if (old.awayScore != null) next.awayScore = old.awayScore;
      preservedAdministrative++;
      return next;
    }

    const box = boxes[id];
    const boxMatchesFixture = isCompleteBox(box) &&
      String(box.date || "") === String(sourceMatch.date || "") &&
      Number(box.homeTeamId) === Number(sourceMatch.homeTeam?.teamId) &&
      Number(box.awayTeamId) === Number(sourceMatch.awayTeam?.teamId);
    if (boxMatchesFixture) {
      next.homeScore = Number(box.homeScore);
      next.awayScore = Number(box.awayScore);
      next.status = "finished";
      next.statusSource = "official-final-and-complete-boxscore";
      next.boxscoreImportedAt = box.importedAt || null;
      appliedBoxscores++;
      return next;
    }

    if (old && sameMatch(old, sourceMatch) && isVerifiedHistorical(old, today)) {
      if (!hasValidScore(sourceMatch) ||
          Number(sourceMatch.homeScore) !== Number(old.homeScore) ||
          Number(sourceMatch.awayScore) !== Number(old.awayScore) ||
          sourceMatch.status !== old.status) {
        next.homeScore = Number(old.homeScore);
        next.awayScore = Number(old.awayScore);
        next.status = old.status;
        next.statusSource = old.statusSource || "preserved-historical-official-score";
        if (old.boxscoreImportedAt) next.boxscoreImportedAt = old.boxscoreImportedAt;
        preservedHistorical++;
      }
    }
    return next;
  });

  for (const old of existing.matches) {
    const id = String(old.id);
    const hasEquivalentIncoming = incoming.matches.some(sourceMatch => sameMatch(old, sourceMatch));
    if (!incomingIds.has(id) && !hasEquivalentIncoming && (isAdministrativeForfeit(old) || isVerifiedHistorical(old, today))) {
      matches.push(old);
      restoredMissing++;
    }
  }

  const teamsById = new Map();
  for (const team of [...existing.teams, ...incoming.teams]) {
    const id = Number(team.teamId);
    if (!Number.isFinite(id)) continue;
    teamsById.set(id, { ...(teamsById.get(id) || {}), ...team });
  }
  const result = {
    ...existing,
    ...incoming,
    teams: [...teamsById.values()].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "es")),
    matches,
    total: matches.length,
    finished: matches.filter(match => match.status === "finished").length,
    pending: matches.filter(match => match.status !== "finished").length
  };
  return {
    fixture: result,
    stats: {
      existing: existing.matches.length, incoming: incoming.matches.length, final: matches.length,
      preservedHistorical, preservedAdministrative, appliedBoxscores, restoredMissing
    }
  };
}

function mergeFixtureFiles(existingPath, incomingPath, boxesPath, outputPath = existingPath) {
  const existing = JSON.parse(fs.readFileSync(existingPath, "utf8"));
  const incoming = JSON.parse(fs.readFileSync(incomingPath, "utf8"));
  const boxes = JSON.parse(fs.readFileSync(boxesPath, "utf8"));
  const { fixture, stats } = mergeFixture(existing, incoming, boxes);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const temporary = outputPath + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(fixture, null, 2) + "\n");
  fs.renameSync(temporary, outputPath);
  console.log("FIXTURE LAB FUSIONADO CON HISTÓRICOS PROTEGIDOS", JSON.stringify(stats));
  return { fixture, stats };
}

if (require.main === module) {
  const [existing, incoming, boxes, output] = process.argv.slice(2);
  if (!existing || !incoming || !boxes) {
    console.error("Uso: node scripts/merge-lab-fixture.cjs <fixture-actual> <fixture-entrante> <boxscores> [salida]");
    process.exit(2);
  }
  try { mergeFixtureFiles(path.resolve(existing), path.resolve(incoming), path.resolve(boxes), output ? path.resolve(output) : path.resolve(existing)); }
  catch (error) { console.error("ERROR AL FUSIONAR FIXTURE LAB:", error.message); process.exit(1); }
}

module.exports = { hasValidScore, sameMatch, findExistingMatch, isVerifiedHistorical, isCompleteBox, mergeFixture, mergeFixtureFiles };
