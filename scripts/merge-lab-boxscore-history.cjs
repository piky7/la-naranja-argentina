const fs = require("node:fs");
const path = require("node:path");

function isComplete(box) {
  return Boolean(box && box.status === "finished" &&
    Array.isArray(box.players) && box.players.length > 0 &&
    box.teamComparison?.home && box.teamComparison?.away);
}

function boxQuality(box) {
  if (!box || typeof box !== "object") return 0;
  let quality = 0;
  if (box.status === "finished") quality += 10;
  if (Array.isArray(box.players)) quality += Math.min(box.players.length, 30);
  if (box.players?.length) quality += 20;
  if (box.homeTeamId != null && box.awayTeamId != null) quality += 10;
  if (box.homeScore != null && box.awayScore != null) quality += 5;
  if (box.teamComparison?.home) quality += 15;
  if (box.teamComparison?.away) quality += 15;
  return quality;
}

function mergeHistory(existingPath, incomingPath, options = {}) {
  if (!fs.existsSync(incomingPath)) throw new Error("No existe el histórico LAB entrante: " + incomingPath);
  const incoming = JSON.parse(fs.readFileSync(incomingPath, "utf8"));
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    throw new Error("El histórico LAB entrante no es un objeto válido.");
  }

  const existing = fs.existsSync(existingPath)
    ? JSON.parse(fs.readFileSync(existingPath, "utf8"))
    : {};
  if (!existing || typeof existing !== "object" || Array.isArray(existing)) {
    throw new Error("El histórico LAB existente no es un objeto válido; se cancela para evitar pérdida de datos.");
  }

  // El histórico publicado es la fuente de verdad. Los IDs existentes son
  // inmutables: ni siquiera una planilla entrante completa puede reemplazarlos.
  const merged = { ...incoming, ...existing };
  let restored = 0;
  let protectedImmutable = 0;
  let preservedHigherQuality = 0;
  let corrected = 0;
  let added = 0;
  const correctionIds = new Set(options.allowCorrections || []);
  const correctionReason = String(options.reason || "").trim();
  const correctionAuditPath = options.auditPath || path.join(path.dirname(existingPath), "labBoxscoreCorrections.json");
  const correctionAudit = fs.existsSync(correctionAuditPath)
    ? JSON.parse(fs.readFileSync(correctionAuditPath, "utf8"))
    : [];
  if (!Array.isArray(correctionAudit)) throw new Error("El registro de correcciones LAB no es válido.");

  for (const [matchId, oldBox] of Object.entries(existing)) {
    if (!Object.prototype.hasOwnProperty.call(incoming, matchId)) {
      merged[matchId] = oldBox;
      restored++;
      continue;
    }
    const newBox = incoming[matchId];
    if (isComplete(oldBox)) {
      if (correctionIds.has(matchId)) {
        if (!correctionReason) throw new Error("Una corrección oficial requiere --correction-reason.");
        if (!isComplete(newBox)) throw new Error("La corrección oficial entrante no es un boxscore completo: " + matchId);
        merged[matchId] = newBox;
        correctionAudit.push({
          matchId,
          correctedAt: new Date().toISOString(),
          reason: correctionReason,
          previous: oldBox,
          replacement: newBox
        });
        corrected++;
      } else {
        merged[matchId] = oldBox;
        protectedImmutable++;
      }
    } else if (boxQuality(oldBox) >= boxQuality(newBox)) {
      merged[matchId] = oldBox;
      preservedHigherQuality++;
    } else {
      merged[matchId] = newBox;
    }
  }
  for (const matchId of Object.keys(incoming)) {
    if (!Object.prototype.hasOwnProperty.call(existing, matchId)) added++;
  }

  if (Object.keys(existing).length > 0 && Object.keys(merged).length < Object.keys(existing).length) {
    throw new Error("El merge reduciría el histórico LAB; publicación cancelada.");
  }
  for (const [matchId, oldBox] of Object.entries(existing)) {
    if (!Object.prototype.hasOwnProperty.call(merged, matchId)) {
      throw new Error("El merge eliminaría el partido histórico " + matchId + "; publicación cancelada.");
    }
    if (isComplete(oldBox) && !correctionIds.has(matchId) && JSON.stringify(merged[matchId]) !== JSON.stringify(oldBox)) {
      throw new Error("El merge intentó modificar el boxscore inmutable " + matchId + "; publicación cancelada.");
    }
  }

  fs.mkdirSync(path.dirname(existingPath), { recursive: true });
  const temporaryPath = existingPath + ".tmp";
  fs.writeFileSync(temporaryPath, JSON.stringify(merged) + "\n");
  fs.renameSync(temporaryPath, existingPath);
  if (corrected > 0) {
    const auditTemporaryPath = correctionAuditPath + ".tmp";
    fs.writeFileSync(auditTemporaryPath, JSON.stringify(correctionAudit, null, 2) + "\\n");
    fs.renameSync(auditTemporaryPath, correctionAuditPath);
  }

  const result = {
    previous: Object.keys(existing).length,
    incoming: Object.keys(incoming).length,
    final: Object.keys(merged).length,
    added,
    restored,
    protectedImmutable,
    preservedHigherQuality,
    corrected
  };
  console.log("HISTÓRICO LAB INMUTABLE", JSON.stringify(result));
  return result;
}

if (require.main === module) {
  const [existingPath, incomingPath] = process.argv.slice(2);
  if (!existingPath || !incomingPath) {
    console.error("Uso: node scripts/merge-lab-boxscore-history.cjs <histórico-actual> <histórico-entrante>");
    process.exit(2);
  }
  try {
    const allowCorrections = process.argv.filter(arg => arg.startsWith("--allow-correction="))
      .map(arg => arg.slice("--allow-correction=".length)).filter(Boolean);
    const reasonArg = process.argv.find(arg => arg.startsWith("--correction-reason="));
    const reason = reasonArg ? reasonArg.slice("--correction-reason=".length) : "";
    mergeHistory(path.resolve(existingPath), path.resolve(incomingPath), { allowCorrections, reason });
  } catch (error) {
    console.error("ERROR AL PROTEGER HISTÓRICO LAB:", error.message);
    process.exit(1);
  }
}

module.exports = { mergeHistory, isComplete, boxQuality };
