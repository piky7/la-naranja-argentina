import summary from "../../data/lab/labBoxscoreSummary.json";

// El resumen se genera en prebuild a partir de la base histórica validada.
// Cada entrada ya está vinculada al ID del fixture y excluye partidos sin boxscore
// (por ejemplo, el 20-0 administrativo Comunicaciones–San Isidro).
export const getLabTeamComparison = matchId => summary?.[String(matchId)]?.teamComparison || null;
