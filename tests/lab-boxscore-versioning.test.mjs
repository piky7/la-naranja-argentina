import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { splitBoxscores } from "../scripts/split-lab-boxscores.cjs";

test("una corrección de boxscore genera una versión SHA-256 nueva sin cambiar su ID", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-version-"));
  try {
    const source = path.join(root, "labBoxscores.json");
    const shards = path.join(root, "shards");
    const publicDir = path.join(root, "public");
    const fixture = path.join(root, "fixture.json");
    fs.writeFileSync(fixture, JSON.stringify({ matches: [] }));
    const original = {
      "match-123": {
        status: "finished",
        date: "2026-12-01",
        homeScore: 80,
        awayScore: 75,
        players: [{ playerId: 1, points: 20 }]
      }
    };
    fs.writeFileSync(source, JSON.stringify(original));
    splitBoxscores(source, shards, publicDir, fixture);
    const firstIndex = JSON.parse(fs.readFileSync(path.join(publicDir, "index.json"), "utf8"));
    const firstVersion = firstIndex.shardVersions["match-123"];
    assert.match(firstVersion, /^[a-f0-9]{16}$/);
    const firstFilename = firstIndex.shardFiles["match-123"];
    assert.ok(firstFilename);
    assert.equal(JSON.parse(fs.readFileSync(path.join(publicDir, firstFilename), "utf8"))["match-123"].players[0].points, 20);

    original["match-123"].players[0].points = 22;
    fs.writeFileSync(source, JSON.stringify(original));
    splitBoxscores(source, shards, publicDir, fixture);
    const secondIndex = JSON.parse(fs.readFileSync(path.join(publicDir, "index.json"), "utf8"));
    const secondVersion = secondIndex.shardVersions["match-123"];

    assert.notEqual(secondVersion, firstVersion, "La corrección debe producir otra URL versionada");
    assert.deepEqual(secondIndex.matchIds, ["match-123"], "El ID estable del partido no debe cambiar");
    const secondFilename = secondIndex.shardFiles["match-123"];
    assert.equal(JSON.parse(fs.readFileSync(path.join(publicDir, secondFilename), "utf8"))["match-123"].players[0].points, 22);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
