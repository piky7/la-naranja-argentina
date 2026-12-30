import { getPersistentData, setPersistentData } from "./persistentDataCache";
import { useEffect, useRef, useState } from "react";
import { createLruCache } from "./labBoxscoreCache";

const BASE_URL = import.meta.env.BASE_URL || "/";
const loadedBoxscores = createLruCache(120);
const pendingBoxscores = new Map();
const BOXSCORE_BATCH_SIZE = 4;

const publicFilename = id => String(id).split("+").join("-").split("/").join("_").replace(/=+$/g, "") + ".json";
let publishedMatchIndexPromise = null;
let publishedMatchIndexAt = 0;
const PUBLISHED_INDEX_TTL_MS = 30_000;

async function getPublishedMatchIndex({ force = false } = {}) {
  const indexIsFresh = publishedMatchIndexPromise && Date.now() - publishedMatchIndexAt < PUBLISHED_INDEX_TTL_MS;
  if (force || !indexIsFresh) {
    publishedMatchIndexPromise = (async () => {
      let lastError;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(`${BASE_URL}lab-boxscores/index.json`, { cache: "no-store" });
          if (!response.ok) throw new Error("No se pudo consultar el índice de planillas LAB (HTTP " + response.status + ").");
          const index = await response.json();
          publishedMatchIndexAt = Date.now();
          return {
            matchIds: Array.isArray(index?.matchIds) ? index.matchIds.map(String) : [],
            aliases: index?.aliases && typeof index.aliases === "object" ? index.aliases : {},
            shardVersions: index?.shardVersions && typeof index.shardVersions === "object" ? index.shardVersions : {},
            shardFiles: index?.shardFiles && typeof index.shardFiles === "object" ? index.shardFiles : {}
          };
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError;
    })().catch(error => {
      publishedMatchIndexPromise = null;
      publishedMatchIndexAt = 0;
      throw error;
    });
  }
  return publishedMatchIndexPromise;
}

async function loadOne(matchId, version = "") {
  const id = String(matchId);
  const cacheKey = id + "|" + String(version || "legacy");
  const cached = loadedBoxscores.get(cacheKey);
  if (cached !== undefined) return cached;
  // Los shards con versión SHA son inmutables: se pueden reutilizar entre
  // sesiones y navegadores del mismo origen sin riesgo de servir una planilla vieja.
  if (version) {
    const persisted = await getPersistentData("lab:boxscore:" + cacheKey);
    if (persisted) {
      loadedBoxscores.set(cacheKey, persisted);
      return persisted;
    }
  }
  if (pendingBoxscores.has(cacheKey)) return pendingBoxscores.get(cacheKey);

  const index = await getPublishedMatchIndex();
  const filename = index.shardFiles?.[id] || publicFilename(id);
  const versionQuery = version ? "?v=" + encodeURIComponent(String(version)) : "";
  const request = (async () => {
    let lastError;
    // Los shards estáticos pueden responder transitoriamente con error durante
    // una publicación. Reintentar evita que una demora puntual deje al equipo sin datos.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(`${BASE_URL}lab-boxscores/${filename}${versionQuery}`, { cache: "no-store" });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("No se pudo cargar la planilla LAB " + id + " (HTTP " + response.status + ").");
        const payload = await response.json();
        // Esquema agrupado (v2): cada archivo contiene varios partidos.
        // Esquema legado: cada archivo contiene directamente una planilla.
        return payload && typeof payload === "object" && !Array.isArray(payload) && Object.prototype.hasOwnProperty.call(payload, id)
          ? payload[id]
          : payload;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  })()
    .then(box => {
      if (box) {
        loadedBoxscores.set(cacheKey, box);
        if (version) void setPersistentData("lab:boxscore:" + cacheKey, box);
      }
      pendingBoxscores.delete(cacheKey);
      return box;
    })
    .catch(error => {
      pendingBoxscores.delete(cacheKey);
      throw error;
    });

  pendingBoxscores.set(cacheKey, request);
  return request;
}

export async function loadLabBoxscores(matchIds = null, { forceIndex = false } = {}) {
  const index = await getPublishedMatchIndex({ force: forceIndex });
  const requestedIds = matchIds == null
    ? index.matchIds
    : [...new Set(matchIds.map(String))];
  const entries = [];
  for (let start = 0; start < requestedIds.length; start += BOXSCORE_BATCH_SIZE) {
    const batch = requestedIds.slice(start, start + BOXSCORE_BATCH_SIZE);
    // Una descarga fallida no debe vaciar todas las estadísticas del equipo.
    // Cargamos cada planilla de forma aislada y conservamos las que sí responden.
    const loaded = await Promise.all(batch.map(async requestedId => {
      const sourceId = index.aliases[requestedId] || requestedId;
      try {
        const sourceVersion = index.shardVersions[sourceId] || "";
        let box = await loadOne(sourceId, sourceVersion);
        // Si el alias apunta a un shard que no está publicado, probar el ID del fixture.
        if (!box && sourceId !== requestedId) {
          box = await loadOne(requestedId, index.shardVersions[requestedId] || "");
        }
        return [requestedId, box];
      } catch (error) {
        console.error("No se pudo cargar la planilla LAB " + requestedId + " (origen " + sourceId + "):", error);
        return [requestedId, null];
      }
    }));
    entries.push(...loaded);
  }
  return Object.fromEntries(entries.filter(([, box]) => box));
}

export function useLabBoxscores(enabled = true, matchIds = null) {
  const idsKey = matchIds == null ? "*" : [...new Set(matchIds.map(String))].sort().join("|");
  const [boxscores, setBoxscores] = useState(null);
  const boxscoresRef = useRef(null);
  useEffect(() => {
    if (!enabled) {
      boxscoresRef.current = null;
      setBoxscores(null);
      return undefined;
    }
    let active = true;
    const ids = idsKey === "*" ? null : idsKey ? idsKey.split("|") : [];
    let loading = false;
    const load = async forceIndex => {
      if (loading) return;
      loading = true;
      try {
        const data = await loadLabBoxscores(ids, { forceIndex });
        if (active) {
          boxscoresRef.current = { ...(boxscoresRef.current || {}), ...data };
          setBoxscores(boxscoresRef.current);
        }
      } catch (error) {
        console.error("No se pudieron cargar las planillas LAB:", error);
        if (active && !boxscoresRef.current) {
          boxscoresRef.current = {};
          setBoxscores(boxscoresRef.current);
        }
      } finally {
        loading = false;
      }
    };
    void load(false);

    // Si el índice o una planilla todavía no estaban publicados cuando se abrió
    // la pantalla, volver a consultar sin exigir cerrar y reabrir la PWA.
    const retry = ids
      ? window.setInterval(() => {
          if (ids.some(id => !boxscoresRef.current?.[id])) void load(true);
        }, 15_000)
      : null;
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible" && ids && ids.some(id => !boxscoresRef.current?.[id])) {
        void load(true);
      }
    };
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      active = false;
      if (retry !== null) window.clearInterval(retry);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [enabled, idsKey]);
  return boxscores;
}
