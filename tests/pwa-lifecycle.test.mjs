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

test("la PWA registra el service worker y comprueba actualizaciones al abrir", () => {
  assert.match(main, /registerSW\\(\\{/);
  assert.match(main, /immediate:\\s*true/);
  assert.match(main, /registration\\.update\\(\\)/);
  assert.match(vite, /registerType:\\s*"prompt"/);
  assert.match(main, /onNeedRefresh\\(\\)/);
});

test("la apertura mantiene Abriendo LNA durante la comprobación con un límite de seguridad", () => {
  assert.match(main, /window\\.setTimeout\\(\\(\\) => \\{/);
  assert.match(main, /if \\(!updateActivationStarted\\) openApp\\(\\)/);
  assert.match(main, /\\}, 7000\\)/);
  assert.match(main, /await registration\\.update\\(\\)/);
  assert.doesNotMatch(main, /waitForInstallingWorker/);
});

test("una versión nueva en espera se activa antes de mostrar la aplicación", () => {
  assert.match(main, /async function activateWaitingVersion\\(updateSW, registration\\)/);
  assert.match(main, /if \\(updateActivationStarted \\|\\| !registration\\?\\.waiting\\) return false/);
  assert.match(main, /await updateSW\\(true\\)/);
  assert.match(main, /onNeedRefresh\\(\\) \\{/);
  assert.match(main, /await activateWaitingVersion\\(updateSW, registration\\)/);
  assert.match(main, /onRegisterError: handleStartupError/);
});

test("la pantalla de apertura muestra el spinner y el texto acordado", () => {
  assert.match(html, /id="lna-startup"/);
  assert.match(html, /class="lna-spinner"/);
  assert.match(html, /Abriendo LNA/);
  assert.doesNotMatch(html, /Comprobando actualizaciones/);
});

test("la aplicación abre aunque el service worker no esté disponible", () => {
  assert.match(main, /'serviceWorker' in navigator/);
  assert.match(main, /onRegisterError:\\s*handleStartupError/);
  assert.match(main, /appRendered/);
  assert.match(main, /else \\{\\s*openApp\\(\\)/);
});

test("la pantalla de apertura se retira una sola vez cuando React está listo", () => {
  assert.match(main, /if \\(appRendered\\) return/);
  assert.match(main, /document\\.getElementById\\('lna-startup'\\)\\?\\.remove\\(\\)/);
});
