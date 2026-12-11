
const { isConfirmedFinal } = require("./scripts/official-final.cjs");
const { isCandidate } = require("./scripts/official-poll-window.cjs");
const { extraerParcialesDesdeAcciones } = require("./scripts/extraer-parciales-acciones.cjs");

const fs = require("node:fs");
const { spawnSync } = require("node:child_process");

const INPUT = "liga-events.json";
const OUTPUT = "liga-history.json";
const TEMP = "liga-match-temp.json";
const RETRY_STATE = "data/officialRetryState.json";
const { scheduleRetry, clearRetry, isRetryDue, retryKey } = require("./scripts/official-retry-state.cjs");

const ESPERA_MS = 1500;

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function leerJSON(ruta) {
  return JSON.parse(fs.readFileSync(ruta, "utf8"));
}

function puntosEquipo(equipo) {
  if (!Array.isArray(equipo?.players)) {
    return NaN;
  }

  return equipo.players.reduce(
    (total, jugador) => total + jugador.points,
    0
  );
}

async function main() {
  if (!fs.existsSync(INPUT)) {
    throw new Error(`No existe ${INPUT}`);
  }

  const fixture = leerJSON(INPUT);
  const partidos = fixture.matches || [];
  const now = new Date();
  const recent = process.env.OFFICIAL_SYNC_MODE === "recent";
  const scheduledFull = process.env.OFFICIAL_SYNC_MODE === "scheduled-full";

  const historial = fs.existsSync(OUTPUT)
    ? leerJSON(OUTPUT)
    : { source: "Liga Nacional", matches: [] };
  const retryState = fs.existsSync(RETRY_STATE) ? leerJSON(RETRY_STATE) : {};

  // Solo se considera procesado un partido si su planilla oficial ya llegó
  // a matchStats.js. El historial por sí solo puede contener una extracción
  // que nunca se publicó por fallos de mapeo o validación.
  let statsByMatch = null;
  try {
    statsByMatch = (await import("./src/data/matchStats.js?official-history-sync")).matchPlayerStats;
  } catch (error) {
    if (fs.existsSync("src/data/matchStats.js")) throw error;
  }
  const urlsProcesadas = statsByMatch
    ? new Set(Object.values(statsByMatch)
      .filter(record => record?.source === "Liga Nacional" &&
        record.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/") &&
        Array.isArray(record[record.homeTeam]) && record[record.homeTeam].length > 0 &&
        Array.isArray(record[record.awayTeam]) && record[record.awayTeam].length > 0)
      .map(record => record.officialUrl))
    : new Set(historial.matches.map(p => p.officialUrl));

  // En modo recent se consultan primero los partidos con mayor probabilidad
  // de haber terminado. No se excluyen encuentros en juego ni prorrogas:
  // el extractor sigue siendo quien confirma el final oficial.
  const pendientesRecientes = recent
    ? partidos
        .filter((p) => !urlsProcesadas.has(p.officialUrl) && isCandidate(p, now, true) && isRetryDue(retryState, retryKey(p.officialUrl), now))
        .sort((a, b) => {
          const inicio = (p) => /^\d{2}:\d{2}$/.test(p.time || "")
            ? Date.parse(`${p.date}T${p.time}:00-03:00`)
            : NaN;
          const aInicio = inicio(a);
          const bInicio = inicio(b);
          const aFinalProbable = Number.isFinite(aInicio) && now.getTime() - aInicio >= 110 * 60000;
          const bFinalProbable = Number.isFinite(bInicio) && now.getTime() - bInicio >= 110 * 60000;
          if (aFinalProbable !== bFinalProbable) return aFinalProbable ? -1 : 1;
          return (Number.isFinite(bInicio) ? bInicio : 0) - (Number.isFinite(aInicio) ? aInicio : 0);
        })
    : null;
  const targetUrl = process.env.OFFICIAL_MATCH_URL || "";
  let partidosAConsultar;
  if (targetUrl) {
    const exactos = partidos.filter(partido => partido.officialUrl === targetUrl);
    if (exactos.length === 1) {
      partidosAConsultar = exactos;
    } else {
      // La Liga puede renovar el identificador interno de una URL conservando
      // el slug del cruce. Este respaldo solo se acepta si identifica un único juego.
      const slug = value => {
        try {
          return new URL(value).pathname.split("/").filter(Boolean).at(-1)?.toLowerCase() || "";
        } catch {
          return "";
        }
      };
      const requestedSlug = slug(targetUrl);
      const porSlug = requestedSlug
        ? partidos.filter(partido => slug(partido.officialUrl) === requestedSlug)
        : [];
      if (porSlug.length !== 1) {
        throw new Error(
          "El partido solicitado no coincide de forma única con el fixture oficial " +
          "(URL exacta: " + exactos.length + "; slug: " + porSlug.length + ")."
        );
      }
      partidosAConsultar = porSlug;
      console.log("URL recibida desactualizada; se usará la URL vigente del fixture: " + porSlug[0].officialUrl);
    }
  } else {
    partidosAConsultar = scheduledFull
      ? partidos.filter(partido => isRetryDue(retryState, retryKey(partido.officialUrl), now))
      : recent ? pendientesRecientes : partidos;
  }

  let agregados = 0;
  let omitidos = 0;
  let consultasOficiales = 0;
  let sinFinalConfirmado = 0;

  console.log(`Partidos del fixture: ${partidos.length}`);

  console.log(`Candidatos para extracción: ${partidosAConsultar.length} (modo ${recent ? "recent" : "full"})`);

  for (const partido of partidosAConsultar) {
    if (urlsProcesadas.has(partido.officialUrl)) {
      clearRetry(retryState, retryKey(partido.officialUrl));
      console.log(
        `Planilla oficial ya publicada: ${partido.home.name} - ${partido.away.name}`
      );
      omitidos++;
      continue;
    }

    if (!isCandidate(partido, now, recent)) {
      console.log(
        `Fuera de la ventana de consulta: ${partido.date}`
      );
      omitidos++;
      continue;
    }

    consultasOficiales++;
    console.log(
      `Consulta ${consultasOficiales}: ${partido.home.name} vs ${partido.away.name} (${partido.date} ${partido.time || ''})`
    );

    // Eliminamos cualquier archivo temporal anterior.
    if (fs.existsSync(TEMP)) {
      fs.unlinkSync(TEMP);
    }

    const ejecucion = spawnSync(
      process.execPath,
      [
        "extractor-liga.cjs",
        partido.officialUrl,
        TEMP,
      ],
      {
        encoding: "utf8",
        timeout: 30000,
      }
    );

    if (ejecucion.error || ejecucion.status !== 0) {
      console.error(
        `Error de extracción: ${
          ejecucion.error?.message ||
          ejecucion.stderr ||
          ejecucion.stdout ||
          "Error desconocido"
        }`
      );
      scheduleRetry(retryState, retryKey(partido.officialUrl), "error", new Date());
      omitidos++;
      continue;
    }

    if (!fs.existsSync(TEMP)) {
      console.log("No se generó el archivo temporal.");
      scheduleRetry(retryState, retryKey(partido.officialUrl), "error", new Date());
      omitidos++;
      continue;
    }

    let datos;

    try {
      datos = leerJSON(TEMP);
    } catch (error) {
      console.log(`JSON extraído inválido: ${error.message}`);
      scheduleRetry(retryState, retryKey(partido.officialUrl), "error", new Date());
      omitidos++;
      continue;
    }

    // Solo aceptamos finales confirmados oficialmente.
    if (
      !isConfirmedFinal({
        ...datos,
        officialUrl: partido.officialUrl,
      })
    ) {
      sinFinalConfirmado++;
      console.log("Partido sin finalización oficial confirmada.");
      scheduleRetry(retryState, retryKey(partido.officialUrl), "not_final", new Date());
      omitidos++;
      continue;
    }

    const homeScore = datos.homeScore;
    const awayScore = datos.awayScore;

    if (
      !Number.isInteger(homeScore) ||
      !Number.isInteger(awayScore) ||
      homeScore < 0 ||
      awayScore < 0 ||
      (homeScore === 0 && awayScore === 0)
    ) {
      console.log("Marcador oficial inválido.");
      scheduleRetry(retryState, retryKey(partido.officialUrl), "incomplete", new Date());
      omitidos++;
      continue;
    }

    if (!Array.isArray(datos.teams)) {
      console.log("No se encontraron equipos oficiales.");
      scheduleRetry(retryState, retryKey(partido.officialUrl), "incomplete", new Date());
      omitidos++;
      continue;
    }

    const local = datos.teams.find(
      (equipo) =>
        equipo.officialTeamId === partido.home.officialTeamId
    );

    const visitante = datos.teams.find(
      (equipo) =>
        equipo.officialTeamId === partido.away.officialTeamId
    );

    if (
      !local ||
      !visitante ||
      local === visitante
    ) {
      console.log("No coinciden los equipos oficiales.");
      scheduleRetry(retryState, retryKey(partido.officialUrl), "incomplete", new Date());
      omitidos++;
      continue;
    }

    // Las estadísticas deben justificar el marcador final.
    if (
      puntosEquipo(local) !== homeScore ||
      puntosEquipo(visitante) !== awayScore
    ) {
      console.log(
        "Los puntos de los jugadores no coinciden con el resultado oficial."
      );
      scheduleRetry(retryState, retryKey(partido.officialUrl), "incomplete", new Date());
      omitidos++;
      continue;
    }

    // El fixture puede tener un marcador provisional.
    if (
      partido.homeScore !== homeScore ||
      partido.awayScore !== awayScore
    ) {
      console.log(
        `Marcador del fixture desactualizado: ` +
        `${partido.homeScore}-${partido.awayScore} -> ` +
        `${homeScore}-${awayScore}`
      );
    }

    const registro = {
      status: datos.status,
      finalEvidence: datos.finalEvidence,
      date: partido.date,
      time: partido.time,
      officialUrl: partido.officialUrl,
      homeScore,
      awayScore,
      ...(Array.isArray(datos.quarterScores) ? { quarterScores: datos.quarterScores } : {}),
      teams: [local, visitante],
    };

    const existingIndex = historial.matches.findIndex(p => p.officialUrl === partido.officialUrl);
    if (existingIndex >= 0) historial.matches[existingIndex] = registro;
    else historial.matches.push(registro);
    urlsProcesadas.add(partido.officialUrl);
    clearRetry(retryState, retryKey(partido.officialUrl));
    agregados++;

    fs.writeFileSync(
      OUTPUT,
      JSON.stringify(historial, null, 2),
      "utf8"
    );

    console.log(
      `Partido validado y guardado: ${homeScore}-${awayScore}`
    );

    await esperar(ESPERA_MS);
  }

  // La recuperación histórica de tapones fue una tarea puntual ya completada.
  // Desde ahora los tapones se guardan únicamente al incorporar partidos nuevos
  // mediante el extractor oficial en el flujo normal de sincronización.


  // Completar los cuartos de partidos ya guardados sin volver a publicar
  // ni modificar sus estadísticas de jugadores o marcadores oficiales.
  // Límite por ejecución para no saturar la Liga ni alargar el workflow.
  let parcialesCompletados = 0;
  let parcialesPendientes = 0;
  const pendientes = historial.matches
    .filter((p) => !Array.isArray(p.quarterScores) || p.quarterScores.length < 4)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  // Evitar que los parciales históricos retrasen la publicación rápida.
  // Se completan en sincronizaciones full.
  const parcialesAConsultar = recent || scheduledFull ? [] : pendientes.slice(0, 6);
  if ((recent || scheduledFull) && pendientes.length) {
    console.log(`Modo ${scheduledFull ? "scheduled-full" : "recent"}: revisión de ${pendientes.length} partidos sin parciales completos pospuesta.`);
  }
  for (const registro of parcialesAConsultar) {
    if (!registro.officialUrl?.startsWith("https://www.laliganacional.com.ar/laliga/partido/")) continue;
    try {
      const respuesta = await fetch(registro.officialUrl, {
        signal: AbortSignal.timeout(12000),
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const html = await respuesta.text();
      const extraidos = extraerParcialesDesdeAcciones(html);
      const ultimo = extraidos.parciales.at(-1);
      if (!extraidos.validos ||
          ultimo?.acumuladoLocal !== registro.homeScore ||
          ultimo?.acumuladoVisitante !== registro.awayScore) {
        console.log("Parciales no verificables:", registro.date, registro.officialUrl);
        parcialesPendientes++;
        continue;
      }
      registro.quarterScores = extraidos.parciales.map(({ periodo, local, visitante }) => ({
        period: periodo <= 4 ? String(periodo) : `OT${periodo - 4}`,
        home: local,
        away: visitante,
      }));
      fs.writeFileSync(OUTPUT, JSON.stringify(historial, null, 2), "utf8");
      parcialesCompletados++;
      console.log("Parciales oficiales completados:", registro.date, registro.homeScore, registro.awayScore);
    } catch (error) {
      console.warn("Sin parciales oficiales verificables:", registro.date, error.message);
      parcialesPendientes++;
    }
    await esperar(ESPERA_MS);
  }
  console.log(`Parciales completados: ${parcialesCompletados}; pendientes revisados sin validación: ${parcialesPendientes}; restantes sin parciales: ${historial.matches.filter(p => !Array.isArray(p.quarterScores) || p.quarterScores.length < 4).length}`);

  const retryTemporary = RETRY_STATE + ".tmp";
  fs.mkdirSync(require("node:path").dirname(RETRY_STATE), { recursive: true });
  fs.writeFileSync(retryTemporary, JSON.stringify(retryState, null, 2) + "\n", "utf8");
  fs.renameSync(retryTemporary, RETRY_STATE);

  if (fs.existsSync(TEMP)) {
    fs.unlinkSync(TEMP);
  }

  console.log("\nProceso terminado.");
  console.log(`Consultas oficiales: ${consultasOficiales}`);
  console.log(`Sin final confirmado: ${sinFinalConfirmado}`);
  console.log(`Partidos agregados: ${agregados}`);
  console.log(`Partidos omitidos: ${omitidos}`);
  console.log(`Total en historial: ${historial.matches.length}`);
}

main().catch((error) => {
  console.error("Error:", error.message);
  process.exitCode = 1;
});
