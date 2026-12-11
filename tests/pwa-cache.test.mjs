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
  assert.match(splitter, /const filename = "labBoxscores-" \+ encodeURIComponent\(String\(matchId\)\) \+ "\.json"/);
  assert.match(splitter, /path\.join\(publicDir, publicFilename\(matchId\)\)/);
  assert.match(loader, /lab-boxscores\/index\.json/);
  assert.match(loader, /lab-boxscores\/\$\{filename\}/);
});

test("Workbox aplica runtime caching a los JSON LAB reales y no a los JS inexistentes", () => {
  const routeStart = vite.indexOf("urlPattern: /", vite.indexOf("runtimeCaching"));
  const route = vite.slice(routeStart, vite.indexOf(",", routeStart));
  assert.ok(route.includes("lab-boxscores"));
  assert.ok(route.includes(".json$/"));
  assert.match(vite, /cacheName: "lna-lab-boxscores-json-v2"/);
  assert.match(vite, /handler: "NetworkFirst"/);
  assert.ok(!vite.includes("labBoxscores-[^/]+"));
  assert.ok(headers.includes("/lab-boxscores/*"));
  assert.ok(headers.includes("Cache-Control: no-store, no-cache, must-revalidate"));
});
