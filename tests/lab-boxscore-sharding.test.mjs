import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { splitBoxscores } = require("../scripts/split-lab-boxscores.cjs");

test("la partición LAB conserva cada boxscore histórico sin alterar su contenido", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-shards-"));
  const source = path.join(root, "labBoxscores.json");
  const output = path.join(root, "boxscores");
  const historical = {
    "LAB-001": { status: "finished", players: [{ id: 10, points: 21 }], teamComparison: { home: { rebounds: 30 }, away: { rebounds: 28 } } },
    "LAB-002": { status: "finished", players: [{ id: 11, points: 17 }], teamComparison: { home: { assists: 14 }, away: { assists: 12 } } }
  };
  fs.writeFileSync(source, JSON.stringify(historical));
  const publicDir = path.join(root, "public");
  const result = splitBoxscores(source, output, publicDir);
  assert.equal(result.matches, 2);
  assert.equal(result.files, 1);
  for (const [id, expected] of Object.entries(historical)) {
    const shard = JSON.parse(fs.readFileSync(path.join(output, JSON.parse(fs.readFileSync(path.join(root, "public", "index.json"), "utf8")).shardFiles[id]), "utf8"));
    const actual = shard[id];
    assert.deepEqual(actual, expected);
  }
  fs.rmSync(root, { recursive: true, force: true });
});

test("el índice crea alias cuando el ID del fixture cambió pero el partido histórico es el mismo", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-alias-"));
  const source = path.join(root, "labBoxscores.json");
  const output = path.join(root, "boxscores");
  const publicDir = path.join(root, "public");
  const fixtureFile = path.join(root, "labSchedule.json");
  const oldId = "ID-HISTORICO";
  const newId = "ID-ACTUAL";
  const historical = {
    [oldId]: { matchId: oldId, status: "finished", date: "2026-10-15", homeTeamId: 10, awayTeamId: 20, homeScore: 78, awayScore: 79, players: [{ id: 10 }] }
  };
  const fixture = { matches: [{ id: newId, date: "2026-10-15", homeTeam: { teamId: 10 }, awayTeam: { teamId: 20 }, homeScore: 78, awayScore: 79 }] };
  fs.writeFileSync(source, JSON.stringify(historical));
  fs.writeFileSync(fixtureFile, JSON.stringify(fixture));
  splitBoxscores(source, output, publicDir, fixtureFile);
  const index = JSON.parse(fs.readFileSync(path.join(publicDir, "index.json"), "utf8"));
  assert.equal(index.aliases[newId], oldId);
  assert.equal(index.matchIds.includes(oldId), true);
  fs.rmSync(root, { recursive: true, force: true });
});

test("la partición no borra shards históricos aunque no figuren en una base parcial", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-shards-clean-"));
  const source = path.join(root, "labBoxscores.json");
  const output = path.join(root, "boxscores");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "ANTIGUO.json"), "{}");
  fs.writeFileSync(source, JSON.stringify({ "PARTIDO-1": { players: [] } }));
  splitBoxscores(source, output);
  assert.deepEqual(fs.readdirSync(output).sort(), ["ANTIGUO.json", "labBoxscores-0001.json"]);
  fs.rmSync(root, { recursive: true, force: true });
});

test("la publicación LAB elimina JSON individuales obsoletos y conserva shards vigentes", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-public-clean-"));
  try {
    const source = path.join(root, "labBoxscores.json");
    const output = path.join(root, "boxscores");
    const publicDir = path.join(root, "public");
    fs.mkdirSync(publicDir, { recursive: true });
    fs.writeFileSync(path.join(publicDir, "partido-antiguo.json"), "{}");
    fs.writeFileSync(path.join(publicDir, "labBoxscores-0001.json"), "{}");
    fs.writeFileSync(path.join(publicDir, "index.json"), "{}");
    fs.writeFileSync(source, JSON.stringify({ "PARTIDO-1": { players: [{ id: 1 }] } }));
    splitBoxscores(source, output, publicDir);
    const files = fs.readdirSync(publicDir).sort();
    assert.deepEqual(files, ["index.json", "labBoxscores-0001.json"]);
    assert.equal(JSON.parse(fs.readFileSync(path.join(publicDir, "labBoxscores-0001.json"), "utf8"))["PARTIDO-1"].players.length, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
