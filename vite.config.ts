import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { pwaThemeColors } from './src/pwaThemeColors';

export default defineConfig(({ mode }) => {
  const manifest = {
    name: mode === 'demo' ? 'Gym Tracker · Demonstração' : 'Gym Tracker',
    short_name: mode === 'demo' ? 'Gym Demo' : 'Gym Tracker', lang: 'pt-BR',
    description: 'Treinos, cargas e séries no seu ritmo.',
    theme_color: pwaThemeColors.blue, background_color: '#f7f8fd',
    display: 'standalone' as const, start_url: '.', scope: '.',
    icons: [
      { src: 'icons/icon-v2-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-v2-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' as const },
    ],
  };
  const themedManifests = Object.fromEntries(Object.entries(pwaThemeColors).map(([id, color]) =>
    [`theme-manifest-${id}.webmanifest`, JSON.stringify({ ...manifest, theme_color: color })]));
  return {
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'gym-tracker-themed-manifests',
      generateBundle() {
        for (const [fileName, source] of Object.entries(themedManifests)) this.emitFile({ type: 'asset', fileName, source });
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url?.split('?')[0].split('/').pop();
          if (!name || !Object.hasOwn(themedManifests, name)) return next();
          res.setHeader('Content-Type', 'application/manifest+json');
          res.end(themedManifests[name]);
        });
      },
    },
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
      manifest,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webp,woff2}'],
        navigateFallback: 'index.html',
        ...(mode === 'demo' ? {} : { navigateFallbackDenylist: [/\/demo(?:\/|$)/] }),
      },
    }),
  ],
  };
});
