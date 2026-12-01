# La Naranja Argentina

Portal y PWA de básquet argentino. Reúne información de la **Liga Nacional (LNB)**, la **Liga Argentina (LAB)** y la **Liga Federal**, junto con estadísticas, seguimiento de partidos, pronósticos y herramientas para la comunidad.

**Sitio:** https://lanaranjaargentina.com.ar

## Contenido

- Calendarios, resultados y seguimiento de partidos.
- Equipos, planteles y fichas de jugadores.
- Estadísticas individuales y colectivas.
- Datos de partidos y boxscores de la Liga Argentina.
- Prode LNA: ligas privadas, invitaciones y rankings.
- Mi Carrera: pronósticos, MVP, puntos, rachas y categorías.

La disponibilidad de datos y funciones puede variar según la competencia y la fuente oficial.

## Arquitectura

La aplicación está organizada en cuatro partes:

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Web / PWA | React, Vite | Interfaz, navegación y experiencia móvil |
| Publicación de datos | GitHub Actions | Sincronizar, validar y publicar fixture, resultados, planteles y estadísticas |
| APIs | Cloudflare Workers | LIVE, votaciones/Mi Carrera y Prode |
| Persistencia | Cloudflare D1 y KV | Datos de usuarios, grupos, votos, historial y snapshots LIVE |

### Frontend

El código de la aplicación está en `src/`. La entrada principal es `src/main.jsx` y el enrutamiento y composición general están en `src/App.jsx`.

La PWA se configura desde Vite y Workbox. El sitio comprueba actualizaciones del service worker y utiliza estrategias de caché para recursos y datos seleccionados. Algunos boxscores de LAB se cargan bajo demanda para reducir el peso inicial.

### APIs y Workers

| Worker | Código | Función |
|---|---|---|
| `lna-live-oficial` | `cloudflare-live-oficial/` | Consulta el estado de partidos, marcador, período y reloj; mantiene snapshots en KV y expone la API LIVE |
| `lna-votaciones-api` | `workers/votaciones/` | Gestiona pronósticos, MVP, resultados y datos de Mi Carrera; archiva información de fixture para conservar el historial |
| `lna-prode-api` | `workers/prode/` | Gestiona perfiles, escudos, ligas privadas, invitaciones, membresías y rankings del Prode; utiliza Firebase Authentication y D1 |
| `lna-sync` | `worker/lna-sync/` | Worker con despliegue y cron propios. Su responsabilidad funcional debe documentarse tras revisar su implementación vigente |

**Bases y almacenamiento:** `lna-votaciones` y `lna-prode` son bases D1 separadas. El Worker LIVE utiliza KV para conservar el estado publicado de los partidos.

### Flujo de actualización deportiva

1. Los workflows de GitHub Actions consultan las fuentes de datos y los procesos de extracción del proyecto.
2. Los datos de LNB y LAB se normalizan, validan y publican en el repositorio.
3. La web consume los archivos publicados y se reconstruye con el proceso de build.
4. Durante los partidos, el Worker LIVE actualiza snapshots y la aplicación consulta su endpoint.
5. Al detectar un partido finalizado, el flujo LIVE puede disparar la publicación puntual de estadísticas.
6. El Worker de votaciones archiva fixture y resultados para mantener la continuidad de pronósticos y rachas.

Los horarios indicados en los archivos de configuración son la referencia para cada automatización; la ejecución efectiva debe comprobarse en GitHub Actions y Cloudflare.

## Automatizaciones de GitHub Actions

Los workflows principales se encuentran en `.github/workflows/`.

| Workflow | Para qué sirve |
|---|---|
| `actualizar-lna-completo.yml` | Sincronización periódica y manual de datos de LNB y LAB |
| `publicar-estadisticas-partido.yml` | Publicación puntual de estadísticas cuando se informa un partido finalizado |
| `actualizar-televisados.yml` | Actualiza la información de transmisiones televisivas |
| `deploy-live-oficial.yml` | Despliega el Worker LIVE |
| `deploy-votaciones.yml` | Aplica las migraciones configuradas y despliega el Worker de votaciones |
| `deploy-prode.yml` | Ejecuta validaciones/migraciones y despliega el Worker del Prode |
| `deploy-lna-sync.yml` | Despliega el Worker `lna-sync` |
| `validar-*.yml`, `prueba-*.yml` | Validaciones y pruebas específicas de datos y procesos |

También hay workflows manuales, de diagnóstico o que corresponden a procesos anteriores. Antes de modificar o eliminar uno, comprobar sus disparadores, referencias y ejecuciones recientes en GitHub.

## Desarrollo local

### Requisitos

- Node.js compatible con la versión de Vite del proyecto.
- npm.
- Git.

### Instalación

```bash
git clone https://github.com/piky7/la-naranja-argentina.git
cd la-naranja-argentina
npm install
npm run dev
```

Vite muestra en la terminal la dirección local para abrir la aplicación.

### Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Ejecuta tests, controles de planteles, generación de datos y build de producción |
| `npm test` | Ejecuta los tests Node definidos en `tests/` |
| `npm run lint` | Ejecuta ESLint |
| `npm run preview` | Sirve localmente el build generado |

Los hooks `predev`, `prebuild` y `postbuild` ejecutan tareas adicionales de optimización de logos, preparación de boxscores y precarga de recursos. Por eso, el build no equivale únicamente a ejecutar Vite.

## Estructura del repositorio

```text
src/                         Aplicación React y componentes
src/data/                    Datos deportivos publicados y normalizados
src/pages/                   Páginas de la aplicación
src/components/              Componentes de interfaz
src/auth/                    Integración de autenticación
workers/votaciones/          API de votaciones y Mi Carrera
workers/prode/               API del Prode
cloudflare-live-oficial/      API de seguimiento LIVE
worker/lna-sync/              Worker de sincronización
scripts/                     Extracción, normalización y generación de datos
tests/                       Pruebas automatizadas
.github/workflows/           Automatizaciones y despliegues
```

## Configuración y secretos

Los despliegues dependen de bindings y secretos configurados en Cloudflare y GitHub Actions. No guardar tokens, claves privadas, credenciales ni archivos `.env` con secretos en el repositorio.

Los archivos `wrangler.toml` documentan nombres de Workers, bindings y recursos asociados. Los valores sensibles deben gestionarse desde la configuración segura del entorno.

## Criterios para contribuir

- Mantener la fuente de datos y el proceso de normalización correspondiente a cada competencia.
- Validar los cambios con los tests y el build antes de publicar.
- No asumir que un endpoint antiguo sigue activo: verificar el Worker y su contrato vigente.
- Evitar cambios que rompan el uso móvil/PWA.
- Documentar cambios de endpoints, cron, bindings, migraciones y variables de entorno en el README del módulo correspondiente.

## Documentación específica

- [API del Prode](workers/prode/README.md)
- [Sitio oficial](https://lanaranjaargentina.com.ar)
- [Repositorio](https://github.com/piky7/la-naranja-argentina)
