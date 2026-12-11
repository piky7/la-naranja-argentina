// Criterio común para valores estadísticos oficiales: cero es válido,
// pero null, undefined y cadenas vacías representan datos ausentes.
export function isValidStatValue(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}
