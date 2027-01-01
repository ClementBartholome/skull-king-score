import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// Rien ne part vers un autre site : ni script, ni police, ni requête.
const CSP = "default-src 'self'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'"

/** Ajoutée au build seulement : le serveur de développement injecte des scripts en ligne. */
const contentSecurityPolicy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
})

export default defineConfig({
  // Chemins relatifs : l'app fonctionne à la racine d'un domaine comme dans un sous-dossier (GitHub Pages).
  base: './',
  plugins: [
    vue(),
    contentSecurityPolicy(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Carnet de score',
        short_name: 'Carnet de score',
        description: 'Comptez les points de vos parties de Skull King et de Mind Up en un minimum de gestes.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d5347',
        theme_color: '#0d5347',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
