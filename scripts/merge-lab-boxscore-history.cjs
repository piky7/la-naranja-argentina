const fs = require("node:fs");
const path = require("node:path");
const { isCompleteTeamComparison } = require("./build-lab-boxscore-summary.cjs");

function isComplete(box) {
  return Boolean(box && box.status === "finished" &&
    Array.isArray(box.players) && box.players.length > 0 &&
    isCompleteTeamComparison(box.teamComparison));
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
  if (isCompleteTeamComparison(box.teamComparison)) quality += 50;
  return quality;
}

function writeAtomic(filePath, value, compact = false) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = filePath + ".tmp";
  const serialized = compact ? JSON.stringify(value) : JSON.stringify(value, null, 2);
  fs.writeFileSync(temporaryPath, serialized + "\n");
  fs.renameSync(temporaryPath, filePath);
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
  const correctionAuthority = String(options.authority || "").trim();
  const correctionReference = String(options.reference || "").trim();
  const correctionAuditPath = options.auditPath || path.join(path.dirname(existingPath), "labBoxscoreCorrections.json");
  const correctionAudit = fs.existsSync(correctionAuditPath)
    ? JSON.parse(fs.readFileSync(correctionAuditPath, "utf8"))
    : [];
  if (!Array.isArray(correctionAudit)) throw new Error("El registro de correcciones LAB no es válido.");

  // Una corrección autorizada solo puede reemplazar una versión histórica
  // completa existente. Validar todo antes de tocar cualquiera de los archivos
  // evita que un ID inexistente/incompleto termine agregado sin auditoría.
  if (correctionIds.size > 0) {
    if (!correctionReason) throw new Error("Una corrección oficial requiere --correction-reason.");
    if (!correctionAuthority) throw new Error("Una corrección oficial requiere --correction-authority.");
    if (!correctionReference) throw new Error("Una corrección oficial requiere --correction-reference.");
    for (const matchId of correctionIds) {
      if (!Object.prototype.hasOwnProperty.call(existing, matchId)) {
        throw new Error("No existe una versión histórica previa para corregir: " + matchId);
      }
      if (!Object.prototype.hasOwnProperty.call(incoming, matchId)) {
        throw new Error("Falta la planilla de reemplazo para la corrección: " + matchId);
      }
      if (!isComplete(existing[matchId])) {
        throw new Error("La versión histórica previa no es completa; no corresponde una corrección versionada: " + matchId);
      }
      if (!isComplete(incoming[matchId])) {
        throw new Error("La planilla de reemplazo no es completa: " + matchId);
      }
    }
  }
  const preparedAuditIndexes = [];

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
        if (!correctionAuthority) throw new Error("Una corrección oficial requiere --correction-authority.");
        if (!correctionReference) throw new Error("Una corrección oficial requiere --correction-reference.");
        if (!isComplete(newBox)) throw new Error("La corrección oficial entrante no es un boxscore completo: " + matchId);
        merged[matchId] = newBox;
        correctionAudit.push({
          matchId,
          correctedAt: new Date().toISOString(),
          status: "prepared",
          authority: correctionAuthority,
          reference: correctionReference,
          reason: correctionReason,
          previous: oldBox,
          replacement: newBox
        });
        preparedAuditIndexes.push(correctionAudit.length - 1);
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

  // Guardar primero el evento preparado: ante una interrupción quedan
  // registradas la versión anterior y la propuesta de reemplazo.
  if (corrected > 0) writeAtomic(correctionAuditPath, correctionAudit);
  // El histórico supera 90 MB: guardarlo compacto evita superar el límite
  // de 100 MB por archivo de GitHub al publicar el merge.
  writeAtomic(existingPath, merged, true);
  if (corrected > 0) {
    const appliedAt = new Date().toISOString();
    for (const index of preparedAuditIndexes) {
      correctionAudit[index].status = "applied";
      correctionAudit[index].appliedAt = appliedAt;
    }
    writeAtomic(correctionAuditPath, correctionAudit);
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
    const argValue = name => {
      const arg = process.argv.find(value => value.startsWith(name + "="));
      return arg ? arg.slice(name.length + 1) : "";
    };
    mergeHistory(path.resolve(existingPath), path.resolve(incomingPath), {
      allowCorrections,
      reason: argValue("--correction-reason"),
      authority: argValue("--correction-authority"),
      reference: argValue("--correction-reference")
    });
  } catch (error) {
    console.error("ERROR AL PROTEGER HISTÓRICO LAB:", error.message);
    process.exit(1);
  }
}

module.exports = { mergeHistory, isComplete, boxQuality };
