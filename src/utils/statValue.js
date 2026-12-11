// Criterio común para valores estadísticos oficiales: cero es válido,
// pero null, undefined y cadenas vacías representan datos ausentes.
export function isValidStatValue(value) {
  if (value === null || value === undefined || String(value).trim() === "") return false;
  return Number.isFinite(Number(value));
}

const TEAM_TOTAL_KEYS = ["rebounds", "assists", "steals", "blocks", "turnovers", "fouls"];
const SHOOTING_KEYS = ["fieldGoals", "twoPointers", "threePointers", "freeThrows"];

export function hasCompleteTeamStatsRow(row) {
  if (!row || typeof row !== "object") return false;
  const totalsComplete = TEAM_TOTAL_KEYS.every(key =>
    isValidStatValue(row[key]) && Number(row[key]) >= 0
  );
  const shootingComplete = SHOOTING_KEYS.every(key => {
    const made = row[key]?.made;
    const attempted = row[key]?.attempted;
    const percentage = row[key]?.percentage;
    return isValidStatValue(made) && isValidStatValue(attempted) &&
      isValidStatValue(percentage) && Number(made) >= 0 &&
      Number(attempted) >= Number(made) && Number(percentage) >= 0 &&
      Number(percentage) <= 100;
  });
  return totalsComplete && shootingComplete;
}
