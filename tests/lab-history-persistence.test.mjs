import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { shouldImportBoxscore } = require("../scripts/sync-lab-boxscores.cjs");
const { mergeHistory } = require("../scripts/merge-lab-boxscore-history.cjs");
const { mergeFixture } = require("../scripts/merge-lab-fixture.cjs");

const completeComparison = () => {
  const row = {
    rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
    fieldGoals: { made: 30, attempted: 60, percentage: 50 },
    twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
    threePointers: { made: 10, attempted: 25, percentage: 40 },
    freeThrows: { made: 15, attempted: 20, percentage: 75 }
  };
  return { home: { ...row }, away: { ...row } };
};

test("LAB importer never reimports a complete historical boxscore", () => {
  const complete = {
    status: "finished",
    players: [{ id: 1, points: 10 }],
    teamComparison: completeComparison()
  };
  assert.equal(shouldImportBoxscore(complete), false);
  assert.equal(shouldImportBoxscore({ status: "finished", players: [{ id: 1 }] }), true);
  assert.equal(shouldImportBoxscore(null), true);
});

test("LAB history merge preserves complete boxes and the richer incomplete record", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-history-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const complete = {
      status: "finished", players: [{ id: 1, points: 20 }],
      teamComparison: completeComparison(),
      importedAt: "2026-12-01T00:00:00.000Z"
    };
    const richerIncomplete = {
      status: "finished", players: [{ id: 2, points: 15 }, { id: 3, points: 8 }],
      homeTeamId: 10, awayTeamId: 20, homeScore: 23, awayScore: 18
    };
    fs.writeFileSync(existingPath, JSON.stringify({
      immutable: complete,
      incomplete: richerIncomplete,
      legacy: { status: "pending", note: "preservar" }
    }));
    fs.writeFileSync(incomingPath, JSON.stringify({
      immutable: { status: "finished", players: [], teamComparison: null },
      incomplete: { status: "finished", players: [] },
      newMatch: { status: "finished", players: [{ id: 4 }] }
    }));

    const result = mergeHistory(existingPath, incomingPath);
    const rawMerged = fs.readFileSync(existingPath, "utf8");
    assert.equal(rawMerged.split("\n").length, 2, "el histórico grande debe guardarse como JSON compacto de una sola línea");
    const merged = JSON.parse(rawMerged);
    assert.deepEqual(merged.immutable, complete);
    assert.deepEqual(merged.incomplete, richerIncomplete);
    assert.deepEqual(merged.legacy, { status: "pending", note: "preservar" });
    assert.ok(merged.newMatch);
    assert.equal(result.final, 4);
    assert.equal(result.protectedImmutable, 1);
    assert.equal(result.preservedHigherQuality, 1);
    assert.equal(result.added, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("El resumen estadístico LAB excluye partidos administrativos", async () => {
  const summaryBuilder = fs.readFileSync(new URL("../scripts/build-lab-boxscore-summary.cjs", import.meta.url), "utf8");
  assert.match(summaryBuilder, /isAdministrativeForfeit\(match\)/);
});

test("Una corrección oficial completa requiere autorización y deja auditoría", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-correction-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const oldBox = {
      status: "finished", players: [{ id: 1, points: 20 }],
      teamComparison: completeComparison(),
      importedAt: "2026-12-01T00:00:00.000Z"
    };
    const correctedBox = {
      status: "finished", players: [{ id: 1, points: 21 }],
      teamComparison: completeComparison(),
      importedAt: "2026-12-11T00:00:00.000Z"
    };
    fs.writeFileSync(existingPath, JSON.stringify({ matchA: oldBox }));
    fs.writeFileSync(incomingPath, JSON.stringify({ matchA: correctedBox }));

    const protectedResult = mergeHistory(existingPath, incomingPath);
    assert.equal(protectedResult.corrected, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(existingPath, "utf8")).matchA, oldBox);

    const correctedResult = mergeHistory(existingPath, incomingPath, {
      allowCorrections: ["matchA"],
      reason: "Corrección publicada por la fuente oficial",
      authority: "Liga Argentina",
      reference: "https://fuente-oficial.example/partido/matchA",
      auditPath: path.join(dir, "labBoxscoreCorrections.json")
    });
    assert.equal(correctedResult.corrected, 1);
    assert.deepEqual(JSON.parse(fs.readFileSync(existingPath, "utf8")).matchA, correctedBox);
    const audit = JSON.parse(fs.readFileSync(path.join(dir, "labBoxscoreCorrections.json"), "utf8"));
    assert.equal(audit.length, 1);
    assert.equal(audit[0].matchId, "matchA");
    assert.equal(audit[0].reason, "Corrección publicada por la fuente oficial");
    assert.equal(audit[0].authority, "Liga Argentina");
    assert.equal(audit[0].reference, "https://fuente-oficial.example/partido/matchA");
    assert.equal(audit[0].status, "applied");
    assert.ok(audit[0].appliedAt);
    assert.deepEqual(audit[0].previous, oldBox);
    assert.deepEqual(audit[0].replacement, correctedBox);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test("el workflow manual de LAB fusiona contra main y nunca rebasea un histórico completo antiguo", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/prueba-boxscore-lab.yml", import.meta.url), "utf8");
  assert.match(workflow, /merge-lab-boxscore-history\.cjs/);
  assert.match(workflow, /git fetch origin main/);
  assert.match(workflow, /git reset --hard origin\/main/);
  assert.match(workflow, /git push origin HEAD:main/);
  assert.doesNotMatch(workflow, /git pull --rebase/);
});

test("el importador LAB no trunca el histórico al iniciar y escribe el resultado atómicamente", () => {
  const importer = fs.readFileSync(new URL("../scripts/sync-lab-boxscores.cjs", import.meta.url), "utf8");
  assert.doesNotMatch(importer, /fs\.writeFileSync\(OUTPUT,/);
  assert.match(importer, /const temporaryOutput = OUTPUT \+ "\.tmp"/);
  assert.match(importer, /fs\.renameSync\(temporaryOutput, OUTPUT\)/);
});


test("los publicadores automáticos LAB parten del main vigente y protegen el histórico", () => {
  const puntual = fs.readFileSync(new URL("../.github/workflows/publicar-estadisticas-partido.yml", import.meta.url), "utf8");
  const unificado = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");

  // Publicación puntual: cada reintento vuelve a extraer sobre el último main.
  assert.match(puntual, /for intento in 1 2 3/);
  assert.match(puntual, /git fetch origin main[\s\S]*git reset --hard origin\/main/);
  assert.match(puntual, /sync-lab-boxscores\.cjs --match=/);
  assert.match(puntual, /git push origin HEAD:main/);

  // Sincronización paralela: el artefacto LAB nunca reemplaza directamente el histórico vigente.
  assert.match(unificado, /merge-lab-boxscore-history\.cjs/);
  assert.match(unificado, /git fetch origin main[\s\S]*git reset --hard origin\/main/);
  assert.match(unificado, /for intento in 1 2 3/);

  // El workflow excepcional con IDs fijos fue retirado para evitar re-publicaciones obsoletas.
  const republicacion = fs.readFileSync(new URL("../.github/workflows/republicar-partidos-pendientes.yml", import.meta.url), "utf8");
  assert.match(republicacion, /workflow_dispatch/);
  assert.match(republicacion, /fue retirado/);
  assert.doesNotMatch(republicacion, /repository_dispatch|schedule|^  push:/m);
});


test("una corrección oficial LAB exige motivo y conserva versión anterior y reemplazo", async () => {
  const { correctLabBoxscore } = await import("../scripts/correct-lab-boxscore.cjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-official-correction-"));
  try {
    const historyPath = path.join(dir, "labBoxscores.json");
    const auditPath = path.join(dir, "labBoxscoreCorrections.json");
    const previous = {
      matchId: "match-1", status: "finished",
      players: [{ id: 10, points: 70 }],
      teamComparison: completeComparison(),
      homeScore: 70, awayScore: 65
    };
    fs.writeFileSync(historyPath, JSON.stringify({ "match-1": previous }));
    const fixture = {
      season: "2026-2027",
      matches: [{
        id: "match-1", date: "2026-12-01", season: "2026-2027",
        officialUrl: "https://official.example/match-1",
        homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }
      }]
    };
    const officialResult = {
      final: true, statusText: "Finalizado",
      homeScore: 72, awayScore: 65, homeTeamId: 1, awayTeamId: 2,
      players: [{ id: 10, teamId: 1, points: 72 }],
      teamComparison: completeComparison()
    };
    await assert.rejects(
      correctLabBoxscore({
        matchId: "match-1", reason: " ", fixture, historyPath, correctionAuditPath: auditPath,
        fetchPage: async () => officialResult, rebuildDerived: false
      }),
      /requiere --reason/
    );
    const result = await correctLabBoxscore({
      matchId: "match-1", reason: "La fuente oficial corrigió el tanteador y la planilla.",
      authority: "Liga Argentina",
      reference: "https://official.example/match-1/correction",
      fixture, historyPath, correctionAuditPath: auditPath,
      fetchPage: async () => officialResult, rebuildDerived: false
    });
    assert.equal(result.mergeResult.corrected, 1);
    const updated = JSON.parse(fs.readFileSync(historyPath, "utf8"))["match-1"];
    assert.equal(updated.homeScore, 72);
    const audit = JSON.parse(fs.readFileSync(auditPath, "utf8"));
    assert.equal(audit.length, 1);
    assert.deepEqual(audit[0].previous, previous);
    assert.deepEqual(audit[0].replacement, updated);
    assert.match(audit[0].reason, /fuente oficial corrigió/);
    assert.equal(audit[0].authority, "Liga Argentina");
    assert.equal(audit[0].reference, "https://official.example/match-1/correction");
    assert.equal(audit[0].status, "applied");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test("LAB aplica backoff exponencial a planillas pendientes y permite forzar reintento", async () => {
  const { scheduleRetry, isRetryDue, clearRetry, BASE_DELAYS_MS, MAX_DELAY_MS } =
    await import("../scripts/lab-boxscore-retry.cjs");
  const { pollDecision } = await import("../scripts/lab-poll-window.cjs");
  const state = {};
  const start = new Date("2026-12-11T12:00:00.000Z");
  const first = scheduleRetry(state, "match-x", "incomplete", start);
  assert.equal(first.attempts, 1);
  assert.equal(Date.parse(first.nextRetryAt) - start.getTime(), BASE_DELAYS_MS.incomplete);
  assert.equal(isRetryDue(state, "match-x", start), false);
  const second = scheduleRetry(state, "match-x", "incomplete", new Date(start.getTime() + 1000));
  assert.equal(second.attempts, 2);
  assert.equal(Date.parse(second.nextRetryAt) - (start.getTime() + 1000), BASE_DELAYS_MS.incomplete * 2);
  for (let i = 0; i < 8; i++) scheduleRetry(state, "match-x", "incomplete", new Date(start.getTime() + 2000 + i));
  assert.ok(Date.parse(state["match-x"].nextRetryAt) - (start.getTime() + 2000 + 7) <= MAX_DELAY_MS);
  assert.equal(isRetryDue(state, "match-x", new Date(new Date(state["match-x"].nextRetryAt).getTime() - 1)), false);
  assert.equal(isRetryDue(state, "match-x", new Date(new Date(state["match-x"].nextRetryAt).getTime() + 1)), true);
  clearRetry(state, "match-x");
  assert.equal(state["match-x"], undefined);

  const fixture = JSON.parse(fs.readFileSync(new URL("../data/lab/labSchedule.json", import.meta.url), "utf8"));
  const cooldown = Object.fromEntries(fixture.matches.map(match => [match.id, {
    attempts: 1, lastOutcome: "incomplete", nextRetryAt: "2026-12-12T00:00:00.000Z"
  }]));
  const duringCooldown = pollDecision(
    "schedule", "*/10 * * * *", "", new Date("2026-12-11T16:00:00.000Z"), cooldown
  );
  assert.equal(duringCooldown.run, false);
  const manualBackfill = pollDecision(
    "workflow_dispatch", "", "backfill", new Date("2026-12-11T16:00:00.000Z"), cooldown
  );
  assert.equal(manualBackfill.run, true);
});


test("los flujos que importan LAB persisten el backoff solo si existe el archivo", () => {
  for (const path of [
    "../.github/workflows/publicar-estadisticas-partido.yml",
    "../.github/workflows/prueba-boxscore-lab.yml"
  ]) {
    const workflow = fs.readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(workflow, /if \[ -f data\/lab\/labBoxscoreRetryState\.json \]; then git add data\/lab\/labBoxscoreRetryState\.json; fi/);
  }
});


test("el backfill programado respeta cooldown y el backfill manual puede forzarlo", () => {
  const unified = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");
  const manual = fs.readFileSync(new URL("../.github/workflows/prueba-boxscore-lab.yml", import.meta.url), "utf8");
  assert.match(unified, /github\.event_name.*workflow_dispatch[\s\S]*--all-finished --force-retry/);
  assert.match(unified, /else[\s\S]*node scripts\/sync-lab-boxscores\.cjs --all-finished\n/);
  assert.match(manual, /--all-finished --refresh-comparison --force-retry/);
});


test("el merge del estado de reintentos conserva intentos nuevos y limpia partidos completos", async () => {
  const { mergeRetryState } = await import("../scripts/merge-lab-boxscore-retry-state.cjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-retry-merge-"));
  try {
    const existingPath = path.join(dir, "current.json");
    const incomingPath = path.join(dir, "incoming.json");
    const boxesPath = path.join(dir, "boxes.json");
    fs.writeFileSync(existingPath, JSON.stringify({
      older: { attempts: 3, lastAttemptAt: "2026-12-11T12:00:00.000Z", nextRetryAt: "2026-12-11T14:00:00.000Z", lastOutcome: "incomplete" },
      newer: { attempts: 4, lastAttemptAt: "2026-12-11T15:00:00.000Z", nextRetryAt: "2026-12-11T17:00:00.000Z", lastOutcome: "error" },
      completed: { attempts: 1, lastAttemptAt: "2026-12-11T11:00:00.000Z", nextRetryAt: "2026-12-11T12:00:00.000Z", lastOutcome: "incomplete" }
    }));
    fs.writeFileSync(incomingPath, JSON.stringify({
      older: { attempts: 2, lastAttemptAt: "2026-12-11T10:00:00.000Z", nextRetryAt: "2026-12-11T12:00:00.000Z", lastOutcome: "incomplete" },
      newer: { attempts: 1, lastAttemptAt: "2026-12-11T13:00:00.000Z", nextRetryAt: "2026-12-11T14:00:00.000Z", lastOutcome: "error" },
      added: { attempts: 1, lastAttemptAt: "2026-12-11T13:00:00.000Z", nextRetryAt: "2026-12-11T14:00:00.000Z", lastOutcome: "not_final" }
    }));
    fs.writeFileSync(boxesPath, JSON.stringify({
      completed: { status: "finished", players: [{ id: 1 }], teamComparison: { home: {}, away: {} } }
    }));
    const result = mergeRetryState(existingPath, incomingPath, boxesPath);
    const merged = JSON.parse(fs.readFileSync(existingPath, "utf8"));
    assert.equal(merged.older.attempts, 3);
    assert.equal(merged.newer.attempts, 4);
    assert.equal(merged.added.attempts, 1);
    assert.equal(merged.completed, undefined);
    assert.equal(result.preservedNewer, 2);
    assert.equal(result.clearedComplete, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test("la sincronización paralela LAB fusiona el backoff con main y no reemplaza estado más nuevo", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");
  assert.match(workflow, /data\/lab\/labBoxscoreRetryState\.json/);
  assert.match(workflow, /merge-lab-boxscore-retry-state\.cjs/);
  assert.match(workflow, /merge-lab-fixture\.cjs/);
  assert.match(workflow, /cp artefactos\/lab\/labSchedule\.json \/tmp\/labSchedule\.incoming\.json/);
  assert.doesNotMatch(workflow, /cp artefactos\/lab\/labSchedule\.json data\/lab\/labSchedule\.json/);
  assert.match(workflow, /git fetch origin main[\s\S]*git reset --hard origin\/main/);
});


test("los eventos automáticos respetan cooldown y solo los backfills manuales fuerzan reintentos", () => {
  const importer = fs.readFileSync(new URL("../scripts/sync-lab-boxscores.cjs", import.meta.url), "utf8");
  const puntual = fs.readFileSync(new URL("../.github/workflows/publicar-estadisticas-partido.yml", import.meta.url), "utf8");
  const manual = fs.readFileSync(new URL("../.github/workflows/prueba-boxscore-lab.yml", import.meta.url), "utf8");
  const republicar = fs.readFileSync(new URL("../.github/workflows/republicar-partidos-pendientes.yml", import.meta.url), "utf8");
  assert.match(importer, /function selectImportCandidates/);
  assert.match(importer, /if \(!forceRetry && !isRetryDue\(retryState, match\.id, now\)\)/);
  assert.doesNotMatch(puntual, /--force-retry/);
  assert.match(manual, /--all-finished --refresh-comparison --force-retry/);
  assert.match(republicar, /fue retirado/);
  assert.doesNotMatch(republicar, /--force-retry/);
});


test("la fusión de fixture conserva resultados históricos, administrativos y partidos omitidos", async () => {
  const { mergeFixture } = await import("../scripts/merge-lab-fixture.cjs");
  const complete = (date, homeTeamId, awayTeamId, homeScore, awayScore) => ({
    status: "finished", date, homeTeamId, awayTeamId, homeScore, awayScore,
    players: [{ id: 1, points: homeScore }],
    teamComparison: completeComparison()
  });
  const existing = {
    competition: "Liga Argentina", season: "2026-2027",
    teams: [{ teamId: 1, name: "Local" }, { teamId: 2, name: "Visitante" }],
    matches: [
      { id: "old-1", date: "2026-10-01", status: "finished", homeScore: 88, awayScore: 80, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 } },
      { id: "admin-1", date: "2026-10-02", status: "finished", resultType: "administrative_forfeit", resultNote: "Resolución oficial", homeScore: 20, awayScore: 0, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 } },
      { id: "missing-old", date: "2026-10-03", status: "finished", homeScore: 75, awayScore: 70, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 } }
    ]
  };
  const incoming = {
    competition: "Liga Argentina", season: "2026-2027",
    teams: [{ teamId: 3, name: "Nuevo equipo" }],
    matches: [
      { id: "old-1", date: "2026-10-01", status: "finished", homeScore: 90, awayScore: 85, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 } },
      { id: "admin-1", date: "2026-10-02", status: "scheduled", homeScore: 0, awayScore: 0, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 } },
      { id: "new-1", date: "2026-12-11", status: "scheduled", homeScore: 0, awayScore: 0, homeTeam: { teamId: 2 }, awayTeam: { teamId: 3 } }
    ]
  };
  const boxes = {
    "admin-1": complete("2026-10-02", 1, 2, 20, 0),
    "new-1": complete("2026-12-11", 2, 3, 91, 85)
  };
  const { fixture, stats } = mergeFixture(existing, incoming, boxes, "2026-12-11");
  const byId = Object.fromEntries(fixture.matches.map(match => [match.id, match]));
  assert.equal(byId["old-1"].homeScore, 88);
  assert.equal(byId["old-1"].awayScore, 80);
  assert.equal(byId["admin-1"].resultType, "administrative_forfeit");
  assert.equal(byId["admin-1"].resultNote, "Resolución oficial");
  assert.equal(byId["admin-1"].homeScore, 20);
  assert.equal(byId["missing-old"].homeScore, 75);
  assert.equal(byId["new-1"].homeScore, 91);
  assert.equal(fixture.teams.length, 3);
  assert.equal(stats.preservedHistorical, 1);
  assert.equal(stats.preservedAdministrative, 1);
  assert.equal(stats.appliedBoxscores, 1);
  assert.equal(stats.restoredMissing, 1);
  const fixtureSync = fs.readFileSync(new URL("../scripts/sync-lab-fixture.cjs", import.meta.url), "utf8");
  assert.match(fixtureSync, /!isAdministrativeForfeit\(match\)/);
  assert.match(fixtureSync, /box\.homeScore != null && box\.awayScore != null/);
  assert.match(fixtureSync, /preserveAdministrativeClassification\(match, previousMatches\)/);
});

test("el merge del fixture reconoce partidos administrativos cuando cambia el ID oficial y no duplica el partido", () => {
  const oldAdmin = {
    id: "old-id", date: "2026-11-20", status: "score_available",
    resultType: "administrative_forfeit", resultNote: "Adjudicado 0-20",
    homeScore: 0, awayScore: 20,
    homeTeam: { teamId: 112548, name: "COMUNICACIONES" },
    awayTeam: { teamId: 114446, name: "SAN ISIDRO" }
  };
  const incomingMatch = {
    id: "new-id", date: "2026-11-20", status: "score_available",
    homeScore: 0, awayScore: 20,
    homeTeam: { teamId: 112548, name: "COMUNICACIONES" },
    awayTeam: { teamId: 114446, name: "SAN ISIDRO" }
  };
  const { fixture, stats } = mergeFixture(
    { teams: [], matches: [oldAdmin] },
    { teams: [], matches: [incomingMatch] },
    {},
    "2026-12-11"
  );
  assert.equal(fixture.matches.length, 1);
  assert.equal(fixture.matches[0].id, "new-id");
  assert.equal(fixture.matches[0].resultType, "administrative_forfeit");
  assert.equal(fixture.matches[0].resultNote, "Adjudicado 0-20");
  assert.equal(stats.preservedAdministrative, 1);
  assert.equal(stats.restoredMissing, 0);
});

test("el publicador de resultados LAB ignora administrativos y boxscores de otra fecha", async () => {
  const { isValidBoxscoreForMatch, publishResults } = await import("../scripts/publish-lab-results.cjs");
  const box = (date, homeTeamId, awayTeamId, homeScore, awayScore) => ({
    status: "finished", date, homeTeamId, awayTeamId, homeScore, awayScore,
    players: [{ id: 1 }], teamComparison: { home: {}, away: {} }
  });
  const admin = {
    id: "admin", date: "2026-10-01", status: "finished", resultType: "administrative_forfeit",
    homeScore: 20, awayScore: 0, homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }
  };
  const moved = {
    id: "moved", date: "2026-10-02", status: "scheduled", homeScore: 0, awayScore: 0,
    homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }
  };
  const valid = {
    id: "valid", date: "2026-10-03", status: "scheduled", homeScore: 0, awayScore: 0,
    homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }
  };
  assert.equal(isValidBoxscoreForMatch(admin, box("2026-10-01", 1, 2, 20, 0)), false);
  assert.equal(isValidBoxscoreForMatch(moved, box("2026-10-01", 1, 2, 80, 75)), false);
  assert.equal(isValidBoxscoreForMatch(valid, { ...box("2026-10-03", 1, 2, 0, 85), homeScore: null }), false);
  const result = publishResults({ matches: [admin, moved, valid] }, {
    admin: box("2026-10-01", 1, 2, 20, 0),
    moved: box("2026-10-01", 1, 2, 80, 75),
    valid: box("2026-10-03", 1, 2, 90, 85)
  });
  const byId = Object.fromEntries(result.fixture.matches.map(match => [match.id, match]));
  assert.equal(byId.admin.homeScore, 20);
  assert.equal(byId.admin.resultType, "administrative_forfeit");
  assert.equal(byId.moved.homeScore, 0);
  assert.equal(byId.valid.homeScore, 90);
  assert.equal(result.published, 1);
});


test("una corrección oficial sin autoridad o referencia se rechaza sin alterar el histórico", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-correction-guard-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const oldBox = {
      status: "finished", players: [{ id: 1, points: 20 }],
      teamComparison: completeComparison()
    };
    const correctedBox = {
      status: "finished", players: [{ id: 1, points: 21 }],
      teamComparison: completeComparison()
    };
    fs.writeFileSync(existingPath, JSON.stringify({ matchA: oldBox }));
    fs.writeFileSync(incomingPath, JSON.stringify({ matchA: correctedBox }));
    assert.throws(() => mergeHistory(existingPath, incomingPath, {
      allowCorrections: ["matchA"], reason: "Corrección oficial"
    }), /correction-authority/);
    assert.deepEqual(JSON.parse(fs.readFileSync(existingPath, "utf8")).matchA, oldBox);
    assert.equal(fs.existsSync(path.join(dir, "labBoxscoreCorrections.json")), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test("los PJ de planteles LAB solo cuentan boxscores completos, de la fecha correcta y no administrativos", async () => {
  const { isBoxscoreForMatch } = await import("../scripts/lab-roster-validation.cjs");
  const match = {
    id: "match-roster", date: "2026-12-01", status: "finished", homeScore: 80, awayScore: 75,
    homeTeam: { teamId: 1 }, awayTeam: { teamId: 2 }
  };
  const box = {
    status: "finished", date: "2026-12-01", homeTeamId: 1, awayTeamId: 2,
    homeScore: 80, awayScore: 75, players: [{ id: 10, teamId: 1, minutes: "10:00" }],
    teamComparison: {
      home: { rebounds: 30, assists: 18, steals: 7, blocks: 4, turnovers: 12, fouls: 20,
        fieldGoals: { made: 30, attempted: 60, percentage: 50 },
        twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
        threePointers: { made: 10, attempted: 25, percentage: 40 },
        freeThrows: { made: 15, attempted: 20, percentage: 75 } },
      away: { rebounds: 29, assists: 17, steals: 6, blocks: 3, turnovers: 11, fouls: 19,
        fieldGoals: { made: 29, attempted: 60, percentage: 48.3 },
        twoPointers: { made: 19, attempted: 35, percentage: 54.3 },
        threePointers: { made: 10, attempted: 25, percentage: 40 },
        freeThrows: { made: 15, attempted: 20, percentage: 75 } }
    }
  };
  assert.equal(isBoxscoreForMatch(match, box), true);
  assert.equal(isBoxscoreForMatch({ ...match, resultType: "administrative_forfeit" }, box), false);
  assert.equal(isBoxscoreForMatch(match, { ...box, date: "2026-11-30" }), false);
  assert.equal(isBoxscoreForMatch(match, { ...box, teamComparison: null }), false);
  assert.equal(isBoxscoreForMatch(match, { ...box, homeScore: null }), false);
  const builder = fs.readFileSync(new URL("../scripts/build-lab-rosters.cjs", import.meta.url), "utf8");
  assert.match(builder, /usedBoxIds\.has\(sourceId\)/);
  assert.match(builder, /usedBoxIds\.add\(sourceBoxId\)/);
});


test("un boxscore con objetos colectivos vacíos sigue incompleto y puede recuperarse", async () => {
  const { hasCompleteBoxscore } = await import("../scripts/lab-poll-window.cjs");
  const partial = {
    status: "finished", players: [{ id: 1, points: 20 }],
    teamComparison: { home: {}, away: {} }
  };
  assert.equal(shouldImportBoxscore(partial), true);
  assert.equal(hasCompleteBoxscore(partial), false);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-partial-recovery-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const recovered = {
      status: "finished", players: [{ id: 1, points: 20 }],
      teamComparison: completeComparison()
    };
    fs.writeFileSync(existingPath, JSON.stringify({ matchA: partial }));
    fs.writeFileSync(incomingPath, JSON.stringify({ matchA: recovered }));
    const result = mergeHistory(existingPath, incomingPath);
    assert.equal(result.protectedImmutable, 0);
    assert.equal(result.preservedHigherQuality, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(existingPath, "utf8")).matchA, recovered);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

 
test("el importador LAB excluye administrativos en selección de partidos", () => {
  const importer = fs.readFileSync(new URL("../scripts/sync-lab-boxscores.cjs", import.meta.url), "utf8");
  assert.match(importer, /if \(isAdministrativeForfeit\(match\)\) return false/);
  const classifier = fs.readFileSync(new URL("../scripts/lab-match-classification.cjs", import.meta.url), "utf8");
  assert.match(classifier, /match\?\.resultType === "administrative_forfeit"/);
  const fixture = JSON.parse(fs.readFileSync(new URL("../data/lab/labSchedule.json", import.meta.url), "utf8"));
  const admin = fixture.matches.filter(match => match.resultType === "administrative_forfeit");
  assert.ok(admin.length > 0);
  assert.ok(admin.every(match => match.homeScore != null && match.awayScore != null));
});


test("una corrección autorizada sin versión previa completa se rechaza sin modificar histórico ni auditoría", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-invalid-correction-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const auditPath = path.join(dir, "labBoxscoreCorrections.json");
    const oldBox = { status: "finished", players: [{ id: 1, points: 10 }], teamComparison: completeComparison() };
    const replacement = { status: "finished", players: [{ id: 1, points: 11 }], teamComparison: completeComparison() };
    fs.writeFileSync(existingPath, JSON.stringify({ matchA: oldBox }));
    fs.writeFileSync(incomingPath, JSON.stringify({ matchB: replacement }));
    const before = fs.readFileSync(existingPath, "utf8");

    assert.throws(() => mergeHistory(existingPath, incomingPath, {
      allowCorrections: ["matchB"],
      reason: "Rectificación oficial",
      authority: "Liga Argentina",
      reference: "https://official.example/correction",
      auditPath
    }), /No existe una versión histórica previa/);

    assert.equal(fs.readFileSync(existingPath, "utf8"), before);
    assert.equal(fs.existsSync(auditPath), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("todas las correcciones autorizadas quedan marcadas como aplicadas en la auditoría", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lab-multiple-corrections-"));
  try {
    const existingPath = path.join(dir, "existing.json");
    const incomingPath = path.join(dir, "incoming.json");
    const auditPath = path.join(dir, "labBoxscoreCorrections.json");
    const oldA = { status: "finished", players: [{ id: 1, points: 10 }], teamComparison: completeComparison() };
    const oldB = { status: "finished", players: [{ id: 2, points: 20 }], teamComparison: completeComparison() };
    const newA = { ...oldA, players: [{ id: 1, points: 11 }] };
    const newB = { ...oldB, players: [{ id: 2, points: 21 }] };
    fs.writeFileSync(existingPath, JSON.stringify({ matchA: oldA, matchB: oldB }));
    fs.writeFileSync(incomingPath, JSON.stringify({ matchA: newA, matchB: newB }));

    const result = mergeHistory(existingPath, incomingPath, {
      allowCorrections: ["matchA", "matchB"],
      reason: "Rectificación oficial de ambas planillas",
      authority: "Liga Argentina",
      reference: "https://official.example/corrections",
      auditPath
    });
    const audit = JSON.parse(fs.readFileSync(auditPath, "utf8"));
    assert.equal(result.corrected, 2);
    assert.equal(audit.length, 2);
    assert.ok(audit.every(entry => entry.status === "applied" && entry.appliedAt));
    assert.deepEqual(audit.map(entry => entry.matchId).sort(), ["matchA", "matchB"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
