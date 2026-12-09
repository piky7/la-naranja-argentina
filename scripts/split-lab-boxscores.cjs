const fs = require("node:fs");
const path = require("node:path");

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
    const candidates = exact.length === 1 ? exact : (byTeamsDate.get(teamsDateKey(match)) || []);
    if (candidates.length === 1) aliases[String(match.id)] = candidates[0];
  }
  return aliases;
}

function splitBoxscores(sourceFile, outputDir, publicDir = null, fixtureFile = path.join(__dirname, "../data/lab/labSchedule.json")) {
  if (!fs.existsSync(sourceFile)) throw new Error("No existe la base histórica LAB: " + sourceFile);
  const raw = fs.readFileSync(sourceFile, "utf8");
  const boxes = JSON.parse(raw);
  if (!boxes || typeof boxes !== "object" || Array.isArray(boxes)) {
    throw new Error("La base histórica LAB debe ser un objeto indexado por ID de partido.");
  }
  const entries = Object.entries(boxes);
  const aliases = buildAliases(boxes, fixtureFile);
  const nextFiles = new Set();
  fs.mkdirSync(outputDir, { recursive: true });
  if (publicDir) fs.mkdirSync(publicDir, { recursive: true });
  for (const [matchId, box] of entries) {
    if (!matchId || !box || typeof box !== "object") throw new Error("Boxscore inválido: " + matchId);
    const filename = "labBoxscores-" + encodeURIComponent(String(matchId)) + ".json";
    fs.writeFileSync(path.join(outputDir, filename), JSON.stringify(box) + "\n");
    if (publicDir) fs.writeFileSync(path.join(publicDir, publicFilename(matchId)), JSON.stringify(box) + "\n");
    nextFiles.add(filename);
  }
  for (const filename of fs.readdirSync(outputDir)) {
    if (filename.endsWith(".json") && !nextFiles.has(filename)) fs.unlinkSync(path.join(outputDir, filename));
  }
  let publicFiles = new Set();
  if (publicDir) {
    publicFiles = new Set([...entries.map(([matchId]) => publicFilename(matchId)), "index.json"]);
    for (const filename of fs.readdirSync(publicDir)) {
      if (filename.endsWith(".json") && !publicFiles.has(filename)) fs.unlinkSync(path.join(publicDir, filename));
    }
    fs.writeFileSync(path.join(publicDir, "index.json"), JSON.stringify({
      matchIds: entries.map(([matchId]) => String(matchId)),
      aliases
    }) + "\n");
  }
  const result = {
    matches: entries.length,
    aliases: Object.keys(aliases).length,
    sourceBytes: Buffer.byteLength(raw),
    shardBytes: [...nextFiles].reduce((sum, filename) => sum + fs.statSync(path.join(outputDir, filename)).size, 0),
    files: nextFiles.size,
    publicFiles: publicDir ? publicFiles.size : 0
  };
  console.log("BOX SCORES LAB PARTICIONADOS", JSON.stringify(result));
  return result;
}

if (require.main === module) {
  splitBoxscores(
    path.join(__dirname, "../data/lab/labBoxscores.json"),
    path.join(__dirname, "../data/lab/boxscores"),
    path.join(__dirname, "../public/lab-boxscores")
  );
}
module.exports = { splitBoxscores, buildAliases };
