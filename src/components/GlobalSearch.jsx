import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, UsersRound, UserRound } from "lucide-react";
import { players } from "../data/players";
import { teams } from "../data/teams";
import { playerStats } from "../data/stats";
import PlayerModal from "./PlayerModal";
import labFixture from "../../data/lab/labSchedule.json";
import labRosters from "../../data/lab/labRosters.json";
const LabPlayerModal = lazy(() => import("../pages/HomeLigaArgentina").then(module => ({ default: module.LabPlayerModal })));
const labCrest = team => team?.teamId ? "/lab-team-logos/" + team.teamId + ".webp" : "";
import "./GlobalSearch.css";

const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-AR").trim();
const cleanLabName = value => String(value || "").replace(/\s+\([^)]*\)$/i, "").trim();

export default function GlobalSearch({ tournament = "lnb", onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [searchVisible, setSearchVisible] = useState(true);
  const [selectedLnbPlayer, setSelectedLnbPlayer] = useState(null);
  const [selectedLabPlayer, setSelectedLabPlayer] = useState(null);

  useEffect(() => {
    const onKeyDown = event => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const term = normalize(query);
  const labTeams = useMemo(() => {
    const seen = new Set();
    return (labFixture.teams || []).filter(team => {
      const id = String(team.teamId);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, []);
  const labPlayers = useMemo(() => Object.values(labRosters.teams || {}).flatMap(entry => entry.players || []), []);

  const teamResults = useMemo(() => {
    if (!term || kind === "players") return [];
    const source = tournament === "lab" ? labTeams : tournament === "lnb" ? teams : [];
    return source.filter(team => {
      const name = tournament === "lab" ? cleanLabName(team.name) : team.name;
      return normalize(name).includes(term) || normalize(team.shortName).includes(term) || normalize(team.city).includes(term);
    }).slice(0, 8);
  }, [term, kind, tournament, labTeams]);

  const playerResults = useMemo(() => {
    if (!term || kind === "teams") return [];
    const source = tournament === "lab" ? labPlayers : tournament === "lnb" ? players : [];
    return source.filter(player => normalize(player.name).includes(term)).slice(0, 10);
  }, [term, kind, tournament, labPlayers]);

  const openTeam = team => {
    onClose();
    navigate(tournament === "lab" ? "/equipos/" + team.teamId : "/equipos/" + team.id);
  };

  const openPlayer = player => {
    if (tournament === "lab") {
      const roster = labPlayers.find(item => String(item.id) === String(player.id) && String(item.teamId) === String(player.teamId)) || player;
      const team = labTeams.find(item => String(item.teamId) === String(player.teamId));
      if (!team) return;
      const appearance = [...(roster.games || [])].sort((a,b) => String(b.date).localeCompare(String(a.date)))[0];
      const match = (appearance && labFixture.matches.find(item => String(item.id) === String(appearance.matchId))) ||
        labFixture.matches.find(item => Number(item.homeTeam.teamId) === Number(player.teamId) || Number(item.awayTeam.teamId) === Number(player.teamId));
      if (!match) return;
      setSelectedLabPlayer({ player: roster, match, team: { ...team, name: cleanLabName(team.name), logo: labCrest(team) } });
      setSearchVisible(false);
      return;
    }
    const team = teams.find(item => item.id === player.teamId);
    const stats = playerStats.find(item => item.playerId === player.id) || null;
    setSelectedLnbPlayer({ player, team, stats });
    setSearchVisible(false);
  };

  const title = tournament === "lab" ? "LIGA ARGENTINA" : tournament === "federal" ? "LIGA FEDERAL" : "LIGA NACIONAL";
  const hasResults = teamResults.length || playerResults.length;

  return <>
    {searchVisible && <div className="lna-search-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="lna-search-dialog" role="dialog" aria-modal="true" aria-label="Buscar equipos y jugadores">
        <header className="lna-search-heading">
          <div><span>BUSCADOR LNA</span><strong>{title}</strong></div>
          <button type="button" onClick={onClose} aria-label="Cerrar buscador"><X size={21}/></button>
        </header>
        <label className="lna-search-input-wrap">
          <Search size={20} aria-hidden="true"/>
          <input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar equipo o jugador..." aria-label="Buscar equipo o jugador"/>
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda"><X size={17}/></button>}
        </label>
        <div className="lna-search-filters" role="group" aria-label="Filtrar resultados">
          <button type="button" className={kind === "all" ? "active" : ""} onClick={() => setKind("all")}>Todo</button>
          <button type="button" className={kind === "teams" ? "active" : ""} onClick={() => setKind("teams")}>Equipos</button>
          <button type="button" className={kind === "players" ? "active" : ""} onClick={() => setKind("players")}>Jugadores</button>
        </div>
        {!term ? <div className="lna-search-empty"><Search size={25}/><strong>¿Qué estás buscando?</strong><span>Escribí el nombre de un equipo o jugador.</span></div> :
          !hasResults ? <div className="lna-search-empty"><strong>Sin resultados</strong><span>No encontramos coincidencias en {title}.</span></div> :
          <div className="lna-search-results">
            {teamResults.length > 0 && <section><h3><UsersRound size={16}/> EQUIPOS <small>{teamResults.length}</small></h3>{teamResults.map(team => <button type="button" className="lna-search-result" key={team.teamId || team.id} onClick={() => openTeam(team)}>
              <img src={tournament === "lab" ? labCrest(team) : team.logo} alt="" loading="lazy"/>
              <span><strong>{tournament === "lab" ? cleanLabName(team.name) : team.name}</strong><small>Equipo · {tournament === "lab" ? "Liga Argentina" : "Liga Nacional"}</small></span><b>›</b>
            </button>)}</section>}
            {playerResults.length > 0 && <section><h3><UserRound size={16}/> JUGADORES <small>{playerResults.length}</small></h3>{playerResults.map(player => {
              const team = tournament === "lab" ? labTeams.find(item => String(item.teamId) === String(player.teamId)) : teams.find(item => item.id === player.teamId);
              return <button type="button" className="lna-search-result" key={player.id} onClick={() => openPlayer(player)}>
                <img src={tournament === "lab" ? labCrest(team) : team?.logo} alt="" loading="lazy"/>
                <span><strong>{player.name}</strong><small>{team ? (tournament === "lab" ? cleanLabName(team.name) : team.name) : "Jugador"}</small></span><b>›</b>
              </button>;
            })}</section>}
          </div>}
        <footer className="lna-search-footer">Resultados de {title} · La Naranja Argentina</footer>
      </section>
    </div>}
    {selectedLnbPlayer && <PlayerModal player={selectedLnbPlayer.player} team={selectedLnbPlayer.team} stats={selectedLnbPlayer.stats} recentMatches={[]} onClose={onClose} onTeamClick={teamId => { setSelectedLnbPlayer(null); onClose(); navigate("/equipos/" + teamId); }}/>}
    {selectedLabPlayer && <Suspense fallback={null}><LabPlayerModal player={selectedLabPlayer.player} match={selectedLabPlayer.match} team={selectedLabPlayer.team} initialTab="season" onClose={onClose}/></Suspense>}
  </>;
}
