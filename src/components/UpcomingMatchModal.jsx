import "./PopupDeferredOverrides.css";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import useLiveMatch from "../hooks/useLiveMatch";
import LiveMatchInfo from "./LiveMatchInfo";
import LiveRosters from "./LiveRosters";
import LiveStartingFive from "./LiveStartingFive";
import CategoryBalance from "./CategoryBalance";
import { getMatchColorStyle } from "../data/teams";
import { players } from "../data/players";
import { playerStats } from "../data/stats";
import "../pages/Home.css";
import "./UpcomingHeader.css";

function defaultFormatLiveRemaining(live) {
  const parts = typeof live?.lastActionTime === "string"
    ? live.lastActionTime.match(/^(\\d{2}):(\\d{2}):(\\d{2})$/)
    : null;
  if (parts) {
    const seconds = Number(parts[1])*3600 + Number(parts[2])*60 + Number(parts[3]);
    if (seconds >= 0 && seconds <= 600)
      return `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
  }
  const minutes = Number(live?.minutesRemaining);
  return live?.minutesRemaining == null || !Number.isFinite(minutes)
    ? null : `${String(Math.max(0,Math.min(10,minutes))).padStart(2,"0")}:00`;
}

/**
 * Popup único de próximos partidos para Home y Liga.
 * La interfaz conserva comparativas, jugadores y datos LIVE.
 * La página que lo abre solo aporta datos y callbacks.
 */
export default function UpcomingMatchModal({
  selectedUpcomingMatch, selectedMatch, setSelectedUpcomingMatch,
  selectedUpcomingHomeTeam, selectedUpcomingAwayTeam,
  getTeam, getTeamPosition, getTeamRecord, goToTeam,
  formatDate, formatLiveRemaining = defaultFormatLiveRemaining, matches,
  getTeamLastTwoMatches, getMatchStats,
  getOfficialPlayerLeaders, getHighlightedPlayers, getPlayerStats,
  upcomingLeaderCategories, UPCOMING_COLLECTIVE_BY_TEAM,
  UPCOMING_COLLECTIVE_STATS, UPCOMING_COLLECTIVE_RANKS,
  setSelectedMatch, setSelectedPlayer,
}) {
  const upcomingLive = useLiveMatch(selectedUpcomingMatch);
  const [upcomingTab, setUpcomingTab] = useState("comparativa");
  useEffect(() => {
    setUpcomingTab(upcomingLive ? "quintetos" : "comparativa");
  }, [selectedUpcomingMatch?.id, Boolean(upcomingLive)]);

  return createPortal(
    <>
      {/* POPUP PRÓXIMO PARTIDO */}

      {selectedUpcomingMatch && !selectedMatch && (
        <div
          className="match-modal-overlay"
          onClick={() =>
            setSelectedUpcomingMatch(null)
          }
        >
          <div
          className={`match-modal match-modal-upcoming${upcomingLive ? " match-modal-is-live" : ""}`}
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <button
              className="match-modal-close"
              type="button"
              onClick={() =>
                setSelectedUpcomingMatch(null)
              }
              aria-label="Cerrar"
            >
              ×
            </button>

            <div className="match-modal-header">
              <div className="upcoming-header-meta">
                <span className="match-modal-label">LIGA NACIONAL 2026/27</span>
                <strong className="match-modal-date">{formatDate(selectedUpcomingMatch.date)}</strong>
              </div>
              <div className="match-modal-teams">
                <div className="match-modal-team">
                  {selectedUpcomingHomeTeam && (
                    <button
                      type="button"
                      className="home-modal-team-logo-button"
                      onClick={() =>
                        goToTeam(
                          selectedUpcomingHomeTeam.id
                        )
                      }
                      aria-label={`Ir al equipo ${selectedUpcomingHomeTeam.name}`}
                    >
                      <img
                        src={
                          selectedUpcomingHomeTeam.logo
                        }
                        alt={`Escudo de ${selectedUpcomingHomeTeam.name}`}
                      />
                    </button>
                  )}

                  <strong>
                    {/* El registro central del equipo aporta también su DT. */}
                    {selectedUpcomingHomeTeam?.shortName ||
                      selectedUpcomingHomeTeam?.name}

                    {selectedUpcomingHomeTeam && (
                        <small>
                          {getTeamPosition(selectedUpcomingHomeTeam.id)}° •{" "}
                          {getTeamRecord(selectedUpcomingHomeTeam.id).wins}-{getTeamRecord(selectedUpcomingHomeTeam.id).losses}
                        </small>
                      )}
                  </strong>
                </div>

                <div className="match-modal-score">
                  <span className="match-modal-status">{upcomingLive ? <>EN VIVO · {upcomingLive.isHalftime ? "ENTRETIEMPO" : upcomingLive.quarter ? `${upcomingLive.quarter}° CUARTO` : "PARTIDO EN JUEGO"}{!upcomingLive.isHalftime && upcomingLive.quarter && formatLiveRemaining(upcomingLive) != null && <span className="match-modal-live-remaining">{formatLiveRemaining(upcomingLive)} RESTANTES</span>}</> : "PRÓXIMO PARTIDO"}</span>
                  <strong>
                    {upcomingLive && upcomingLive.homeScore != null && upcomingLive.awayScore != null && Number.isFinite(Number(upcomingLive.homeScore)) && Number.isFinite(Number(upcomingLive.awayScore)) ? (
                      <span className="lna-live-score-numbers">
                        <span className={Number(upcomingLive.homeScore) > Number(upcomingLive.awayScore) ? "is-leading" : "is-trailing"}>{upcomingLive.homeScore}</span>
                        <span className="lna-live-score-dash"> - </span>
                        <span className={Number(upcomingLive.awayScore) > Number(upcomingLive.homeScore) ? "is-leading" : "is-trailing"}>{upcomingLive.awayScore}</span>
                      </span>
                    ) : selectedUpcomingMatch.time || "VS"}
                  </strong>

                  {selectedUpcomingMatch.tv &&
                    selectedUpcomingMatch.tv.length >
                      0 && (
                      <span>
                        {selectedUpcomingMatch.tv.join(
                          " · "
                        )}
                      </span>
                    )}
                </div>

                <div className="match-modal-team">
                  {selectedUpcomingAwayTeam && (
                    <button
                      type="button"
                      className="home-modal-team-logo-button"
                      onClick={() =>
                        goToTeam(
                          selectedUpcomingAwayTeam.id
                        )
                      }
                      aria-label={`Ir al equipo ${selectedUpcomingAwayTeam.name}`}
                    >
                      <img
                        src={
                          selectedUpcomingAwayTeam.logo
                        }
                        alt={`Escudo de ${selectedUpcomingAwayTeam.name}`}
                      />
                    </button>
                  )}

                  <strong>
                    {selectedUpcomingAwayTeam?.shortName ||
                      selectedUpcomingAwayTeam?.name}

                    {selectedUpcomingAwayTeam && (
                        <small>
                          {getTeamPosition(selectedUpcomingAwayTeam.id)}° •{" "}
                          {getTeamRecord(selectedUpcomingAwayTeam.id).wins}-{getTeamRecord(selectedUpcomingAwayTeam.id).losses}
                        </small>
                      )}
                  </strong>
                </div>
              </div>
            </div>
            {(selectedUpcomingHomeTeam?.coach || selectedUpcomingAwayTeam?.coach) && (
              <div className="match-modal-coaches" aria-label="Directores técnicos">
                {selectedUpcomingHomeTeam?.coach && <div className="match-modal-coach-item"><span>DT:</span><strong>{selectedUpcomingHomeTeam.coach}</strong></div>}
                {selectedUpcomingAwayTeam?.coach && <div className="match-modal-coach-item"><span>DT:</span><strong>{selectedUpcomingAwayTeam.coach}</strong></div>}
              </div>
            )}

            <LiveMatchInfo live={upcomingLive} homeName={selectedUpcomingHomeTeam?.shortName || selectedUpcomingHomeTeam?.name || selectedUpcomingMatch.homeTeam} awayName={selectedUpcomingAwayTeam?.shortName || selectedUpcomingAwayTeam?.name || selectedUpcomingMatch.awayTeam} />
            {upcomingLive && <>
              <div className="upcoming-tabs upcoming-live-tabs" role="tablist" aria-label="Información del partido en vivo">
                <button type="button" role="tab" aria-selected={upcomingTab === "quintetos"} className={upcomingTab === "quintetos" ? "is-active" : ""} onClick={() => setUpcomingTab("quintetos")}>🏀 Quintetos</button>
                <button type="button" role="tab" aria-selected={upcomingTab === "planteles"} className={upcomingTab === "planteles" ? "is-active" : ""} onClick={() => setUpcomingTab("planteles")}>♟ Planteles</button>
                <button type="button" role="tab" aria-selected={upcomingTab === "comparativa"} className={upcomingTab === "comparativa" ? "is-active" : ""} onClick={() => setUpcomingTab("comparativa")}>▥ Comparativa</button>
              </div>
              {upcomingTab === "quintetos" && selectedUpcomingHomeTeam && selectedUpcomingAwayTeam &&
                <LiveStartingFive live={upcomingLive} homeTeam={selectedUpcomingHomeTeam} awayTeam={selectedUpcomingAwayTeam} onPlayerClick={setSelectedPlayer} />}
              {upcomingTab === "planteles" && selectedUpcomingHomeTeam && selectedUpcomingAwayTeam &&
                <LiveRosters homeTeam={selectedUpcomingHomeTeam} awayTeam={selectedUpcomingAwayTeam} matches={matches} onPlayerClick={setSelectedPlayer} />}
            </>}
            {!upcomingLive && <>
            <div className="upcoming-tabs upcoming-tabs-four" role="tablist" aria-label="Información del próximo partido">
              <button type="button" role="tab" aria-selected={upcomingTab === "comparativa"} className={upcomingTab === "comparativa" ? "is-active" : ""} onClick={() => setUpcomingTab("comparativa")}>▥ Comparativa</button>
              <button type="button" role="tab" aria-selected={upcomingTab === "jugadores"} className={upcomingTab === "jugadores" ? "is-active" : ""} onClick={() => setUpcomingTab("jugadores")}>♟ Jugadores</button>
              <button type="button" role="tab" aria-selected={upcomingTab === "ultimos"} className={upcomingTab === "ultimos" ? "is-active" : ""} onClick={() => setUpcomingTab("ultimos")}>▤ Últimos partidos</button>
              <button type="button" role="tab" aria-selected={upcomingTab === "planteles"} className={upcomingTab === "planteles" ? "is-active" : ""} onClick={() => setUpcomingTab("planteles")}>▤ Planteles</button>
            </div>
            </>}
            {(upcomingTab === "comparativa" || (!upcomingLive && upcomingTab === "jugadores")) && <section className="match-highlighted-section">
              {(upcomingTab === "comparativa") && (<div className="upcoming-tab-panel" role="tabpanel">
              {/* COMPARATIVA DE EQUIPOS */}

<div className="upcoming-team-comparison upcoming-official-comparison" style={getMatchColorStyle(selectedUpcomingMatch.homeTeam, selectedUpcomingMatch.awayTeam)}>
  <span className="upcoming-comparison-label">COMPARATIVA COLECTIVA · 2026/27</span>
  {(() => {
    const home = UPCOMING_COLLECTIVE_BY_TEAM[selectedUpcomingMatch.homeTeam];
    const away = UPCOMING_COLLECTIVE_BY_TEAM[selectedUpcomingMatch.awayTeam];
    return <>
      <CategoryBalance home={home} away={away} homeId={selectedUpcomingMatch.homeTeam} awayId={selectedUpcomingMatch.awayTeam} stats={UPCOMING_COLLECTIVE_STATS} />
      <p className="upcoming-collective-source">Partidos con datos: {home.games} / {away.games} · Naranja = mejor registro</p>
      {UPCOMING_COLLECTIVE_STATS.map(([label, key, lowerIsBetter], index) => {
        const hv = home.values[key], av = away.values[key];
        const both = Number.isFinite(hv) && Number.isFinite(av);
        const homeBetter = both && hv !== av && (lowerIsBetter ? hv < av : hv > av);
        const awayBetter = both && hv !== av && (lowerIsBetter ? av < hv : av > hv);
        const percentage = index >= 8;
        const fmt = value => Number.isFinite(value) ? `${value.toFixed(1)}${percentage ? "%" : ""}` : "—";
        const max = Math.max(hv || 0, av || 0, 1);
        const homeRank = UPCOMING_COLLECTIVE_RANKS[key]?.[selectedUpcomingMatch.homeTeam];
        const awayRank = UPCOMING_COLLECTIVE_RANKS[key]?.[selectedUpcomingMatch.awayTeam];
        return <div className="upcoming-comparison-row upcoming-comparison-stat upcoming-ranked-row" key={key}>
          <span className={`upcoming-rank-badge rank-${homeRank || "none"}`} aria-label={homeRank ? `Puesto ${homeRank}` : "Sin posición"}>{homeRank ? `#${homeRank}` : "—"}</span>
          <strong className={homeBetter ? "collective-better" : ""}>{fmt(hv)}</strong>
          <div className="upcoming-comparison-track" aria-hidden="true"><span className={homeBetter ? "collective-better-bar" : ""} style={{ width: `${(Math.max(0, hv || 0) / max) * 100}%` }} /></div>
          <span className="upcoming-ranked-label">{label === "Recibidos" ? "Pts recibidos" : label}</span>
          <div className="upcoming-comparison-track" aria-hidden="true"><span className={awayBetter ? "collective-better-bar" : ""} style={{ width: `${(Math.max(0, av || 0) / max) * 100}%` }} /></div>
          <strong className={awayBetter ? "collective-better" : ""}>{fmt(av)}</strong>
          <span className={`upcoming-rank-badge rank-${awayRank || "none"}`} aria-label={awayRank ? `Puesto ${awayRank}` : "Sin posición"}>{awayRank ? `#${awayRank}` : "—"}</span>
        </div>;
      })}
    </>;
  })()}
</div>

              </div>)}
              {!upcomingLive && upcomingTab === "jugadores" && (
                <div className="upcoming-tab-panel upcoming-players-comparison" role="tabpanel">
                  <div className="match-highlighted-title">
                    <h3>JUGADORES DESTACADOS</h3>
                    <span className="upcoming-highlighted-subtitle">PROMEDIOS DE TEMPORADA 2026/27</span>
                  </div>
                  {upcomingLeaderCategories.map(category => {
                    const getLeaders = teamId => ["valuation", "steals"].includes(category.key)
                      ? getOfficialPlayerLeaders(teamId, category.key)
                      : getHighlightedPlayers(teamId, category.key);
                    const homeLeaders = getLeaders(selectedUpcomingMatch.homeTeam);
                    const awayLeaders = getLeaders(selectedUpcomingMatch.awayTeam);
                    const allValues = [...homeLeaders, ...awayLeaders].map(player => Number(player.stats[category.key]));
                    const max = Math.max(...allValues, 0);
                    const renderSide = (leaders, team, side) => (
                      <div className={`upcoming-player-side upcoming-player-side-${side}`}>
                        {leaders.length ? leaders.map(player => {
                          const value = Number(player.stats[category.key]);
                          const isLeader = max > 0 && Math.abs(value - max) < 0.00001;
                          return <button key={player.id} type="button" className="upcoming-player-entry"
                            onClick={() => setSelectedPlayer({
                              ...player,
                              team: getTeam(player.teamId),
                              stats: getPlayerStats(player.id),
                            })}>
                            {team?.logo && <img src={team.logo} alt="" className="upcoming-player-crest" />}
                            <div className="upcoming-player-info">
                              <span className="upcoming-player-name">{player.name}</span>
                              <div className="upcoming-player-meter"><span style={{ width: `${max > 0 ? Math.max(0, value / max * 100) : 0}%` }} /></div>
                            </div>
                            <strong className={isLeader ? "upcoming-player-best" : ""}>{value.toFixed(1)}</strong>
                            {isLeader && <span className="upcoming-player-leader" aria-label="Mejor promedio">★</span>}
                          </button>;
                        }) : <span className="upcoming-player-empty">Sin datos disponibles</span>}
                      </div>
                    );
                    return <div className="upcoming-player-category" key={category.key}>
                      <div className="upcoming-player-category-title">{category.title}</div>
                      <div className="upcoming-player-versus">
                        {renderSide(homeLeaders, selectedUpcomingHomeTeam, "home")}
                        <div className="upcoming-player-center-icon" aria-hidden="true">{category.icon}</div>
                        {renderSide(awayLeaders, selectedUpcomingAwayTeam, "away")}
                      </div>
                    </div>;
                  })}
                </div>
              )}
            </section>}


            {!upcomingLive && upcomingTab === "ultimos" && <section className="upcoming-tab-panel upcoming-last-matches" role="tabpanel">
              <h3>ÚLTIMOS 5 PARTIDOS</h3>
              <div className="upcoming-last-matches-grid upcoming-last-matches-stacked">
                {[selectedUpcomingMatch.homeTeam, selectedUpcomingMatch.awayTeam].map((teamId) => {
                  const team = getTeam(teamId);
                  const recentMatches = getTeamLastTwoMatches(teamId);
                  return (
                    <div className="upcoming-last-team" key={teamId}>
                      <div className="upcoming-last-team-heading">
                        {team?.logo && <img src={team.logo} alt="" />}
                        <strong>{team?.shortName || team?.name || teamId}</strong>
                      </div>
                      <div className="upcoming-last-team-results">
                        {recentMatches.map((match) => {
                          const isHome = String(match.homeTeam) === String(teamId);
                          const opponent = isHome
                            ? (match.away || getTeam(match.awayTeam))
                            : (match.home || getTeam(match.homeTeam));
                          const hasStats = Boolean(getMatchStats(match));
                          return (
                            <button type="button" key={match.id} className="upcoming-last-result" disabled={!hasStats}
                              onClick={() => setSelectedMatch(match)}
                              title={hasStats ? "Ver estadísticas del partido" : "Estadísticas no disponibles"}>
                              <span className="upcoming-last-date">{formatDate(match.date)}</span>
                              <span className="upcoming-last-divider" aria-hidden="true" />
                              <span className="upcoming-last-opponent">
                                {opponent?.logo && <img src={opponent.logo} alt="" />}
                                <strong>{opponent?.shortName || opponent?.name || (isHome ? match.awayTeam : match.homeTeam)}</strong>
                              </span>
                              <strong className="upcoming-last-score">{match.homeScore} - {match.awayScore}</strong>
                              <span className={`upcoming-last-outcome ${match.result === "G" ? "is-win" : "is-loss"}`}>{match.result}</span>
                            </button>
                          );
                        })}
                        {recentMatches.length === 0 && <p>Sin resultados recientes</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>}

            {!upcomingLive && upcomingTab === "planteles" && selectedUpcomingHomeTeam && selectedUpcomingAwayTeam && <section className="upcoming-tab-panel upcoming-rosters-panel" role="tabpanel">
              <h3>PLANTELES · 2026/27</h3>
              <div className="upcoming-rosters-grid">
                {[selectedUpcomingHomeTeam, selectedUpcomingAwayTeam].map(team => {
                  const minutesByPlayer = new Map(playerStats.map(stat => [stat.playerId, stat.minutes]));
                  const roster = players.filter(player => player.teamId === team.id)
                    .filter((player, index, all) => all.findIndex(item => item.officialPlayerId != null && player.officialPlayerId != null ? item.officialPlayerId === player.officialPlayerId : item.id === player.id) === index)
                    .sort((a, b) => {
                      const aMinutes = Number.isFinite(minutesByPlayer.get(a.id)) ? minutesByPlayer.get(a.id) : -1;
                      const bMinutes = Number.isFinite(minutesByPlayer.get(b.id)) ? minutesByPlayer.get(b.id) : -1;
                      return bMinutes - aMinutes || a.name.localeCompare(b.name, "es");
                    });
                  return <div className="upcoming-roster-team" key={team.id}>
                    <div className="upcoming-roster-heading">
                      {team.logo && <img src={team.logo} alt="" />}
                      <strong>{team.shortName || team.name}</strong>
                    </div>
                    <div className="upcoming-roster-labels"><span>#</span><span>JUGADOR</span><span>POS.</span></div>
                    {roster.map(player => <button type="button" className="upcoming-roster-row" key={player.id}
                      onClick={() => setSelectedPlayer({ ...player, team })}>
                      <span className="upcoming-roster-number">{player.number ?? "—"}</span>
                      <strong className="upcoming-roster-name">{player.name}</strong>
                      <span className="upcoming-roster-position">{({Base:"B",Escolta:"E",Alero:"A","Ala-pívot":"AP",Pívot:"P"})[player.position] || player.position || "—"}</span>
                    </button>)}
                    {!roster.length && <p className="upcoming-roster-empty">Sin jugadores registrados</p>}
                  </div>;
                })}
              </div>
            </section>}
            <div className="match-modal-footer">
              <span>LNA</span>

              <strong>
                {upcomingTab === "ultimos" ? "ÚLTIMOS PARTIDOS" : upcomingTab === "planteles" ? "PLANTELES" : "PROMEDIOS DE TEMPORADA"}
              </strong>
            </div>
          </div>
        </div>
      )}


    </>,
    document.body
  );
}
