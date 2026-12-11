import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("la preparación de datos queda separada de la compilación", () => {
  assert.match(pkg.scripts.build, /npm run prepare:data && npm run build:ci/);
  assert.match(pkg.scripts["prepare:data"], /npm run prepare:assets && npm run prepare:lab-data && node scripts\/validate-lab-statistics\.cjs/);
  assert.match(pkg.scripts["prepare:lab-data"], /build-lab-rosters/);
  assert.doesNotMatch(pkg.scripts["prepare:assets"], /labBoxscore|lab-rosters|validate-lab/);
  assert.match(pkg.scripts["prepare:assets"], /optimize-logo\.mjs/);
  assert.match(pkg.scripts["prepare:assets"], /optimize-team-logos\.mjs/);
  assert.match(pkg.scripts["prepare:assets"], /optimize-lab-logos\.mjs/);
  assert.match(pkg.scripts["prepare:lab-data"], /split-lab-boxscores/);
  assert.match(pkg.scripts["prepare:lab-data"], /build-lab-boxscore-summary/);
  assert.match(pkg.scripts["prepare:lab-data"], /build-lab-rosters/);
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
  const publishStep = unified.split("name: Integrar datos, compilar y publicar una sola vez")[1] || "";
  const publishOrder = ["aplicar_datos", "node scripts/publish-lab-results.cjs", "npm run prepare:lab-data", "node scripts/validate-lab-statistics.cjs", "npm run prepare:assets", "npm run build:ci"].map(stage => publishStep.indexOf(stage));
  assert.ok(publishOrder.every((position, index) => position >= 0 && (index === 0 || position > publishOrder[index - 1])));
  assert.doesNotMatch(publishStep, /npm run prepare:data/);
  assert.match(punctual, /npm run prepare:data/);
});


test("la sincronización LAB genera solo sus datos derivados y no ejecuta optimizadores generales", () => {
  assert.match(pkg.scripts["prepare:lab-data"], /split-lab-boxscores/);
  assert.match(pkg.scripts["prepare:lab-data"], /build-lab-boxscore-summary/);
  assert.match(pkg.scripts["prepare:lab-data"], /build-lab-rosters/);
  assert.doesNotMatch(pkg.scripts["prepare:lab-data"], /optimize-(?:logo|team-logos|lab-logos)|validate-lab-statistics/);
  const workflow = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");
  const labSync = workflow.split("name: Generar datos derivados LAB")[1]?.split("name: Validar integridad histórica completa de LAB")[0] || "";
  assert.match(labSync, /npm run prepare:lab-data/);
  assert.doesNotMatch(labSync, /npm run prepare:data/);
  const publisher = workflow.split("name: Integrar datos, compilar y publicar una sola vez")[1] || "";
  const publisherOrder = ["npm run prepare:lab-data", "npm run prepare:assets", "npm run build:ci"].map(stage => publisher.indexOf(stage));
  assert.ok(publisherOrder.every((position, index) => position >= 0 && (index === 0 || position > publisherOrder[index - 1])));
});
