import { useMemo, useState } from "react";
import { players } from "../data/players";
import { teams, teamMatchColors } from "../data/teams";
import { playerStats } from "../data/stats";
import "./TripleRankings.css";

const positions = ["Todas", "Base", "Escolta", "Alero", "Ala-pívot", "Pívot"];
function calculateTriples() {
  const statsById = new Map(playerStats.map(stat => [stat.playerId, stat]));
  return players.filter(player => (statsById.get(player.id)?.threePointersGames || 0) > 0)
    .map(player => ({
      ...player,
      made: statsById.get(player.id).threePointersMade,
      games: statsById.get(player.id).threePointersGames,
      team: teams.find(team => team.id === player.teamId),
    }))
    .sort((a, b) => b.made - a.made || a.name.localeCompare(b.name, "es"));
}
const ranking = calculateTriples();

export default function TripleRankings({ onPlayerClick }) {
  const [position, setPosition] = useState("Todas");
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("es");
    return ranking.filter(player =>
      (position === "Todas" || player.position === position) &&
      player.name.toLocaleLowerCase("es").includes(normalizedSearch)
    );
  }, [position, search]);
  return <section className="triple-ranking">
    <div className="triple-heading">
      <span>LIGA NACIONAL · 2026/27</span>
      <h2>Ranking de triples</h2>
      <p>Triples convertidos acumulados en partidos con planilla individual oficial.</p>
    </div>
    <div className="triple-filters">
      <label>POSICIÓN
        <select value={position} onChange={event => setPosition(event.target.value)}>
          {positions.map(item => <option key={item} value={item}>{item === "Todas" ? "Todas las posiciones" : item}</option>)}
        </select>
      </label>
      <label>BUSCAR JUGADOR
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar jugador..." />
      </label>
    </div>
    <div className="triple-podium">
      {[1, 0, 2].map(index => {
        const player = filtered[index];
        return <button type="button" key={index} className={`triple-podium-card triple-podium-${index + 1}`} disabled={!player} onClick={() => onPlayerClick(player)}>
          <span className="triple-medal">{["🥇", "🥈", "🥉"][index]}</span>
          <strong className="triple-podium-value">{player?.made ?? "—"}</strong>
          <small>TRIPLES</small>
          <strong className="triple-podium-name">{player?.name || "Sin datos"}</strong>
          {player?.team?.logo && <img src={player.team.logo} alt="" />}
        </button>;
      })}
    </div>
    <div className="triple-table-head"><span>JUGADOR</span><span>TRIPLES</span></div>
    <div className="triple-list">
      {filtered.slice(3).map((player, index) => <button type="button" className="triple-row" style={{ "--ranking-team-color": teamMatchColors[player.teamId] || "#18334b" }} key={player.id} onClick={() => onPlayerClick(player)}>
        <span className="triple-position">{index + 4}</span>
        <span className="triple-player-name">{player.name}<small>{player.position}</small></span>
        {player.team?.logo && <img src={player.team.logo} alt={player.team.name} />}
        <strong>{player.made}</strong>
      </button>)}
      {!filtered.length && <p className="triple-empty">No hay triples individuales oficiales disponibles para este filtro.</p>}
    </div>
    <p className="triple-note">Los valores reflejan solamente los partidos con estadísticas individuales oficiales disponibles; pueden no representar todos los encuentros disputados.</p>
  </section>;
}
