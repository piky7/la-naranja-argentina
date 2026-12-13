import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("el snapshot inicial se genera en cada build antes de Vite", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.match(pkg.scripts["build:ci"], /generate:home-snapshot/);
  assert.equal(pkg.scripts["generate:home-snapshot"], "node scripts/generate-home-snapshot.mjs");
});

test("el generador usa fuentes oficiales y reglas de clasificación existentes", async () => {
  const source = await read("scripts/generate-home-snapshot.mjs");
  assert.match(source, /officialSchedule\.js/);
  assert.match(source, /matchResults\.js/);
  assert.match(source, /data\/lab\/labSchedule\.json/);
  assert.match(source, /buildLnbStandingsRows/);
  assert.match(source, /sortLnbStandings/);
  assert.match(source, /getLabStandings/);
  assert.match(source, /America\/Argentina\/Buenos_Aires/);
  assert.match(source, /lna-home-snapshot\.json/);
  assert.match(source, /available:false/);
});

test("la app precarga el snapshot en cualquier navegador y conserva la versión local", async () => {
  const app = await read("src/App.jsx");
  const loader = await read("src/utils/homeSnapshot.js");
  assert.match(app, /loadHomeSnapshot\(\)/);
  assert.match(loader, /getPersistentData/);
  assert.match(loader, /setPersistentData/);
  assert.match(loader, /cache: "no-store"/);
  assert.match(loader, /schemaVersion !== 1/);
});

test("las portadas LNB y LAB renderizan el snapshot persistido y aceptan su revalidación", async () => {
  const lnbHome = await read("src/pages/Home.jsx");
  const labHome = await read("src/pages/HomeLigaArgentina.jsx");
  const loader = await read("src/utils/homeSnapshot.js");
  assert.match(lnbHome, /loadHomeSnapshot\(\{ onUpdate:/);
  assert.match(lnbHome, /competitions\?\.LNB\?\.standings/);
  assert.match(lnbHome, /competitions\?\.LNB\?\.recent/);
  assert.match(labHome, /loadHomeSnapshot\(\{ onUpdate:/);
  assert.match(labHome, /competitions\?\.LAB\?\.standings/);
  assert.match(loader, /onUpdate\(cached\)/);
  assert.match(loader, /onUpdate\(fresh\)/);
});
