import "./LigaFederal.css";

const zones = [
  { name: "Buenos Aires", short: "BA", color: "#e56a24", teams: ["Racing de Olavarría","Estudiantes de Olavarría","Estudiantes de La Plata","Atenas de La Plata","Somisa de San Nicolás","Belgrano de San Nicolás","Colón de Chivilcoy","Defensores Unidos de Zárate","Los Andes de Villa Ramallo","Ciudad de Campana","Independiente de Tandil","Defensores de Belgrano de Villa Ramallo","San Martín de Junín","Gimnasia de Pergamino"] },
  { name: "Entre Ríos", short: "ER", color: "#2c9b70", teams: ["Sionista","Luis Luciano","Regatas","Peñarol","Atlético Tala","Ferro de San Salvador","Urquiza","Racing","Social Federación","La Armonía"] },
  { name: "Chaco", short: "CHA", color: "#e3a72f", teams: ["Don Bosco de Resistencia","Hindú Club de Resistencia","Asociación Italiana de Charata","Hércules de Charata","Asociación Española de Charata","Unión Progresista de Villa Ángela"] },
  { name: "Corrientes", short: "COR", color: "#5b8fc9", teams: ["San Lorenzo de Monte Caseros","San Martín de Curuzú Cuatiá"] },
  { name: "Formosa", short: "FOR", color: "#b36bbd", teams: ["Sarmiento de Formosa"] },
  { name: "Santa Fe", short: "SF", color: "#3c82bd", teams: ["Sanjustino","Almagro de Esperanza","Gimnasia de Santa Fe","Rivadavia Juniors de Santa Fe","Atlético Sastre"] },
  { name: "Córdoba", short: "CBA", color: "#7b6bc5", teams: ["Complejo Deportivo de Justiniano Posse","Banda Norte de Río Cuarto","Sportivo 9 de Julio de Río Tercero","Sparta de Villa María","Matienzo de Córdoba","Unión Central de Villa María","Unión de San Guillermo","El Tala de San Francisco"] },
  { name: "Neuquén / Río Negro", short: "PAT", color: "#2b9fa4", teams: ["Deportivo Roca","Centro Español de Plottier","Pérfora (Plaza Huincul)","Pacífico (Neuquén)"] },
  { name: "Misiones", short: "MIS", color: "#38a5a0", teams: ["Tokio de Posadas","CAPRI de Posadas"] },
];

const teamLogos = {
  "Atlético Pilar": "https://pbs.twimg.com/profile_images/1994004636/ESCUDOCAP_400x400.png",
  "Cañuelas FC": "https://logowik.com/content/uploads/images/cfc-canuelas-futbol-club3653.logowik.com.webp",
  "Independiente": "https://storage.yandexcloud.net/roz-wiki/thumb/Escudo_del_Club_Atl%C3%A9tico_Independiente_de_Avellaneda.svg/1974px-Escudo_del_Club_Atl%C3%A9tico_Independiente_de_Avellaneda.svg.png",
  "Argentino de Castelar": "https://www.cercanooeste.com/fotosComercios/25157921_1534296603284864_3174219654488289157_n.png",
  "Club Morón": "https://www.cercanooeste.com/fotosComercios/302025735_5590227771016364_4217383173545294995_n.jpg",
  // Escudos verificados en fuentes de los clubes, CAB y medios especializados.
  "Sportivo Escobar": "https://images.seeklogo.com/logo-png/43/1/club-sportivo-escobar-basquet-logo-png_seeklogo-431926.png",
  "Presidente Derqui": "https://ligaescobarense.ar/wp-content/uploads/2024/09/36.png",
  "Pinocho": "https://seeklogo.com/images/C/club-social-y-deportivo-pinocho-logo-F6A9E56920-seeklogo.com.png",
  "Caza y Pesca": "https://www.logotypes101.com/logos/391/F773904EDFD7D2EF74AC8D7AE3DF9C5E/Club_Atletico_Caza_y_Pesca_de_Don_Torcuato.png",
  "APV": "https://clubapv.com.ar/media/299b0b29ef640e4826a4a78b7ce39c4c.png",
  "Sportivo Pilar": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Sportivo_Pilar_1.png",
  "El Talar": "https://pbs.twimg.com/profile_images/1242478406538653697/19DkLknE_400x400.jpg",
  "Los Indios de Moreno": "https://pbs.twimg.com/profile_images/960645890724847617/iwahYzgl_400x400.jpg",
  "Estudiantil Porteño": "https://databasquet.com.ar/wp-content/uploads/2025/05/Estudiantil_Porteno_1.png",
  "Club GEI": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Gimnasia_Ituzaingo.png",
  "CASA de Padua": "https://casadepadua.com.ar/wp-content/uploads/2022/02/cropped-Escudo-Nuevo-PNG.png",
  "Alejandro Korn": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/LOGO_Club_Social_Alejandro_Korn.png",
  "Náutico Hacoaj": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Nautico_Hacoaj.svg/500px-Nautico_Hacoaj.svg.png",
  "San Fernando": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/San_Fernando.png",
  "Unión Vecinal de Munro": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Uni%C3%B3n_Vecinal_de_Munro.png",
  "Defensores de Hurlingham": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Def._Hurlingham_.png",

  "Asociación Española de Charata": "https://api.clupik.com/clubs/27752/images/navbarApp.png",
  "Sarmiento de Formosa": "https://images.seeklogo.com/logo-png/22/1/sarmiento-formosa-logo-png_seeklogo-224379.png",
  "San Martín de Curuzú Cuatiá": "https://databasquet.com.ar/wp-content/uploads/2022/05/SanMartinCC.jpg",
  "Cepa": "https://febambastats.com/assets/escudos/209.jpg",
  "Tres de Febrero": "https://febambastats.com/assets/escudos/101.jpg",
  "PAC": "https://febambastats.com/assets/escudos/2440.jpg",
  "Don Bosco de Resistencia": "/federal-team-logos/don-bosco-resistencia.webp",
  "Asociación Italiana de Charata": "/federal-team-logos/italiana-charata.webp",
  "Hércules de Charata": "/federal-team-logos/hercules-charata.webp",
  "Unión Progresista de Villa Ángela": "/federal-team-logos/union-progresista-villa-angela.webp",
  "Racing de Olavarría": "https://upload.wikimedia.org/wikipedia/commons/a/aa/Escudo_del_Club_Racing_de_Olavarria_-_BSAS.svg",
  "Estudiantes de Olavarría": "/federal-team-logos/estudiantes-olavarria.webp",
  "Estudiantes de La Plata": "/federal-team-logos/estudiantes-la-plata.webp",
  "Atenas de La Plata": "/federal-team-logos/atenas-la-plata.webp",
  "Somisa de San Nicolás": "/federal-team-logos/somisa-san-nicolas.webp",
  "Belgrano de San Nicolás": "https://upload.wikimedia.org/wikipedia/commons/5/54/Belgrano_club_San_Nicol%C3%A1s.png",
  "Colón de Chivilcoy": "/federal-team-logos/colon-chivilcoy.webp",
  "Defensores Unidos de Zárate": "/federal-team-logos/defensores-unidos-zarate.webp",
  "Los Andes de Villa Ramallo": "/federal-team-logos/los-andes-villa-ramallo.webp",
  "Ciudad de Campana": "/federal-team-logos/ciudad-campana.webp",
  "Sionista": "/federal-team-logos/sionista.webp",
  "Luis Luciano": "/federal-team-logos/luis-luciano.webp",
  "Regatas": "/federal-team-logos/regatas.webp",
  "Peñarol": "/federal-team-logos/penarol.webp",
  "Racing": "/federal-team-logos/racing-entre-rios.webp",
  "Urquiza": "/federal-team-logos/urquiza.webp",
  "Ferro de San Salvador": "/federal-team-logos/ferro-san-salvador.webp",
  "Atlético Tala": "/federal-team-logos/atletico-tala.webp",
  "Sanjustino": "/federal-team-logos/sanjustino.webp",
  "Almagro de Esperanza": "/federal-team-logos/almagro-esperanza.webp",
  "Gimnasia de Santa Fe": "/federal-team-logos/gimnasia-santa-fe.webp",
  "Rivadavia Juniors de Santa Fe": "/federal-team-logos/rivadavia-juniors.webp",
  "Complejo Deportivo de Justiniano Posse": "/federal-team-logos/complejo-justiniano-posse.webp",
  "Banda Norte de Río Cuarto": "/federal-team-logos/banda-norte.webp",
  "Sportivo 9 de Julio de Río Tercero": "/federal-team-logos/sportivo-9-julio.webp",
  "Sparta de Villa María": "/federal-team-logos/sparta-villa-maria.webp",
  "Matienzo de Córdoba": "/federal-team-logos/matienzo-cordoba.webp",
  "Unión Central de Villa María": "/federal-team-logos/union-central-villa-maria.webp",
  "Tokio de Posadas": "https://metagoles.net/wp-content/uploads/2025/04/9599-TOK-x-CAP.png",
  "CAPRI de Posadas": "https://metagoles.net/wp-content/uploads/2025/04/9599-TOK-x-CAP.png",
  "Unión de San Guillermo": "",
  "Social Federación": "/federal-team-logos/social-federacion.svg",
  "El Tala de San Francisco": "/federal-team-logos/el-tala-san-francisco.svg",
  "Deportivo Roca": "/federal-team-logos/deportivo-roca.webp",
  "Centro Español de Plottier": "/federal-team-logos/centro-espanol-plottier.webp",
  "Pérfora (Plaza Huincul)": "/federal-team-logos/perfora.webp",
  "Pacífico (Neuquén)": "/federal-team-logos/pacifico.webp",
};

const pending = [
  { name: "Corrientes", detail: "San Lorenzo de Monte Caseros y San Martín de Curuzú Cuatiá aparecen como representantes. Córdoba y Colón, ambos de Corrientes Capital, todavía requieren confirmación definitiva.", teams: ["Córdoba (Corrientes)", "Colón (Corrientes)"] },
  { name: "La Pampa", detail: "La CAB asignó cuatro plazas. All Boys, Independiente de General Pico y Ferro de Pico aparecen en el relevamiento; la participación de Estudiantes de Santa Rosa requiere confirmación.", teams: ["All Boys de Santa Rosa","Independiente de General Pico","Ferro de General Pico","Estudiantes de Santa Rosa"] },
  { name: "Chubut", detail: "La CAB asignó tres plazas. Federación Deportiva figura como clasificado; Brown de Madryn, Gimnasia y Deportivo Madryn aparecen en la definición provincial, pero la distribución final de las plazas no está confirmada.", teams: ["Federación Deportiva","Brown de Madryn","Gimnasia y Esgrima","Deportivo Madryn"] },
  { name: "Neuquén / Río Negro", detail: "La definición del Ascenso regional enfrenta a Biguá y Unión Alem Progresista. El campeón obtiene el ascenso directo; el subcampeón disputa una promoción.", teams: ["Biguá","Unión Alem Progresista"] },
];

function Shield({ name, color }) {
  const logo = teamLogos[name];
  if (logo && (name === "Tokio de Posadas" || name === "CAPRI de Posadas")) {
    return <span className={"federal-logo-crop " + (name === "Tokio de Posadas" ? "is-tokio" : "is-capri")}><img className="federal-team-logo" src={logo} alt={"Escudo de " + name} loading="lazy" decoding="async"/></span>;
  }
  if (logo) return <span className="federal-logo-frame"><img className="federal-team-logo" src={logo} alt={"Escudo de " + name} loading="lazy" decoding="async"/></span>;
  const initials = name.split(/\s+/).filter(Boolean).slice(0,3).map(word => word[0]).join("").toUpperCase();
  return <svg className="federal-team-shield" viewBox="0 0 56 64" role="img" aria-label={"Identificador provisorio de " + name}>
    <path d="M5 4H51V36Q49 50 28 60Q7 50 5 36Z" fill="#0d1b29" stroke={color} strokeWidth="2.5"/>
    <path d="M10 9H46V35Q44 46 28 54Q12 46 10 35Z" fill={color} opacity=".22"/>
    <path d="M10 18H46V34H10Z" fill={color} opacity=".9"/>
    <text x="28" y="30" textAnchor="middle" fill="#fff" fontSize={initials.length>2?11:14} fontWeight="900" fontFamily="Arial,sans-serif">{initials}</text>
    <path d="M18 42H38" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}

export default function LigaFederal() {
  const total = 108;
  return <main className="federal-page">
    <section className="federal-hero">
      <div className="federal-hero-kicker"><span>LA NARANJA ARGENTINA</span><i/> TEMPORADA 2027</div>
      <h1>LIGA FEDERAL <em>2027</em></h1>
      <p>El camino al básquet nacional. Equipos clasificados y plazas en disputa.</p>
      <div className="federal-hero-stats">
        <div><strong>{total}</strong><span>CLUBES CONFIRMADOS POR CAB</span></div>
        <div><strong>{pending.length}</strong><span>REGIONES CON PLAZAS PENDIENTES</span></div>
        <div><strong>16 DIC</strong><span>ÚLTIMA ACTUALIZACIÓN LNA</span></div>
      </div>
    </section>

    <section className="federal-section federal-conference-overview">
      <div className="federal-section-title"><div><span>DATOS OFICIALES · CAB 02/12/2026</span><h2>MAPA DE LAS 7 CONFERENCIAS</h2></div><strong>108 CLUBES</strong></div>
      <div className="federal-zones-grid">
        {[["Metropolitana","24","FeBAMBA"],["Centro / Litoral","37","Santa Fe 18 · Córdoba 9 · Entre Ríos 10"],["Sudeste","16","Buenos Aires 12 · La Pampa 4"],["NEA","12","Chaco 6 · Corrientes 3 · Misiones 2 · Formosa 1"],["Sur","11","Regiones 6 y 7: 8 · Chubut 3"],["NOA","8","Tucumán 4 · Catamarca 2 · Jujuy 1 · Salta 1"]].map(([name,count,detail])=><article className="federal-pending-card" key={name}><div><h3>{name}</h3><span>{count} EQUIPOS</span></div><p>{detail}</p></article>)}
      </div>
      <p className="federal-calendar-footnote">La CAB informó estos cupos como confirmados al 2 de diciembre. El detalle de nombres se publica abajo únicamente cuando pudo verificarse en fuentes provinciales. La nómina bonaerense se amplió con los cuatro ganadores del repechaje: la FBB informó 12 clasificados de la Liga Provincial y ya había registrado a CADU y Colón de Chivilcoy por la etapa regional. Por eso se muestran 14 nombres bonaerenses, mientras el cuadro de 108 conserva el primer corte de distribución de CAB hasta una ratificación posterior.</p>
    </section>

    <section className="federal-status-legend" aria-label="Estados de clasificación">
      <span><i className="is-qualified"/> CLASIFICADO</span>
      <span><i className="is-pending"/> EN DISPUTA</span>
      <span><i className="is-eliminated"/> ELIMINADO</span>
    </section>

    <section id="federal-zones" className="federal-section">
      <div className="federal-section-title"><div><span>RELEVAMIENTO DE CLUBES</span><h2>CLASIFICADOS Y REGIONES</h2></div><strong>108 PLAZAS ANUNCIADAS</strong></div>
      <div className="federal-zones-grid">
        {zones.map(zone => <article className="federal-zone-card" key={zone.name} style={{"--zone-color":zone.color}}>
          <header><div className="federal-zone-mark">{zone.short}</div><div><h3>{zone.name}</h3><span>{zone.teams.length} CLASIFICADOS</span></div><b>✓</b></header>
          <div className="federal-team-list">
            {zone.teams.map((team,index) => <div className="federal-team-row" key={team}>
              <Shield name={team} color={zone.color}/>
              <span>{team}</span><small>{String(index+1).padStart(2,"0")}</small>
            </div>)}
          </div>
        </article>)}
      </div>
      <article className="federal-zone-card" style={{"--zone-color":"#8b72c8"}}>
        <header><div className="federal-zone-mark">FEB</div><div><h3>FeBAMBA · Liga Metropolitana</h3><span>24 CLASIFICADOS · 24/24 PLAZAS COMPLETAS</span></div><b>✓</b></header>
        <div className="federal-team-list">
          <div className="federal-calendar-label">CLASIFICADOS POR 16VOS DE FINAL · 16</div>
          {["Sportivo Escobar","Presidente Derqui","Pinocho","APV","Caza y Pesca","Tres de Febrero","El Talar","Sportivo Pilar","PAC","Club GEI","CASA de Padua","Cañuelas FC","Los Indios de Moreno","Estudiantil Porteño","Independiente","Alejandro Korn"].map((team,index)=><div className="federal-team-row" key={team}><Shield name={team} color="#8b72c8"/><span>{team}</span><small>{String(index+1).padStart(2,"0")}</small></div>)}
          <div className="federal-calendar-label">CLASIFICADOS POR RECLASIFICACIÓN · 8</div>
          {["Atlético Pilar","Náutico Hacoaj","San Fernando","Unión Vecinal de Munro","Argentino de Castelar","Defensores de Hurlingham","Cepa","Club Morón"].map((team,index)=><div className="federal-team-row" key={team}><Shield name={team} color="#8b72c8"/><span>{team}</span><small>{String(index+17).padStart(2,"0")}</small></div>)}
        </div>
      </article>
    </section>

    <div className="federal-pending-card" style={{marginTop:"12px",borderColor:"#315b75",background:"linear-gradient(135deg,#102638,#101923)"}}><div><h3>Instituto de Córdoba</h3><span style={{color:"#79b9e8"}}>LIGA DE DESARROLLO CONFIRMADA</span></div><p>La CAB confirmó la participación de Instituto con su equipo de Liga de Desarrollo. Se informa por separado de los ocho clubes que obtuvieron su plaza por mérito deportivo en la competencia provincial.</p></div>

    <section className="federal-section federal-pending-section">
      <div className="federal-section-title"><div><span>DEFINICIONES PENDIENTES</span><h2>PLAZAS EN DISPUTA</h2></div><strong>{pending.length} REGIONES</strong></div>
      <div className="federal-pending-grid">
        {pending.map(region => <article className="federal-pending-card" key={region.name}>
          <div><i/><h3>{region.name}</h3><span>EN DISPUTA</span></div>
          <p>{region.detail}</p>
          {region.teams.length>0 && <ul>{region.teams.map(team=><li key={team}>{team}</li>)}</ul>}
        </article>)}
      </div>
    </section>

    <section className="federal-section federal-calendar-section">
      <div className="federal-section-title"><div><span>CAMINO A LA LIGA FEDERAL 2027</span><h2>RESULTADOS Y DEFINICIONES</h2></div><strong>CALENDARIO MANUAL</strong></div>
      <p className="federal-calendar-intro">Resultados recientes y series que todavía pueden modificar la lista de clasificados.</p>
      <div className="federal-calendar-grid">
        <article className="federal-calendar-card">
          <header><div><span>REPECHAJE R8 · 4 PLAZAS</span><h3>BUENOS AIRES</h3></div><b>COMPLETADO</b></header>
          <div className="federal-calendar-body">
            <strong className="federal-calendar-label">RESULTADOS DEFINITIVOS · 4 AL 12/12</strong>
            <div className="federal-match-list">
              <div className="federal-match-card"><div className="federal-match-teams"><b>Porteño de Chacabuco</b><b>Gimnasia de Pergamino</b></div><div className="federal-match-scores"><span>50–47</span></div><div className="federal-match-meta"><strong>Gimnasia clasificó 2-1</strong><span>Juego decisivo: Gimnasia 76–59</span></div></div>
              <div className="federal-match-card"><div className="federal-match-teams"><b>Kimberley de Mar del Plata</b><b>Independiente de Tandil</b></div><div className="federal-match-scores"><span>85–86</span></div><div className="federal-match-meta"><strong>Independiente clasificó 2-0</strong><span>Juego 2: Independiente 76–65</span></div></div>
              <div className="federal-match-card"><div className="federal-match-teams"><b>Náutico de San Pedro</b><b>San Martín de Junín</b></div><div className="federal-match-scores"><span>83–66</span></div><div className="federal-match-meta"><strong>San Martín clasificó 2-1</strong><span>Juego decisivo: San Martín 83–71</span></div></div>
              <div className="federal-match-card"><div className="federal-match-teams"><b>Defensores de Belgrano de Villa Ramallo</b><b>Riberas del Paraná</b></div><div className="federal-match-scores"><span>76–70</span></div><div className="federal-match-meta"><strong>Defensores clasificó 2-0</strong><span>Juego 2: Defensores 72–67</span></div></div>
            </div>
            <div className="federal-next-game"><span>CLASIFICACIÓN COMPLETADA · 14/12</span><b>Las cuatro plazas ya tienen dueño</b><small>Independiente de Tandil y Defensores de Belgrano clasificaron 2-0. San Martín de Junín y Gimnasia de Pergamino remontaron sus series y ganaron 2-1.</small></div>
            <small>Resultados publicados por la Federación Bonaerense de Básquetbol. Cada ganador del R8 obtiene una plaza para la Liga Federal 2027.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>RECLASIFICACIÓN · 8 PLAZAS</span><h3>FeBAMBA</h3></div><b>COMPLETADO</b></header>
          <div className="federal-calendar-body">
            <strong className="federal-calendar-label">RESULTADOS · 23/11</strong>
            <div className="federal-match-list">
              <div className="federal-match-card"><div className="federal-match-teams"><b>San Andrés</b><b>Atlético Pilar</b></div><div className="federal-match-scores"><span>76–78</span></div><div className="federal-match-meta"><strong>Clasificó Atlético Pilar</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>GEVP</b><b>Náutico Hacoaj</b></div><div className="federal-match-scores"><span>63–73</span></div><div className="federal-match-meta"><strong>Clasificó Náutico Hacoaj</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>San Fernando</b><b>Pedro Echagüe</b></div><div className="federal-match-scores"><span>82–74</span></div><div className="federal-match-meta"><strong>Clasificó San Fernando</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>Unión Vecinal de Munro</b><b>Imperio Juniors</b></div><div className="federal-match-scores"><span>79–63</span></div><div className="federal-match-meta"><strong>Clasificó Unión Vecinal de Munro</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>Luz y Arte</b><b>Argentino de Castelar</b></div><div className="federal-match-scores"><span>73–90</span></div><div className="federal-match-meta"><strong>Clasificó Argentino de Castelar</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>Gimnasia de Lomas</b><b>Defensores de Hurlingham</b></div><div className="federal-match-scores"><span>63–72</span></div><div className="federal-match-meta"><strong>Clasificó Defensores de Hurlingham</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>Alem</b><b>Cepa</b></div><div className="federal-match-scores"><span>48–59</span></div><div className="federal-match-meta"><strong>Clasificó Cepa</strong><span>Plaza Liga Federal 2027</span></div></div><div className="federal-match-card"><div className="federal-match-teams"><b>Club Morón</b><b>Independiente de Burzaco</b></div><div className="federal-match-scores"><span>80–66</span></div><div className="federal-match-meta"><strong>Clasificó Club Morón</strong><span>Plaza Liga Federal 2027</span></div></div>
            </div>
            <small>Los ocho ganadores se sumaron a los 16 equipos que ya habían clasificado en los 16vos de final. FeBAMBA completó sus 24 plazas.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>REPECHAJE · 2 PLAZAS</span><h3>CÓRDOBA</h3></div><b>COMPLETADO</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Unión de San Guillermo vs. Almafuerte</strong><span className="federal-series-status">Unión de San Guillermo clasificado · 2-0</span><p>Juego 2: Unión de San Guillermo 76–56 Almafuerte (28/11)</p></div>
            <div className="federal-calendar-divider"/>
            <div className="federal-series"><strong>El Tala vs. 9 de Julio de Morteros</strong><span className="federal-series-status">El Tala clasificado · 2-1</span><p>Juego 2: 9 de Julio 70–57 El Tala (28/11)</p><p>Juego 3: El Tala 69–67 9 de Julio (29/11)</p></div>
            <small>La prensa provincial identificó ocho clasificados deportivos; la CAB informó nueve plazas para Córdoba e Instituto confirmó su equipo de Liga de Desarrollo.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>REPECHAJE · PLAZA DEFINIDA</span><h3>ENTRE RÍOS</h3></div><b>COMPLETADO</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Social Federación vs. Independiente de La Paz</strong><span className="federal-series-status">Social Federación clasificado · 2-0</span><p>Juego 2: Social Federación 83–73 Independiente de La Paz (28/11)</p></div>
            <div className="federal-calendar-divider"/>
            <div className="federal-series"><strong>Capuchinos vs. La Armonía</strong><span className="federal-series-status">La Armonía clasificada · 2-1</span><p>Juego 3: La Armonía 79–72 Capuchinos (29/11)</p></div>
            <small>Social Federación se incorpora a los clasificados entrerrianos. La Armonía se quedó con la décima plaza entrerriana.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>SEMIFINALES · 2 PLAZAS</span><h3>MISIONES</h3></div><b>CLASIFICADOS</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Tokio vs. Oberá Tenis Club</strong><span className="federal-series-status">Tokio clasificado · serie 2-0</span><p>Juego 1: Tokio 80–58 OTC</p><p>Juego 2: Tokio 97–74 OTC (28/11)</p></div>
            <div className="federal-calendar-divider"/>
            <div className="federal-series"><strong>CAPRI vs. Bartolomé Mitre</strong><span className="federal-series-status">CAPRI clasificado · serie 2-0</span><p>Juego 1: CAPRI 85–39 Mitre</p><p>Juego 2: CAPRI 74–71 Mitre (28/11)</p></div>
            <small>Tokio y CAPRI aseguraron sus plazas para la Liga Federal 2027 y jugarán la final provincial.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>ASCENSO · FINAL</span><h3>NEUQUÉN / RÍO NEGRO</h3></div><b>FINALISTAS</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Biguá vs. Unión Alem Progresista</strong><span className="federal-series-status">Final por el ascenso directo</span><p>Biguá 98–61 Centenario · tercer partido</p><p>Unión Alem Progresista 78–74 Del Progreso · tercer partido</p></div>
            <small>El campeón clasifica directamente a la Liga Federal 2027. El subcampeón disputará una promoción ante el séptimo de la zona campeonato.</small>
          </div>
        </article>
      </div>
      <p className="federal-calendar-footnote">Información actualizada al 16/12/2026. Los resultados y clasificaciones se contrastaron con la CAB y las federaciones provinciales; las definiciones pendientes se indican expresamente.</p>
    </section>

    <section className="federal-info">
      <div><span>FORMATO DE CLASIFICACIÓN</span><h2>EL TORNEO FEDERAL</h2><p>La CAB informó 108 clubes confirmados distribuidos en siete conferencias. La competencia comenzará a fines de febrero de 2027. Cada equipo podrá conformar una plantilla de 12 jugadores: 6 mayores, 3 U21 y 3 juveniles. Los campeones de los Pre-Federales clasificados tendrán bonificada la totalidad de la inscripción.</p></div>
      <div className="federal-info-note"><strong>ACTUALIZACIÓN LNA · 16/12/2026</strong><p>La cifra de 108 y el reparto regional son datos oficiales de CAB. Los nombres visibles se separan entre representantes identificados y plazas cuya participación o asignación definitiva todavía requiere confirmación. No se completan cupos con nombres no verificados.</p><small>Organismo: Confederación Argentina de Básquet (CAB).</small></div>
    </section>
    <footer className="federal-disclaimer">Los escudos oficiales se muestran en los equipos cuyos archivos fueron incorporados; los demás identificadores son provisorios. Datos generales: CAB (02/12/2026). Relevamiento de resultados provinciales: 16/12/2026.</footer>
  </main>;
}