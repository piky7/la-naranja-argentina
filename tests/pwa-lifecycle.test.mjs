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

test("la PWA registra el service worker y comprueba actualizaciones al abrir", () => {
  assert.ok(main.includes("registerSW({"));
  assert.ok(main.includes("immediate: true"));
  assert.ok(main.includes("registration.update()"));
  assert.ok(vite.includes('registerType: "prompt"'));
  assert.ok(main.includes("onNeedRefresh()"));
});

test("la apertura espera la comprobación de actualización y no libera la interfaz por temporizador", () => {
  assert.ok(main.includes("await registration.update()"));
  assert.ok(main.includes("if (registration.waiting)"));
  assert.ok(main.includes("await activateWaitingVersion(updateSW, registration)"));
  assert.ok(main.includes("openApp()"));
  assert.ok(main.includes("await waitForInstallingWorker(registration)"));
  assert.ok(main.includes("function waitForInstallingWorker(registration, timeoutMs = 15000)"));
  assert.ok(main.includes("worker.addEventListener(\"statechange\", onStateChange)"));
});

test("una versión nueva en espera se activa antes de mostrar la aplicación", () => {
  assert.ok(main.includes("async function activateWaitingVersion(updateSW, registration)"));
  assert.ok(main.includes("if (appRendered || updateActivationStarted || !registration?.waiting) return false"));
  assert.ok(main.includes("await updateSW(true)"));
  assert.ok(main.includes("onNeedRefresh()"));
  assert.ok(main.includes("await activateWaitingVersion(updateSW, registration)"));
  assert.ok(main.includes("onRegisterError: handleStartupError"));
});

test("una actualización detectada durante la navegación queda pendiente para el próximo inicio", () => {
  assert.ok(main.includes("if (!appRendered) void activateWaitingVersion(updateSW, currentRegistration)"));
  assert.ok(main.includes("// Si la app ya está en uso, no activar ni recargar: se aplicará al próximo inicio."));
  assert.ok(main.includes("if (appRendered || updateActivationStarted || !registration?.waiting) return false"));
});

test("la pantalla de apertura muestra el spinner y el texto acordado", () => {
  assert.ok(html.includes('id="lna-startup"'));
  assert.ok(html.includes('class="lna-spinner"'));
  assert.ok(html.includes("Abriendo LNA"));
  assert.ok(!html.includes("Comprobando actualizaciones"));
});

test("la aplicación abre aunque el service worker no esté disponible", () => {
  assert.ok(main.includes("'serviceWorker' in navigator"));
  assert.ok(main.includes("onRegisterError: handleStartupError"));
  assert.ok(main.includes("appRendered"));
  assert.ok(main.includes("else {\n  openApp()"));
});

test("la pantalla de apertura se retira una sola vez cuando React está listo", () => {
  assert.ok(main.includes("if (appRendered) return"));
  assert.ok(main.includes("document.getElementById('lna-startup')?.remove()"));
});


test("React se prepara detrás de la pantalla de apertura mientras se verifica la versión", () => {
  assert.ok(main.includes("let appMounted = false"));
  assert.ok(main.includes("function mountApp()"));
  assert.ok(main.includes("mountApp()\n\n// No liberar la interfaz"));
  assert.ok(main.includes("function openApp()"));
  assert.ok(main.includes("document.getElementById('lna-startup')?.remove()"));
});
