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
const complete = points => ({
  status: "finished",
  players: [{ id: 1, points }],
  teamComparison: { home: { rebounds: 20 }, away: { rebounds: 18 } }
});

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
  assert.deepEqual(final, { ...JSON.parse(fs.readFileSync(t.incoming, "utf8")), ...previous });
  fs.rmSync(t.root, { recursive: true, force: true });
});

test("una planilla incompleta entrante no reemplaza un boxscore histórico completo", () => {
  const t = temp();
  const oldBox = complete(25);
  fs.mkdirSync(path.dirname(t.existing), { recursive: true });
  fs.mkdirSync(path.dirname(t.incoming), { recursive: true });
  fs.writeFileSync(t.existing, JSON.stringify({ "MATCH-1": oldBox }));
  fs.writeFileSync(t.incoming, JSON.stringify({ "MATCH-1": { status: "finished", players: [], teamComparison: {} } }));

  const result = mergeHistory(t.existing, t.incoming);
  assert.equal(result.protectedIncomplete, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(t.existing, "utf8"))["MATCH-1"], oldBox);
  fs.rmSync(t.root, { recursive: true, force: true });
});

test("el merge conserva todos los partidos y permite actualizar una planilla completa", () => {
  const t = temp();
  fs.mkdirSync(path.dirname(t.existing), { recursive: true });
  fs.mkdirSync(path.dirname(t.incoming), { recursive: true });
  fs.writeFileSync(t.existing, JSON.stringify({ "MATCH-1": complete(20), "MATCH-2": complete(10) }));
  fs.writeFileSync(t.incoming, JSON.stringify({ "MATCH-1": complete(21), "MATCH-3": complete(30) }));

  const result = mergeHistory(t.existing, t.incoming);
  const final = JSON.parse(fs.readFileSync(t.existing, "utf8"));
  assert.equal(result.final, 3);
  assert.equal(final["MATCH-1"].players[0].points, 21);
  assert.ok(final["MATCH-2"]);
  assert.ok(final["MATCH-3"]);
  fs.rmSync(t.root, { recursive: true, force: true });
});
