const fs = require("node:fs");
const path = require("node:path");

function isCompleteBox(box) {
  return box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0 &&
    box.teamComparison?.home && box.teamComparison?.away;
}

function mergeRetryState(existingPath, incomingPath, boxesPath) {
  for (const file of [existingPath, incomingPath, boxesPath]) {
    if (!fs.existsSync(file)) throw new Error("Falta archivo requerido para fusionar reintentos LAB: " + file);
  }
  const readObject = file => {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Estado de reintentos LAB inválido: " + file);
    }
    return value;
  };
  const existing = readObject(existingPath);
  const incoming = readObject(incomingPath);
  const boxes = readObject(boxesPath);
  const merged = { ...existing };
  let added = 0, updated = 0, preservedNewer = 0, clearedComplete = 0;

  for (const [matchId, candidate] of Object.entries(incoming)) {
    if (!candidate || !Number.isFinite(Date.parse(candidate.lastAttemptAt)) ||
        !Number.isFinite(Date.parse(candidate.nextRetryAt))) {
      throw new Error("Registro de reintento LAB inválido: " + matchId);
    }
    const current = merged[matchId];
    if (!current) {
      merged[matchId] = candidate;
      added++;
      continue;
    }
    if (Date.parse(candidate.lastAttemptAt) > Date.parse(current.lastAttemptAt || "")) {
      merged[matchId] = candidate;
      updated++;
    } else preservedNewer++;
  }

  for (const matchId of Object.keys(merged)) {
    if (isCompleteBox(boxes[matchId])) {
      delete merged[matchId];
      clearedComplete++;
    }
  }

  fs.mkdirSync(path.dirname(existingPath), { recursive: true });
  const temporary = existingPath + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(merged, null, 2) + "\n");
  fs.renameSync(temporary, existingPath);
  const result = { existing: Object.keys(existing).length, incoming: Object.keys(incoming).length,
    final: Object.keys(merged).length, added, updated, preservedNewer, clearedComplete };
  console.log("ESTADO DE REINTENTOS LAB FUSIONADO", JSON.stringify(result));
  return result;
}

if (require.main === module) {
  const [existing, incoming, boxes] = process.argv.slice(2);
  if (!existing || !incoming || !boxes) {
    console.error("Uso: node scripts/merge-lab-boxscore-retry-state.cjs <estado-actual> <estado-entrante> <boxscores>");
    process.exit(2);
  }
  try { mergeRetryState(path.resolve(existing), path.resolve(incoming), path.resolve(boxes)); }
  catch (error) { console.error("ERROR AL FUSIONAR REINTENTOS LAB:", error.message); process.exit(1); }
}

module.exports = { mergeRetryState, isCompleteBox };
