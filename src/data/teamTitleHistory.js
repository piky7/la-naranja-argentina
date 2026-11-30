/**
 * Detalle estático del palmarés de los equipos LNB 2026/27.
 * Cada registro describe una conquista oficial y se agrupa por las mismas
 * cuatro categorías que muestra el resumen del encabezado.
 *
 * Fuentes de contraste:
 * - LNB: DeporTV, historial de campeones temporada por temporada.
 * - Segunda: Básquet Plus, historial Liga B/TNA/Liga Argentina.
 * - Tercera: CABB y Básquet Plus, historial Torneo Federal/Liga Federal.
 * - Internacionales: Básquet Plus, FIBA y fuentes oficiales de los clubes.
 *
 * Corte de datos: temporada 2025/26. No se incluyen copas nacionales,
 * torneos amistosos ni campeonatos de categorías formativas.
 */
export const teamTitleHistory = {
  argentino: {
    segunda: [
      { season: "2009/10", tournament: "Torneo Nacional de Ascenso (TNA)", detail: "Campeón de la segunda categoría del básquet argentino." },
    ],
  },
  atenas: {
    ligaNacional: [
      ...["1986/87","1987/88","1989/90","1991/92","1997/98","1998/99","2001/02","2002/03","2008/09"].map(season => ({ season, tournament: "Liga Nacional de Básquet", detail: "Campeón de la máxima categoría." })),
    ],
    segunda: [
      { season: "2023/24", tournament: "Liga Argentina", detail: "Campeón y ascenso a la Liga Nacional." },
    ],
    internacional: [
      { season: "1993", tournament: "Sudamericano de Clubes Campeones" },
      { season: "1994", tournament: "Sudamericano de Clubes Campeones" },
      { season: "1996", tournament: "Campeonato Panamericano de Clubes" },
      { season: "1997", tournament: "Liga Sudamericana" },
      { season: "1998", tournament: "Liga Sudamericana" },
      { season: "2004", tournament: "Liga Sudamericana" },
    ],
  },
  boca: {
    ligaNacional: ["1996/97","2003/04","2006/07","2023/24","2024/25"].map(season => ({ season, tournament: "Liga Nacional de Básquet" })),
    segunda: [
      { season: "1988", tournament: "Liga Nacional B", detail: "Campeón de la segunda categoría." },
    ],
    internacional: [
      { season: "2004", tournament: "Campeonato Sudamericano de Clubes Campeones" },
      { season: "2005", tournament: "Campeonato Sudamericano de Clubes Campeones" },
      { season: "2006", tournament: "Campeonato Sudamericano de Clubes Campeones" },
      { season: "2025/26", tournament: "Basketball Champions League Americas", detail: "Campeón continental tras vencer a SESI Franca en la final." },
    ],
  },
  ferro: {
    ligaNacional: ["1985","1986","1989"].map(season => ({ season, tournament: "Liga Nacional de Básquet" })),
    internacional: [
      { season: "1981", tournament: "Sudamericano de Clubes Campeones" },
      { season: "1982", tournament: "Sudamericano de Clubes Campeones" },
      { season: "1987", tournament: "Sudamericano de Clubes Campeones" },
    ],
  },
  gimnasia: {
    ligaNacional: [
      { season: "2005/06", tournament: "Liga Nacional de Básquet" },
      { season: "2025/26", tournament: "Liga Nacional de Básquet" },
    ],
    segunda: [
      { season: "1989", tournament: "Liga Nacional B", detail: "Campeón con Gimnasia y Esgrima de Comodoro Rivadavia." },
    ],
  },
  "independiente-oliva": {
    segunda: [
      { season: "2021/22", tournament: "Liga Argentina", detail: "Campeón y ascenso a la Liga Nacional." },
    ],
  },
  instituto: {
    ligaNacional: [
      { season: "2021/22", tournament: "Liga Nacional de Básquet" },
    ],
    segunda: [
      { season: "2014/15", tournament: "Torneo Nacional de Ascenso (TNA)" },
    ],
    internacional: [
      { season: "2023", tournament: "Liga Sudamericana" },
    ],
  },
  "la-union": {
    segunda: [
      { season: "2004/05", tournament: "Torneo Nacional de Ascenso (TNA)" },
      { season: "2008/09", tournament: "Torneo Nacional de Ascenso (TNA)" },
    ],
  },
  lanus: {
    segunda: [
      { season: "2025/26", tournament: "Liga Argentina" },
    ],
  },
  obera: {},
  olimpico: {
    segunda: [
      { season: "2007/08", tournament: "Torneo Nacional de Ascenso (TNA)" },
    ],
    internacional: [
      { season: "2023", tournament: "Torneo Interligas" },
    ],
  },
  penarol: {
    ligaNacional: ["1993/94","2009/10","2010/11","2011/12","2013/14"].map(season => ({ season, tournament: "Liga Nacional de Básquet" })),
    internacional: [
      { season: "2007/08", tournament: "Liga de las Américas" },
      { season: "2009/10", tournament: "Liga de las Américas" },
      { season: "2010", tournament: "Torneo Interligas" },
      { season: "2012", tournament: "Torneo Interligas" },
    ],
  },
  platense: {
    segunda: [
      { season: "2018/19", tournament: "Liga Argentina" },
    ],
  },
  quimsa: {
    ligaNacional: [
      { season: "2014/15", tournament: "Liga Nacional de Básquet" },
      { season: "2022/23", tournament: "Liga Nacional de Básquet" },
    ],
    internacional: [
      { season: "2009", tournament: "Liga Sudamericana" },
      { season: "2019/20", tournament: "Basketball Champions League Americas" },
      { season: "2023/24", tournament: "Basketball Champions League Americas" },
    ],
  },
  "racing-chivilcoy": {
    segunda: [
      { season: "2024/25", tournament: "Liga Argentina" },
    ],
    tercera: [
      { season: "2017/18", tournament: "Torneo Federal", detail: "Campeón de la tercera categoría." },
    ],
  },
  regatas: {
    ligaNacional: [
      { season: "2012/13", tournament: "Liga Nacional de Básquet" },
    ],
    internacional: [
      { season: "2008", tournament: "Liga Sudamericana" },
      { season: "2010/11", tournament: "Liga de las Américas" },
      { season: "2012", tournament: "Liga Sudamericana" },
    ],
  },
  "san-lorenzo": {
    ligaNacional: ["2015/16","2016/17","2017/18","2018/19","2020/21"].map(season => ({ season, tournament: "Liga Nacional de Básquet" })),
    internacional: [
      { season: "2018", tournament: "Liga de las Américas" },
      { season: "2019", tournament: "Liga de las Américas" },
    ],
  },
  "san-martin": {},
};
