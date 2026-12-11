import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("el reporte de fallos identifica workflow, job y pasos fallidos", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lna-failure-report-"));
  const summary = path.join(dir, "summary.md");
  const result = spawnSync(process.execPath, ["scripts/report-workflow-failure.cjs"], {
    encoding: "utf8",
    env: {
      ...process.env,
      GITHUB_STEP_SUMMARY: summary,
      GITHUB_WORKFLOW: "Sincronización unificada LNB + LAB",
      GITHUB_JOB: "sincronizar-lab",
      GITHUB_EVENT_NAME: "schedule",
      GITHUB_SHA: "abcdef1234567890",
      GITHUB_RUN_URL: "https://github.com/example/repo/actions/runs/123",
      STEPS_JSON: JSON.stringify({
        checkout: { outcome: "success" },
        importar: { outcome: "failure", name: "Importar boxscores LAB" },
        validar: { outcome: "skipped", name: "Validar LAB" }
      })
    }
  });
  assert.equal(result.status, 0, result.stderr);
  const report = fs.readFileSync(summary, "utf8");
  assert.match(report, /Sincronización unificada LNB \+ LAB/);
  assert.match(report, /sincronizar-lab/);
  assert.match(report, /Importar boxscores LAB/);
  assert.doesNotMatch(report, /Validar LAB \(validar\)/);
  assert.match(report, /actions\/runs\/123/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("el reporte informa cuando no puede identificar el paso fallido", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lna-failure-report-"));
  const summary = path.join(dir, "summary.md");
  const result = spawnSync(process.execPath, ["scripts/report-workflow-failure.cjs"], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary, STEPS_JSON: "{}" }
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(summary, "utf8"), /No se pudo identificar un paso fallido/);
  fs.rmSync(dir, { recursive: true, force: true });
});
