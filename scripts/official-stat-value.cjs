function parseOfficialStatValue(value) {
  if (value === null || value === undefined || typeof value === "boolean" ||
      (typeof value !== "number" && typeof value !== "string") ||
      (typeof value === "string" && value.trim() === "")) return null;
  const parsed = typeof value === "number" ? value : Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

module.exports = { parseOfficialStatValue };
