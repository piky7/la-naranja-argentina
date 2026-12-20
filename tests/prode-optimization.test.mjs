import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("la aplicación no carga módulos ni rutas de cuenta, perfil o Prode", () => {
  const app = read("src/App.jsx");
  const header = read("src/components/Header.jsx");
  assert.doesNotMatch(app, /Prode|Perfil|Admin|invitacion|prodeVisited/);
  assert.doesNotMatch(header, /ProdeProfileAccess|\/prode|\/perfil/);
});

test("la aplicación conserva los tres torneos y las secciones deportivas", () => {
  const app = read("src/App.jsx");
  const header = read("src/components/Header.jsx");
  for (const route of ["/", "/liga", "/equipos", "/jugadores", "/estadisticas", "/federal"]) {
    assert.ok(app.includes(route), "Falta la ruta deportiva " + route);
  }
  assert.match(header, /Liga Nacional/);
  assert.match(header, /Liga Argentina/);
  assert.match(header, /Liga Federal/);
});
