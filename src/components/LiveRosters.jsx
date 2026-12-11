import { useMemo } from "react";
import { players } from "../data/players";
import { playerStats } from "../data/stats";
import "./LiveRosters.css";

const PLAYER_STATS_BY_ID = new Map(playerStats.map(stat => [stat.playerId, stat]));

function getRoster(teamId) {
  // Los promedios del plantel usan exactamente el mismo agregado oficial que
  // Home y Estadísticas: misma temporada, boxscores y denominadores por campo.
  const rosterPlayers = [];
  const seenPlayers = new Set();
  for (const player of players) {
    if (player.teamId !== teamId) continue;
    const identity = player.officialPlayerId != null
      ? `official:${player.officialPlayerId}`
      : `id:${player.id}`;
    if (seenPlayers.has(identity)) continue;
    seenPlayers.add(identity);
    rosterPlayers.push(player);
  }
  return rosterPlayers.map(player => {
    const totals = PLAYER_STATS_BY_ID.get(player.id);
    return {
      ...player,
      averages: totals ? {
        gamesPlayed: totals.gamesPlayed,
        points: totals.points,
        rebounds: totals.rebounds,
        assists: totals.assists,
        // El componente presenta minutos como mm:ss.
        minutes: Number.isFinite(totals.minutes) ? totals.minutes * 60 : null,
      } : null,
    };
  }).filter(player => Number.isFinite(player.averages?.minutes) && player.averages.minutes > 0)
    .sort((a, b) => (b.averages?.minutes ?? -1) - (a.averages?.minutes ?? -1) || a.name.localeCompare(b.name, "es"));
}

const formatNumber = value => Number.isFinite(value) ? value.toFixed(1) : "—";
const formatMinutes = value => Number.isFinite(value)
  ? `${String(Math.floor(Math.round(value) / 60)).padStart(2, "0")}:${String(Math.round(value) % 60).padStart(2, "0")}` : "—";

export default function LiveRosters({ homeTeam, awayTeam, onPlayerClick }) {
  const homeRoster = useMemo(() => getRoster(homeTeam.id), [homeTeam.id]);
  const awayRoster = useMemo(() => getRoster(awayTeam.id), [awayTeam.id]);
  const renderTeam = (team, roster) => (
    <div className="live-roster-team" key={team.id}>
      <div className="live-roster-team-head">
        {team.logo && <img src={team.logo} alt="" />}
        <strong>{team.shortName || team.name}</strong>
      </div>
      <div className="live-roster-row live-roster-labels"><span>#</span><span>JUGADOR</span><span>PTS</span><span>REB</span><span>AST</span><span>MIN</span></div>
      {roster.map(player => (
        <button type="button" key={player.id} className="live-roster-row live-roster-player"
          onClick={() => onPlayerClick({ ...player, team, stats: player.averages ? {
            playerId: player.id, gamesPlayed: player.averages.gamesPlayed, points: player.averages.points, rebounds: player.averages.rebounds,
            assists: player.averages.assists, minutes: player.averages.minutes / 60,
          } : null })}>
          <span className="live-roster-number">{player.number ?? "—"}</span>
          <span className="live-roster-name" title={player.name}>{player.name}</span>
          <span>{formatNumber(player.averages?.points)}</span>
          <span>{formatNumber(player.averages?.rebounds)}</span>
          <span>{formatNumber(player.averages?.assists)}</span>
          <strong>{formatMinutes(player.averages?.minutes)}</strong>
        </button>
      ))}
      {!roster.length && <p className="live-roster-empty">Sin jugadores registrados</p>}
    </div>
  );
  return <div className="live-rosters">
    <h3>PLANTELES · 2026/27</h3>
    <div className="live-rosters-grid">{renderTeam(homeTeam, homeRoster)}{renderTeam(awayTeam, awayRoster)}</div>
  </div>;
}
