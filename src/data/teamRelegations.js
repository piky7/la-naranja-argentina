/**
 * Historial de descensos deportivos de los planteles superiores masculinos
 * de los 18 equipos de LNA 2026/27.
 *
 * Criterio:
 * - Solo descensos deportivos entre primera (LNB), segunda (Liga B/TNA/Liga Argentina)
 *   y tercera (Liga B/Torneo Federal/Liga Federal).
 * - No se cuentan ventas, compras, intercambios, fusiones ni renuncias de plazas.
 * - La temporada es aquella al finalizar la cual se produjo el descenso.
 * - Un array vacío representa que no aparecen descensos deportivos del club en
 *   las tablas históricas consultadas; no incluye temporadas de categorías regionales.
 *
 * Fuentes de contraste:
 * - Historial de ascensos y descensos LNB 1985-2026:
 *   https://es.wikipedia.org/wiki/Liga_Nacional_de_B%C3%A1squet
 * - Relevo LNB / TNA / Liga B / Liga Federal:
 *   https://es.wikipedia.org/wiki/LAB_%28Liga_Argentina_de_B%C3%A1squetbol%29
 * - Argentino de Junín: expediente HCD bonaerense:
 *   https://intranet.hcdiputados-ba.gov.ar/asuntos/asuntos14250.pdf
 * - Argentino, Olímpico y otros descensos múltiples: Básquet Plus, 25/05/2019:
 *   https://basquetplus.com/node/50936
 *
 * Corte de investigación: temporada 2025/26. Revisar cada cierre de temporada.
 */
export const teamRelegations = {
  argentino: [
    { season: "2005/06", from: "Liga Nacional", to: "TNA", detail: "Descenso deportivo desde la máxima categoría." },
    { season: "2010/11", from: "Liga Nacional", to: "TNA", detail: "Descendió al finalizar la temporada 2010/11." },
  ],
  atenas: [
    { season: "2022/23", from: "Liga Nacional", to: "Liga Argentina", detail: "Primer descenso de su historia en la máxima categoría." },
    { season: "2025/26", from: "Liga Nacional", to: "Liga Argentina", detail: "Descenso al finalizar la temporada 2025/26." },
  ],
  boca: [
    { season: "1989/90", from: "Liga Nacional", to: "Liga Nacional B", detail: "Descenso en las primeras temporadas de la competencia." },
  ],
  ferro: [
    { season: "2003/04", from: "Liga Nacional", to: "TNA", detail: "Descenso deportivo desde la máxima categoría." },
  ],
  gimnasia: [],
  "independiente-oliva": [],
  instituto: [
    { season: "1986/87", from: "Liga Nacional", to: "Liga Nacional B", detail: "Descenso deportivo desde la máxima categoría." },
    { season: "1998/99", from: "TNA", to: "Liga B", detail: "Descenso desde la segunda categoría." },
  ],
  "la-union": [
    { season: "2005/06", from: "Liga Nacional", to: "TNA", detail: "Descenso deportivo al finalizar la temporada 2005/06." },
  ],
  lanus: [
    { season: "2001/02", from: "TNA", to: "Liga B", detail: "Descenso desde la segunda categoría." },
    { season: "2007/08", from: "Liga Nacional", to: "TNA", detail: "Descenso deportivo desde la máxima categoría." },
  ],
  obera: [],
  olimpico: [
    { season: "1986/87", from: "Liga Nacional", to: "Liga Nacional B", detail: "Descenso registrado en el historial de la competencia." },
    { season: "1989/90", from: "Liga Nacional", to: "Liga Nacional B", detail: "Segundo descenso registrado en el historial del club." },
  ],
  penarol: [],
  platense: [],
  quimsa: [],
  "racing-chivilcoy": [],
  regatas: [],
  "san-lorenzo": [
    { season: "1985/86", from: "Liga Nacional", to: "Liga Nacional B", detail: "Descenso en la temporada inicial de la Liga Nacional." },
  ],
  "san-martin": [],
};
