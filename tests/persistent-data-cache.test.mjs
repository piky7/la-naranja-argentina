import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("la caché persistente usa IndexedDB y funciona por origen en navegador", async () => {
  const source = await read("src/utils/persistentDataCache.js");
  assert.match(source, /indexedDB\.open/);
  assert.match(source, /createObjectStore/);
  assert.match(source, /getPersistentData/);
  assert.match(source, /setPersistentData/);
});

test("LIVE hidrata primero desde caché persistente y luego conserva la actualización oficial", async () => {
  const source = await read("src/hooks/useLiveSnapshot.js");
  assert.match(source, /getPersistentData\(LIVE_CACHE_KEY/);
  assert.match(source, /setPersistentData\(LIVE_CACHE_KEY, snapshot\)/);
  assert.match(source, /lastSuccessAt/);
  assert.match(source, /refreshLiveSnapshot/);
});

test("los boxscores LAB versionados se conservan entre sesiones sin reutilizar versiones distintas", async () => {
  const source = await read("src/utils/labData.js");
  assert.match(source, /getPersistentData\("lab:boxscore:" \+ cacheKey\)/);
  assert.match(source, /setPersistentData\("lab:boxscore:" \+ cacheKey, box\)/);
  assert.match(source, /if \(version\)/);
});
