// Conserva la frescura real y evita regresiones transitorias del snapshot LIVE.
// Una copia stale es respaldo, no una consulta exitosa.
function conservarAnteriorComoStale(anterior) {
  const entry = { ...anterior, isStale: true };
  if (anterior?.lastSuccessfulUpdate) entry.lastSuccessfulUpdate = anterior.lastSuccessfulUpdate;
  else delete entry.lastSuccessfulUpdate;
  return entry;
}

export function buildLiveSnapshotEntry(partido, anterior, ahora = Date.now()) {
  const entry = { ...partido };

  if (anterior) {
    // Una lectura desconocida o marcada stale no reemplaza ningún estado
    // válido: conserva el último snapshot y su timestamp de éxito.
    if (partido.status === "unknown" || partido.isStale === true) {
      return anterior.status === "finished"
        ? { ...anterior, isStale: false }
        : conservarAnteriorComoStale(anterior);
    }

    // Un resultado final confirmado no puede volver a LIVE/programado por una
    // lectura atrasada del proveedor.
    if (anterior.status === "finished" && partido.status !== "finished") {
      return { ...anterior, isStale: false };
    }

    if (anterior.status === "live") {
      const quarterRegressed = partido.status === "live" &&
        Number.isFinite(Number(anterior.quarter)) &&
        Number.isFinite(Number(partido.quarter)) &&
        Number(partido.quarter) < Number(anterior.quarter);
      const scoreRegressed = partido.status === "live" &&
        Number.isFinite(anterior.homeScore) && Number.isFinite(anterior.awayScore) &&
        Number.isFinite(partido.homeScore) && Number.isFinite(partido.awayScore) &&
        (partido.homeScore < anterior.homeScore || partido.awayScore < anterior.awayScore);
      const statusRegressed = partido.status === "scheduled";
      if (quarterRegressed || scoreRegressed || statusRegressed) {
        return conservarAnteriorComoStale(anterior);
      }
    }
  }

  const stale = entry.status !== "finished" && entry.isStale === true;
  if (stale) return conservarAnteriorComoStale({ ...entry, lastSuccessfulUpdate: anterior?.lastSuccessfulUpdate });

  entry.isStale = false;
  entry.lastSuccessfulUpdate = new Date(ahora).toISOString();
  return entry;
}
