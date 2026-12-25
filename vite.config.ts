import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Chemins relatifs : l'app marche quel que soit le nom du dépôt sur GitHub Pages.
  base: './',
  define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // La nouvelle version attend que la personne appuie sur « Mettre à jour ».
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      // Le rappel est un vrai fichier : ne pas le remplacer par la page de l'app.
      workbox: { navigateFallbackDenylist: [/\.ics$/] },
      manifest: {
        name: 'Compteo',
        short_name: 'Compteo',
        description: 'Le suivi de budget qui tient en 30 secondes par mois.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f1f4f2',
        theme_color: '#f1f4f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
