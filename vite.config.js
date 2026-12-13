import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  // Separar la planilla oficial del código de interfaz: los resultados cambian
  // con cada sincronización, pero los componentes mantienen su caché propia.
  // Por ahora es una dependencia síncrona: no alterar popups ni rankings.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "match-stats",
              test: /[\\/]src[\\/]data[\\/]matchStats\.js$/,
            },
          ],
        },
      },
    },
  },
  plugins: [
    react(),

    VitePWA({
      registerType: "prompt",
      // main.jsx decide cuándo activar una versión: solo durante la apertura inicial.
      injectRegister: null,

      manifest: {
        id: "/",
        name: "La Naranja Argentina",
        short_name: "LNA",
        description: "El básquet argentino, en un solo lugar.",
        theme_color: "#101014",
        background_color: "#101014",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/pwa-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },

      workbox: {
        cleanupOutdatedCaches: true,
        // El historial completo de boxscores LAB puede superar el límite de precaché.
        // Se descarga bajo demanda al abrir funciones que necesitan estadísticas y luego
        // queda disponible en caché runtime, sin bloquear la instalación/actualización de la PWA.
        // Precargar solo el app shell ejecutable. Imágenes y fuentes no deben
        // demorar la activación del SW: se cachean al usarse por primera vez.
        globPatterns: ["**/*.{html,js,css,webmanifest}"],
        globIgnores: ["**/lab-boxscores/*.json"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "lna-navigation-v2",
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 10, maxAgeSeconds: 86400 },
            },
          },
          {
            // Recursos visuales con nombres versionados: descargarlos al usarlos,
            // sin bloquear la instalación de una nueva versión de la aplicación.
            urlPattern: /\\.(?:png|jpe?g|webp|avif|svg|ico|woff2?)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "lna-static-media-v1",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 300, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
          {
            // El índice es relativamente grande y se actualiza con cada sincronización.
            // Mantener una sola copia reciente y preferir siempre la versión de red.
            urlPattern: /\/lab-boxscores\/index\.json$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "lna-lab-boxscores-index-v1",
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 1, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
          {
            // Los shards tienen URL versionada por SHA-256: si cambia la planilla,
            // cambia también la URL. CacheFirst sirve offline lo ya visitado sin
            // esperar una red inexistente y nunca reutiliza otra versión.
            urlPattern: /\/lab-boxscores\/[^/]+\.json(?:\?.*)?$/,
            handler: "CacheFirst",
            options: {
              cacheName: "lna-lab-boxscores-shards-v4",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 400, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
});
