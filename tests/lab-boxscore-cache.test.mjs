import test from "node:test";
import assert from "node:assert/strict";
import { createLruCache } from "../src/utils/labBoxscoreCache.js";

test("la caché LAB mantiene un máximo de 120 planillas", () => {
  const cache = createLruCache(120);
  for (let i = 0; i < 150; i++) cache.set("match-" + i, { id: i });
  assert.equal(cache.size, 120);
  assert.equal(cache.has("match-0"), false);
  assert.equal(cache.has("match-29"), false);
  assert.equal(cache.has("match-30"), true);
  assert.equal(cache.has("match-149"), true);
});

test("la lectura refresca la antigüedad y conserva las planillas más usadas", () => {
  const cache = createLruCache(2);
  cache.set("a", 1);
  cache.set("b", 2);
  assert.equal(cache.get("a"), 1);
  cache.set("c", 3);
  assert.equal(cache.has("a"), true);
  assert.equal(cache.has("b"), false);
  assert.equal(cache.get("c"), 3);
});

test("actualizar una clave no duplica entradas", () => {
  const cache = createLruCache(2);
  cache.set("a", 1);
  cache.set("b", 2);
  cache.set("a", 3);
  assert.equal(cache.size, 2);
  assert.equal(cache.get("a"), 3);
});
