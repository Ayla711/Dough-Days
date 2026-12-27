import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  // The kitchen scene's code (kitchen-studio/) must draw with the game's copy of three.
  resolve: { dedupe: ['three'] },
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 750 },
})
