import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { restoreBoxscores, storeBoxscores, MAX_SHARD_BYTES } = require("../scripts/lab-boxscore-storage.cjs");

test("el límite de shards LAB es 70 MiB y no permite configuraciones superiores", () => {
  assert.equal(MAX_SHARD_BYTES, 70 * 1024 * 1024);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-storage-limit-"));
  const source = path.join(root, "labBoxscores.json");
  fs.writeFileSync(source, JSON.stringify({ "LAB-1": { status: "finished", players: [] } }));
  assert.throws(() => storeBoxscores(source, path.join(root, "store"), MAX_SHARD_BYTES + 1), /no superar 70 MiB/);
  fs.rmSync(root, { recursive: true, force: true });
});

test("el histórico LAB se almacena en shards pequeños y se reconstruye sin perder boxscores", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-storage-"));
  const source = path.join(root, "labBoxscores.json");
  const store = path.join(root, "boxscores-store");
  const original = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [
    "LAB-" + i,
    { status: "finished", players: [{ id: i, points: i % 30 }], notes: "x".repeat(1200) }
  ]));
  fs.writeFileSync(source, JSON.stringify(original));
  const stored = storeBoxscores(source, store, 5000);
  assert.equal(fs.existsSync(source), false);
  assert.ok(stored.shards > 1);
  assert.ok(fs.readdirSync(store).every(name => name === "index.json" || fs.statSync(path.join(store, name)).size < 5000));
  const restored = restoreBoxscores(source, store);
  assert.equal(restored.restored, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(source, "utf8")), original);
  fs.rmSync(root, { recursive: true, force: true });
});

test("la reconstrucción rechaza shards alterados y no genera un histórico parcial", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lna-lab-storage-corrupt-"));
  const source = path.join(root, "labBoxscores.json");
  const store = path.join(root, "boxscores-store");
  fs.mkdirSync(store, { recursive: true });
  fs.writeFileSync(path.join(store, "part-0001.json"), "[]");
  fs.writeFileSync(path.join(store, "index.json"), JSON.stringify({
    schemaVersion: 1, matches: 0, shards: [{ file: "part-0001.json", sha256: "incorrecto" }]
  }));
  assert.throws(() => restoreBoxscores(source, store), /corrupto/);
  assert.equal(fs.existsSync(source), false);
  fs.rmSync(root, { recursive: true, force: true });
});
