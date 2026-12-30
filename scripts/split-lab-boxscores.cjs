const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

function publicFilename(matchId) {
  return String(matchId).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") + ".json";
}

function scoreKey(match) {
  return [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId), Number(match.awayTeamId ?? match.awayTeam?.teamId),
    Number(match.homeScore), Number(match.awayScore)].join("|");
}
function teamsDateKey(match) {
  return [match.date, Number(match.homeTeamId ?? match.homeTeam?.teamId), Number(match.awayTeamId ?? match.awayTeam?.teamId)].join("|");
}

function isUsableBox(box) {
  return box?.status === "finished" && Array.isArray(box.players) && box.players.length > 0;
}

function selectBestBox(candidates, boxes) {
  return [...(candidates || [])].sort((idA, idB) => {
    const a = boxes[idA], b = boxes[idB];
    const quality = box => (isUsableBox(box) ? 100000 : 0) +
      (box?.teamComparison?.home && box?.teamComparison?.away ? 10000 : 0) +
      (Array.isArray(box?.players) ? box.players.length : 0);
    const diff = quality(b) - quality(a);
    if (diff) return diff;
    const imported = String(b?.importedAt || "").localeCompare(String(a?.importedAt || ""));
    return imported || String(idA).localeCompare(String(idB));
  })[0] || null;
}

function buildAliases(boxes, fixtureFile) {
  if (!fixtureFile || !fs.existsSync(fixtureFile)) return {};
  const fixture = JSON.parse(fs.readFileSync(fixtureFile, "utf8"));
  const byScore = new Map(), byTeamsDate = new Map();
  for (const [id, box] of Object.entries(boxes)) {
    if (!box?.date || box.homeTeamId == null || box.awayTeamId == null) continue;
    const add = (map, key) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(id);
    };
    add(byScore, scoreKey(box));
    add(byTeamsDate, teamsDateKey(box));
  }
  const aliases = {};
  for (const match of fixture.matches || []) {
    if (!match?.id || boxes[match.id] || !match.homeTeam || !match.awayTeam) continue;
    const exact = byScore.get(scoreKey(match)) || [];
    const candidates = exact.length
      ? exact
      : (byTeamsDate.get(teamsDateKey(match)) || []).filter(id =>
          Number(boxes[id]?.homeScore) === Number(match.homeScore) &&
          Number(boxes[id]?.awayScore) === Number(match.awayScore)
        );
    const selected = selectBestBox(candidates, boxes);
    if (selected) aliases[String(match.id)] = selected;
  }
  return aliases;
}

const MAX_PUBLIC_SHARD_BYTES = 4 * 1024 * 1024;

function splitBoxscores(sourceFile, outputDir, publicDir = null, fixtureFile = path.join(__dirname, "../data/lab/labSchedule.json")) {
  if (!fs.existsSync(sourceFile)) throw new Error("No existe la base histórica LAB: " + sourceFile);
  const raw = fs.readFileSync(sourceFile, "utf8");
  const boxes = JSON.parse(raw);
  if (!boxes || typeof boxes !== "object" || Array.isArray(boxes)) {
    throw new Error("La base histórica LAB debe ser un objeto indexado por ID de partido.");
  }
  const entries = Object.entries(boxes);
  const aliases = buildAliases(boxes, fixtureFile);
  const shardVersions = {};
  const shardFiles = {};
  const groups = [];
  let group = {}, groupBytes = 2;

  for (const [matchId, box] of entries) {
    if (!matchId || !box || typeof box !== "object") throw new Error("Boxscore inválido: " + matchId);
    const serialized = JSON.stringify(box);
    const entryBytes = Buffer.byteLength(JSON.stringify(matchId)) + Buffer.byteLength(serialized) + 2;
    if (Object.keys(group).length && groupBytes + entryBytes > MAX_PUBLIC_SHARD_BYTES) {
      groups.push(group);
      group = {};
      groupBytes = 2;
    }
    group[matchId] = box;
    groupBytes += entryBytes;
  }
  if (Object.keys(group).length) groups.push(group);

  fs.mkdirSync(outputDir, { recursive: true });
  if (publicDir) fs.mkdirSync(publicDir, { recursive: true });
  let shardBytes = 0;
  groups.forEach((shard, index) => {
    const filename = "labBoxscores-" + String(index + 1).padStart(4, "0") + ".json";
    const serializedShard = JSON.stringify(shard) + "\n";
    fs.writeFileSync(path.join(outputDir, filename), serializedShard);
    if (publicDir) fs.writeFileSync(path.join(publicDir, filename), serializedShard);
    shardBytes += Buffer.byteLength(serializedShard);
    const shardVersion = crypto.createHash("sha256").update(serializedShard).digest("hex").slice(0, 16);
    for (const matchId of Object.keys(shard)) {
      shardFiles[String(matchId)] = filename;
      shardVersions[String(matchId)] = shardVersion;
    }
  });

  // Los shards históricos anteriores no se borran automáticamente: una base parcial
  // nunca debe destruir datos publicados. El índice solo referencia la base validada.
  if (publicDir) {
    // El directorio público contiene solo los shards vigentes. Eliminar JSON individuales u obsoletos evita superar el límite de assets de Workers; el histórico fuente y su almacenamiento no se modifican.
    for (const name of fs.readdirSync(publicDir)) {
      const isCurrentShard = /^labBoxscores-\d{4}\.json$/.test(name);
      if (name.endsWith(".json") && name !== "index.json" && !isCurrentShard) {
        fs.rmSync(path.join(publicDir, name), { force: true });
      }
    }
    fs.writeFileSync(path.join(publicDir, "index.json"), JSON.stringify({
      schemaVersion: 2,
      matchIds: entries.map(([matchId]) => String(matchId)),
      shardVersions,
      shardFiles,
      aliases
    }) + "\n");
  }
  const result = {
    matches: entries.length,
    aliases: Object.keys(aliases).length,
    sourceBytes: Buffer.byteLength(raw),
    shardBytes,
    files: groups.length,
    publicFiles: publicDir ? groups.length + 1 : 0
  };
  console.log("BOX SCORES LAB AGRUPADOS", JSON.stringify(result));
  return result;
}

if (require.main === module) {
  splitBoxscores(
    path.join(__dirname, "../data/lab/labBoxscores.json"),
    path.join(__dirname, "../data/lab/boxscores"),
    path.join(__dirname, "../public/lab-boxscores")
  );
}
module.exports = { splitBoxscores, buildAliases, selectBestBox };
