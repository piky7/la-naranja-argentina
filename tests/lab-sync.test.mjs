import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { isLabMatchFinished } from "../src/utils/labMatchStatus.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { isOfficialFinal, parseScore, normalizePlayer, validateCompletedBoxscore, selectImportCandidates, parseOfficialTeamComparison, fetchOfficialPage } = require("../scripts/sync-lab-boxscores.cjs");
const { isAdministrativeForfeit } = require("../scripts/lab-match-classification.cjs");
const { isBoxscoreForMatch } = require("../scripts/lab-roster-validation.cjs");
const { pollDecision } = require("../scripts/lab-poll-window.cjs");
const { parseFixtureRows } = require("../scripts/parse-fixture-lab.cjs");
const { preserveHistoricalResult, preserveAdministrativeClassification, isAdministrativeForfeit: syncFixtureIsAdministrativeForfeit } = require("../scripts/sync-lab-fixture.cjs");

test("LAB permite refresco completo del fixture en un pedido explícito por push", () => {
  const result = pollDecision("push", "*/10 * * * *", "full", new Date("2026-12-11T16:00:00Z"));
  assert.deepEqual(result, { run: true, mode: "full" });
});

test("LAB conserva la clasificación administrativa aunque la fuente regenere el ID del partido", () => {
  const previous = [{
    id: "old-official-id", date: "2026-11-20", status: "score_available",
    resultType: "administrative_forfeit",
    resultNote: "Resultado adjudicado administrativamente 0-20; no hubo partido disputado ni estadísticas de juego.",
    homeScore: 0, awayScore: 20,
    homeTeam: { teamId: 112548, name: "COMUNICACIONES", slug: "comunicaciones" },
    awayTeam: { teamId: 114446, name: "SAN ISIDRO", slug: "san-isidro" }
  }];
  const refreshed = {
    id: "new-official-id", date: "2026-11-20", status: "score_available",
    statusSource: "score_presence_only", homeScore: 0, awayScore: 20,
    homeTeam: { teamId: 112548, name: "COMUNICACIONES", slug: "comunicaciones" },
    awayTeam: { teamId: 114446, name: "SAN ISIDRO", slug: "san-isidro" }
  };
  assert.equal(preserveAdministrativeClassification(refreshed, previous), true);
  assert.equal(refreshed.resultType, "administrative_forfeit");
  assert.match(refreshed.resultNote, /no hubo partido disputado/);
  assert.equal(syncFixtureIsAdministrativeForfeit(refreshed), true);
});

test("LAB reconoce únicamente estados oficiales de partido finalizado", () => {
  assert.equal(isOfficialFinal("Finalizado"), true);
  assert.equal(isOfficialFinal("FINAL"), true);
  assert.equal(isOfficialFinal("Final del partido"), true);
  assert.equal(isOfficialFinal("En juego"), false);
  assert.equal(isOfficialFinal("Descanso"), false);
  assert.equal(isOfficialFinal("Programado"), false);
  assert.equal(isOfficialFinal(""), false);
});

test("LAB interpreta el marcador oficial y rechaza valores vacíos", () => {
  assert.equal(parseScore("87"), 87);
  assert.equal(parseScore(" 102 "), 102);
  assert.equal(parseScore(""), null);
  assert.equal(parseScore("87-85"), null);
});

test("LAB solo valida una planilla completa con ambos equipos y puntos consistentes", () => {
  const match = {homeTeam:{teamId:11},awayTeam:{teamId:22}};
  const players = [
    ...Array.from({length:5},(_,i)=>({teamId:11,points:2,minutes:"10:00"})),
    ...Array.from({length:5},(_,i)=>({teamId:22,points:3,minutes:"10:00"}))
  ];
  const row = {
    rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0,
    fieldGoals: { made: 0, attempted: 0, percentage: 0 },
    twoPointers: { made: 0, attempted: 0, percentage: 0 },
    threePointers: { made: 0, attempted: 0, percentage: 0 },
    freeThrows: { made: 0, attempted: 0, percentage: 0 }
  };
  const comparison = { home: row, away: { ...row } };
  assert.equal(validateCompletedBoxscore(match,"Finalizado",10,15,players,comparison),null);
  assert.match(validateCompletedBoxscore(match,"En juego",10,15,players,comparison),/FINAL/);
  assert.match(validateCompletedBoxscore(match,"Finalizado",11,15,players,comparison),/suma de puntos/);
  assert.match(validateCompletedBoxscore(match,"Finalizado",10,15,players.slice(0,8),comparison),/cinco jugadores/);
  assert.match(validateCompletedBoxscore(match,"Finalizado",10,15,players,null),/comparativa/);
});

test("LAB no interpreta el 0-0 del fixture como resultado final", () => {
  const html = `
    <table><tbody><tr class="fila-tabla-calendarios datos-estadisticos">
      <td></td>
      <td><a href="/laligaargentina/equipo/1/11/home"><img alt="HOME"/></a></td>
      <td class="resultados"><strong>0</strong></td>
      <td class="resultados"><strong>0</strong></td>
      <td><a href="/laligaargentina/equipo/2/22/away"><img alt="AWAY"/></a></td>
      <td></td>
      <td class="fecha-campo"><strong>20/11/2026 20:30</strong></td>
      <td><a href="/laligaargentina/partido/abc/home-vs-away">Planilla</a></td>
    </tr></tbody></table>`;
  const [match] = parseFixtureRows(html);
  assert.ok(match);
  assert.equal(match.status,"scheduled");
  assert.equal(match.homeScore,0);
  assert.equal(match.awayScore,0);
});

test("LAB conserva como jugados los resultados históricos score_available", () => {
  const yesterday = new Date(Date.now() - 86400000);
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(yesterday);
  assert.equal(isLabMatchFinished({status:"score_available",date,homeScore:83,awayScore:78}), true);
  assert.equal(isLabMatchFinished({status:"score_available",date,homeScore:0,awayScore:0}), false);
  assert.equal(isLabMatchFinished({status:"score_available",date:"2999-01-01",homeScore:83,awayScore:78}), false);
  assert.equal(isLabMatchFinished({status:"finished",date:"2999-01-01",homeScore:83,awayScore:78}), true);
});


test("LAB conserva un resultado histórico score_available si la fuente lo reemplaza por 0-0", () => {
  const old = {
    id: "old-id", date: "2026-10-15", status: "score_available", homeScore: 78, awayScore: 79,
    homeTeam: { teamId: 112559 }, awayTeam: { teamId: 114766 }, statusSource: "official-score"
  };
  const refreshed = {
    id: "new-id", date: "2026-10-15", status: "scheduled", homeScore: 0, awayScore: 0,
    homeTeam: { teamId: 112559 }, awayTeam: { teamId: 114766 }
  };
  assert.equal(preserveHistoricalResult(refreshed, [old], "2026-12-10"), true);
  assert.equal(refreshed.homeScore, 78);
  assert.equal(refreshed.awayScore, 79);
  assert.equal(refreshed.status, "score_available");
});

test("LAB no conserva resultados históricos si cambian fecha/equipos o el marcador es inválido", () => {
  const old = {
    id: "same", date: "2026-10-15", status: "score_available", homeScore: 78, awayScore: 79,
    homeTeam: { teamId: 112559 }, awayTeam: { teamId: 114766 }
  };
  const changed = {
    id: "same", date: "2026-10-16", status: "scheduled", homeScore: 0, awayScore: 0,
    homeTeam: { teamId: 112559 }, awayTeam: { teamId: 114766 }
  };
  assert.equal(preserveHistoricalResult(changed, [old], "2026-12-10"), false);
  const invalid = { ...old, homeScore: 0, awayScore: 0 };
  const target = { ...changed, date: old.date };
  assert.equal(preserveHistoricalResult(target, [invalid], "2026-12-10"), false);
});


test("LAB conserva null cuando falta una estadística individual y no lo convierte en cero", () => {
  const player = normalizePlayer({
    IdJugador: 10, IdClub: 1, IdEquipo: 11, Puntos: 0,
    RebotesTotales: 0, Asistencias: 2, Recuperaciones: 0,
    Perdidas: 1, TaponCometido: 0, FaltaCometida: 2,
    TirosDos: { Aciertos: 0, Totales: 2 },
    TirosTres: { Aciertos: 1, Totales: 3 },
    TirosLibres: { Aciertos: 0, Totales: 0 }
  }, {});
  assert.equal(player.points, 0);
  assert.equal(player.rebounds, 0);
  assert.equal(player.assists, 2);
  assert.equal(player.blocks, 0);
  assert.equal(player.offensiveRebounds, null);
  assert.equal(player.defensiveRebounds, null);
  assert.equal(player.valuation, null);
  assert.equal(player.twoPointers.made, 0);
  assert.equal(player.threePointers.attempted, 3);
  assert.equal(player.freeThrows.attempted, 0);
  const unknownMinutes = normalizePlayer({ IdJugador: 11, IdClub: 1, IdEquipo: 11 }, {});
  assert.equal(unknownMinutes.minutes, "", "los minutos ausentes no deben etiquetarse como DNP 00:00");
});

test("LAB rechaza una planilla si faltan puntos individuales en vez de sumarlos como cero", () => {
  const match = { homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 } };
  const players = [
    ...Array.from({ length: 5 }, (_, i) => ({ teamId: 11, points: i === 0 ? null : 2, minutes: "10:00" })),
    ...Array.from({ length: 5 }, () => ({ teamId: 22, points: 3, minutes: "10:00" }))
  ];
  assert.match(
    validateCompletedBoxscore(match, "Finalizado", 8, 15, players, { home: {}, away: {} }),
    /puntos individuales ausentes/
  );
});


test("LAB planteles no promedian campos ausentes como cero", () => {
  const builder = fs.readFileSync(new URL("../scripts/build-lab-rosters.cjs", import.meta.url), "utf8");
  assert.match(builder, /statSamples/);
  assert.match(builder, /p\.statSamples\[k\] \? \+\(p\.totals\[k\]\/p\.statSamples\[k\]\)\.toFixed\(1\) : null/);
  assert.match(builder, /parseOfficialStatValue\(value\)/);
});


test("el forfeit Comunicaciones–San Isidro queda clasificado y excluido de polling, backfill e importación", () => {
  const fixture = JSON.parse(fs.readFileSync(new URL("../data/lab/labSchedule.json", import.meta.url), "utf8"));
  const admin = fixture.matches.find(match => match.date === "2026-11-20" &&
    match.resultType === "administrative_forfeit");
  assert.ok(admin, "el resultado administrativo debe conservar su clasificación semántica");
  assert.equal(admin.homeScore, 0);
  assert.equal(admin.awayScore, 20);
  assert.equal(isAdministrativeForfeit(admin), true);
  assert.equal(syncFixtureIsAdministrativeForfeit(admin), true, "el sincronizador del fixture debe usar el mismo clasificador");

  const ordinary = {
    ...admin, id: "ordinary-final", resultType: undefined,
    homeScore: 88, awayScore: 80, status: "finished"
  };
  const selected = selectImportCandidates([admin, ordinary], {}, {}, new Date("2026-12-11T16:00:00Z"), {
    allFinished: true, recent: false, target: null, forceRetry: true
  });
  assert.deepEqual(selected.map(match => match.id), ["ordinary-final"]);
  const backfillDecision = pollDecision("workflow_dispatch", "*/10 * * * *", "backfill", new Date("2026-12-11T16:00:00Z"), {});
  assert.deepEqual(backfillDecision, { run: true, mode: "backfill" });
  const backfillSelected = selectImportCandidates([admin, ordinary], {}, {}, new Date("2026-12-11T16:00:00Z"), {
    allFinished: true, recent: false, target: null, forceRetry: true
  });
  assert.deepEqual(backfillSelected.map(match => match.id), ["ordinary-final"], "el backfill completo también excluye el forfeit");

  const box = {
    status: "finished", date: admin.date, homeTeamId: admin.homeTeam.teamId,
    awayTeamId: admin.awayTeam.teamId, homeScore: 0, awayScore: 20,
    players: [{ id: 1 }], teamComparison: { home: {}, away: {} }
  };
  assert.equal(isBoxscoreForMatch(admin, box), false);

  const retryState = Object.fromEntries(fixture.matches.filter(match => !isAdministrativeForfeit(match))
    .map(match => [match.id, { nextRetryAt: "2999-01-01T00:00:00.000Z" }]));
  const polling = pollDecision("schedule", "*/10 * * * *", "", new Date("2026-12-11T16:00:00Z"), retryState);
  assert.equal(polling.run, false, "el único partido vencido no puede ser el administrativo");
});

test("LAB no inventa porcentaje cero cuando la fuente omite el porcentaje", () => {
  const labels = ["TC", "2P", "3P", "TL", "Reb.", "As.", "Rec.", "Tap.", "Pér.", "Faltas Com."];
  const values = ["30 / 60", "20 / 35", "10 / 25", "15 / 20", "30", "18", "7", "4", "12", "20"];
  const html = '<div id="scroll-comparativa"><div class="tablaResultadosEstadisticas">' +
    labels.map((label, i) => '<div class="linea"><div class="col">' + values[i] +
      '</div><div class="col"><span class="stat-nombre-abrev">' + label +
      '</span></div><div class="col">' + values[i] + '</div></div>').join("") +
    '</div></div>';
  const comparison = parseOfficialTeamComparison(require("cheerio").load(html));
  assert.equal(comparison.home.fieldGoals.percentage, 50);
  assert.equal(comparison.home.twoPointers.percentage, 57.1);
  assert.equal(comparison.home.threePointers.percentage, 40);
  assert.equal(comparison.home.freeThrows.percentage, 75);
});

test("LAB acepta un boxscore de prórroga sin imponer un límite de puntos o minutos reglamentarios", () => {
  const match = { homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 } };
  const players = [
    ...[22, 20, 20, 20, 20].map(points => ({ teamId: 11, points, minutes: "45:00" })),
    ...[20, 20, 20, 20, 20].map(points => ({ teamId: 22, points, minutes: "45:00" }))
  ];
  const row = {
    rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0,
    fieldGoals: { made: 30, attempted: 60, percentage: 50 },
    twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
    threePointers: { made: 10, attempted: 25, percentage: 40 },
    freeThrows: { made: 15, attempted: 20, percentage: 75 }
  };
  assert.equal(validateCompletedBoxscore(match, "Finalizado", 102, 100, players, { home: row, away: { ...row } }), null);
});

test("LAB no publica como final un partido suspendido aunque tenga marcador parcial", () => {
  const match = { homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 } };
  const players = [
    ...Array.from({ length: 5 }, () => ({ teamId: 11, points: 2, minutes: "10:00" })),
    ...Array.from({ length: 5 }, () => ({ teamId: 22, points: 3, minutes: "10:00" }))
  ];
  const row = {
    rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0,
    fieldGoals: { made: 30, attempted: 60, percentage: 50 },
    twoPointers: { made: 20, attempted: 35, percentage: 57.1 },
    threePointers: { made: 10, attempted: 25, percentage: 40 },
    freeThrows: { made: 15, attempted: 20, percentage: 75 }
  };
  assert.match(validateCompletedBoxscore(match, "Suspendido", 10, 15, players, { home: row, away: { ...row } }), /FINAL/);
});

test("la sincronización unificada ejecuta el validador estricto antes de publicar LAB", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/actualizar-lna-completo.yml", import.meta.url), "utf8");
  assert.ok(workflow.includes("Validar integridad histórica completa de LAB"));
  assert.ok(workflow.includes("node scripts/validate-lab-statistics.cjs"));
  assert.ok(workflow.includes("node scripts/sync-lab-boxscores.cjs --all-finished"));
});
test("LAB no importa una planilla final si falta una de las dos tablas oficiales", async () => {
  const originalFetch = global.fetch;
  const match = { officialUrl: "https://official.invalid/match", homeTeam: { teamId: 11 }, awayTeam: { teamId: 22 } };
  try {
    global.fetch = async () => ({
      ok: true, status: 200,
      text: async () => '<div id="status-partido">Finalizado</div><div id="score-local">80</div><div id="score-visitante">70</div><table class="tabla-estadisticas"></table>'
    });
    const result = await fetchOfficialPage(match);
    assert.equal(result.final, true);
    assert.match(result.reason, /dos tablas de jugadores/);
    assert.equal(result.players, undefined);
  } finally {
    global.fetch = originalFetch;
  }
});

test("LAB acepta una corrección oficial nueva y no conserva encima el marcador histórico anterior", () => {
  const old = {
    id: "corrected-match", date: "2026-10-15", status: "finished", homeScore: 80, awayScore: 79,
    homeTeam: { teamId: 112559 }, awayTeam: { teamId: 114766 }
  };
  const corrected = {
    ...old, homeScore: 81, awayScore: 79, statusSource: "official-correction"
  };
  assert.equal(preserveHistoricalResult(corrected, [old], "2026-12-11"), false);
  assert.equal(corrected.homeScore, 81);
  assert.equal(corrected.awayScore, 79);
});
