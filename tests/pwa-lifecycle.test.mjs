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

test("la PWA registra el service worker y comprueba actualizaciones en segundo plano", () => {
  assert.match(main, /registerSW\(\{/);
  assert.match(main, /immediate:\s*true/);
  assert.match(main, /registration\.update\(\)/);
  assert.match(vite, /registerType:\s*"prompt"/);
  assert.match(main, /onNeedRefresh\(\)/);
});

test("la apertura no espera la descarga ni instalación de una actualización", () => {
  assert.match(main, /const startupFallback = window\.setTimeout\(openApp, 1800\)/);
  assert.match(main, /onNeedRefresh\(\)\s*\{/);
  assert.match(main, /No activar ni recargar durante el arranque/);
  assert.doesNotMatch(main, /waitForInstallingWorker/);
  assert.doesNotMatch(main, /updateSW\(true\)/);
});

test("una actualización detectada queda pendiente sin recargar la aplicación", () => {
  assert.match(main, /onNeedRefresh\(\)/);
  assert.match(main, /registration\.update\(\)/);
  assert.doesNotMatch(main, /applyUpdateAtStartup/);
  assert.doesNotMatch(main, /window\.location\.reload/);
});

test("la pantalla de apertura muestra el spinner y el texto acordado", () => {
  assert.match(html, /id="lna-startup"/);
  assert.match(html, /class="lna-spinner"/);
  assert.match(html, /Abriendo LNA/);
  assert.doesNotMatch(html, /Comprobando actualizaciones/);
});

test("la aplicación abre aunque el service worker no esté disponible", () => {
  assert.match(main, /'serviceWorker' in navigator/);
  assert.match(main, /onRegisterError:\s*handleStartupError/);
  assert.match(main, /appRendered/);
  assert.match(main, /else \{\s*openApp\(\)/);
});

test("la pantalla de apertura se retira una sola vez cuando React está listo", () => {
  assert.match(main, /if \(appRendered\) return/);
  assert.match(main, /document\.getElementById\('lna-startup'\)\?\.remove\(\)/);
});
