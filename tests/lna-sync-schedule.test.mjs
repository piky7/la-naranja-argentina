import test from "node:test";
import assert from "node:assert/strict";
import { requestedMode } from "../worker/lna-sync/src/index.js";

test("lna-sync dispara scheduled-full solo a las 00:05, 06:05, 12:05 y 18:05 UTC", () => {
  for (const hour of [0, 6, 12, 18]) {
    assert.equal(requestedMode(new Date(Date.UTC(2026, 11, 11, hour, 5))), "scheduled-full");
  }
});

test("lna-sync no duplica el polling de diez minutos ni dispara full fuera de ventana", () => {
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 5) {
      const expected = minute === 5 && hour % 6 === 0 ? "scheduled-full" : null;
      assert.equal(requestedMode(new Date(Date.UTC(2026, 11, 11, hour, minute))), expected,
        `hora UTC inesperada: ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
    }
  }
});

test("los crons mantienen separadas la actualización LIVE y la sincronización de estadísticas", async () => {
  const fs = await import("node:fs");
  const syncConfig = fs.readFileSync(new URL("../worker/lna-sync/wrangler.toml", import.meta.url), "utf8");
  const liveConfig = fs.readFileSync(new URL("../cloudflare-live-oficial/wrangler.toml", import.meta.url), "utf8");
  assert.match(syncConfig, /crons\s*=\s*\["\*\/5 \* \* \* \*"\]/);
  assert.match(liveConfig, /crons\s*=\s*\["\* \* \* \* \*"\]/);
});
