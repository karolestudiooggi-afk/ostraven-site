import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const raiz = (p) => fileURLToPath(new URL(p, import.meta.url));

// Site multipágina: "/" (landing) e "/jogar" (Fase 1).
// O Three.js vai para um pedaço separado, baixado uma vez e reaproveitado pelas duas páginas.
export default defineConfig({
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: { site: raiz('./index.html'), jogar: raiz('./jogar/index.html') },
      output: {
        advancedChunks: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three/ },
            { name: 'motor', test: /src[\\/]motor/ },
          ],
        },
      },
    },
  },
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
