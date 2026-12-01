import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'gym-tracker-demo-document',
      apply: 'build',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          if (mode !== 'demo') return html;
          return html.replace('<head>', '<head>\n    <meta http-equiv="Content-Security-Policy" content="connect-src \'none\'" />')
            .replace('<title>Gym Tracker · Seu ritmo, seu treino</title>', '<title>Gym Tracker · Demonstração</title>');
        },
      },
    },
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['images/*.webp', 'icons/*.png'],
      manifest: {
        name: mode === 'demo' ? 'Gym Tracker · Demonstração' : 'Gym Tracker',
        short_name: mode === 'demo' ? 'Gym Demo' : 'Gym Tracker', lang: 'pt-BR',
        description: 'Treinos, cargas e séries no seu ritmo.',
        theme_color: '#4161f3', background_color: '#f7f8fd',
        display: 'standalone', start_url: '.', scope: '.',
        icons: [
          { src: 'icons/icon-v2-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-v2-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webp,woff2}'],
        navigateFallback: 'index.html',
        ...(mode === 'demo' ? {} : { navigateFallbackDenylist: [/\/demo(?:\/|$)/] }),
      },
    }),
  ],
}));
