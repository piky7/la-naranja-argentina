/**
 * Palmarés histórico de los planteles superiores masculinos.
 * Datos estáticos: se importan en el bundle y no requieren peticiones al entrar a una ficha.
 *
 * Criterio:
 * - ligaNacional: campeonatos de Liga Nacional (LNB).
 * - segunda: campeonatos de la segunda categoría, incluyendo Liga B (1984-1992),
 *   TNA y Liga Argentina.
 * - tercera: campeonatos de la tercera categoría, incluyendo Liga B (1993-2011),
 *   Torneo Federal y Liga Federal.
 * - internacional: títulos oficiales internacionales de clubes (FIBA/CONSUBASQUET
 *   y Torneo Interligas). No incluye amistosos ni torneos nacionales.
 *
 * Corte histórico: temporada 2025/26. Actualizar al finalizar cada temporada.
 * Fuentes base: DeporTV (LNB 2025/26), Básquet Plus (historial segunda/tercera
 * categorías e internacionales, 2025/26), CABB (Liga Federal).
 */
export const teamTitles = {
  argentino: { ligaNacional: 0, segunda: 1, tercera: 0, internacional: 0 },
  atenas: { ligaNacional: 9, segunda: 1, tercera: 0, internacional: 6 },
  boca: { ligaNacional: 5, segunda: 1, tercera: 0, internacional: 4 },
  ferro: { ligaNacional: 3, segunda: 0, tercera: 0, internacional: 3 },
  gimnasia: { ligaNacional: 2, segunda: 1, tercera: 0, internacional: 0 },
  "independiente-oliva": { ligaNacional: 0, segunda: 1, tercera: 0, internacional: 0 },
  instituto: { ligaNacional: 1, segunda: 1, tercera: 0, internacional: 1 },
  "la-union": { ligaNacional: 0, segunda: 2, tercera: 0, internacional: 0 },
  lanus: { ligaNacional: 0, segunda: 1, tercera: 0, internacional: 0 },
  obera: { ligaNacional: 0, segunda: 0, tercera: 0, internacional: 0 },
  olimpico: { ligaNacional: 0, segunda: 1, tercera: 0, internacional: 1 },
  penarol: { ligaNacional: 5, segunda: 0, tercera: 0, internacional: 4 },
  platense: { ligaNacional: 0, segunda: 1, tercera: 0, internacional: 0 },
  quimsa: { ligaNacional: 2, segunda: 0, tercera: 0, internacional: 3 },
  "racing-chivilcoy": { ligaNacional: 0, segunda: 1, tercera: 1, internacional: 0 },
  regatas: { ligaNacional: 1, segunda: 0, tercera: 0, internacional: 3 },
  "san-lorenzo": { ligaNacional: 5, segunda: 0, tercera: 0, internacional: 2 },
  "san-martin": { ligaNacional: 0, segunda: 0, tercera: 0, internacional: 0 },
};
