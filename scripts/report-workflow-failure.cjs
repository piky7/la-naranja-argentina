const fs = require("node:fs");

const steps = (() => {
  try { return JSON.parse(process.env.STEPS_JSON || "{}"); }
  catch { return {}; }
})();
const labels = {
  lnb_consultar_fixture: "Consultar fixture oficial LNB",
  lnb_incorporar_fixture: "Incorporar partidos oficiales nuevos",
  lnb_generar_calendario: "Regenerar calendario oficial",
  lnb_extraer_estadisticas: "Extraer estadísticas oficiales",
  lnb_validar_estadisticas: "Validar estadísticas oficiales",
  lnb_preparar_publicacion: "Preparar datos oficiales publicados",
  lab_actualizar_fixture: "Actualizar fixture oficial LAB",
  lab_importar_boxscores: "Importar boxscores LAB",
  lab_generar_datos: "Generar datos derivados LAB",
  lab_validar_historico: "Validar integridad histórica completa de LAB",
  publicador_integrar_compilar_publicar: "Integrar, compilar y publicar",
  publicar_partido: "Extraer, validar y publicar partido con reintentos",
  lab_fixture_import: "Importar fixture oficial LAB",
  lab_fixture_validate: "Validar JSON generado del fixture LAB",
  lab_fixture_publish: "Guardar actualización del fixture LAB",
  lab_probe_fixture: "Validar fixture oficial LAB",
  lab_probe_boxscore: "Inspeccionar boxscore oficial LAB",
  lab_import_all_boxscores: "Importar boxscores oficiales pendientes",
  lab_rebuild_validate: "Consolidar estadísticas y validar histórico LAB",
  lab_merge_publish: "Fusionar y publicar histórico LAB"
};
const failed = Object.entries(steps)
  .filter(([, step]) => step && (step.outcome === "failure" || step.conclusion === "failure"))
  .map(([id, step]) => ({ id, name: labels[id] || step.name || id }));

const workflow = process.env.GITHUB_WORKFLOW || "Workflow LNA";
const job = process.env.GITHUB_JOB || "job desconocido";
const runUrl = process.env.GITHUB_RUN_URL || "";
const event = process.env.GITHUB_EVENT_NAME || "evento desconocido";
const sha = (process.env.GITHUB_SHA || "").slice(0, 12);
const lines = [
  "## ❌ Falló una actualización de La Naranja Argentina",
  "",
  `- **Workflow:** ${workflow}`,
  `- **Job:** ${job}`,
  `- **Evento:** ${event}`,
  `- **Commit:** ${sha || "no disponible"}`,
  `- **Ejecución:** ${runUrl ? `[Abrir logs y pasos](${runUrl})` : "consultar GitHub Actions"}`,
  "",
  "### Pasos fallidos",
  ...(failed.length ? failed.map(step => `- ${step.name} (${step.id})`) : ["- No se pudo identificar un paso fallido; revisar el inicio del job y sus logs."]),
  "",
  "La publicación no debe considerarse exitosa hasta que una nueva ejecución termine en verde."
];
const report = lines.join("\n") + "\n";
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.error(report);
if (process.env.GITHUB_ACTIONS === "true") {
  console.log("::error title=LNA: actualización fallida::Revisar el resumen del job y los logs enlazados.");
}
