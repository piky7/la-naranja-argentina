// Conserva la frescura real de cada partido en el snapshot compartido.
// Una copia stale es respaldo, no una consulta exitosa.
export function buildLiveSnapshotEntry(partido, anterior, ahora = Date.now()) {
  const stale = partido.status !== "finished" && partido.isStale === true;
  const entry = { ...partido };
  if (stale) {
    entry.isStale = true;
    if (anterior?.lastSuccessfulUpdate) entry.lastSuccessfulUpdate = anterior.lastSuccessfulUpdate;
    else delete entry.lastSuccessfulUpdate;
    return entry;
  }
  entry.isStale = false;
  entry.lastSuccessfulUpdate = new Date(ahora).toISOString();
  return entry;
}
