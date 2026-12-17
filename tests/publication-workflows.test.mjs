import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = path => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("LNA separa el polling frecuente de la sincronización completa de respaldo", () => {
  const unified = read("../.github/workflows/actualizar-lna-completo.yml");
  const workerConfig = read("../worker/lna-sync/wrangler.toml");
  const worker = read("../worker/lna-sync/src/index.js");
  assert.match(workerConfig, /crons\s*=\s*\["\*\/5 \* \* \* \*"\]/);
  assert.match(unified, /cron: "\*\/10 \* \* \* \*"/);
  assert.match(unified, /^\s{2}workflow_dispatch:/m);
  assert.match(worker, /minute === 5 && hour % 6 === 0/);
  assert.doesNotMatch(worker, /minute % 10 === 0/);
  assert.match(unified, /data\/lab\/backfill-request\.json/);
});

test("los procesos que publican datos LNA comparten un bloqueo global", () => {
  const unified = read("../.github/workflows/actualizar-lna-completo.yml");
  const punctual = read("../.github/workflows/publicar-estadisticas-partido.yml");
  const group = "group: lna-publicacion-datos-main";
  assert.ok(unified.includes(group));
  assert.ok(punctual.includes(group));
  assert.match(unified, /cancel-in-progress:\s*false/);
  assert.match(punctual, /cancel-in-progress:\s*false/);
});

test("la publicación puntual reintenta desde main y valida ambas competencias", () => {
  const workflow = read("../.github/workflows/publicar-estadisticas-partido.yml");
  assert.match(workflow, /for intento in 1 2 3/);
  assert.match(workflow, /git fetch origin main/);
  assert.match(workflow, /git reset --hard origin\/main/);
  assert.match(workflow, /sync-lab-boxscores\.cjs --match=/);
  assert.match(workflow, /sync-liga-history\.cjs/);
  assert.match(workflow, /public\/published-matches\.json/);
  assert.match(workflow, /Los datos ya estaban publicados; ejecución idempotente/);
});

test("la sincronización manual del fixture LAB se serializa con las publicaciones de main", () => {
  const fixture = read("../.github/workflows/sync-lab-fixture.yml");
  const unified = read("../.github/workflows/actualizar-lna-completo.yml");
  const punctual = read("../.github/workflows/publicar-estadisticas-partido.yml");
  const group = "group: lna-publicacion-datos-main";
  assert.ok(fixture.includes(group));
  assert.ok(unified.includes(group));
  assert.ok(punctual.includes(group));
  assert.ok(fixture.includes("cancel-in-progress: false"));
});

test("el workflow unificado ejecuta el validador histórico estricto antes de publicar LAB", () => {
  const workflow = read("../.github/workflows/actualizar-lna-completo.yml");
  assert.ok(workflow.includes("Validar integridad histórica completa de LAB"));
  assert.ok(workflow.includes("node scripts/validate-lab-statistics.cjs"));
});
test("el paso de publicación unificada separa la fusión del fixture de sus comentarios", () => {
  const workflow = read("../.github/workflows/actualizar-lna-completo.yml");
  assert.match(workflow, /node scripts\/merge-lab-fixture\.cjs data\/lab\/labSchedule\.json \/tmp\/labSchedule\.incoming\.json data\/lab\/labBoxscores\.json\n/);
  assert.match(workflow, /node scripts\/publish-lab-results\.cjs/);
  assert.match(workflow, /npm run prepare:lab-data/);
  assert.match(workflow, /node scripts\/validate-lab-statistics\.cjs/);
  assert.match(workflow, /npm run prepare:assets/);
  assert.doesNotMatch(workflow, /labBoxscores\.json\\n/);
});

test("la sincronización unificada publica el backoff LNB fusionándolo contra main", () => {
  const workflow = read("../.github/workflows/actualizar-lna-completo.yml");
  assert.ok(workflow.includes("data/officialRetryState.json"));
  assert.ok(workflow.includes("artefactos/lnb/data/officialRetryState.json"));
  assert.ok(workflow.includes("node scripts/merge-official-retry-state.cjs data/officialRetryState.json /tmp/officialRetryState.incoming.json"));
  assert.ok(workflow.includes("if [ \"$PUBLICAR_LNB\" = \"true\" ] && [ -f data/officialRetryState.json ]; then git add data/officialRetryState.json; fi"));
  assert.doesNotMatch(workflow, /artefactos\/lnb\/officialRetryState\.json/);
});

test("los publicadores LNB incluyen el estado persistente de reintentos", () => {
  const unified = read("../.github/workflows/actualizar-lna-completo.yml");
  const punctual = read("../.github/workflows/publicar-estadisticas-partido.yml");
  assert.ok(unified.includes("data/officialRetryState.json"));
  assert.ok(unified.includes("merge-official-retry-state.cjs"));
  assert.ok(punctual.includes("git add data/officialRetryState.json"));
});

test("el workflow puntual obsoleto no se dispara al editarse y deriva al flujo unificado", () => {
  const recovery = read("../.github/workflows/republicar-partidos-pendientes.yml");
  assert.match(recovery, /^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(recovery, /^  push:/m);
  assert.ok(recovery.includes("actualizar-lna-completo.yml"));
});

test("el respaldo automático usa scheduled-full y no fuerza el backoff LNB", () => {
  const worker = read("../worker/lna-sync/src/index.js");
  const workflow = read("../.github/workflows/actualizar-lna-completo.yml");
  assert.ok(worker.includes('return "scheduled-full"'));
  assert.ok(workflow.includes("- scheduled-full"));
  assert.ok(workflow.includes("inputs.mode == 'scheduled-full' && 'full'"));
});

test("los workflows de sincronización y publicación informan fallos con un resumen identificable", () => {
  for (const path of [
    "../.github/workflows/actualizar-lna-completo.yml",
    "../.github/workflows/publicar-estadisticas-partido.yml",
    "../.github/workflows/sync-lab-fixture.yml",
    "../.github/workflows/prueba-boxscore-lab.yml"
  ]) {
    const workflow = read(path);
    assert.match(workflow, /if: failure\(\)/);
    assert.match(workflow, /STEPS_JSON: \$\{\{ toJSON\(steps\) \}\}/);
    assert.match(workflow, /node scripts\/report-workflow-failure\.cjs/);
    assert.ok(workflow.includes("GITHUB_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"));
  }
  for (const path of [
    "../.github/workflows/sync-lab-fixture.yml",
    "../.github/workflows/prueba-boxscore-lab.yml"
  ]) {
    const workflow = read(path);
    assert.match(workflow, /id: lab_/);
    assert.ok(workflow.includes("GITHUB_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"));
  }
  const unified = read("../.github/workflows/actualizar-lna-completo.yml");
  assert.equal((unified.match(/id: (?:lnb_|lab_|publicador_)/g) || []).length, 11);
});

test("cada job del workflow unificado emite un único reporte de fallo", () => {
  const workflow = read("../.github/workflows/actualizar-lna-completo.yml");
  const jobs = workflow.split(/^  (?:sincronizar-lnb|sincronizar-lab|publicar):/m).slice(1);
  assert.equal(jobs.length, 3);
  for (const job of jobs) {
    assert.equal(job.split("run: node scripts/report-workflow-failure.cjs").length - 1, 1);
  }
});


test("las validaciones cancelan ejecuciones obsoletas del mismo workflow y rama", () => {
  for (const path of [
    "../.github/workflows/validar-liga.yml",
    "../.github/workflows/validar-motor-lab.yml"
  ]) {
    const workflow = read(path);
    assert.match(workflow, /group: \$\{\{ github\.workflow \}\}-\$\{\{ github\.ref \}\}/);
    assert.match(workflow, /cancel-in-progress: true/);
  }
});

test("la publicación puntual LAB conserva el histórico particionado y nunca sube el JSON monolítico", () => {
  const workflow = read("../.github/workflows/publicar-estadisticas-partido.yml");
  assert.match(workflow, /node scripts\/lab-boxscore-storage\.cjs restore/);
  assert.match(workflow, /node scripts\/lab-boxscore-storage\.cjs store/);
  assert.match(workflow, /git add data\/lab\/boxscores-store/);
  assert.match(workflow, /git add -u -- data\/lab\/labBoxscores\.json/);
  assert.match(workflow, /El JSON monolítico LAB sigue presente después de store/);
  assert.doesNotMatch(workflow, /git add (?!-u --)[^\n]*data\/lab\/labBoxscores\.json/);
});

test("la publicación puntual reintenta fallos transitorios de las fuentes oficiales", () => {
  const workflow = read("../.github/workflows/publicar-estadisticas-partido.yml");
  assert.match(workflow, /retry_command\(\)/);
  assert.match(workflow, /retry_command 4 10 node scripts\/sync-lab-boxscores\.cjs/);
  assert.match(workflow, /retry_command 4 10 env OFFICIAL_SYNC_MODE=full OFFICIAL_MATCH_URL=/);
  assert.match(workflow, /retry_command 4 10 node scripts\/sync-official-roster\.cjs/);
  assert.match(workflow, /sleep "\$delay"/);
  assert.match(workflow, /Falló tras \$\{attempt\} intentos/);
});
