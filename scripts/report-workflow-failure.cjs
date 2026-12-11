import fs from "node:fs";

const steps = (() => {
  try { return JSON.parse(process.env.STEPS_JSON || "{}"); }
  catch { return {}; }
})();
const failed = Object.entries(steps)
  .filter(([, step]) => step && (step.outcome === "failure" || step.conclusion === "failure"))
  .map(([id, step]) => ({ id, name: step.name || id }));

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
