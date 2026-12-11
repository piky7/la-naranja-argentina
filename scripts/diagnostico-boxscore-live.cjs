// Diagnóstico aislado del HTML oficial durante el partido Oberá vs Olímpico.
// No modifica el Worker LIVE ni publica estadísticas.
// node scripts/diagnostico-boxscore-live.cjs
const fs = require("node:fs");
const URL_PARTIDO = "https://www.laliganacional.com.ar/laliga/partido/v2AhiZ7jbxpWigAXi76WYROd-Cymv3xAmqjt0cN6Y5A3abUcdwID-GIg==/obera-vs-olimpico-lb";
const BASE = "https://www.laliganacional.com.ar";
const OUT = "diagnostico-boxscore-live.json";
const decode = s => String(s || "").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&")
  .replace(/&quot;|&#34;|&#x22;/gi, '"').replace(/&#39;|&#x27;/gi, "'")
  .replace(/&aacute;/gi,"á").replace(/&eacute;/gi,"é").replace(/&iacute;/gi,"í")
  .replace(/&oacute;/gi,"ó").replace(/&uacute;/gi,"ú").replace(/&ntilde;/gi,"ñ");
const plain = s => decode(String(s || "").replace(/<script\b[\s\S]*?<\/script>/gi," ")
  .replace(/<style\b[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
function parseObject(raw) {
  const start = raw.indexOf("{"); if (start < 0) return null;
  let depth=0, quoted=false, escaped=false;
  for(let i=start;i<raw.length;i++){const c=raw[i];if(quoted){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quoted=false;continue;}
    if(c==='"')quoted=true;else if(c==="{")depth++;else if(c==="}"&&--depth===0){try{return JSON.parse(raw.slice(start,i+1));}catch{return null;}}}
  return null;
}
async function get(url, headers={}) {
  const r=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 (compatible; LNA-Live-Diagnostic/1.0)","Accept":"text/html,*/*",...headers},signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error("HTTP "+r.status+" al consultar "+url);
  return r.text();
}
(async()=>{
  const html=await get(URL_PARTIDO);
  const idEnc=html.match(/var\s+idEnc\s*=\s*['"]([^'"]+)['"]/)?.[1];
  if(!idEnc)throw new Error("No se encontró idEnc en la ficha oficial");
  const markerUrl=new URL("/laliga/partido/Marcador/"+encodeURIComponent(idEnc),BASE);
  markerUrl.searchParams.set("handler","Recargar");markerUrl.searchParams.set("key","");
  const marker=await get(markerUrl,{Referer:URL_PARTIDO});
  const score=[...marker.matchAll(/class="marcador-box[^"]*">\s*(\d+)\s*</g)].map(m=>Number(m[1]));
  const status=marker.match(/data-estado="([^"]*)"/)?.[1]||null;
  const actions=[];
  for(const m of html.matchAll(/<li\b([^>]*\bclass=["'][^"']*\baccion\b[^"']*["'][^>]*)>([\s\S]*?)<\/li>/gi)){
    const attr=m[1], body=m[2], cls=attr.match(/class=["']([^"']*)["']/i)?.[1]||"";
    const text=plain(body);
    const playerObjects=[];
    for(const on of body.matchAll(/\bonclick=["']([^"']*)["']/gi)){
      const obj=parseObject(decode(on[1]));
      if(obj)playerObjects.push(Object.fromEntries(Object.entries(obj).filter(([k])=>/jugador|nombre|dorsal|puntos|rebote|asisten|equipo|accion|tipo|tiro|valor/i.test(k))));
    }
    actions.push({className:cls,text,attributes:attr.slice(0,700),playerObjects,html:body.slice(0,1800)});
  }
  const tables=[];
  for(const t of html.matchAll(/<table\b([^>]*\bclass=["'][^"']*\btabla-estadisticas\b[^"']*["'][^>]*)>([\s\S]*?)<\/table>/gi)){
    const rows=[];
    for(const row of t[2].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)){
      const onclick=row[1].match(/\bonclick=["']([^"']*)["']/i)?.[1];
      const raw=onclick?parseObject(decode(onclick)):null;
      if(raw)rows.push({name:raw.NombreCompleto||raw.Nombre,number:raw.Dorsal,playerId:raw.IdJugador,teamId:raw.IdEquipo,
        points:raw.Puntos,rebounds:raw.RebotesTotales,assists:raw.Asistencias,
        statKeys:Object.keys(raw).filter(k=>/puntos|rebote|asisten|tiro|minutos|jugador/i.test(k))});
    }
    tables.push({attributes:t[1],rows});
  }
  const result={capturedAt:new Date().toISOString(),match:"Oberá vs Olímpico",officialUrl:URL_PARTIDO,
    marker:{status,score},actionCount:actions.length,actions:actions.slice(0,80),tables};
  fs.writeFileSync(OUT,JSON.stringify(result,null,2));
  console.log(JSON.stringify({capturedAt:result.capturedAt,marker:result.marker,actionCount:actions.length,
    sampleActions:actions.slice(0,12).map(a=>({className:a.className,text:a.text,playerObjects:a.playerObjects})),
    tableRows:tables.map(t=>t.rows.length),samplePlayers:tables.map(t=>t.rows.slice(0,3))},null,2));
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});

// Disparador de ejecución automática del diagnóstico.
