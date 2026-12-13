import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildLnbStandingsRows } from "../src/utils/lnbStandingsRows.js";
import { sortLnbStandings } from "../src/utils/lnbStandings.js";
import { getLabStandings } from "../src/utils/labStandingsCore.js";
import { isLabMatchFinished, hasValidLabFinalScore } from "../src/utils/labMatchStatus.js";

const root = process.cwd();
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const loadExport = async (file, name) => {
  const mod = await import(pathToFileURL(path.join(root, file)).href + "?snapshot=" + Date.now());
  return mod[name];
};
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());

const schedule = await loadExport("src/data/officialSchedule.js", "officialSchedule");
const results = await loadExport("src/data/matchResults.js", "matchResults");
const lnbMatches = schedule.map(match => {
  const key = `${match.date}-${match.homeTeam}-${match.awayTeam}`;
  return { ...match, ...(results[key] || {}), id: match.id || key };
});
const lnbIds = [...new Set(lnbMatches.flatMap(m => [m.homeTeam, m.awayTeam]))];
const lnbTeams = lnbIds.map(id => ({ id, name: id.replace(/-/g, " ") }));
const lnbRows = buildLnbStandingsRows(lnbTeams, lnbMatches);
const lnbStandings = sortLnbStandings(lnbRows, lnbMatches).map((team, index) => ({
  position: index + 1, id: team.id, name: team.name,
  played: team.gamesPlayed, wins: team.wins, losses: team.losses,
  pointsFor: team.pointsFor, pointsAgainst: team.pointsAgainst, difference: team.difference,
}));
const lnbRecent = lnbMatches.filter(m => m.status === "finished" && Number.isFinite(Number(m.homeScore)) && Number.isFinite(Number(m.awayScore)))
  .sort((a,b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || ""))).slice(0, 12);
const lnbUpcoming = lnbMatches.filter(m => m.status !== "finished" && m.date >= today)
  .sort((a,b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))).slice(0, 12);

const lab = read("data/lab/labSchedule.json");
const labResult = getLabStandings({
  teams: lab.teams || [], matches: lab.matches || [], today,
  isLabMatchFinished, hasValidLabFinalScore,
});
const labStandings = labResult.standings.map((team, index) => ({
  position: index + 1, teamId: team.teamId, name: team.name,
  played: team.played, wins: team.wins, losses: team.losses,
  pointsFor: team.pointsFor, pointsAgainst: team.pointsAgainst, difference: team.diff,
}));
const labRecent = labResult.finishedMatches.sort((a,b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || ""))).slice(0, 12)
  .map(m => ({ id:m.id, date:m.date, time:m.time || null, homeTeam:m.homeTeam?.name, awayTeam:m.awayTeam?.name, homeScore:Number(m.homeScore), awayScore:Number(m.awayScore), status:"finished" }));
const labUpcoming = (lab.matches || []).filter(m => m.date >= today && !isLabMatchFinished(m))
  .sort((a,b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))).slice(0, 12)
  .map(m => ({ id:m.id, date:m.date, time:m.time || null, homeTeam:m.homeTeam?.name, awayTeam:m.awayTeam?.name, status:m.status || "scheduled" }));

const snapshot = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  timezone: "America/Argentina/Buenos_Aires",
  competitions: {
    LNB: { source:"Liga Nacional oficial", standings:lnbStandings, recent:lnbRecent, upcoming:lnbUpcoming },
    LAB: { source:"Liga Nacional oficial", standings:labStandings, recent:labRecent, upcoming:labUpcoming },
    Federal: { source:"Sin fixture/resultados estructurados integrados", available:false, standings:[], recent:[], upcoming:[] },
  },
};
const output = path.join(root, "public/lna-home-snapshot.json");
fs.mkdirSync(path.dirname(output), { recursive:true });
fs.writeFileSync(output, JSON.stringify(snapshot) + "\n");
console.log(JSON.stringify({ output:"public/lna-home-snapshot.json", lnbTeams:lnbStandings.length, lnbRecent:lnbRecent.length, lnbUpcoming:lnbUpcoming.length, labTeams:labStandings.length, labRecent:labRecent.length, labUpcoming:labUpcoming.length, federal:"not integrated" }));
