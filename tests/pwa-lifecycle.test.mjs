import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = read("src/main.jsx");
const vite = read("vite.config.js");

test("la PWA registra el service worker al iniciar y comprueba actualización solo con conexión", () => {
  assert.match(main, /registerSW\(\{[\s\S]*?immediate:\s*true/);
  assert.match(main, /onRegisteredSW\(_swUrl, registration\)/);
  assert.match(main, /if \(!registration \|\| !navigator\.onLine\) return/);
  assert.match(main, /registration\.update\(\)\.catch/);
});

test("una actualización nueva no fuerza la recarga de una sesión activa", () => {
  assert.match(vite, /registerType:\s*"prompt"/);
  assert.match(main, /onNeedRefresh\(\)\s*\{[\s\S]*?Intencionalmente no llamar updateSW\(\)/);
  assert.equal(main.split("\n").some(line => line.trimStart().startsWith("updateSW(")), false);
  assert.equal(main.split("\n").some(line => line.trimStart().startsWith("updateSW(")), false);
});

test("la comprobación de actualización no se repite al volver de segundo plano o cambiar el foco", () => {
  const registration = main.slice(main.indexOf("onRegisteredSW"), main.indexOf("createRoot"));
  assert.doesNotMatch(registration, /visibilitychange|focus|pageshow|setInterval|setTimeout/);
  assert.match(registration, /registration\.update\(\)/);
});
