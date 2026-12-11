const fs = require("node:fs");
const path = require("node:path");

function mergeRetryState(existing = {}, incoming = {}) {
  if (!existing || typeof existing !== "object" || Array.isArray(existing) ||
      !incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    throw new Error("Estado de reintentos oficiales inválido.");
  }
  const merged = { ...existing };
  for (const [matchId, next] of Object.entries(incoming)) {
    const previous = merged[matchId];
    const previousAt = Date.parse(previous?.lastAttemptAt || "");
    const nextAt = Date.parse(next?.lastAttemptAt || "");
    if (!previous || !Number.isFinite(previousAt) || (Number.isFinite(nextAt) && nextAt >= previousAt)) {
      merged[matchId] = next;
    }
  }
  return merged;
}

function mergeFiles(existingPath, incomingPath, outputPath = existingPath) {
  const existing = fs.existsSync(existingPath) ? JSON.parse(fs.readFileSync(existingPath, "utf8")) : {};
  const incoming = JSON.parse(fs.readFileSync(incomingPath, "utf8"));
  const merged = mergeRetryState(existing, incoming);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const temporary = outputPath + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(merged, null, 2) + "\n");
  fs.renameSync(temporary, outputPath);
  console.log("REINTENTOS OFICIALES FUSIONADOS", Object.keys(merged).length);
  return merged;
}

if (require.main === module) {
  const [existing, incoming, output] = process.argv.slice(2);
  if (!existing || !incoming) {
    console.error("Uso: node scripts/merge-official-retry-state.cjs <estado-actual> <estado-entrante> [salida]");
    process.exit(2);
  }
  try { mergeFiles(path.resolve(existing), path.resolve(incoming), output ? path.resolve(output) : path.resolve(existing)); }
  catch (error) { console.error("ERROR AL FUSIONAR REINTENTOS OFICIALES:", error.message); process.exit(1); }
}

module.exports = { mergeRetryState, mergeFiles };
