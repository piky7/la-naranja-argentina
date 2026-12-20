# La Naranja Argentina

Portal y PWA de básquet argentino. Reúne información de la **Liga Nacional (LNB)**, la **Liga Argentina (LAB)** y la **Liga Federal**, con resultados, calendarios, equipos, jugadores e información estadística.

**Sitio:** https://lanaranjaargentina.com.ar

## Contenido

- Calendarios, resultados y seguimiento de partidos.
- Posiciones y rendimiento de los equipos.
- Planteles y fichas de jugadores.
- Estadísticas individuales y colectivas.
- Boxscores e histórico de la Liga Argentina.
- Comparativas y rankings deportivos.

La aplicación es pública y no requiere registro ni cuenta de usuario.

## Arquitectura

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Web / PWA | React, Vite | Interfaz, navegación y experiencia móvil |
| Publicación de datos | GitHub Actions | Sincronizar, validar y publicar fixture, resultados, planteles y estadísticas |
| APIs | Cloudflare Workers | Seguimiento LIVE y sincronización deportiva |
| Persistencia | Cloudflare KV y archivos publicados | Snapshots LIVE y datos deportivos |

### Frontend

El código de la aplicación está en `src/`. La entrada principal es `src/main.jsx` y la composición general está en `src/App.jsx`.

La PWA se configura desde Vite y Workbox. El sitio comprueba actualizaciones del service worker y utiliza estrategias de caché para recursos y datos seleccionados. Los boxscores históricos de LAB se cargan bajo demanda para reducir el peso inicial.

### APIs y Workers deportivos

| Worker | Código | Función |
|---|---|---|
| `lna-live-oficial` | `cloudflare-live-oficial/` | Consulta el estado de partidos, marcador, período y reloj; mantiene snapshots en KV y expone la API LIVE |
| `lna-sync` | `worker/lna-sync/` | Worker de sincronización con despliegue y cron propios |

Los Workers antiguos de Cuenta, Prode y votaciones ya no forman parte de la experiencia pública. Sus recursos remotos y bases históricas se mantienen separados mientras se completa su auditoría; no participan de la navegación deportiva de la PWA.

### Flujo de actualización deportiva

1. GitHub Actions consulta las fuentes deportivas y los procesos de extracción del proyecto.
2. Los datos de LNB y LAB se normalizan, validan y publican en el repositorio.
3. La web consume los archivos publicados y se reconstruye con el proceso de build.
4. Durante los partidos, el Worker LIVE actualiza snapshots y la aplicación consulta su endpoint.
5. Los procesos de publicación de estadísticas actualizan los datos deportivos correspondientes.

## Automatizaciones de GitHub Actions

Los workflows se encuentran en `.github/workflows/`.

| Workflow | Para qué sirve |
|---|---|
| `actualizar-lna-completo.yml` | Sincronización periódica y manual de datos de LNB y LAB |
| `publicar-estadisticas-partido.yml` | Publicación puntual de estadísticas de partidos finalizados |
| `actualizar-televisados.yml` | Actualiza la información de transmisiones televisivas |
| `deploy-live-oficial.yml` | Despliega el Worker LIVE |
| `deploy-lna-sync.yml` | Despliega el Worker `lna-sync` |
| `validar-*.yml`, `prueba-*.yml` | Validaciones y pruebas específicas de datos y procesos |

Antes de modificar o eliminar automatizaciones, comprobar sus disparadores, referencias y ejecuciones recientes en GitHub Actions.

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

### Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Ejecuta preparación de datos, tests y build de producción |
| `npm test` | Ejecuta los tests Node definidos en `tests/` |
| `npm run lint` | Ejecuta ESLint |
| `npm run preview` | Sirve localmente el build generado |

## Estructura del repositorio

```text
src/                         Aplicación React y componentes
src/data/                    Datos deportivos publicados y normalizados
src/pages/                   Páginas de la aplicación
src/components/              Componentes de interfaz
cloudflare-live-oficial/      API de seguimiento LIVE
worker/lna-sync/              Worker de sincronización
scripts/                     Extracción, normalización y generación de datos
tests/                       Pruebas automatizadas
.github/workflows/           Automatizaciones y despliegues
```

## Configuración y secretos

Los despliegues dependen de bindings y secretos configurados en Cloudflare y GitHub Actions. No guardar tokens, claves privadas, credenciales ni archivos `.env` con secretos en el repositorio.

## Criterios para contribuir

- Mantener la fuente de datos y el proceso de normalización correspondiente a cada competencia.
- Validar los cambios con los tests y el build antes de publicar.
- No asumir que un endpoint antiguo sigue activo: verificar el Worker y su contrato vigente.
- Evitar cambios que rompan el uso móvil/PWA.
- Preservar los boxscores históricos de LAB y sus referencias de origen.
- Documentar cambios de endpoints, cron, bindings y variables de entorno.
