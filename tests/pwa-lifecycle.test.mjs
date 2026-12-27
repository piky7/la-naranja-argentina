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

test("LNA no muestra una pantalla intermedia de apertura", () => {
  assert.ok(!html.includes("lna-startup"));
  assert.ok(!html.includes("Abriendo LNA"));
  assert.ok(!main.includes("lna-startup"));
});

test("la app se monta antes de registrar el service worker", () => {
  const renderIndex = main.indexOf("root.render(");
  const registerIndex = main.indexOf("registerSW({");
  assert.ok(renderIndex >= 0);
  assert.ok(registerIndex > renderIndex);
});

test("las actualizaciones se comprueban en segundo plano y se aplican automáticamente", () => {
  assert.ok(main.includes("immediate: true"));
  assert.ok(main.includes("void registration.update().catch"));
  assert.ok(main.includes("onNeedRefresh()"));
  assert.ok(main.includes("void updateSW(true)"));
  assert.ok(!main.includes("await registration.update()"));
  assert.ok(!main.includes("waitForInstallingWorker"));
});

test("la PWA conserva la estrategia prompt para activar la nueva versión al estar lista", () => {
  assert.ok(vite.includes('registerType: "prompt"'));
  assert.ok(vite.includes('navigateFallback: "/index.html"'));
});

test("un fallo del service worker no impide usar la aplicación", () => {
  assert.ok(main.includes("'serviceWorker' in navigator"));
  assert.ok(main.includes("onRegisterError(error)"));
  assert.ok(main.includes("root.render("));
});
