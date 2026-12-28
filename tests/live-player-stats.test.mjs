import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("LIVE incorpora estadísticas individuales provisionales desde la planilla oficial", () => {
  const worker = read("cloudflare-live-oficial/worker.js");
  assert.match(worker, /function extraerEstadisticasJugadores\(html, status\)/);
  assert.match(worker, /player\.Puntos/);
  assert.match(worker, /player\.RebotesTotales/);
  assert.match(worker, /player\.Asistencias/);
  assert.match(worker, /player\.TiempoJuego/);
  assert.match(worker, /status !== "live"\) return null/);
  assert.match(worker, /playerStats: marcador\.status === "live" \? marcador\.playerStats \|\| null : null/);
  assert.match(worker, /playerStats: score\.status === "live" \? playerStats : null/);
});

test("La solapa Puntos solo se integra al panel LIVE y no al boxscore final", () => {
  const popup = read("src/components/UpcomingMatchModal.jsx");
  const component = read("src/components/LivePlayerStats.jsx");
  assert.match(popup, /LivePlayerStats/);
  assert.match(popup, /upcomingTab === "puntos"/);
  assert.match(component, /live\?\.status === "live"/);
  assert.match(component, /live\?\.isStale !== true/);
  assert.match(component, /PTS/);
  assert.match(component, /REB/);
  assert.match(component, /AST/);
  assert.match(component, /MIN/);
});
