/* eslint-env node */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// La clé JCDecaux ne doit jamais finir dans le bundle : en production, la fonction
// Netlify `netlify/functions/jcdecaux.mjs` l'ajoute côté serveur. En développement,
// ce proxy Vite fait la même chose à partir de JCDECAUX_API_KEY (fichier .env).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiKey = env.JCDECAUX_API_KEY || env.VITE_JCDECAUX_API_KEY || ''

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api/jcdecaux': {
          target: 'https://api.jcdecaux.com',
          changeOrigin: true,
          rewrite: (path) => {
            const rest = path.replace(/^\/api\/jcdecaux/, '')
            return `${rest}${rest.includes('?') ? '&' : '?'}apiKey=${encodeURIComponent(apiKey)}`
          },
        },
      },
    },
    build: {
      // mapbox-gl (~1,9 Mo, 560 Ko gzip) est isolé dans son propre chunk mis en cache.
      chunkSizeWarningLimit: 2100,
      rollupOptions: {
        output: {
          manualChunks: { mapbox: ['mapbox-gl'] },
        },
      },
    },
  }
})
