import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = read("src/main.jsx");
const vite = read("vite.config.js");
const html = read("index.html");

test("la instalación del service worker no precarga imágenes ni fuentes", () => {
  assert.ok(vite.includes('globPatterns: ["**/*.{html,js,css,webmanifest}"]'));
  assert.match(vite, /lna-static-media-v1/);
  assert.match(vite, /handler: "CacheFirst"/);
});

test("la PWA comprueba actualizaciones al abrir y difiere la activación", () => {
  assert.match(main, /registerSW\(\{/);
  assert.match(main, /immediate:\s*true/);
  assert.match(main, /registration\.update\(\)/);
  assert.match(vite, /registerType:\s*"prompt"/);
  assert.match(main, /onNeedRefresh\(\)/);
});

test("una actualización detectada durante la navegación no se aplica", () => {
  assert.match(main, /if \(!startupPending \|\| updateStarted\) return/);
  assert.match(main, /startupPending = false/);
  assert.match(main, /applyUpdateAtStartup\(\)/);
});

test("la actualización pendiente se activa antes de mostrar la app al iniciar", () => {
  assert.match(main, /if \(registration\.waiting\)/);
  assert.match(main, /applyUpdateAtStartup\(\)/);
  assert.match(main, /updateSW\(true\)/);
  assert.match(main, /if \(!updateStarted\) openApp\(\)/);
  assert.match(main, /if \(!updateStarted\) openApp\(\)/);
  assert.match(main, /window\.clearTimeout\(startupFallback\)/);
});

test("la pantalla de apertura muestra el spinner y el texto acordado", () => {
  assert.match(html, /id="lna-startup"/);
  assert.match(html, /class="lna-spinner"/);
  assert.match(html, /Abriendo LNA/);
  assert.doesNotMatch(html, /Comprobando actualizaciones/);
});

test("la aplicación abre con la versión disponible si no hay conexión o falla la comprobación", () => {
  assert.match(main, /!navigator\.onLine/);
  assert.match(main, /onRegisterError:\s*handleStartupError/);
  assert.match(main, /appRendered/);
});

test("la pantalla de apertura se retira una sola vez cuando React está listo", () => {
  assert.match(main, /if \(appRendered\) return/);
  assert.match(main, /document\.getElementById\('lna-startup'\)\?\.remove\(\)/);
});
