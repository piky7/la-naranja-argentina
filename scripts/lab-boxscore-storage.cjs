const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const DEFAULT_SOURCE = path.join(__dirname, "../data/lab/labBoxscores.json");
const DEFAULT_STORE = path.join(__dirname, "../data/lab/boxscores-store");
// Mantener cada shard por debajo de 70 MiB para dejar margen amplio al límite de 100 MB de GitHub.\nconst MAX_SHARD_BYTES = 70 * 1024 * 1024;

function atomicWrite(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, value);
  fs.renameSync(tmp, file);
}

function restoreBoxscores(sourceFile = DEFAULT_SOURCE, storeDir = DEFAULT_STORE) {
  if (fs.existsSync(sourceFile)) {
    const parsed = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("El histórico LAB local no es un objeto válido.");
    return { restored: false, matches: Object.keys(parsed).length };
  }
  const manifestPath = path.join(storeDir, "index.json");
  if (!fs.existsSync(manifestPath)) throw new Error("No existe el histórico LAB ni su índice particionado.");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.shards)) throw new Error("Índice de histórico LAB incompatible.");
  const merged = {};
  for (const shard of manifest.shards) {
    const file = path.join(storeDir, shard.file);
    const raw = fs.readFileSync(file);
    if (crypto.createHash("sha256").update(raw).digest("hex") !== shard.sha256) throw new Error("Shard LAB corrupto: " + shard.file);
    const rows = JSON.parse(raw.toString("utf8"));
    if (!Array.isArray(rows)) throw new Error("Formato de shard LAB inválido: " + shard.file);
    for (const [id, box] of rows) {
      if (Object.prototype.hasOwnProperty.call(merged, id)) throw new Error("ID duplicado en histórico LAB particionado: " + id);
      merged[id] = box;
    }
  }
  if (Object.keys(merged).length !== manifest.matches) throw new Error("Cantidad de boxscores reconstruidos no coincide con el índice LAB.");
  atomicWrite(sourceFile, JSON.stringify(merged) + "\n");
  return { restored: true, matches: Object.keys(merged).length };
}

function storeBoxscores(sourceFile = DEFAULT_SOURCE, storeDir = DEFAULT_STORE, maxBytes = MAX_SHARD_BYTES) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 2 || maxBytes > MAX_SHARD_BYTES) throw new Error("El tamaño máximo por shard debe ser mayor a 2 bytes y no superar 70 MiB.");\n  if (!fs.existsSync(sourceFile)) throw new Error("No existe el histórico LAB para particionar.");
  const boxes = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
  if (!boxes || typeof boxes !== "object" || Array.isArray(boxes)) throw new Error("El histórico LAB debe ser un objeto indexado por partido.");
  const entries = Object.entries(boxes);
  const chunks = [];
  let current = [], bytes = 2;
  for (const entry of entries) {
    const entryBytes = Buffer.byteLength(JSON.stringify(entry)) + (current.length ? 1 : 0);
    if (current.length && bytes + entryBytes > maxBytes) {
      chunks.push(current); current = []; bytes = 2;
    }
    current.push(entry); bytes += entryBytes;
  }
  if (current.length || chunks.length === 0) chunks.push(current);
  fs.mkdirSync(storeDir, { recursive: true });
  const shardManifest = [];
  const keep = new Set(["index.json"]);
  chunks.forEach((rows, index) => {
    const file = "part-" + String(index + 1).padStart(4, "0") + ".json";
    const raw = Buffer.from(JSON.stringify(rows));
    if (raw.length > maxBytes) throw new Error("Un registro individual supera el tamaño máximo del shard: " + file);\n    if (raw.length > MAX_SHARD_BYTES) throw new Error("Protección GitHub: el shard superaría 70 MiB: " + file);
    atomicWrite(path.join(storeDir, file), raw);
    keep.add(file);
    shardManifest.push({ file, matches: rows.length, bytes: raw.length, sha256: crypto.createHash("sha256").update(raw).digest("hex") });
  });
  atomicWrite(path.join(storeDir, "index.json"), JSON.stringify({
    schemaVersion: 1, generatedAt: new Date().toISOString(), matches: entries.length,
    totalBytes: shardManifest.reduce((sum, shard) => sum + shard.bytes, 0), shards: shardManifest
  }, null, 2) + "\n");
  for (const name of fs.readdirSync(storeDir)) {
    if (/^part-\\d+\\.json$/.test(name) && !keep.has(name)) fs.rmSync(path.join(storeDir, name), { force: true });
  }
  fs.rmSync(sourceFile, { force: true });
  const largestShardBytes = Math.max(0, ...shardManifest.map(shard => shard.bytes));
  if (largestShardBytes > MAX_SHARD_BYTES) throw new Error("Protección GitHub: un shard LAB supera el máximo de 70 MiB.");
  console.log("HISTÓRICO LAB PARTICIONADO", JSON.stringify({ matches: entries.length, shards: shardManifest.length, largestShardBytes }));
  return { matches: entries.length, shards: shardManifest.length, largestShardBytes };
}

if (require.main === module) {
  const action = process.argv[2];
  try {
    const result = action === "restore" ? restoreBoxscores() : action === "store" ? storeBoxscores() : null;
    if (!result) throw new Error("Uso: node scripts/lab-boxscore-storage.cjs <restore|store>");
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error("ERROR EN ALMACENAMIENTO HISTÓRICO LAB:", error.message);
    process.exit(1);
  }
}

module.exports = { restoreBoxscores, storeBoxscores, MAX_SHARD_BYTES };
