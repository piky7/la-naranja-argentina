import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOfficialMatchStatus, isOfficialMatchFinished } from "../cloudflare-live-oficial/live-status.js";

test("normaliza estados finales, en juego y programados", () => {
  for (const value of ["FINAL", "Finalizado", "TERMINADA", "finished"]) assert.equal(normalizeOfficialMatchStatus(value), "finished");
  for (const value of ["COMENZADO", "En juego", "EN CURSO", "Entretiempo", "Cuarto 3", "Período 2"]) assert.equal(normalizeOfficialMatchStatus(value), "live");
  for (const value of ["Programado", "Próximo", "A jugar", "Pendiente"]) assert.equal(normalizeOfficialMatchStatus(value), "scheduled");
});

test("normaliza suspendidos y demorados sin confundirlos con programados", () => {
  for (const value of ["Suspendido", "Suspendida", "Aplazado", "Postergada"]) assert.equal(normalizeOfficialMatchStatus(value), "suspended");
  for (const value of ["Demorado", "Demorada", "Retrasado", "Delayed"]) assert.equal(normalizeOfficialMatchStatus(value), "delayed");
});

test("los estados vacíos o no reconocidos quedan desconocidos", () => {
  assert.equal(normalizeOfficialMatchStatus(""), "unknown");
  assert.equal(normalizeOfficialMatchStatus(null), "unknown");
  assert.equal(normalizeOfficialMatchStatus("cancelación sin formato oficial"), "unknown");
});

test("reconoce estados oficiales suspendidos/demorados con detalle adicional", () => {
  for (const value of ["Suspendido por lluvia", "Suspendida por razones operativas", "Aplazado por fuerza mayor", "Postergada por el árbitro"]) {
    assert.equal(normalizeOfficialMatchStatus(value), "suspended");
  }
  for (const value of ["Demorado por revisión", "Retrasada por inconvenientes"]) {
    assert.equal(normalizeOfficialMatchStatus(value), "delayed");
  }
});

test("la finalización exige bandera o estado oficial inequívoco", () => {
  assert.equal(isOfficialMatchFinished({ finalFlag: "true" }), true);
  assert.equal(isOfficialMatchFinished({ finalFlag: true }), true);
  assert.equal(isOfficialMatchFinished({ statuses: ["Finalizado"] }), true);
  assert.equal(isOfficialMatchFinished({ statuses: ["En juego"] }), false);
  assert.equal(isOfficialMatchFinished({ statuses: ["Desconocido"], finalFlag: false }), false);
});
