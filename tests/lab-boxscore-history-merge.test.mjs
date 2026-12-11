import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { mergeHistory } = require("../scripts/merge-lab-boxscore-history.cjs");

function temp() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-history-"));
  return {
    root,
    existing: path.join(root, "data", "labBoxscores.json"),
    incoming: path.join(root, "artifact", "labBoxscores.json")
  };
}
const complete = points => {
  const row = {
    rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
    fieldGoals: { made: 30, attempted: 60, percentage: 50 },
    twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
    threePointers: { made: 10, attempted: 25, percentage: 40 },
    freeThrows: { made: 15, attempted: 20, percentage: 75 }
  };
  return {
    status: "finished",
    players: [{ id: 1, points }],
    teamComparison: { home: { ...row }, away: { ...row } }
  };
};

test("el merge restaura partidos históricos ausentes del artefacto de sincronización", () => {
  const t = temp();
  const previous = { "OLD-1": complete(22), "OLD-2": complete(15) };
  fs.mkdirSync(path.dirname(t.existing), { recursive: true });
  fs.mkdirSync(path.dirname(t.incoming), { recursive: true });
  fs.writeFileSync(t.existing, JSON.stringify(previous));
  fs.writeFileSync(t.incoming, JSON.stringify({ "NEW-1": complete(19) }));

  const result = mergeHistory(t.existing, t.incoming);
  const final = JSON.parse(fs.readFileSync(t.existing, "utf8"));
  assert.equal(result.final, 3);
  assert.equal(result.restored, 2);
  assert.equal(result.added, 1);
  assert.deepEqual(final, { "NEW-1": complete(19), ...previous });
  fs.rmSync(t.root, { recursive: true, force: true });
});

test("un boxscore histórico completo es inmutable aunque entre otra planilla completa", () => {
  const t = temp();
  const oldBox = complete(25);
  fs.mkdirSync(path.dirname(t.existing), { recursive: true });
  fs.mkdirSync(path.dirname(t.incoming), { recursive: true });
  fs.writeFileSync(t.existing, JSON.stringify({ "MATCH-1": oldBox }));
  fs.writeFileSync(t.incoming, JSON.stringify({ "MATCH-1": complete(99), "MATCH-2": complete(30) }));

  const result = mergeHistory(t.existing, t.incoming);
  const final = JSON.parse(fs.readFileSync(t.existing, "utf8"));
  assert.equal(result.protectedImmutable, 1);
  assert.equal(final["MATCH-1"].players[0].points, 25);
  assert.equal(final["MATCH-2"].players[0].points, 30);
  fs.rmSync(t.root, { recursive: true, force: true });
});

test("una planilla entrante puede completar un registro previo incompleto", () => {
  const t = temp();
  const incomplete = { status: "finished", players: [], teamComparison: {} };
  fs.mkdirSync(path.dirname(t.existing), { recursive: true });
  fs.mkdirSync(path.dirname(t.incoming), { recursive: true });
  fs.writeFileSync(t.existing, JSON.stringify({ "MATCH-1": incomplete }));
  fs.writeFileSync(t.incoming, JSON.stringify({ "MATCH-1": complete(30) }));

  mergeHistory(t.existing, t.incoming);
  const final = JSON.parse(fs.readFileSync(t.existing, "utf8"));
  assert.equal(final["MATCH-1"].players[0].points, 30);
  fs.rmSync(t.root, { recursive: true, force: true });
});
