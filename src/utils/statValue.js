// Criterio común para valores estadísticos oficiales: cero es válido,
// pero null, undefined y cadenas vacías representan datos ausentes.
export function isValidStatValue(value) {
  if (value === null || value === undefined || String(value).trim() === "") return false;
  return Number.isFinite(Number(value));
}
