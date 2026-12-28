import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const home=read("src/pages/Home.jsx");
const liga=read("src/pages/Liga.jsx");
const popup=read("src/components/UpcomingMatchModal.jsx");
// El popup ya no incluye cuenta, Prode ni votaciones.

test("Home y Liga usan un solo popup de próximos partidos",()=>{
  for(const [name,source] of [["Home",home],["Liga",liga]]) {
    assert.match(source,/const loadUpcomingModal = \(\) => import\("\.\.\/components\/UpcomingMatchModal"\)/,name);
    assert.match(source,/const UpcomingMatchModal = lazy\(loadUpcomingModal\)/,name);
    assert.match(source,/<UpcomingMatchModal\b/,name);
    assert.doesNotMatch(source,/className="match-modal-overlay"\s+onClick/,name);
    assert.doesNotMatch(source,/upcomingTab === "comparativa"/,name);
  }
});

test("Popup compartido conserva comparativa y jugadores sin votaciones",()=>{
  for(const term of [
    "COMPARATIVA COLECTIVA · 2026/27",
    "ÚLTIMOS 5 PARTIDOS",
    "Últimos partidos",
    "upcomingTab === \"ultimos\"",
    "JUGADORES DESTACADOS",
    "upcoming-tabs-three",
  ]) assert.ok(popup.includes(term),"Se perdió: "+term);
});

test("El popup compartido conserva quintetos, puntos y estadísticas colectivas durante partidos LIVE",()=>{
  for(const term of ["<LiveMatchInfo","<LiveStartingFive","<LivePlayerStats","<LiveTeamStats","upcoming-live-tabs","formatLiveRemaining"]) {
    assert.ok(popup.includes(term),"Se perdió: "+term);
  }
});

test("Ambas pantallas pasan los mismos datos oficiales al popup",()=>{
  const props=[
    "selectedUpcomingMatch","getTeamPosition","getTeamRecord",
    "getTeamLastTwoMatches","getOfficialPlayerLeaders","getHighlightedPlayers",
    "getMatchStats","UPCOMING_COLLECTIVE_BY_TEAM","UPCOMING_COLLECTIVE_RANKS",
    "setSelectedMatch","setSelectedPlayer"
  ];
  for(const prop of props) {
    assert.ok(home.includes(prop+"={"),"Home: "+prop);
    assert.ok(liga.includes(prop+"={"),"Liga: "+prop);
  }
});

test("Los popups no contienen componentes ni pestañas de votación",()=>{
  for (const source of [popup, liga]) assert.doesNotMatch(source,/MatchVote|MvpPrediction|LiveMyVote|Votación|upcoming-prode-status/);
  assert.match(popup,/upcoming-tabs-four|upcoming-tabs-three/);
});
test("El popup de próximo partido respeta el viewport dinámico y las áreas seguras del navegador móvil",()=>{
  const css=read("src/components/PopupDeferredOverrides.css");
  assert.match(css,/\.match-modal-overlay:has\(> \.match-modal-upcoming\)/);
  assert.match(css,/height:\s*100dvh/);
  assert.match(css,/env\(safe-area-inset-top/);
  assert.match(css,/env\(safe-area-inset-bottom/);
  assert.match(css,/max-height:\s*calc\(100dvh/);
});
