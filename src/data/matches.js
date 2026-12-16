import { matchResults } from "./matchResults";

import { broadcasts } from "./broadcasts";
import { officialSchedule } from "./officialSchedule";

// Correcciones manuales de TV: tienen prioridad sobre el archivo generado automáticamente.
const manualBroadcasts = {
  "2026-10-23-racing-chivilcoy-boca": "TyC Sports",
  "2026-10-28-boca-regatas": "DSports",
  "2026-10-29-lanus-san-martin": "TyC Sports",
  "2026-10-31-quimsa-penarol": "TyC Sports",
  "2026-11-04-olimpico-lanus": "TyC Sports",
  "2026-11-06-boca-san-martin": "DSports",
  "2026-11-10-ferro-san-martin": "TyC Sports",
  "2026-11-11-platense-penarol": "DSports",
  "2026-11-16-instituto-san-lorenzo": "TyC Sports",
  "2026-11-19-olimpico-ferro": "TyC Sports",
  "2026-11-20-atenas-instituto": "DSports",
  "2026-12-03-ferro-racing-chivilcoy": "TyC Sports",
  "2026-12-05-platense-racing-chivilcoy": "DSports",
  "2026-12-09-regatas-atenas": "TyC Sports",
  "2026-12-11-instituto-argentino": "DSports",
  "2026-12-16-penarol-boca": "TyC Sports",
  "2026-12-18-instituto-platense": "DSports",
  "2026-12-19-olimpico-gimnasia": "TyC Sports",
  "2026-12-21-boca-ferro": "DSports",
  "2026-12-28-ferro-san-lorenzo": "DSports",
  "2026-12-28-platense-boca": "TyC Sports",
  "2026-12-29-san-martin-regatas": "TyC Sports",
};

// La única fuente de fechas, horarios y encuentros es la Liga Nacional.
// Los resultados se complementan mediante matchResults y la TV se asigna por
// clave fecha-local-visitante, sin mantener un segundo fixture manual.
const groupedMatches = officialSchedule.reduce(
  (groups, match) => {
    if (!groups[match.date]) {
      groups[match.date] = [];
    }

    groups[match.date].push(match);
    return groups;
  },
  {}
);

export const matches = Object.entries(groupedMatches)
  .flatMap(([date, games]) =>
    games.map((match, index) => {
      const { homeTeam, awayTeam } = match;

      const resultKey =
        `${date}-${homeTeam}-${awayTeam}`;

      const automaticResult = matchResults[resultKey];
      const broadcast = broadcasts[resultKey];

      const status =
        automaticResult?.status === "finished"
          ? "finished"
          : "scheduled";

      const time =
        match.time ??
        automaticResult?.time ??
        null;

      const tv = manualBroadcasts[resultKey]
        ? [manualBroadcasts[resultKey]]
        : broadcast?.channel
          ? [broadcast.channel]
        : automaticResult?.tv?.length
          ? automaticResult.tv
          : status === "scheduled"
            ? ["Básquet Pass"]
            : [];

      return {
        id: `${date}-${homeTeam}-${awayTeam}-${index + 1}`,
        date,
        officialUrl: match.officialUrl ?? null,
        homeTeam,
        awayTeam,
        time,
        venue: automaticResult?.venue ?? null,
        tv,
        status,
        homeScore: automaticResult?.homeScore ?? null,
        awayScore: automaticResult?.awayScore ?? null,
      };
    })
  );