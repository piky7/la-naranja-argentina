# Prode LNA

API y servicios del juego de pronósticos de La Naranja Argentina. El Prode permite crear ligas privadas, invitar participantes y consultar rankings. Comparte la identidad del usuario y los pronósticos deportivos con Mi Carrera, pero mantiene su propia API y base de datos para las funciones sociales del juego.

## Estado y arquitectura

- **Worker:** `lna-prode-api`
- **Código:** `workers/prode/worker.js`
- **Configuración:** `workers/prode/wrangler.toml`
- **Base D1:** `lna-prode`
- **API de votaciones relacionada:** `lna-votaciones-api`
- **Autenticación:** Firebase Authentication (Google en la experiencia de la aplicación); el Worker verifica el ID token en el servidor.
- **Sitio:** https://lanaranjaargentina.com.ar

El Worker del Prode está separado del Worker de votaciones. El primero administra perfiles, ligas, invitaciones, membresías y rankings; el segundo es responsable de los pronósticos, resultados y datos de Mi Carrera. La integración se realiza mediante el binding de servicio `VOTACIONES`.

## Responsabilidades

### Prode API

Entre las funciones implementadas en el Worker se encuentran:

- Consultar el perfil del usuario autenticado.
- Crear y actualizar nombre de usuario y escudo.
- Consultar y gestionar ligas privadas.
- Generar y utilizar invitaciones y membresías.
- Consultar rankings históricos, semanales y por liga.
- Consultar temporadas y datos asociados al juego.
- Integrar datos de votos y resultados con el servicio de votaciones.

### Votaciones y Mi Carrera

Los pronósticos de partidos y MVP, sus resultados y el cálculo de puntos de Mi Carrera se gestionan desde `lna-votaciones-api`. El Prode utiliza esa información para sus rankings y vistas relacionadas.

La verificación de identidad y los cálculos sensibles se realizan en el servidor. No se debe confiar en puntos, resultados ni identidad enviados por el navegador.

## Base de datos y despliegue

La configuración D1 está declarada en `wrangler.toml`:

- Binding: `DB`
- Nombre: `lna-prode`

El Worker también declara el binding de servicio:

- Binding: `VOTACIONES`
- Servicio: `lna-votaciones-api`

Las migraciones SQL se encuentran en `database/prode/`. El workflow `.github/workflows/deploy-prode.yml` es el proceso de despliegue del Worker y aplica las migraciones configuradas antes de desplegar.

No recrear la base ni volver a aplicar manualmente migraciones ya ejecutadas sin revisar primero el estado de D1. Mantener los identificadores de recursos y secretos fuera de cambios innecesarios.

## Rutas de API

Las rutas se implementan en `worker.js`. Entre las rutas identificadas se encuentran:

| Ruta | Uso |
|---|---|
| `GET /api/prode/health` | Estado de la API |
| `GET /api/prode/me` | Datos del usuario autenticado |
| `GET /api/prode/profile/username` | Consulta/gestión del nombre de usuario según método |
| `GET /api/prode/profile/crest` | Consulta/gestión del escudo según método |
| `GET /api/prode/ranking/historical` | Ranking histórico |
| `GET /api/prode/ranking/weekly` | Ranking semanal |
| `GET /api/prode/groups` | Operaciones de ligas |
| `GET /api/prode/groups/mine` | Ligas del usuario |
| `GET /api/prode/groups/public` | Directorio público |

La tabla resume rutas observadas, no reemplaza el contrato del código: algunos recursos aceptan más de un método y pueden requerir autenticación. Consultar las condiciones y validaciones directamente en `worker.js` antes de integrar un cliente.

### Limitaciones conocidas

- `GET /api/prode/groups/public` devuelve actualmente una lista vacía (`groups: []`); no debe presentarse como un directorio público operativo.
- Los pronósticos se realizan desde el flujo de Mi Carrera. La ruta antigua `POST /api/prode/votes` no es el mecanismo vigente y responde con conflicto indicando ese flujo.
- El endpoint de salud confirma disponibilidad básica, no que todas las operaciones de D1, autenticación o integración estén funcionando correctamente.

## Seguridad

- Enviar el ID token de Firebase mediante `Authorization: Bearer <token>`.
- El Worker valida firma, emisor, audiencia y vigencia del token antes de aceptar operaciones protegidas.
- No usar identificadores locales o valores de `localStorage` como prueba de identidad.
- No aceptar puntos ni rankings calculados por el cliente como fuente de verdad.
- No publicar secretos, claves privadas ni credenciales en GitHub.

## Pruebas y mantenimiento

Desde la raíz del repositorio:

```bash
npm test
npm run build
```

El despliegue automatizado está definido en `.github/workflows/deploy-prode.yml`. Para investigar un problema, revisar en este orden:

1. Ejecución del workflow y resultado de las migraciones.
2. Logs del Worker `lna-prode-api`.
3. Estado y consultas de la base D1 `lna-prode`.
4. Validez del token Firebase y permisos del usuario.
5. Respuesta del servicio `lna-votaciones-api` cuando la operación depende de pronósticos o resultados.

## Reglas funcionales

Las reglas de puntos, rachas, temporadas y premios pueden cambiar con la evolución del juego. La implementación vigente del Worker y sus tests son la fuente de verdad; actualizar esta documentación cuando cambien las reglas para evitar que el README quede desfasado.
