// Clasificación semántica de partidos LAB sin actividad estadística.
// El estado oficial del resultado se conserva por separado del tipo de partido.
function isAdministrativeForfeit(match) {
  return match?.resultType === "administrative_forfeit";
}
module.exports = { isAdministrativeForfeit };
