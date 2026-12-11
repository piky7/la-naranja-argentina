import { getMatchStats } from "./getMatchStats.js";
import { aggregateTeamSeasonStats } from "./teamSeasonStatsCore.js";

const OFFICIAL_MATCH_URL = "https://www.laliganacional.com.ar/laliga/partido/";
const isSeasonMatch = match => /^2026-(09|10|11|12)-|^2027-(0[1-6])-/.test(match?.date || "");
const isOfficialLnbRecord = record =>
  record?.source === "Liga Nacional" &&
  record.officialUrl?.startsWith(OFFICIAL_MATCH_URL);

export function getLnbTeamSeasonStats(teamId, matches = []) {
  return aggregateTeamSeasonStats({
    teamId,
    matches: (matches || []).filter(isSeasonMatch),
    getMatchId: match => `${match.date}-${match.homeTeam}-${match.awayTeam}`,
    getComparison: (match, _side, id) => {
      const record = getMatchStats(match);
      return isOfficialLnbRecord(record) ? record.teamStats?.[id] : null;
    },
    isFinished: match => match?.status === "finished",
  });
}
