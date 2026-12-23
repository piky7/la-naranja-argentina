import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.jsx", import.meta.url), "utf8");

test("La interfaz espera la comprobación del snapshot de portada al iniciar", () => {
  assert.match(main, /import \{ loadHomeSnapshot \} from ["']\.\/utils\/homeSnapshot\.js["']/);
  assert.match(main, /warmLabBoxscoreIndex/);
  assert.match(main, /Promise\.allSettled\(\[loadHomeSnapshot\(\), warmLabBoxscoreIndex\(\)\]\)/);
  assert.match(main, /await openAppWhenReady\(\)/);
});

test("Una actualización del Service Worker no se activa a mitad de la sesión", () => {
  assert.match(main, /if \(appRendered \|\| updateActivationStarted \|\| !registration\?\.waiting\) return false/);
  assert.match(main, /onNeedRefresh\(\)\s*\{\s*if \(!appRendered\)/);
});
