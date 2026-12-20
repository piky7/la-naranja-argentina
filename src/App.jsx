import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";

import Header from "./components/Header";
import { refreshLiveSnapshot } from "./hooks/useLiveSnapshot";
import { loadHomeSnapshot } from "./utils/homeSnapshot";
const LigaFederal = lazy(() => import("./pages/LigaFederal"));
import SeoMeta from "./components/SeoMeta";
import Footer from "./components/Footer";
import SwipeNavigation from "./components/SwipeNavigation";
import Home from "./pages/Home";
const loadHomeLigaArgentina = () => import("./pages/HomeLigaArgentina");
const HomeLigaArgentina = lazy(loadHomeLigaArgentina);
const loadLiga = () => import("./pages/Liga");
const loadLigaArgentina = () => import("./pages/LigaArgentina");
const LigaArgentinaEquipos = lazy(() => import("./pages/LigaArgentinaEquipos"));
const LigaArgentinaEstadisticas = lazy(() => import("./pages/LigaArgentinaEstadisticas"));
const LigaArgentina = lazy(loadLigaArgentina);
const loadProde = () => import("./pages/Prode");
const Liga = lazy(loadLiga);
const Equipos = lazy(() => import("./pages/Equipos"));
const Equipo = lazy(() => import("./pages/Equipo"));
const Jugadores = lazy(() => import("./pages/Jugadores"));
const loadEstadisticas = () => import("./pages/Estadisticas");
const Estadisticas = lazy(loadEstadisticas);
const Privacidad = lazy(() => import("./pages/Privacidad"));
const Acerca = lazy(() => import("./pages/Acerca"));
const Prode = lazy(loadProde);
const Perfil = lazy(() => import("./pages/Perfil"));
const Admin = lazy(() => import("./pages/Admin"));

// Precarga solo el código de las secciones desde Inicio, sin consultar APIs
// autenticadas ni D1 hasta que el usuario abra cada sección.
function PreloadSections() {
  const location = useLocation();
  const preloadStarted = useRef(false);

  useEffect(() => {
    void loadHomeSnapshot();
    if (location.pathname !== "/" || preloadStarted.current) return;
    // Descargar el módulo principal de LAB desde la portada: evita que una
    // navegación posterior dependa de resolver un chunk viejo bajo demanda.
    void loadHomeLigaArgentina().catch(() => {});
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (connection?.saveData || /^(slow-2g|2g|3g)$/i.test(connection?.effectiveType || "")) return;
    let idleId = null;
    let timerId = null;
    let fallbackId = null;
    let active = true;
    const preload = () => {
      if (!active || preloadStarted.current || document.visibilityState !== "visible") return;
      preloadStarted.current = true;
      void Promise.allSettled([loadLiga(), loadEstadisticas(), loadProde()]);
    };
    timerId = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(preload, { timeout: 6000 });
      } else {
        preload();
      }
    }, 1400);
    return () => {
      active = false;
      window.clearTimeout(timerId);
      if (fallbackId !== null) window.clearTimeout(fallbackId);
      if (idleId !== null && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    };
  }, [location.pathname]);
  return null;
}

async function recoverStaleAppShell() {
  // Una pestaña abierta durante un deploy puede conservar el runtime anterior
  // e intentar importar un chunk que ya no existe en la versión publicada.
  // Limpiar solo la caché de la app shell; preservar datos offline de LAB.
  try {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(registration => registration.unregister()));
    }
  } catch (error) {
    console.warn("No se pudo reiniciar el service worker de LNA:", error);
  }

  try {
    if ("caches" in window) {
      const names = await window.caches.keys();
      const appShellCaches = names.filter(name =>
        name.startsWith("workbox-precache") || name === "lna-navigation-v2"
      );
      await Promise.all(appShellCaches.map(name => window.caches.delete(name)));
    }
  } catch (error) {
    console.warn("No se pudo limpiar la caché de la app shell de LNA:", error);
  }

  window.location.reload();
}

class RouteErrorBoundary extends Component {
  state = { error: null, recovering: false };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Error al cargar la sección de LNA:", error, info);
    const message = String(error?.message || error);
    const isChunkError = /mime type|dynamically imported module|loading chunk|failed to fetch module|importing a module script/i.test(message);
    if (!isChunkError || this.state.recovering) return;

    // Recuperación automática y limitada: no pedirle al usuario que pulse
    // "Actualizar aplicación" cuando un deploy dejó un chunk viejo referenciado.
    let lastRecovery = 0;
    try {
      lastRecovery = Number(sessionStorage.getItem("lna-chunk-recovery-at") || 0);
    } catch {
      // El almacenamiento de sesión puede estar bloqueado; continúa sin límite persistido.
    }
    if (Date.now() - lastRecovery < 30000) return;

    try {
      sessionStorage.setItem("lna-chunk-recovery-at", String(Date.now()));
    } catch {
      // La recuperación sigue funcionando aunque no se pueda guardar la marca.
    }
    this.setState({ recovering: true });
    void recoverStaleAppShell();
  }

  render() {
    if (this.state.error) {
      const message = String(this.state.error?.message || this.state.error);
      const isChunkError = /mime type|dynamically imported module|loading chunk|failed to fetch module|importing a module script/i.test(message);
      return <main role="alert" style={{ minHeight: "45vh", display: "grid", placeContent: "center", gap: "12px", padding: "24px", color: "#e9f0f5", textAlign: "center" }}>
        <strong style={{ fontSize: "18px" }}>No se pudo cargar esta sección</strong>
        <span style={{ maxWidth: "520px", color: "#aebdca", fontSize: "13px", overflowWrap: "anywhere" }}>{message}</span>
        {isChunkError && <span style={{ maxWidth: "520px", color: "#aebdca", fontSize: "12px" }}>La aplicación puede haberse actualizado mientras estaba abierta. Vamos a renovar su caché para cargar la versión vigente.</span>}
        <button type="button" disabled={this.state.recovering} onClick={async () => {
          if (this.state.recovering) return;
          this.setState({ recovering: true });
          if (isChunkError) await recoverStaleAppShell();
          else window.location.reload();
        }} style={{ justifySelf: "center", padding: "10px 16px", border: "1px solid #35b8d0", borderRadius: "8px", background: "#102532", color: "#fff", fontWeight: 800, opacity: this.state.recovering ? 0.65 : 1 }}>
          {this.state.recovering ? "Actualizando…" : isChunkError ? "Actualizar aplicación" : "Reintentar"}
        </button>
      </main>;
    }
    return this.props.children;
  }
}

function RouteLoading() {
  return <div role="status" aria-live="polite" style={{ minHeight: "45vh", display: "grid", placeItems: "center", color: "#e9f0f5", fontSize: "14px", fontWeight: 700 }}>
    Cargando sección…
  </div>;
}

function AnimatedRoutes({ selectedTournament, onTournamentChange }) {
  const location = useLocation();
  // Mantener Prode montado después de la primera visita: no repetir la carga
  // de Firebase, ligas y rankings cada vez que cambia la pestaña.
  const isProde = location.pathname === "/prode";
  const [prodeVisited, setProdeVisited] = useState(isProde);
  const [animation, setAnimation] = useState("");
  const prodeLeftAt = useRef(null);

  useEffect(() => {
    if (!isProde && prodeVisited && prodeLeftAt.current === null) {
      prodeLeftAt.current = Date.now();
    } else if (isProde && prodeLeftAt.current !== null) {
      const elapsed = Date.now() - prodeLeftAt.current;
      prodeLeftAt.current = null;
      if (elapsed > 60_000) window.dispatchEvent(new Event("prode-page-reopened"));
    }
  }, [isProde, prodeVisited]);

  useEffect(() => {
    if (isProde) setProdeVisited(true);
  }, [isProde]);

  useEffect(() => {
    const direction = location.state?.swipeDirection;
    setAnimation(direction === "left" ? "page-enter-from-right" :
      direction === "right" ? "page-enter-from-left" : "");
  }, [location.key, location.state]);


  return (
    <>
    <div key={location.key} className={animation}>
      <Suspense fallback={<RouteLoading />}>
      <Routes location={location}>
        <Route path="/" element={selectedTournament === "lab" ? <HomeLigaArgentina /> : <Home />} />
        <Route path="/liga" element={selectedTournament === "lab" ? <LigaArgentina /> : <Liga />} />
        <Route path="/equipos" element={selectedTournament === "lab" ? <LigaArgentinaEquipos /> : <Equipos />} />
        <Route path="/equipos/:teamId" element={selectedTournament === "lab" ? <LigaArgentinaEquipos /> : <Equipo />} />
        <Route path="/jugadores" element={selectedTournament === "lab" ? <Navigate to="/estadisticas" replace /> : <Jugadores />} />
        <Route path="/estadisticas" element={selectedTournament === "lab" ? <LigaArgentinaEstadisticas /> : <Estadisticas />} />
        <Route path="/prode" element={null} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/invitacion" element={<Navigate to={"/prode" + (() => {
          const params = new URLSearchParams(location.search);
          const token = params.get("token") || params.get("invite");
          return token && /^[a-f0-9]{64}$/i.test(token) ? "?invite=" + encodeURIComponent(token) : "";
        })()} replace />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="/acerca" element={<Acerca />} />
      </Routes>
      </Suspense>
    </div>
    {prodeVisited && <div style={{ display: isProde ? undefined : "none" }} aria-hidden={!isProde}>
      <Suspense fallback={isProde ? <RouteLoading /> : null}>
        <Prode />
      </Suspense>
    </div>}
    </>
  );
}

function isDocumentReload() {
  try {
    return performance.getEntriesByType("navigation")[0]?.type === "reload";
  } catch {
    return false;
  }
}

function readSelectedTournament() {
  // En un inicio nuevo, la app siempre arranca en LNB.
  // En una recarga (F5 / reload de la PWA), conserva la competencia elegida.
  if (!isDocumentReload()) return "lnb";
  const valid = value => ["lnb", "lab", "federal"].includes(value);
  try {
    const saved = localStorage.getItem("lna-selected-tournament");
    if (valid(saved)) return saved;
  } catch {
    // Puede estar bloqueado en algunos modos de navegación.
  }
  try {
    const saved = sessionStorage.getItem("lna-selected-tournament");
    if (valid(saved)) return saved;
  } catch {
    // Se usa LNB como valor inicial seguro.
  }
  return "lnb";
}

function AppContent() {
  const [selectedTournament, setSelectedTournament] = useState(readSelectedTournament);
  const navigate = useNavigate();
  const location = useLocation();
  const routeRestoreAttempted = useRef(false);

  // GA4: enviar una vista por cada navegación interna de React Router.
  useEffect(() => {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", "page_view", {
      page_path: location.pathname + location.search + location.hash,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [location.pathname, location.search, location.hash]);

  // Inicio nuevo: abrir siempre la portada LNB. Las recargas conservan
  // la URL actual, por lo que F5 no altera la sección en la que estaba el usuario.
  useEffect(() => {
    if (routeRestoreAttempted.current) return;
    routeRestoreAttempted.current = true;

    const isInvitation = location.pathname.startsWith("/invitacion");
    if (!isDocumentReload() && !isInvitation) {
      try {
        localStorage.setItem("lna-selected-tournament", "lnb");
        sessionStorage.setItem("lna-selected-tournament", "lnb");
        localStorage.removeItem("lna-last-route");
      } catch {
        // La navegación inicial no depende del almacenamiento.
      }
      if (location.pathname !== "/") navigate("/", { replace: true });
      if (selectedTournament !== "lnb") setSelectedTournament("lnb");
    }
  }, [location.pathname, selectedTournament, navigate]);

  const changeTournament = async (tournament) => {
    const nextTournament = ["lnb", "lab", "federal"].includes(tournament) ? tournament : "lnb";
    // Antes de montar LAB, esperar una lectura oficial LIVE reciente. Así la
    // primera renderización usa el snapshot actualizado y no el horario del fixture.
    if (nextTournament === "lab" && selectedTournament !== "lab") {
      // La consulta LIVE actualiza los datos en segundo plano, pero nunca debe
      // bloquear el cambio de competencia si el Worker tarda o no responde.
      void refreshLiveSnapshot({ force: true }).catch(error => {
        console.warn("No se pudo refrescar LIVE al abrir LAB:", error);
      });
    }
    setSelectedTournament(nextTournament);
    try {
      localStorage.setItem("lna-selected-tournament", nextTournament);
    } catch {
      // localStorage puede estar bloqueado; se intenta conservar la selección en sesión.
    }
    try {
      sessionStorage.setItem("lna-selected-tournament", nextTournament);
    } catch {
      // sessionStorage también puede estar bloqueado; la navegación debe seguir funcionando.
    }
    // Cada competencia abre siempre en su portada al cambiar el selector.
    if (window.location.pathname !== "/") navigate("/");
  };

  return (
    <RouteErrorBoundary key={selectedTournament}>
      <>
        <PreloadSections />
        <SeoMeta />
        <SwipeNavigation />
        <Header selectedTournament={selectedTournament} onTournamentChange={changeTournament} />
        {selectedTournament === "federal"
          ? <Suspense fallback={<RouteLoading />}><LigaFederal /></Suspense>
          : <AnimatedRoutes selectedTournament={selectedTournament} onTournamentChange={changeTournament} />}
        <Footer />
      </>
    </RouteErrorBoundary>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
