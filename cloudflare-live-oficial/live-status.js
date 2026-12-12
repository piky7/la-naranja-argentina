const NORMALIZED_STATUS = new Map([
  ["final", "finished"], ["finalizado", "finished"], ["finalizada", "finished"],
  ["terminado", "finished"], ["terminada", "finished"], ["finished", "finished"],
  ["comenzado", "live"], ["iniciado", "live"], ["en juego", "live"],
  ["en curso", "live"], ["jugando", "live"], ["descanso", "live"],
  ["entretiempo", "live"], ["live", "live"],
  ["programado", "scheduled"], ["proximo", "scheduled"], ["a jugar", "scheduled"],
  ["pendiente", "scheduled"], ["scheduled", "scheduled"],
  ["suspendido", "suspended"], ["suspendida", "suspended"],
  ["suspendido por", "suspended"], ["suspended", "suspended"],
  ["aplazado", "suspended"], ["aplazada", "suspended"],
  ["postergado", "suspended"], ["postergada", "suspended"],
  ["demorado", "delayed"], ["demorada", "delayed"],
  ["retrasado", "delayed"], ["retrasada", "delayed"], ["delayed", "delayed"],
]);

export function normalizeOfficialMatchStatus(value) {
  const normalized = String(value ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized) return "unknown";
  if (NORMALIZED_STATUS.has(normalized)) return NORMALIZED_STATUS.get(normalized);
  if (/^(cuarto|periodo) [1-9]$/.test(normalized)) return "live";
  return "unknown";
}
