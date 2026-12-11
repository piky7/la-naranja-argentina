# Correcciones de boxscores oficiales LAB

## Objetivo

Corregir una planilla cuando la fuente oficial publica una rectificación sin sobrescribir silenciosamente el dato histórico. El procedimiento conserva el boxscore anterior y el reemplazo en `data/lab/labBoxscoreCorrections.json`.

## Procedimiento

1. Confirmar en la página oficial de LAB que la planilla fue rectificada. Identificar el ID interno del partido en `data/lab/labSchedule.json`.
2. Partir de un checkout actualizado de `main` y ejecutar:

   ```bash
   git checkout main
   git pull --ff-only origin main
   npm ci
   node scripts/correct-lab-boxscore.cjs --match="ID_DEL_PARTIDO" --reason="Describir el cambio oficial" --authority="Liga Argentina" --reference="URL_O_IDENTIFICADOR_DE_LA_RECTIFICACION"
   ```

3. El script vuelve a consultar la URL oficial guardada en el fixture y exige:
   - partido existente y no administrativo;
   - estado final confirmado por la fuente;
   - planilla individual completa para ambos equipos;
   - comparativa colectiva oficial completa;
   - motivo explícito de la corrección.

4. Si la validación pasa, el script autoriza la sustitución de ese único ID con `merge-lab-boxscore-history.cjs`. El histórico anterior y el reemplazo quedan registrados en `data/lab/labBoxscoreCorrections.json`, junto con fecha, ID, motivo, autoridad y referencia oficial. El evento se guarda como preparado antes de sustituir el boxscore y luego se marca aplicado. Los demás partidos se preservan.
5. El script regenera resultados, planteles, resumen estadístico compacto y shards públicos. Después ejecutar:

   ```bash
   npm test
   npm run build
   git status --short
   git diff -- data/lab/labBoxscores.json data/lab/labBoxscoreCorrections.json data/lab/labSchedule.json
   ```

6. Revisar que el diff muestre únicamente la corrección autorizada y los derivados esperados. Publicar en un commit identificable, incluyendo el registro de auditoría y los archivos regenerados:

   ```bash
   git add data/lab/labBoxscores.json data/lab/labBoxscoreCorrections.json data/lab/labSchedule.json data/lab/labRosters.json data/lab/labBoxscoreSummary.json data/lab/boxscores public/lab-boxscores
   git commit -m "Corregir boxscore oficial LAB <ID>"
   git push origin main
   ```

## Reglas de seguridad

- No corregir directamente el JSON maestro ni borrar la entrada previa del registro de auditoría.
- No usar este procedimiento para partidos administrativos, suspendidos o sin planilla final completa.
- Si la fuente oficial todavía no ofrece la corrección completa, detenerse; no completar estadísticas a mano ni sustituir valores faltantes por cero.
- Si el push es rechazado porque `main` avanzó, no forzar. Actualizar el checkout y repetir la revisión desde el principio; nunca publicar una copia antigua del histórico.
- La corrección se considera terminada recién cuando tests, build, revisión del diff y publicación quedan confirmados.


## Reintentos automáticos de planillas pendientes

El importador guarda `data/lab/labBoxscoreRetryState.json` con el último intento, el resultado y la próxima fecha habilitada. Los intervalos iniciales son 30 minutos para errores de consulta, 60 minutos cuando el partido todavía no figura finalizado, 2 horas si el partido está finalizado pero la planilla está incompleta y 24 horas si falta la URL oficial. Los intentos repetidos del mismo tipo duplican el intervalo hasta un máximo de 24 horas. Una importación completa elimina el estado de reintento de ese partido.

La sincronización programada consulta este estado y no inicia otro backfill antes de la fecha indicada. Los backfills solicitados manualmente pueden usar `--force-retry`; los pedidos explícitos para un ID puntual también pueden reintentarse inmediatamente. No usar `--force-retry` en la tarea programada.
