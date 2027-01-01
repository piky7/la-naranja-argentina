import "./LigaFederal.css";

const zones = [
  { name: "Buenos Aires", short: "BA", color: "#e56a24", teams: ["Racing de Olavarría","Estudiantes de Olavarría","Estudiantes de La Plata","Atenas de La Plata","Somisa de San Nicolás","Belgrano de San Nicolás","Colón de Chivilcoy","Defensores Unidos de Zárate","Los Andes de Villa Ramallo","Ciudad de Campana","Independiente de Tandil","Defensores de Belgrano de Villa Ramallo","San Martín de Junín","Gimnasia de Pergamino"] },
  { name: "Entre Ríos", short: "ER", color: "#2c9b70", teams: ["Sionista","Luis Luciano","Regatas","Peñarol","Atlético Tala","Ferro de San Salvador","Urquiza","Racing","Social Federación","La Armonía"] },
  { name: "Chaco", short: "CHA", color: "#e3a72f", teams: ["Don Bosco de Resistencia","Hindú Club de Resistencia","Asociación Italiana de Charata","Hércules de Charata","Asociación Española de Charata","Unión Progresista de Villa Ángela"] },
  { name: "Corrientes", short: "COR", color: "#5b8fc9", teams: ["San Lorenzo de Monte Caseros","San Martín de Curuzú Cuatiá"] },
  { name: "Formosa", short: "FOR", color: "#b36bbd", teams: ["Sarmiento de Formosa"] },
  { name: "Santa Fe", short: "SF", color: "#3c82bd", teams: ["Temperley de Rosario","Gimnasia y Esgrima de Rosario","Sportsmen Unidos","Atalaya","Náutico Sportivo Avellaneda","El Tala de Rosario","Sanjustino","Gimnasia y Esgrima de Santa Fe","Almagro de Esperanza","Rivadavia Juniors","Atlético María Juana","Atlético Sastre","CECI BBC de Gálvez","Argentino de Marcos Juárez","San Martín de Marcos Juárez","Sportivo Rivadavia de San Genaro","Atlético Carcarañá","Atlético de Rafaela","Independiente de Rafaela","Atlético Tostado","Platense Porvenir","Olimpia BBC"] },
  { name: "Córdoba", short: "CBA", color: "#7b6bc5", teams: ["Complejo Deportivo de Justiniano Posse","Banda Norte de Río Cuarto","Sportivo 9 de Julio de Río Tercero","Sparta de Villa María","Matienzo de Córdoba","Unión Central de Villa María","Unión de San Guillermo","El Tala de San Francisco"] },
  { name: "Neuquén / Río Negro", short: "PAT", color: "#2b9fa4", teams: ["Deportivo Roca","Centro Español de Plottier","Pérfora (Plaza Huincul)","Pacífico (Neuquén)","Independiente de Neuquén","Atlético Regina","Biguá"] },
  { name: "La Pampa", short: "LP", color: "#c18a42", teams: ["All Boys de Santa Rosa","Independiente de General Pico","Ferro de General Pico","Estudiantes de Santa Rosa"] },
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
  "All Boys de Santa Rosa": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/ALL_BOYS_LA_PAMPA.png",
  "Hindú Club de Resistencia": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Hindu_de_Resistencia.png",
  "Independiente de Neuquén": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/Independiente_Neuqu%C3%A9n.png",
  "Gimnasia y Esgrima de Rosario": "https://www.argentina.basketball/themes/ee/site/default/asset/img/competiciones/LOGO_GIMNASIA_Y_ESGRIMA_ROSARIO.png",
  "El Tala de Rosario": "https://databasquet.com.ar/wp-content/uploads/2023/01/El-Tala.jpg",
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
  { name: "Corrientes", detail: "Actualización al 01/01/2027: San Lorenzo de Monte Caseros confirmó su participación. San Martín de Curuzú Cuatiá y Regatas de Corrientes comunicaron que no jugarán por razones presupuestarias. Córdoba de Corrientes conserva su clasificación deportiva y Colón manifestó interés, pero su inscripción todavía no está confirmada.", teams: ["San Lorenzo de Monte Caseros · confirmado","Córdoba (Corrientes) · clasificación deportiva, inscripción pendiente","Colón (Corrientes) · interesado, sin confirmación","San Martín y Regatas · no participarán"] },
  { name: "Misiones", detail: "Tokio de Posadas confirmó su participación en la Liga Federal 2027. CAPRI continúa evaluando los costos para definir si afrontará el torneo; por eso no corresponde presentarlo todavía como participante confirmado.", teams: ["Tokio de Posadas · confirmado","CAPRI de Posadas · analiza costos, pendiente"] },
  { name: "Chubut", detail: "La CAB asignó tres plazas. En el cuadrangular provincial, Deportivo Madryn y Gimnasia y Esgrima consiguieron los dos primeros boletos. La tercera plaza quedó abierta entre Federación Deportiva y Guillermo Brown; Brown comunicó que no participará, por lo que resta confirmar la resolución federativa.", teams: ["Deportivo Madryn","Gimnasia y Esgrima","Federación Deportiva","Guillermo Brown"] },
  { name: "Neuquén / Río Negro", detail: "Biguá venció 81-59 a Unión Alem Progresista y ganó la final del Ascenso 2-1: clasificó a la Liga Federal. Unión Alem jugará una promoción ante Club Plottier por la última plaza regional todavía en disputa.", teams: ["Unión Alem Progresista","Club Plottier"] },
  { name: "Santa Fe", detail: "Actualización al 01/01/2027: el mapa provincial continúa abierto. Sanjustino, Gimnasia y Esgrima de Santa Fe, Almagro y Rivadavia Juniors jugarán; en el Oeste están Atlético María Juana y Atlético Sastre (con CECI BBC ocupando su lugar asociativo); en Cañada clasificaron Argentino y San Martín de Marcos Juárez, Sportivo Rivadavia y Atlético Carcarañá, aunque Cremería desistió. Atlético e Independiente de Rafaela, Atlético Tostado, Platense Porvenir y Olimpia también aparecen entre los clasificados. En Rosario, varios clubes aún evalúan participación y Rosario Central/Regatas presentaron interés. La Federación debe informar la nómina definitiva antes del 15 de enero.", teams: ["Rosarina: Temperley, Gimnasia y Esgrima, Sportsmen Unidos, Atalaya, Náutico y El Tala evalúan jugar; Rosario Central tiene interés y Regatas presentó carta de intención.","Santafesina: Sanjustino, Gimnasia y Esgrima, Almagro y Rivadavia Juniors.","Oeste: Atlético María Juana y Atlético Sastre; CECI BBC de Gálvez ocupa el lugar asociativo de Sastre.","Cañadense: Argentino y San Martín de Marcos Juárez, Sportivo Rivadavia y Atlético Carcarañá; Cremería desistió.","Rafaelina: Atlético de Rafaela e Independiente de Rafaela, que ocupa el lugar de Unión de Sunchales.","Noroeste: Atlético Tostado; Reconquista: Platense Porvenir; Venadense: Olimpia BBC. Deportivo Atenas presentó carta de intención."] },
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
        <div><strong>01 ENE</strong><span>ÚLTIMA ACTUALIZACIÓN LNA</span></div>
      </div>
    </section>

    <section className="federal-section federal-conference-overview">
      <div className="federal-section-title"><div><span>DISTRIBUCIÓN INICIAL OFICIAL · CAB 02/12/2026</span><h2>MAPA DE LAS 7 CONFERENCIAS</h2></div><strong>108 CLUBES</strong></div>
      <div className="federal-zones-grid">
        {[["Metropolitana","24","FeBAMBA"],["Centro / Litoral","37","Santa Fe 18 · Córdoba 9 · Entre Ríos 10"],["Sudeste","16","Buenos Aires 12 · La Pampa 4"],["NEA","12","Chaco 6 · Corrientes 3 · Misiones 2 · Formosa 1"],["Sur","11","Regiones 6 y 7: 8 · Chubut 3"],["NOA","8","Tucumán 4 · Catamarca 2 · Jujuy 1 · Salta 1"]].map(([name,count,detail])=><article className="federal-pending-card" key={name}><div><h3>{name}</h3><span>{count} EQUIPOS</span></div><p>{detail}</p></article>)}
      </div>
      <p className="federal-calendar-footnote">El reparto de 108 clubes corresponde al primer corte oficial de CAB del 02/12. La información provincial posterior ya modificó el detalle de varias regiones: Buenos Aires tiene 12 clasificados provinciales más CADU y Colón por la etapa regional; La Pampa confirmó sus cuatro representantes. Las plazas oficiales y las decisiones de participación de cada club se muestran por separado.</p>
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
          <header><div className="federal-zone-mark">{zone.short}</div><div><h3>{zone.name}</h3><span>{zone.name === "Santa Fe" ? "21 IDENTIFICADOS · CUPO CAB 18" : `${zone.teams.length} CLASIFICADOS`}</span></div><b>✓</b></header>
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
          <header><div><span>BUENOS AIRES · LIGA PROVINCIAL</span><h3>REPECHAJE Y FINAL FOUR</h3></div><b>DEFINIDO</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Independiente de Tandil 2-0 Kimberley</strong><p>86-85 y 76-65 · clasificación de Independiente.</p></div>
            <div className="federal-series"><strong>Defensores de Belgrano 2-0 Riberas del Paraná</strong><p>76-70 y 72-67 · clasificación de Defensores.</p></div>
            <div className="federal-series"><strong>San Martín de Junín 2-1 Náutico de San Pedro</strong><p>San Martín revirtió la serie y cerró 83-71 en el tercer juego.</p></div>
            <div className="federal-series"><strong>Gimnasia de Pergamino 2-1 Porteño de Chacabuco</strong><p>Gimnasia ganó el tercer partido 76-59 y se quedó con la plaza.</p></div>
            <div className="federal-series"><strong>Final provincial: Somisa 89-74 Estudiantes de Olavarría</strong><p>Somisa campeón; Estudiantes de La Plata venció 70-63 a Belgrano y terminó tercero.</p></div>
            <small>Con estos resultados quedaron definidos los 12 clasificados de la Liga Provincial. Se suman CADU y Colón de Chivilcoy, que habían obtenido sus plazas por la etapa regional.</small>
          </div>
        </article>
        <article className="federal-calendar-card">
          <header><div><span>ASCENSO · FINAL DEFINIDA</span><h3>NEUQUÉN / RÍO NEGRO</h3></div><b>BIGUÁ CLASIFICADO</b></header>
          <div className="federal-calendar-body">
            <div className="federal-series"><strong>Biguá 81–59 Unión Alem Progresista</strong><span className="federal-series-status">Biguá campeón · serie 2-1</span><p>Biguá consiguió el ascenso directo a la Liga Federal 2027.</p><p>Unión Alem Progresista disputará la promoción ante Club Plottier por la plaza restante.</p></div>
            <small>El tercer partido se disputó el 11/12 en Neuquén. Biguá ya fue incorporado a la nómina de clasificados; la promoción regional continúa pendiente.</small>
          </div>
        </article>
      </div>
      <p className="federal-calendar-footnote">Información actualizada al 01/01/2027. Se incorporaron las confirmaciones de Tokio y San Lorenzo, las bajas de Regatas y San Martín de Corrientes, la situación de CAPRI y la última actualización santafesina.</p>
    </section>

    <section className="federal-info">
      <div><span>FORMATO DE CLASIFICACIÓN</span><h2>EL TORNEO FEDERAL</h2><p>La CAB proyectó 108 clubes distribuidos en siete conferencias. Las federaciones deben informar los clasificados antes del 15 de enero; la inscripción de equipos vence el 22 de enero y las listas de buena fe se presentan hasta el 5 de febrero. El inicio está previsto para el 27 de febrero de 2027. Cada plantel podrá incluir 12 jugadores: 6 mayores, 3 U21 y 3 juveniles. El arancel informado es de $5,5 millones en un pago o $6 millones en dos cuotas.</p></div>
      <div className="federal-info-note"><strong>ACTUALIZACIÓN LNA · 01/01/2027</strong><p>La cifra de 108 y el reparto regional son datos oficiales de CAB. Los nombres visibles se separan entre representantes identificados y plazas cuya participación o asignación definitiva todavía requiere confirmación. No se completan cupos con nombres no verificados.</p><small>Organismo: Confederación Argentina de Básquet (CAB).</small></div>
    </section>
    <footer className="federal-disclaimer">Los escudos oficiales se muestran en los equipos cuyos archivos fueron incorporados; los demás identificadores son provisorios. Datos generales: CAB (02/12/2026). Relevamiento provincial: 01/01/2027.</footer>
  </main>;
}