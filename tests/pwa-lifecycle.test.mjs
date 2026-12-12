import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = read("src/main.jsx");
const vite = read("vite.config.js");
const html = read("index.html");

test("la PWA comprueba actualizaciones al abrir y usa activación automática", () => {
  assert.match(main, /registerSW\(\{/);
  assert.match(main, /immediate:\s*true/);
  assert.match(main, /registration\.update\(\)/);
  assert.match(vite, /registerType:\s*"autoUpdate"/);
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
  assert.match(main, /startupFallback = window\.setTimeout\(openApp, 6000\)/);
  assert.match(main, /appRendered/);
});

test("la pantalla de apertura se retira una sola vez cuando React está listo", () => {
  assert.match(main, /if \(appRendered\) return/);
  assert.match(main, /document\.getElementById\('lna-startup'\)\?\.remove\(\)/);
});
