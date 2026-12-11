// Criterio común para valores estadísticos oficiales: cero es válido,
// pero null, undefined y cadenas vacías representan datos ausentes.
export function isValidStatValue(value) {
  if (value === null || value === undefined || typeof value === "boolean" ||
      (typeof value !== "number" && typeof value !== "string") ||
      (typeof value === "string" && value.trim() === "")) return false;
  return Number.isFinite(typeof value === "number" ? value : Number(value.trim()));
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
      Number(percentage) <= 100 &&
      (Number(attempted) === 0
        ? Number(made) === 0 && Number(percentage) === 0
        : Math.abs(Number(percentage) - 100 * Number(made) / Number(attempted)) <= 1);
  });
  return totalsComplete && shootingComplete;
}
