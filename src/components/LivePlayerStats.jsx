import "./LivePlayerStats.css";
import { teamMatchColors } from "../data/teams";

const formatStat = value => Number.isFinite(value) ? String(value) : "—";
const formatMinutes = value => {
  if (value == null || value === "") return "—";
  const text = String(value).trim();
  const match = text.match(/^(\\d{1,3}):(\\d{2})$/);
  if (match) return text;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? String(numeric) : "—";
};

function TeamStats({ team, players }) {
  const teamColor = teamMatchColors[team?.id] || "#49677f";
  return (
    <section className="live-player-stats-team" style={{ "--live-team-color": teamColor }}>
      <header className="live-player-stats-team-head">
        {team?.logo && <img src={team.logo} alt="" />}
        <strong>{team?.shortName || team?.name || "Equipo"}</strong>
      </header>
      <div className="live-player-stats-grid live-player-stats-labels" aria-hidden="true">
        <span>JUGADOR</span><span>PTS</span><span>REB</span><span>AST</span><span>MIN</span>
      </div>
      {players.length ? players.map(player => (
        <div className="live-player-stats-grid live-player-stats-row" key={player.officialPlayerId}>
          <span className="live-player-stats-name">
            {player.number != null && <small>#{player.number}</small>}
            <strong title={player.name}>{player.name}</strong>
          </span>
          <strong className="live-player-stats-points">{formatStat(player.points)}</strong>
          <span>{formatStat(player.rebounds)}</span>
          <span>{formatStat(player.assists)}</span>
          <span className="live-player-stats-minutes">{formatMinutes(player.minutes)}</span>
        </div>
      )) : <p className="live-player-stats-empty">Esperando estadísticas de la planilla oficial.</p>}
    </section>
  );
}

export default function LivePlayerStats({ live, homeTeam, awayTeam }) {
  const data = live?.status === "live" && live?.isStale !== true ? live.playerStats : null;
  const hasData = Array.isArray(data?.home) || Array.isArray(data?.away);
  return (
    <section className="live-player-stats" aria-label="Estadísticas individuales en vivo">
      <div className="live-player-stats-heading">
        <h3>PUNTOS · ESTADÍSTICAS INDIVIDUALES</h3>
        <span>PLANILLA OFICIAL · EN VIVO</span>
      </div>
      {hasData ? <>
        <TeamStats team={homeTeam} players={Array.isArray(data.home) ? data.home : []} />
        <TeamStats team={awayTeam} players={Array.isArray(data.away) ? data.away : []} />
      </> : <div className="live-player-stats-pending">
        <span aria-hidden="true">◷</span>
        <strong>Esperando datos oficiales</strong>
        <p>Las estadísticas individuales aparecerán cuando la planilla de la Liga las publique.</p>
      </div>}
      <p className="live-player-stats-note">Datos provisionales del partido en vivo. Pueden variar hasta la publicación del boxscore final.</p>
    </section>
  );
}
