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
  assert.match(worker, /player\.TiempoJugado/);
  assert.match(worker, /player\.MinutosJugados/);
  assert.match(worker, /valuation: stat\("Valoracion", "Val", "VAL", "val"\)/);
  assert.match(worker, /blocks: stat\("Tapones", "TAP", "tap"/);
  assert.match(worker, /fouls: stat\("FaltasCometidas", "FaltasPersonales", "Faltas", "FaltasRealizadas"\)/);
  assert.doesNotMatch(worker, /fouls: stat\([^\n]*"Com"/);
  assert.match(worker, /columnValue\(row\[2\], \["faltascometidas", "faltaspersonales", "faltas"\]\)/);
  assert.match(worker, /const columnValue = \(rowHtml, aliases\)/);
  assert.match(worker, /columnValue\(row\[2\], \["tapones", "tap", "bloqueos"\]\)/);
  assert.match(worker, /columnValue\(row\[2\], \["com", "faltascometidas", "faltaspersonales", "faltas"\]\)/);
  assert.match(worker, /extraerEstadisticasJugadores\(marcadorHTML, marcador\.status\)/);
  assert.match(worker, /extraerEstadisticasJugadores\(html, marcador\.status\)/);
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
  const modal = read("src/components/PlayerModal.jsx");
  assert.match(modal, /\["VAL", gameMetric\("valuation"\)\]/);
  assert.match(modal, /gameMetric\("blocks"\)/);
  assert.match(modal, /gameMetric\("fouls"\)/);
  const styles = read("src/components/LivePlayerStats.css");
  assert.match(styles, /grid-template-columns:minmax\(0,1fr\) repeat\(4,minmax\(32px,40px\)\)/);
  assert.match(styles, /grid-template-columns:minmax\(0,1fr\) repeat\(4,minmax\(30px,36px\)\)/);
});

test("La solapa Planteles se reemplaza por Estadísticas colectivas LIVE", () => {
  const worker = read("cloudflare-live-oficial/worker.js");
  const popup = read("src/components/UpcomingMatchModal.jsx");
  const component = read("src/components/LiveTeamStats.jsx");
  assert.match(worker, /function extraerEstadisticasEquipos\(html, status\)/);
  assert.match(worker, /scroll-comparativa/);
  assert.match(worker, /teamStats: marcador\.status === "live"/);
  assert.match(popup, /upcomingTab === "estadisticas"/);
  assert.doesNotMatch(popup, /Planteles/);
  assert.match(component, /fieldGoals/);
  assert.match(component, /twoPoints/);
  assert.match(component, /threePoints/);
  assert.match(component, /freeThrows/);
  assert.match(component, /rebounds/);
  assert.match(component, /assists/);
  assert.match(component, /turnovers/);
});
