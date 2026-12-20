import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("el encabezado no ofrece acceso a cuenta ni notificaciones personales", () => {
  const header = read("src/components/Header.jsx");
  assert.doesNotMatch(header, /ProdeProfileAccess|NotificationBell|\/perfil/);
});

test("la aplicación no expone rutas de administración o autenticación", () => {
  const app = read("src/App.jsx");
  assert.doesNotMatch(app, /path="\/(admin|perfil|invitacion|prode)"/);
});
