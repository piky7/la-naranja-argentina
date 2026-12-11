import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("la preparación de datos queda separada de la compilación", () => {
  assert.match(pkg.scripts.build, /npm run prepare:data && npm run build:ci/);
  assert.match(pkg.scripts["prepare:data"], /split-lab-boxscores/);
  assert.match(pkg.scripts["prepare:data"], /build-lab-boxscore-summary/);
  assert.match(pkg.scripts["prepare:data"], /build-lab-rosters/);
  assert.match(pkg.scripts["prepare:data"], /validate-lab-statistics/);
  assert.doesNotMatch(pkg.scripts["build:ci"], /prepare:data|split-lab-boxscores|build-lab-rosters|build-lab-boxscore-summary/);
  assert.match(pkg.scripts["build:ci"], /vite build/);
  assert.match(pkg.scripts.predev, /npm run prepare:data/);
});

test("los procesos de sincronización y publicación preparan los datos y assets antes del build", () => {
  for (const path of [
    "../.github/workflows/actualizar-lna-completo.yml",
    "../.github/workflows/publicar-estadisticas-partido.yml"
  ]) {
    const workflow = fs.readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(workflow, /npm run build:ci/);
    assert.doesNotMatch(workflow, /npm run build\n/);
  }
  const unified = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");
  const punctual = fs.readFileSync(new URL("../.github/workflows/publicar-estadisticas-partido.yml", import.meta.url), "utf8");
  assert.match(unified, /npm run prepare:data/);
  const publishStep = unified.split("name: Integrar datos, compilar y publicar una sola vez")[1] || "";
  assert.match(publishStep, /aplicar_datos[\s\S]*?npm run prepare:data[\s\S]*?npm run build:ci/);
  assert.match(punctual, /npm run prepare:data/);
});
