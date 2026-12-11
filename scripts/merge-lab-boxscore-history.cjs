const fs = require("node:fs");
const path = require("node:path");

function isComplete(box) {
  return Boolean(box && box.status === "finished" &&
    Array.isArray(box.players) && box.players.length > 0 &&
    box.teamComparison?.home && box.teamComparison?.away);
}

function mergeHistory(existingPath, incomingPath) {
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
  const merged = { ...existing, ...incoming };\n  // Reaplicar por encima los boxscores completos para que solo los incompletos\n  // puedan ser completados por una nueva importación.
  let restored = 0;
  let protectedImmutable = 0;
  let added = 0;

  for (const [matchId, oldBox] of Object.entries(existing)) {
    if (!Object.prototype.hasOwnProperty.call(incoming, matchId)) restored++;
    else if (isComplete(oldBox)) protectedImmutable++;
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
    if (isComplete(oldBox) && JSON.stringify(merged[matchId]) !== JSON.stringify(oldBox)) {
      throw new Error("El merge intentó modificar el boxscore inmutable " + matchId + "; publicación cancelada.");
    }
  }

  fs.mkdirSync(path.dirname(existingPath), { recursive: true });
  const temporaryPath = existingPath + ".tmp";
  fs.writeFileSync(temporaryPath, JSON.stringify(merged) + "\n");
  fs.renameSync(temporaryPath, existingPath);

  const result = {
    previous: Object.keys(existing).length,
    incoming: Object.keys(incoming).length,
    final: Object.keys(merged).length,
    added,
    restored,
    protectedImmutable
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
    mergeHistory(path.resolve(existingPath), path.resolve(incomingPath));
  } catch (error) {
    console.error("ERROR AL PROTEGER HISTÓRICO LAB:", error.message);
    process.exit(1);
  }
}

module.exports = { mergeHistory, isComplete };
