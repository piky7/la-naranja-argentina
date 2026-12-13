import { getPersistentData, setPersistentData } from "./persistentDataCache";

const SNAPSHOT_URL = "/lna-home-snapshot.json";
const SNAPSHOT_KEY = "home:official:v1";
let refreshPromise = null;
let lastSnapshot = null;
let hasFetchedNetwork = false;

export async function loadHomeSnapshot({ force = false, onUpdate } = {}) {
  if (lastSnapshot && typeof onUpdate === "function") onUpdate(lastSnapshot);
  if (hasFetchedNetwork && !force) return lastSnapshot;
  if (refreshPromise) return refreshPromise.then(snapshot => {
    if (typeof onUpdate === "function" && snapshot) onUpdate(snapshot);
    return snapshot;
  });

  refreshPromise = (async () => {
    const cached = await getPersistentData(SNAPSHOT_KEY, { maxAgeMs: 7 * 24 * 60 * 60 * 1000 });
    if (cached?.schemaVersion === 1 && cached?.competitions) {
      lastSnapshot = cached;
      if (typeof onUpdate === "function") onUpdate(cached);
    }
    try {
      const response = await fetch(SNAPSHOT_URL, { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const fresh = await response.json();
      if (fresh?.schemaVersion !== 1 || !fresh?.competitions) throw new Error("Snapshot LNA inválido");
      lastSnapshot = fresh;
      hasFetchedNetwork = true;
      if (typeof onUpdate === "function") onUpdate(fresh);
      void setPersistentData(SNAPSHOT_KEY, fresh);
    } catch (error) {
      hasFetchedNetwork = true;
      if (!lastSnapshot) console.warn("No se pudo cargar el snapshot inicial de LNA:", error);
    }
    return lastSnapshot;
  })().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

export function getCachedHomeSnapshot() {
  return lastSnapshot;
}
