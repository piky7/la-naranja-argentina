import "./LiveTeamStats.css";
import { getMatchColorStyle } from "../data/teams";

const rows = [
  ["Tiros de campo", "fieldGoals", "shooting"],
  ["Tiros de 2 pts", "twoPoints", "shooting"],
  ["Tiros de 3 pts", "threePoints", "shooting"],
  ["Tiros libres", "freeThrows", "shooting"],
  ["Rebotes", "rebounds", "total"],
  ["Asistencias", "assists", "total"],
  ["Pérdidas", "turnovers", "total"],
];

function valueLabel(value, type) {
  if (value == null) return "—";
  if (type === "shooting" && typeof value === "object") {
    return value.made == null || value.attempted == null ? "—" : `${value.made}/${value.attempted}`;
  }
  return Number.isFinite(value) ? String(value) : "—";
}

function TeamColumn({ team, stats, side }) {
  return (
    <section className={`live-team-stats-side live-team-stats-${side}`}>
      <header className="live-team-stats-team">
        {team?.logo && <img src={team.logo} alt="" />}
        <strong>{team?.shortName || team?.name || "Equipo"}</strong>
      </header>
      {rows.map(([label, key, type]) => (
        <div className="live-team-stats-row" key={key}>
          <span>{label}</span>
          <strong>{valueLabel(stats?.[key], type)}</strong>
        </div>
      ))}
    </section>
  );
}

export default function LiveTeamStats({ live, homeTeam, awayTeam }) {
  const data = live?.status === "live" && live?.isStale !== true ? live.teamStats : null;
  const available = data?.home && data?.away;
  return (
    <section className="live-team-stats" style={getMatchColorStyle(homeTeam?.id, awayTeam?.id)} aria-label="Comparativa de estadísticas colectivas en vivo">
      <div className="live-team-stats-heading">
        <h3>ESTADÍSTICAS DE EQUIPO</h3>
        <span>PLANILLA OFICIAL · EN VIVO</span>
      </div>
      {available ? (
        <div className="live-team-stats-columns">
          <TeamColumn team={homeTeam} stats={data.home} side="home" />
          <TeamColumn team={awayTeam} stats={data.away} side="away" />
        </div>
      ) : (
        <div className="live-team-stats-pending">
          <strong>Esperando estadísticas oficiales</strong>
          <p>La comparativa aparecerá cuando la planilla de La Liga publique los datos colectivos.</p>
        </div>
      )}
      <p className="live-team-stats-note">Datos acumulados del partido en vivo. Las cifras se actualizan con la planilla oficial.</p>
    </section>
  );
}
