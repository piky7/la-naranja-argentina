import "./LivePlayerStats.css";
import { teamMatchColors } from "../data/teams";
import { players as rosterPlayers } from "../data/players";

const formatStat = value => Number.isFinite(value) ? String(value) : "—";
const formatMinutes = value => {
  if (value == null || value === "") return "—";
  const text = String(value).trim();
  const match = text.match(/^(\\d{1,3}):(\\d{2})$/);
  if (match) return text;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? String(numeric) : "—";
};

function TeamStats({ team, players: livePlayers, onPlayerClick, match }) {
  const roster = rosterPlayers.filter(player => player.teamId === team?.id);
  const resolvePlayer = livePlayer => roster.find(player => livePlayer.officialPlayerId != null && player.officialPlayerId != null && String(player.officialPlayerId) === String(livePlayer.officialPlayerId)) || roster.find(player => player.number != null && String(player.number) === String(livePlayer.number)) || roster.find(player => player.name?.trim().toLowerCase() === livePlayer.name?.trim().toLowerCase());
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
      {livePlayers.length ? livePlayers.map(player => {
        const matchedPlayer = resolvePlayer(player);
        return (
        <button type="button" className="live-player-stats-grid live-player-stats-row" key={player.officialPlayerId} onClick={() => matchedPlayer && onPlayerClick?.({ ...matchedPlayer, team, matchContext: { match, teamId: team.id, playerStats: { points: player.points, rebounds: player.rebounds, assists: player.assists, minutes: player.minutes, twoPointers: player.twoPointers, threePointers: player.threePointers, freeThrows: player.freeThrows, valuation: player.valuation, offensiveRebounds: player.offensiveRebounds, defensiveRebounds: player.defensiveRebounds, steals: player.steals, blocks: player.blocks, turnovers: player.turnovers, fouls: player.fouls, plusMinus: player.plusMinus } } })} disabled={!matchedPlayer} aria-label={matchedPlayer ? "Ver estadísticas de " + matchedPlayer.name : "Ficha de jugador no disponible"}>
          <span className="live-player-stats-name">
            {player.number != null && <small>#{player.number}</small>}
            <strong title={player.name}>{player.name}</strong>
          </span>
          <strong className="live-player-stats-points">{formatStat(player.points)}</strong>
          <span>{formatStat(player.rebounds)}</span>
          <span>{formatStat(player.assists)}</span>
          <span className="live-player-stats-minutes">{formatMinutes(player.minutes)}</span>
        </button>
      );
      }) : <p className="live-player-stats-empty">Esperando estadísticas de la planilla oficial.</p>}
    </section>
  );
}

export default function LivePlayerStats({ live, homeTeam, awayTeam, match, onPlayerClick }) {
  const data = live?.status === "live" && live?.isStale !== true ? live.playerStats : null;
  const hasData = Array.isArray(data?.home) || Array.isArray(data?.away);
  return (
    <section className="live-player-stats" aria-label="Estadísticas individuales en vivo">
      <div className="live-player-stats-heading">
        <h3>PUNTOS · ESTADÍSTICAS INDIVIDUALES</h3>
        <span>PLANILLA OFICIAL · EN VIVO</span>
      </div>
      {hasData ? <>
        <TeamStats team={homeTeam} players={Array.isArray(data.home) ? data.home : []} onPlayerClick={onPlayerClick} match={match} />
        <TeamStats team={awayTeam} players={Array.isArray(data.away) ? data.away : []} onPlayerClick={onPlayerClick} match={match} />
      </> : <div className="live-player-stats-pending">
        <span aria-hidden="true">◷</span>
        <strong>Esperando datos oficiales</strong>
        <p>Las estadísticas individuales aparecerán cuando la planilla de la Liga las publique.</p>
      </div>}
      <p className="live-player-stats-note">Datos provisionales del partido en vivo. Pueden variar hasta la publicación del boxscore final.</p>
    </section>
  );
}
