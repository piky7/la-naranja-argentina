import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../src/App.jsx",import.meta.url),"utf8");

test("La portada permanece disponible como ruta inicial directa",()=>{
  assert.match(source,/import Home from "\.\/pages\/Home";/);
  assert.match(source,/const loadHomeLigaArgentina = \(\) => import\("\.\/pages\/HomeLigaArgentina"\);/);
  assert.match(source,/const HomeLigaArgentina = lazy\(loadHomeLigaArgentina\);/);
  assert.match(source,/selectedTournament === "lab" \? <HomeLigaArgentina \/> : <Home \/>/);
  assert.match(source,/<Route path="\/" element=/);
  assert.match(source,/<Suspense fallback=\{<RouteLoading \/>\}>/);
});

test("Las páginas secundarias se descargan solo cuando se navega a ellas",()=>{
  for(const name of ["Equipos","Equipo","Jugadores","Privacidad","Acerca","Admin"]){
    assert.match(source,new RegExp("const "+name+" = lazy\\(\\(\\) => import\\(\\\"\\.\\/pages/"+name+"\\\"\\)\\);"));
    assert.doesNotMatch(source,new RegExp("import "+name+" from "));
  }
  assert.match(source,/const loadProde = \(\) => import\("\.\/pages\/Prode"\);/);
  assert.match(source,/const Prode = lazy\(loadProde\);/);
  assert.doesNotMatch(source,/import Prode from /);
});

test("La precarga de secciones solo se inicia desde Inicio",()=>{
  assert.match(source,/const location = useLocation\(\)/);
  assert.match(source,/location\.pathname !== "\/"/);
  assert.match(source,/const preloadStarted = useRef\(false\)/);
  assert.match(source,/void loadHomeLigaArgentina\(\)\.catch\(\(\) => \{\}\)/);
  assert.match(source,/preloadStarted\.current = true/);
  assert.match(source,/\}, \[location\.pathname\]\)/);
  assert.match(source,/connection\?\.saveData/);
  assert.match(source,/requestIdleCallback/);
  assert.match(source,/const Liga = lazy\(loadLiga\)/);
  assert.match(source,/const Estadisticas = lazy\(loadEstadisticas\)/);
});

test("Prode se mantiene montado tras primera visita, con Suspense propio",()=>{
  assert.match(source,/prodeVisited && <div/);
  assert.match(source,/display: isProde \? undefined : "none"/);
  assert.match(source,/<Suspense fallback=\{isProde \? <RouteLoading \/> : null\}>/);
  assert.match(source,/<Prode \/>/);
  assert.match(source,/prode-page-reopened/);
});

test("Las fuentes externas de Prode se cargan de forma diferida al abrir la página",async()=>{
  const page=await import("node:fs").then(({readFileSync})=>readFileSync(new URL("../src/pages/Prode.jsx",import.meta.url),"utf8"));
  const styles=readFileSync(new URL("../src/pages/Prode.css",import.meta.url),"utf8");
  assert.match(page,/id = "lna-prode-fonts"/);
  assert.match(page,/fonts\.googleapis\.com\/css2\?family=Orbitron/);
  assert.match(page,/link\.media = "print"/);
  assert.match(page,/link\.onload = \(\) => \{ link\.media = "all"; \}/);
  assert.doesNotMatch(styles,/@import\s+url\(['"]https:\/\/fonts\.googleapis\.com/);
});



test("Los tres popups se precargan juntos durante inactividad",()=>{
  const home=readFileSync(new URL("../src/pages/Home.jsx",import.meta.url),"utf8");
  assert.match(home,/Promise\.allSettled\(\[loadUpcomingModal\(\), loadFinishedModal\(\), loadPlayerModal\(\)\]\)/);
  assert.match(home,/requestIdleCallback\(prepare, \{ timeout: 12000 \}\)/);
  assert.match(home,/}, 2800\)/);
  assert.doesNotMatch(home,/void loadUpcomingModal\(\);/);
});


test("los errores de chunks antiguos permiten renovar service worker y caché de app shell",()=>{
  assert.match(source,/async function recoverStaleAppShell\(\)/);
  assert.match(source,/navigator\.serviceWorker\.getRegistrations\(\)/);
  assert.match(source,/registration\.unregister\(\)/);
  assert.match(source,/name\.startsWith\("workbox-precache"\)/);
  assert.match(source,/name === "lna-navigation-v2"/);
  assert.match(source,/window\.location\.reload\(\)/);
  assert.match(source,/failed to fetch module/i);
  assert.match(source,/Actualizar aplicación/);
  assert.match(source,/void recoverStaleAppShell\(\)/);
});

test("la recuperación de chunks preserva la caché offline de estadísticas LAB",()=>{
  assert.doesNotMatch(source,/caches\.keys\(\)[\s\S]{0,500}delete\(name\).*lab-boxscores/s);
  assert.match(source,/Limpiar solo la caché de la app shell; preservar datos offline de LAB/);
});
