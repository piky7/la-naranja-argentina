const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const fixtureDefault = require("../data/lab/labSchedule.json");
const { isAdministrativeForfeit } = require("./lab-match-classification.cjs");
const { fetchOfficialPage } = require("./sync-lab-boxscores.cjs");
const { mergeHistory } = require("./merge-lab-boxscore-history.cjs");

async function correctLabBoxscore({
  matchId,
  reason,
  authority,
  reference,
  fixture = fixtureDefault,
  historyPath = path.join(__dirname, "../data/lab/labBoxscores.json"),
  correctionAuditPath = path.join(__dirname, "../data/lab/labBoxscoreCorrections.json"),
  fetchPage = fetchOfficialPage,
  rebuildDerived = true
}) {
  const id = String(matchId || "").trim();
  const correctionReason = String(reason || "").trim();
  const correctionAuthority = String(authority || "").trim();
  const correctionReference = String(reference || "").trim();\n  const correctionAuthority = String(authority || "").trim();\n  const correctionReference = String(reference || "").trim();
  if (!id) throw new Error("Falta --match=<ID>.");
  if (!correctionReason) throw new Error("La corrección requiere --reason con el motivo oficial.");
  if (!correctionAuthority) throw new Error("La corrección requiere --authority con el organismo que publicó la rectificación.");
  if (!correctionReference) throw new Error("La corrección requiere --reference con el enlace o identificador de la fuente oficial.");\n  if (!correctionAuthority) throw new Error("La corrección requiere --authority con la fuente que autorizó la rectificación.");\n  if (!correctionReference) throw new Error("La corrección requiere --reference con la URL o referencia oficial.");
  const match = (fixture.matches || []).find(item => String(item.id) === id);
  if (!match) throw new Error("El partido no existe en el fixture LAB vigente: " + id);
  if (isAdministrativeForfeit(match)) throw new Error("No se puede corregir un boxscore de un partido administrativo.");

  const result = await fetchPage(match);
  if (!result?.final) throw new Error("La fuente oficial no confirma que el partido esté finalizado.");
  if (result.reason) throw new Error("La planilla oficial no está completa: " + result.reason);
  if (!Array.isArray(result.players) || !result.players.length ||
      !result.teamComparison?.home || !result.teamComparison?.away) {
    throw new Error("La nueva planilla no contiene estadísticas individuales y colectivas completas.");
  }

  const correctedBox = {
    matchId: id,
    status: "finished",
    officialStatus: result.statusText,
    date: match.date,
    season: match.season || fixture.season || "2026-2027",
    homeTeamId: result.homeTeamId,
    awayTeamId: result.awayTeamId,
    homeScore: result.homeScore,
    awayScore: result.awayScore,
    source: "Liga Nacional oficial",
    officialUrl: match.officialUrl,
    importedAt: new Date().toISOString(),
    players: result.players,
    teamComparison: result.teamComparison
  };

  const incomingPath = path.join(os.tmpdir(), "lab-boxscore-correction-" + process.pid + "-" + Date.now() + ".json");
  try {
    fs.writeFileSync(incomingPath, JSON.stringify({ [id]: correctedBox }) + "\n");
    const mergeResult = mergeHistory(historyPath, incomingPath, {
      allowCorrections: [id],
      reason: correctionReason,
      authority: correctionAuthority,
      reference: correctionReference,
      auditPath: correctionAuditPath
    });
    if (mergeResult.corrected !== 1) throw new Error("El merge no registró exactamente una corrección autorizada.");

    if (rebuildDerived) {
      const root = path.join(__dirname, "..");
      for (const script of [
        "publish-lab-results.cjs",
        "build-lab-rosters.cjs",
        "build-lab-boxscore-summary.cjs",
        "split-lab-boxscores.cjs"
      ]) execFileSync(process.execPath, [path.join(__dirname, script)], { cwd: root, stdio: "inherit" });
    }
    console.log("CORRECCIÓN OFICIAL LAB REGISTRADA", JSON.stringify({
      matchId: id,
      reason: correctionReason,
      auditPath: correctionAuditPath,
      previousAndReplacementSaved: true,
      derivedDataRebuilt: rebuildDerived
    }));
    return { matchId: id, mergeResult, correctedBox };
  } finally {
    if (fs.existsSync(incomingPath)) fs.unlinkSync(incomingPath);
  }
}

if (require.main === module) {
  const matchArg = process.argv.find(arg => arg.startsWith("--match="));
  const reasonArg = process.argv.find(arg => arg.startsWith("--reason="));\n  const authorityArg = process.argv.find(arg => arg.startsWith("--authority="));\n  const referenceArg = process.argv.find(arg => arg.startsWith("--reference="));
  correctLabBoxscore({
    matchId: matchArg?.slice("--match=".length),
    reason: reasonArg?.slice("--reason=".length)
  }).catch(error => {
    console.error("ERROR EN CORRECCIÓN OFICIAL LAB:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { correctLabBoxscore };
