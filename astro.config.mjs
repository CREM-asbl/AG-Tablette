import apphosting from '@apphosting/astro-adapter';
import lit from '@astrojs/lit';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

// https://astro.build/config
export default defineConfig({
  base: '/',
  site: 'https://ag.crem.be',
  output: 'server',
  adapter: apphosting({ mode: 'standalone' }),
  integrations: [
    lit(),
    AstroPWAIntegration({
      registerType: 'prompt',
      manifestFilename: 'manifest.json',
      includeAssets: [
        'images/favicon.ico',
        'images/apple-touch-icon.png',
        'images/manifest/maskable_icon.png',
        'images/manifest/icon-512.png',
        'images/manifest/icon-512-any.png',
      ],
      manifest: {
        version: pkgJson.version,
        name: 'Apprenti Géomètre mobile',
        short_name: 'AG mobile',
        id: '/',
        start_url: '/',
        display: 'fullscreen',
        display_override: ['window-controls-overlay'],
        theme_color: '#d3d3d3',
        background_color: '#d3d3d3',
        orientation: 'landscape',
        description:
          "Apprenti Géomètre mobile, la version d'Apprenti Géomètre qui peut également s'utiliser sur tablette",
        lang: 'fr-BE',
        dir: 'ltr',
        scope: '/',
        prefer_related_applications: false,
        handle_links: 'auto',
        icons: [
          {
            src: 'images/manifest/icon-512-any.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'images/manifest/maskable_icon.png',
            sizes: '640x640',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        file_handlers: [
          {
            action: '/',
            accept: {
              'application/agmobile': ['.agg', '.agt', '.ags', '.agc', '.agl'],
            },
          },
        ],
        protocol_handlers: [
          {
            protocol: 'web+agm',
            url: '/?interface=%s',
          },
        ],
        shortcuts: [
          {
            name: 'Grandeurs',
            description: 'Ouvre la partie Grandeurs',
            url: '/?interface=Grandeurs',
            icons: [
              {
                src: 'images/Environnements/logo_grandeurs_96x96.svg',
                sizes: 'any',
              },
            ],
          },
          {
            name: 'Tangram',
            description: 'Ouvre la partie Tangram',
            url: '/?interface=Tangram',
            icons: [
              {
                src: 'images/Environnements/logo_tangram_96x96.svg',
                sizes: 'any',
              },
            ],
          },
          {
            name: 'Cubes',
            description: 'Ouvre la partie Cubes',
            url: '/?interface=Cubes',
            icons: [
              {
                src: 'images/Environnements/logo_cubes_96x96.svg',
                sizes: 'any',
              },
            ],
          },
          {
            name: 'Géometrie',
            description: 'Ouvre la partie Géométrie',
            url: '/?interface=Geometrie',
            icons: [
              {
                src: 'images/Environnements/logo_geometrie_96x96.svg',
                sizes: 'any',
              },
            ],
          },
        ],
        screenshots: [
          {
            src: 'images/manifest/screenshot-1920x1080.png',
            sizes: '1920x1080',
            type: 'image/png',
            form_factor: 'wide',
          },
          {
            src: 'images/manifest/screenshot-1366x768.png',
            sizes: '1366x768',
            type: 'image/png',
            form_factor: 'narrow',
          },
        ],
        related_applications: [
          {
            platform: 'play',
            url: 'https://play.google.com/store/apps/details?id=be.crem.ag.twa',
            id: 'be.crem.ag.twa',
          },
          {
            platform: 'windows',
            url: 'https://www.microsoft.com/store/apps/9N7GCZKN4404',
            id: '9N7GCZKN4404',
          },
        ],
        categories: ['education', 'kids', 'utilities'],
      },
      workbox: {
        // Pré-cache les pages et assets statiques
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
        // Exclure les fichiers trop gros, les données et la page 404
        // (Workbox normalise 404.html en URL "/404", qui renvoie un statut 404
        // sur le serveur SSR et fait échouer l'installation du Service Worker)
        globIgnores: ['**/data/**', '**/404.html'],
        // Cache runtime pour les fichiers d'activités (.agg, .agl)
        runtimeCaching: [
          {
            urlPattern: /\.(?:agg|agl|agt|ags|agc)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'ag-activities-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 jours
              },
            },
          },
          {
            urlPattern: /^https:\/\/firebasestorage\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ag-firebase-storage-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 7 * 24 * 60 * 60, // 7 jours
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\.pdf$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ag-pdf-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 jours
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
        // Fallback de navigation hors ligne vers index.html (SPA)
        navigateFallback: '/',
        navigateFallbackDenylist: [/^\/api\//, /^\/data\//],
        // Ne pas pré-cacher les SW eux-mêmes
      },
      devOptions: {
        // Disable SW in CI to avoid stale dev assets during Playwright runs.
        enabled: !process.env.CI,
      },
    }),
  ],
  vite: {
    resolve: {
      alias: {
        '@components': resolve(__dirname, './src/components'),
        '@controllers': resolve(__dirname, './src/controllers'),
        '@store': resolve(__dirname, './src/store'),
        '@styles': resolve(__dirname, './src/styles'),
        '@utils': resolve(__dirname, './src/utils'),
        '@services': resolve(__dirname, './src/services'),
        '@layouts': resolve(__dirname, './src/layouts'),
        '@pages': resolve(__dirname, './src/pages'),
        '@types': resolve(__dirname, './src/types'),
        '@db': resolve(__dirname, './src/firebase'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            // Node Modules
            if (id.includes('node_modules')) {
              if (id.includes('firebase')) return 'firebase';
              if (id.includes('lit')) return 'lit';
            }

            // Source Code
            if (id.includes('src/controllers')) return 'controllers';
            if (id.includes('src/components')) return 'components';
            if (id.includes('src/store')) return 'store';
            if (id.includes('src/utils') || id.includes('src/services'))
              return 'utils';
          },
        },
      },
    },
  },
});
