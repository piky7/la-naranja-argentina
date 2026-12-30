import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const vite = read("vite.config.js");
const splitter = read("scripts/split-lab-boxscores.cjs");
const loader = read("src/utils/labData.js");
const headers = read("public/_headers");

test("Workbox excluye del precache los shards JSON públicos de LAB", () => {
  assert.match(vite, /globIgnores:\s*\["\*\*\/lab-boxscores\/\*\.json"\]/);
  assert.match(splitter, /const filename = "labBoxscores-" \+ String\(index \+ 1\)\.padStart\(4, "0"\) \+ "\.json"/);
  assert.match(splitter, /path\.join\(publicDir, filename\)/);
  assert.match(splitter, /shardFiles\[String\(matchId\)\] = filename/);
  assert.match(loader, /lab-boxscores\/index\.json/);
  assert.match(loader, /lab-boxscores\/\$\{filename\}\$\{versionQuery\}/);
  assert.match(loader, /index\.shardVersions\[sourceId\]/);
  assert.match(splitter, /createHash\("sha256"\)\.update\(serializedShard\)/);
  assert.match(splitter, /shardVersions\[String\(matchId\)\] = shardVersion/);
});

test("Workbox consulta el índice LAB siempre en red y conserva caché versionada para shards", () => {
  const routes = vite.split("urlPattern:").slice(1).map(route => route.split("\\n")[0]);
  assert.ok(routes.some(route => route.includes("lab-boxscores") && route.includes("index")));
  assert.ok(routes.some(route => route.includes("lab-boxscores") && route.includes("[^/]+") && route.includes(".json")));
  const shardPattern = /\/lab-boxscores\/[^/]+\.json(?:\?.*)?$/;
  assert.ok(shardPattern.test("https://lanaranjaargentina.com.ar/lab-boxscores/123.json?v=abcdef1234567890"));
  assert.ok(shardPattern.test("https://lanaranjaargentina.com.ar/lab-boxscores/123.json"));
  const indexRoute = vite.slice(vite.indexOf("urlPattern: /\\/lab-boxscores\\/index\\.json$/"));
  assert.match(indexRoute, /handler: "NetworkOnly"/);
  assert.doesNotMatch(indexRoute.split("urlPattern:")[0], /cacheName:/);
  assert.match(vite, /cacheName: "lna-lab-boxscores-shards-v4"/);
  assert.match(vite, /handler: "CacheFirst"/);
  assert.ok(vite.includes("expiration: { maxEntries: 400, maxAgeSeconds: 30 * 24 * 60 * 60 }"));
  assert.ok(!vite.includes("labBoxscores-[^/]+"));
  assert.ok(headers.includes("/lab-boxscores/*"));
  assert.ok(headers.includes("Cache-Control: no-store, no-cache, must-revalidate"));
});
