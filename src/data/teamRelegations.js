/**
 * Descensos deportivos históricos de los planteles superiores masculinos.
 *
 * Solo se cargan temporadas respaldadas por una referencia histórica verificable.
 * Un equipo sin entrada todavía no tiene su historial completo auditado:
 * la interfaz muestra "—" y no interpreta la ausencia de datos como cero.
 *
 * Argentino de Junín: descenso de LNB a TNA al finalizar 2005/06.
 * Referencia de contraste: https://es.wikipedia.org/wiki/Club_Atl%C3%A9tico_Argentino_%28Jun%C3%ADn%29
 * y reseña institucional/histórica reproducida en expediente HCD de Buenos Aires.
 *
 * Corte: 2025/26. Actualizar al finalizar cada temporada.
 */
export const teamRelegations = {
  argentino: [
    {
      season: "2005/06",
      from: "Liga Nacional",
      to: "TNA",
      detail: "Descenso deportivo desde la máxima categoría.",
    },
    {
      season: "2010/11",
      from: "Liga Nacional",
      to: "TNA",
      detail: "Volvió a descender tras una temporada en primera división.",
    },
  ],
};
