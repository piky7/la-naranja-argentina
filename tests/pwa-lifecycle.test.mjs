import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = read("src/main.jsx");
const vite = read("vite.config.js");
const html = read("index.html");

test("la instalación del service worker no precarga imágenes ni fuentes", () => {
  assert.ok(vite.includes('globPatterns: ["**/*.{html,js,css,webmanifest}"]'));
  assert.ok(vite.includes("lna-static-media-v1"));
  assert.ok(vite.includes('handler: "CacheFirst"'));
});

test("la aplicación se monta y retira la pantalla de apertura antes de registrar el service worker", () => {
  const renderIndex = main.indexOf("root.render(");
  const removeIndex = main.indexOf("document.getElementById('lna-startup')?.remove()");
  const registerIndex = main.indexOf("registerSW({");
  assert.ok(renderIndex >= 0);
  assert.ok(removeIndex > renderIndex);
  assert.ok(registerIndex > removeIndex);
});

test("el chequeo de actualizaciones se ejecuta en segundo plano", () => {
  assert.ok(main.includes("registerSW({"));
  assert.ok(main.includes("immediate: true"));
  assert.ok(main.includes("void registration.update().catch"));
  assert.ok(!main.includes("await registration.update()"));
  assert.ok(!main.includes("waitForInstallingWorker"));
  assert.ok(!main.includes("updateSW(true)"));
});

test("una actualización descargada no recarga ni interrumpe la sesión actual", () => {
  assert.ok(main.includes("onNeedRefresh()"));
  assert.ok(main.includes("actualización lista para la próxima apertura"));
  assert.ok(main.includes("No forzar skipWaiting"));
  assert.ok(vite.includes('registerType: "prompt"'));
});

test("la pantalla de apertura muestra el spinner y el texto acordado", () => {
  assert.ok(html.includes('id="lna-startup"'));
  assert.ok(html.includes('class="lna-spinner"'));
  assert.ok(html.includes("Abriendo LNA"));
  assert.ok(!html.includes("Comprobando actualizaciones"));
});

test("un fallo del service worker no impide usar la aplicación", () => {
  assert.ok(main.includes("'serviceWorker' in navigator"));
  assert.ok(main.includes("onRegisterError(error)"));
  assert.ok(main.includes("root.render("));
});
